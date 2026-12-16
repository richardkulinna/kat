"""Portable, allowlisted Toolkit preferences. Account secrets never leave the device."""
MARKUP = """
      <div class="kit-setting-links">
        <button type="button" id="settings88-push">Im Konto sichern</button>
        <button type="button" id="settings88-pull">Aus Konto laden</button>
      </div>
      <p>Der manuelle Transfer enthält auch Tastenkürzel, Lineale, Editoroptionen, Statusleisten und das persönliche Wörterbuch. Anmeldungen, Dateien und Windows-Systemoptionen bleiben auf diesem Gerät.</p>
      <div class="kit-setting-links">
        <button type="button" id="settings88-export">Einstellungen exportieren</button>
        <button type="button" id="settings88-import">Einstellungen importieren</button>
        <input hidden type="file" id="settings88-file" accept=".json,application/json">
      </div>
      <p id="settings88-status" role="status"></p>
"""
SCRIPT = r"""
  const field88 = action=>document.getElementById("settings88-"+action);
  const report88 = message=>{field88("status").textContent=message};
  const prefs88 = {
    code:"kulinna-toolkit.text.settings", keys:"kulinna-keyboard-v1",
    appearance:"kulinna.toolkit.editor-appearance",grid:"toolkit.rulers86",
  };
  const sets88 = {status:"kulinna.toolkit.status-bar.v1.",pairs:"kulinna.toolkit.text-pairs.v1.",words:"kulinna.toolkit.personal-dictionary.v1."};
  function editors88(){
    const out = {status:{},pairs:{},words:[]};
    for (const [name,key] of Object.entries(prefs88)) out[name]=toolkitPreferenceJson(key);
    for(const key of Object.keys(localStorage).sort()){
      for(const [name,prefix] of Object.entries(sets88)){
        if(!key.startsWith(prefix))continue;
        const id=key.slice(prefix.length), value=localStorage.getItem(key);
        if(name==="words"){if(value==="1")out.words.push(decodeURIComponent(id))}
        else out[name][id]=name==="pairs"?JSON.parse(value):value;
      }
    }
    if(!toolkitEditors88(out))throw Error("Editoroptionen prüfen");
    return out;
  }
  function apply88(settings,editors,accountValues){
    const changes=new Map();
    if(editors){
      if(!toolkitEditors88(editors))throw Error();
      for(const [name,key] of Object.entries(prefs88))changes.set(key,JSON.stringify(editors[name]));
      for(const [name,prefix] of Object.entries(sets88)){
        for(const key of Object.keys(localStorage))if(key.startsWith(prefix))changes.set(key,null);
        if(name==="words")for(const word of editors.words)changes.set(prefix+encodeURIComponent(word),"1");
        else for(const [id,value] of Object.entries(editors[name]))changes.set(prefix+id,name==="pairs"?JSON.stringify(value):value);
      }
    }
    const before = new Map([...Object.keys(toolkitPreferenceSyncGroups),toolkitPreferenceSyncStore,...changes.keys()].map(k=>[k,localStorage.getItem(k)]));
    const store=(key,value)=>value==null?localStorage.removeItem(key):localStorage.setItem(key,value);
    let events;
    try{
      events=toolkitApplyPreferenceChanges(settings);
      for(const [key,newValue] of changes){
        if(newValue===before.get(key))continue;
        store(key,newValue);
        events.push(new StorageEvent("storage",{key,newValue,storageArea:localStorage}));
      }
      if(accountValues)write({account:username(),guest:{},guestBase:{},pending:{},observed:toolkitPreferenceSnapshot(),
        revisions:Object.fromEntries(Object.entries(accountValues).map(([k,v])=>[k,v.revision]))});
      else capture();
    }catch(error){
      for(const [k,v] of before)if(v===null)localStorage.removeItem(k);
      for(const [k,v] of before)if(v!==null)store(k,v);
      throw error;
    }
    for(const event of events)window.dispatchEvent(event);
  }
  function authenticated88(account,signal){
    if(signal.aborted || !account || username()!==account || !enabled())throw Error();
  }
  async function transfer88(mode,file){
    const account=username();
    const online=mode==="push"||mode==="pull";
    const controller=new AbortController(), signal=controller.signal;
    if(running){report88("Abgleich läuft noch. Bitte kurz warten.");return}
    if(online&&(!account||!enabled())){report88("Melde dich an und aktiviere den Kontoabgleich.");return}
    if(mode==="push"&&!confirm("Alle übertragbaren Einstellungen einschließlich des persönlichen Wörterbuchs im Konto ersetzen?"))return;
    if(mode==="pull"&&!confirm("Lokale Einstellungen durch den Stand im Konto ersetzen?"))return;
    clearTimeout(wake);
    running=controller;
    activeAccount=account;
    const execute=async()=>{
      if(mode==="import"){
        if(!file || file.size>8*1024*1024)throw Error();
        const data=JSON.parse(await file.text());
        if(data?.format!=="kulinna.preferences.1"||!toolkitEditors88(data.editors)||
          Object.keys(data.settings).length!==Object.keys(toolkitSyncedDefaults).length||
          !Object.keys(toolkitSyncedDefaults).every(k=>Object.hasOwn(data.settings,k)&&toolkitIsSyncedPreference(k,data.settings[k])))throw Error();
        if(!confirm("Lokale Einstellungen einschließlich des Wörterbuchs ersetzen? Bei aktivem Kontoabgleich werden allgemeine Einstellungen synchronisiert."))return;
        apply88(data.settings,data.editors);
      }else if(mode==="export"){
        const payload={format:"kulinna.preferences.1",settings:toolkitPreferenceSnapshot(),editors:editors88()};
        const link=document.createElement("a");
        link.href=URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:"application/json"}));
        link.download="Kulinna-Einstellungen.json"; link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
        report88("Einstellungsdatei erstellt.");return;
      }else{
        authenticated88(account,signal);
        let values=await toolkitSendPreferenceChanges(account,{},signal);
        authenticated88(account,signal);
        if(mode==="push"){
          const current={...toolkitPreferenceSnapshot(),editors88:editors88()};
          const payload=Object.fromEntries(Object.entries(current).map(([k,value])=>[k,{value,base:values[k]?.revision||0}]));
          values=await toolkitSendPreferenceChanges(account,payload,signal);
          authenticated88(account,signal);
          if(!Object.entries(current).every(([k,v])=>toolkitSamePreference(v,values[k]?.value)))throw Error();
          apply88({},null,values);
          report88("Einstellungen im Konto gesichert.");return;
        }
        if(!Object.keys(values).length){report88("Im Konto sind noch keine Einstellungen gespeichert.");return}
        apply88(Object.fromEntries(Object.entries(values).filter(([key])=>key!=="editors88").map(([key,v])=>[key,v.value])),values.editors88?.value,values);
      }
      report88("Übernommen. Einzelne Editoroptionen werden beim nächsten Start sichtbar.");
    };
    try{
      report88("");
      if(!(await preferencePanel.toolkitSaveSettingsForExit()))throw Error();
      if(navigator.locks)await navigator.locks.request(toolkitPreferenceSyncStore,execute);
      else await execute();
    }catch{report88(online?"Übertragung nicht möglich. Prüfe Konto und Verbindung oder nutze eine Einstellungsdatei.":
      mode==="import"?"Ungültige Datei oder zu wenig Speicher.":"Die Einstellungen konnten nicht exportiert werden.")}
    finally{running=undefined;activeAccount=undefined;queued=false;display();schedule()}
  }
  for(const action of ["push","pull","export"])field88(action).onclick=()=>transfer88(action);
  field88("import").onclick=()=>field88("file").click();
  field88("file").onchange=event=>{
    const file=event.target.files?.[0];event.target.value="";
    if(file)transfer88("import",file);
  };
"""

def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        assert bundle.count(old)==1,(old[:70],bundle.count(old))
        bundle=bundle.replace(old,new)
    anchor='<p id="toolkit-sync-status"'
    assert header.count(anchor)==1
    header=header.replace(anchor,MARKUP+anchor)
    edit('function toolkitPreferencePayload(changes) {','function toolkitPreferencePayload(changes, explicit=false) {')
    edit('  return safe;\n}\n\nasync function toolkitSendPreferenceChanges', '''  if(explicit && toolkitIsSyncedChange("editors88",changes?.editors88))safe.editors88=changes.editors88;
  return safe;
}

async function toolkitSendPreferenceChanges''')
    edit('changes: JSON.stringify(toolkitPreferencePayload(changes))','changes: JSON.stringify(toolkitPreferencePayload(changes,true))')
    edit('if (!Object.hasOwn(toolkitSyncedDefaults, name)) continue;', 'if (name!=="editors88" && !Object.hasOwn(toolkitSyncedDefaults, name)) continue;')
    edit('  function accountChanged() {\n    if (username() !== activeAccount)', SCRIPT+'  function accountChanged() {\n    if (username() !== activeAccount)')
    return header,bundle
