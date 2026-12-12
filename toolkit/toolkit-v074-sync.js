// The caller decides which fingerprints and project roles to trust. There is no
// implicit key creation, networking, or decryption when opening the workspace.
const sync74 = (() => {
  const maxBytes = 64 * 1024 * 1024;
  const encoder = new TextEncoder();
  const signing = {name:"ECDSA", namedCurve:"P-256"};
  const encryption = {name:"ECDH", namedCurve:"P-256"};
  const signature = {name:"ECDSA", hash:"SHA-256"};
  const dbName = "kulinna.sync74.keys";
  const storeName = "devices";
  const recordId = "local";
  const fail = message => { throw new Error(message); };
  const requireCrypto = () => {
    if (!globalThis.crypto?.subtle) fail("Für den Geräteabgleich ist WebCrypto in einem sicheren Kontext erforderlich.");
    return globalThis.crypto.subtle;
  };
  const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
  function exact(value, fields) {
    if (!record(value) || Object.keys(value).length !== fields.length || !fields.every(k => Object.hasOwn(value,k))) {
      fail("Unbekanntes Format für den Geräteabgleich.");
    }
  }
  function encoded(bytes) {
    if (typeof bytes.toBase64 === "function") return bytes.toBase64();
    const parts = [];
    // Use blocks divisible by three so only the final block is padded.
    for (let i=0; i<bytes.length; i+=24576) {
      parts.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24576))));
    }
    return parts.join("");
  }
  function decoded(text, size) {
    const invalid = () => fail("Ungültiges Schlüsselformat oder beschädigtes Paket.");
    if (typeof text !== "string" || !text.length || text.length % 4 ||
        text.length > 4*Math.ceil((size ?? maxBytes+16)/3)) invalid();
    const bytes = typeof Uint8Array.fromBase64 === "function"
      ? Uint8Array.fromBase64(text,{lastChunkHandling:"strict"})
      : Uint8Array.from(atob(text), c => c.charCodeAt(0));
    if ((size !== undefined && bytes.length !== size) || bytes.length > maxBytes+16 || encoded(bytes)!==text) invalid();
    return bytes;
  }
  function join(a,b) {
    const out = new Uint8Array(a.length+b.length);
    out.set(a);
    out.set(b,a.length);
    return out;
  }
  const bytesOf = obj => encoder.encode(JSON.stringify(obj));
  const cardProof = card => bytesOf(["kulinna/device/v1",card.id,card.sign,card.exchange]);
  async function fingerprint(sign,exchange) {
    const hash = await requireCrypto().digest("SHA-256",join(sign,exchange));
    return Array.from(new Uint8Array(hash), b=>b.toString(16).padStart(2,"0")).join("");
  }
  async function checkCard(input) {
    const api = requireCrypto();
    exact(input,["v","id","sign","exchange","proof"]);
    const {v,id,sign,exchange,proof} = input;
    if (v !== 1 || typeof id !== "string" || !/^[0-9a-f]{64}$/.test(id) || sign===exchange) {
      fail("Ungültige Gerätekarte.");
    }
    const signBytes=decoded(sign,65), exchangeBytes=decoded(exchange,65), proofBytes=decoded(proof,64);
    if (signBytes[0]!==4 || exchangeBytes[0]!==4 || id!==await fingerprint(signBytes,exchangeBytes)) {
      fail("Der Fingerabdruck der Gerätekarte stimmt nicht.");
    }
    // Both imports check that the supplied uncompressed points lie on P-256.
    const verifyingKey=await api.importKey("raw",signBytes,signing,false,["verify"]);
    const publicKey=await api.importKey("raw",exchangeBytes,encryption,false,[]);
    const card={v,id,sign,exchange,proof};
    if (!await api.verify(signature,verifyingKey,proofBytes,cardProof(card))) {
      fail("Die Signatur der Gerätekarte stimmt nicht.");
    }
    return {card,verifyingKey,publicKey};
  }
  async function generate(){
    const api=requireCrypto();
    const signPair=await api.generateKey(signing,false,["sign","verify"]);
    const exchangePair=await api.generateKey(encryption,false,["deriveBits"]);
    const sign=new Uint8Array(await api.exportKey("raw",signPair.publicKey));
    const exchange=new Uint8Array(await api.exportKey("raw",exchangePair.publicKey));
    const card={v:1,id:await fingerprint(sign,exchange),sign:encoded(sign),exchange:encoded(exchange)};
    card.proof=encoded(new Uint8Array(await api.sign(signature,signPair.privateKey,cardProof(card))));
    return {card, signingKey:signPair.privateKey, exchangeKey:exchangePair.privateKey};
  }
  // Generate keys outside transactions. A second read inside the write
  // transaction selects the single winning identity if two tabs initialize.
  function access(mode,candidate){
    return new Promise((resolve,reject)=>{
      const request=globalThis.indexedDB.open(dbName,1);
      request.onupgradeneeded=()=>request.result.createObjectStore(storeName);
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const db=request.result;
        try{
          const tx=db.transaction(storeName,mode==="read"?"readonly":"readwrite");
          const store=tx.objectStore(storeName);
          let value;
          tx.oncomplete=()=>resolve(value);
          tx.onabort=()=>reject(tx.error||new Error("Der lokale Gerätespeicher ist nicht verfügbar."));
          if(mode==="delete")store.delete(recordId);
          else{
            const get=store.get(recordId);
            get.onsuccess=()=>{
              value=get.result;
              if(value===undefined&&mode==="create"){
                store.add(candidate,recordId);value=candidate;
              }
            };
          }
        }catch(error){reject(error)}
        finally{db.close()}
      };
    });
  }
  async function local(){
    requireCrypto();
    let identity=await access("read");
    if(identity===undefined)identity=await access("create",await generate());
    const {card,signingKey,exchangeKey}=identity;
    for(const [key,alg,usage] of [[signingKey,signing,"sign"],[exchangeKey,encryption,"deriveBits"]]){
      if(key?.type!=="private"||key.extractable!==false||key.algorithm.name!==alg.name||
         key.algorithm.namedCurve!==alg.namedCurve||!key.usages.includes(usage))fail("Die lokalen Geräteschlüssel sind beschädigt.");
    }
    await checkCard(card);
    return identity;
  }
  async function sessionKey(privateKey,publicKey,salt,context,usage){
    const api=requireCrypto();
    const shared=new Uint8Array(await api.deriveBits({name:"ECDH",public:publicKey},privateKey,256));
    try{
      const material=await api.importKey("raw",shared,"HKDF",false,["deriveKey"]);
      return await api.deriveKey({name:"HKDF",hash:"SHA-256",salt,info:context},material,
        {name:"AES-GCM",length:256},false,[usage]);
    }finally{shared.fill(0)}
  }
  // Fixed field order binds both identities, roles, nonce and random salt.
  const contextFor=(sender,recipient,salt,iv)=>bytesOf(["kulinna/exchange/v1",sender.id,recipient,salt,iv]);
  async function pack(recipientCard,payload){
    const api=requireCrypto();
    if(!record(payload))fail("Die Projektdaten müssen ein JSON-Objekt sein.");
    const plain=bytesOf(payload);
    if(!plain.length||plain[0]!==123||plain.length>maxBytes)fail("Projektdaten müssen ein JSON-Objekt bis 64 MiB sein.");
    const remote=await checkCard(recipientCard);
    const {card:sender,signingKey,exchangeKey}=await local();
    const recipient=remote.card.id;
    const salt=globalThis.crypto.getRandomValues(new Uint8Array(32));
    const iv=globalThis.crypto.getRandomValues(new Uint8Array(12));
    const header={v:1,sender,recipient,salt:encoded(salt),iv:encoded(iv)};
    const context=contextFor(sender,recipient,header.salt,header.iv);
    const key=await sessionKey(exchangeKey,remote.publicKey,salt,context,"encrypt");
    const cipher=new Uint8Array(await api.encrypt({name:"AES-GCM",iv,additionalData:context,tagLength:128},key,plain));
    const proof=await api.sign(signature,signingKey,join(context,cipher));
    return JSON.stringify({...header,ciphertext:encoded(cipher),signature:encoded(new Uint8Array(proof))});
  }
  async function unpack(text){
    const api=requireCrypto();
    if(typeof text!=="string"||text.length>4*Math.ceil((maxBytes+16)/3)+4096)fail("Ungültige Paketgröße.");
    const input=JSON.parse(text);
    exact(input,["v","sender","recipient","salt","iv","ciphertext","signature"]);
    const {v,sender,recipient,salt,iv,ciphertext}=input;
    if(v!==1||typeof recipient!=="string"||!/^[0-9a-f]{64}$/.test(recipient))fail("Unbekannte Paketversion oder ungültiger Empfänger.");
    const remote=await checkCard(sender);
    const identity=await local();
    if(recipient!==identity.card.id)fail("Dieses Paket gehört zu einem anderen Gerät.");
    const saltBytes=decoded(salt,32),ivBytes=decoded(iv,12),sig=decoded(input.signature,64),cipher=decoded(ciphertext);
    const context=contextFor(remote.card,recipient,salt,iv);
    if(cipher.length<18||!await api.verify(signature,remote.verifyingKey,sig,join(context,cipher))){
      fail("Die Paketsignatur stimmt nicht. Die Datei wurde verändert oder beschädigt.");
    }
    const key=await sessionKey(identity.exchangeKey,remote.publicKey,saltBytes,context,"decrypt");
    const data=await api.decrypt({name:"AES-GCM",iv:ivBytes,additionalData:context,tagLength:128},key,cipher);
    const payload=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(data));
    if(!record(payload))fail("Ungültige Projektdaten.");
    return {sender:remote.card,payload};
  }
  return Object.freeze({
    async identity(){return (await local()).card},
    async verifyCard(input){return (await checkCard(input)).card},
    pack,unpack,
    async destroy(){await access("delete")}
  });
})();
