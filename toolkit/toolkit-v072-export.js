// Motion renders the same composited frames for every encoder, including marks.
function toolkitMotionFormats72(project) {
  const recorder = globalThis.MediaRecorder && HTMLCanvasElement.prototype.captureStream &&
    ["video/mp4;codecs=avc1.42002a","video/mp4;codecs=avc1.42001f"].find(type=>MediaRecorder.isTypeSupported(type));
  const spec = (label,type,encoder) => ({label,type,write:async()=>{
    if(pY)throw new Error("Ein Export läuft bereits.");
    pY=true;
    Ye("export-video").disabled=true;
    const copy=structuredClone(project);
    let last=-1;
    const progress=fraction=>{
      const percent=Math.floor(fraction*100);
      if(percent!==last)ni(label+" · "+percent+" %");
      last=percent;
    };
    try {
      progress(0);
      await Wm(copy);
      return await encoder(copy,progress);
    } finally {
      pY=false;
      Ye("export-video").disabled=false;
    }
  }});
  return {
    ...(globalThis.VideoEncoder || recorder ? {mp4:spec("MP4 · H.264","video/mp4",async(p,progress)=>{
      const file=await toolkitAvc72(p,progress);
      if(file)return file;
      if(!recorder)throw new Error("H.264 ist hier nicht verfügbar. Verwende WebM oder GIF.");
      return frn(p,recorder,progress);
    })}:{}),
    ...(Blt()?{webm:{label:"WebM · Video",type:"video/webm",write:()=>toolkitEncodeMotionVideo(structuredClone(project))}}:{}),
    gif:spec("GIF · Endlosschleife","image/gif",(p,progress)=>toolkitSequence72(p,progress,false)),
    json:spec("Lottie · Bildsequenz","application/json",(p,progress)=>toolkitSequence72(p,progress,true))
  };
}

function toolkitMotionFormatHint72(select,formats){
  const hint=document.createElement("p");
  hint.className="kt-motion-format-hint";
  hint.setAttribute("role","status");
  const project=qt(), size=Cs[project.format].join(" × ");
  const duration=(project.duration/1000).toLocaleString("de-DE");
  const frame=(Ue.time/1000).toLocaleString("de-DE");
  const unavailable=[!formats.mp4&&"MP4",!formats.webm&&"WebM"].filter(Boolean);
  function show(){
    const label={
      kmotion:"Projekt zum Weiterbearbeiten. Wähle zum Abspielen ein Videoformat.",
      png:"Einzelbild bei "+frame+" s · "+size+" px.",
      mp4:duration+" s · "+size+" px · "+project.fps+" Bilder/s · ohne Ton. H.264 erfordert einen kompatiblen Browser.",
      webm:duration+" s · "+size+" px · "+project.fps+" Bilder/s · ohne Ton. Für aktuelle Webbrowser.",
      gif:duration+" s · bis 640 px und 15 Bilder/s · 256 Farben pro Bild · ohne Ton.",
      json:duration+" s · bis 960 px und 15 Bilder/s · ohne Ton. Eingebettete PNG-Bilder für Lottie-Player, keine bearbeitbaren Vektorformen."
    }[select.value];
    hint.textContent=(label||"")+(unavailable.length?" Hier nicht verfügbar: "+unavailable.join(", ")+".":"");
  }
  select.parentElement.after(hint);
  select.addEventListener("change",show);
  show();
}

// ISO BMFF, one video track, one chunk. Constrained Baseline has no B-frames,
// so the decode order and presentation order are identical.
function toolkitMp4File72(width,height,samples,config) {
  const bytes=(...values)=>Uint8Array.of(...values);
  const zero=n=>new Uint8Array(n);
  const u16=n=>bytes(n>>>8,n);
  const u32=n=>bytes(n>>>24,n>>>16,n>>>8,n);
  const str=value=>new TextEncoder().encode(value);
  const box=(tag,...parts)=>{
    const payload=new Blob(parts);
    return new Blob([u32(payload.size+8),str(tag),payload]);
  };
  const full=(tag,...parts)=>box(tag,u32(0),...parts);
  const file=box("ftyp",str("isom"),u32(512),str("isomiso2avc1mp41"));
  const matrix=[65536,0,0,0,65536,0,0,0,1073741824].map(u32);
  const duration=samples.reduce((n,s)=>n+s.duration,0);
  const times=[zero(8),u32(1000000),u32(duration)];
  const mvhd=full("mvhd",...times,u32(65536),u16(256),zero(10),...matrix,zero(24),u32(2));
  const tkhd=box("tkhd",u32(7),zero(8),u32(1),zero(4),u32(duration),zero(16),...matrix,u32(width*65536),u32(height*65536));
  const mdhd=full("mdhd",...times,u16(0x55c4),zero(2));
  const hdlr=full("hdlr",zero(4),str("vide"),zero(12),str("Motion\0"));
  const dinf=box("dinf",full("dref",u32(1),box("url ",u32(1))));
  const entry=box("avc1",zero(6),u16(1),zero(16),u16(width),u16(height),u32(72*65536),u32(72*65536),
    zero(4),u16(1),zero(32),u16(24),u16(65535),box("avcC",config));
  const keys=samples.flatMap((s,i)=>s.key?[u32(i+1)]:[]);
  const table=box("stbl",full("stsd",u32(1),entry),
    full("stts",u32(samples.length),...samples.flatMap(s=>[u32(1),u32(s.duration)])),
    full("stss",u32(keys.length),...keys),
    full("stsc",u32(1),u32(1),u32(samples.length),u32(1)),
    full("stsz",u32(0),u32(samples.length),...samples.map(s=>u32(s.data.length))),
    full("stco",u32(1),u32(file.size+8)));
  const media=box("mdia",mdhd,hdlr,box("minf",box("vmhd",u32(1),zero(8)),dinf,table));
  const movie=box("moov",mvhd,box("trak",tkhd,media));
  return new Blob([file,box("mdat",...samples.map(s=>s.data)),movie],{type:"video/mp4"});
}

async function toolkitAvc72(p,progress){
  if(!globalThis.VideoEncoder || !globalThis.VideoFrame)return null;
  const [width,height]=Cs[p.format];
  const options={codec:"avc1.42E02A",avc:{format:"avc"},width,height,framerate:p.fps,bitrate:5500000,latencyMode:"quality"};
  const supported=await VideoEncoder.isConfigSupported(options).catch(()=>null);
  if(!supported?.supported)return null;
  const canvas=document.createElement("canvas"),samples=[];
  let config,failure;
  const encoder=new VideoEncoder({
    output(chunk,meta){
      config??=meta?.decoderConfig?.description;
      const data=new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      samples.push({key:chunk.type==="key",data,time:chunk.timestamp});
    },
    error(error){failure=error;}
  });
  const count=Math.ceil(p.duration*p.fps/1000);
  try{
    encoder.configure(supported.config);
    for(let i=0;i<count;i++){
      const timestamp=Math.round(i*1000000/p.fps);
      vp(canvas,p,timestamp/1000);
      const frame=new VideoFrame(canvas,{timestamp});
      try {encoder.encode(frame,{keyFrame:i%p.fps===0});} finally {frame.close();}
      if(i%12===11 || i===count-1){
        await encoder.flush();
        if(failure)throw failure;
        progress((i+1)/count);
        await Qnn();
      }
    }
    if(!config || samples.length!==count || !samples[0].key)throw new Error("Kein vollständiger H.264-Datenstrom. Verwende WebM.");
    for(const [i,sample] of samples.entries()){
      sample.duration=(samples[i+1]?.time??p.duration*1000)-sample.time;
      if(sample.duration<=0)throw new Error("Ungültige Bildreihenfolge. Verwende WebM.");
    }
    return toolkitMp4File72(width,height,samples,config);
  }finally{if(encoder.state!=="closed")encoder.close();}
}

// GIF89a with a per-frame palette. Reserve 40 entries for exact artwork
// colours and approximate the remaining pixels on a six-level RGB cube.
function toolkitGifFrame72(ctx,w,h,delay){
  const pixels=ctx.getImageData(0,0,w,h).data;
  const palette=new Uint8Array(768), exact=new Map();
  for(let i=0;i<216;i++)palette.set([Math.floor(i/36)*51,Math.floor(i/6)%6*51,i%6*51],i*3);
  const key=i=>pixels[i]*65536+pixels[i+1]*256+pixels[i+2];
  for(let i=0;i<pixels.length && exact.size<40;i+=4*43){
    const value=key(i);
    if(exact.has(value))continue;
    const index=216+exact.size;
    exact.set(value,index);
    palette.set(pixels.subarray(i,i+3),index*3);
  }
  const index=i=>exact.get(key(i))??(Math.round(pixels[i]/51)*36+Math.round(pixels[i+1]/51)*6+Math.round(pixels[i+2]/51));
  const out=[],dict=new Map();
  let bits=9,next=258,buffer=0,used=0;
  function code(value){
    buffer|=value<<used;
    used+=bits;
    while(used>=8){out.push(buffer&255);buffer>>>=8;used-=8;}
  }
  code(256);
  let prefix=index(0);
  for(let i=4;i<pixels.length;i+=4){
    const pixel=index(i),pair=prefix*256+pixel;
    const found=dict.get(pair);
    if(found!==undefined){prefix=found;continue;}
    code(prefix);
    if(next===1<<bits && bits<12)bits++;
    if(next<4096)dict.set(pair,next++);
    else {code(256);dict.clear();bits=9;next=258;}
    prefix=pixel;
  }
  code(prefix);
  if(next===1<<bits && bits<12)bits++;
  code(257);
  if(used)out.push(buffer&255);
  const data=Uint8Array.from(out);
  const blocks=new Uint8Array(data.length+Math.ceil(data.length/255)+1);
  let cursor=0;
  for(let i=0;i<data.length;i+=255){
    const part=data.subarray(i,i+255);
    blocks[cursor++]=part.length;
    blocks.set(part,cursor);
    cursor+=part.length;
  }
  return new Blob([Uint8Array.of(33,249,4,4,delay,delay>>8,0,0,44,0,0,0,0,w,w>>8,h,h>>8,135),
    palette,Uint8Array.of(8),blocks]);
}

async function toolkitSequence72(project,progress,lottie){
  const canvas=document.createElement("canvas");
  const ctx=canvas.getContext("2d",{willReadFrequently:!lottie});
  const count=Math.ceil(project.duration*Math.min(15,project.fps)/1000);
  const parts=[],images=new Map(),layers=[],assets=[];
  let size=0;
  for(let i=0;i<count;i++){
    vp(canvas,project,i*project.duration/count,{maxEdge:lottie?960:640});
    const {width:w,height:h}=canvas;
    if(lottie){
      const png=canvas.toDataURL("image/png");
      let id=images.get(png);
      if(!id){
        id="frame_"+assets.length;
        images.set(png,id);
        assets.push({id,w,h,u:"",p:png,e:1});
        size+=png.length;
      }
      const last=layers.at(-1);
      if(last?.refId===id)last.op=i+1;
      else layers.push({ty:2,ddd:0,ind:layers.length+1,nm:"Bild "+(i+1),refId:id,sr:1,ao:0,bm:0,ip:i,op:i+1,st:0,
        ks:{o:{a:0,k:100},r:{a:0,k:0},p:{a:0,k:[0,0,0]},a:{a:0,k:[0,0,0]},s:{a:0,k:[100,100,100]}}});
    }else{
      if(!i)parts.push("GIF89a",Uint8Array.of(w,w>>8,h,h>>8,112,0,0,33,255,11),"NETSCAPE2.0",Uint8Array.of(3,1,0,0,0));
      const tick=n=>Math.round(n*project.duration/count/10);
      const frame=toolkitGifFrame72(ctx,w,h,tick(i+1)-tick(i));
      parts.push(frame);size+=frame.size;
    }
    if(size>96*1024*1024)throw new Error("Die Bildfolge überschreitet 96 MiB. Kürze die Animation oder exportiere ein Video.");
    if(i%4===3 || i===count-1){progress((i+1)/count);await Qnn();}
  }
  if(!lottie)return new Blob([...parts,Uint8Array.of(59)],{type:"image/gif"});
  return new Blob([JSON.stringify({v:"5.12.2",fr:count*1000/project.duration,ip:0,op:count,
    w:canvas.width,h:canvas.height,nm:project.title,ddd:0,assets,layers,markers:[]})],{type:"application/json"});
}
