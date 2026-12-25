"""Repair offline references only in a staged package or freshly imported project."""
from pathlib import Path

root = Path(__file__).parent
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(f"{bundle.count(key)} matches: {key[:80]}")
        bundle=bundle.replace(key,replacement)

    anchor='  async function review97(archive,importing,missing=[],sources=[]){'
    edit(anchor,(root/'project106.js').read_text()+anchor)
    a=bundle.index('    const warnings=new Set(missing);',bundle.index(anchor))
    b=bundle.index('    const d=Po("dialog");d.id="pack97";',a)
    edit(bundle[a:b],r'''    const warnings=new Set(),issues106=new Map();
    function issue(path){
      const key=pathKey97(path);
      if(!issues106.has(key)){
        if(issues106.size>=4096){warnings.add("Mehr als 4.096 fehlende Ziele. Bitte die übrigen Verweise manuell prüfen.");return}
        issues106.set(key,{path,count:0});
      }
      return issues106.get(key);
    }
    for(const m of missing){
      if(typeof m==="string")warnings.add(m);
      else if(!available.has(pathKey97(m)))issue(m);
    }
    entries.forEach((entry,index)=>{
      entry.index106=index;
      if(entry.link){
        const row=issue([entry.name]);
        if(row)row.link=entry;
      }
    });
    const check=entries.filter(e=>e.file&&/[.](?:md|markdown|html?|css|svg)$/i.test(e.name));
    if(!await scan106(check,async(entry,progress)=>{
      try{
        await walkLinks106(entry,(path,bad,ref,medium)=>{
          if(bad){
            if(/^https?:/i.test(ref)){
              if(medium)warnings.add(entry.name+" · Externes Medium ist offline nicht verfügbar.");
            }else warnings.add(entry.name+" · Externer Verweis. Bitte das Ziel manuell prüfen.");
            return;
          }
          if(!path.length||available.has(pathKey97(path)))return;
          const row=issue(path);
          if(!row)return;
          if(!row.count)row.first=[...entry.path,entry.name].join(" / ");
          row.count++;
          (entry.refs106??=new Set()).add(row);
        },progress);
      }catch(error){
        if(!(error instanceof TypeError))throw error;
        for(const row of entry.refs106||[])row.invalid=true;
        entry.refs106=null;
        warnings.add(entry.name+" · Kein gültiges UTF-8. Die Datei bleibt unverändert.");
      }
    },"Verweise im Projekt prüfen"))return null;
''')
    edit('    if(warnings.size){\n      const issues=Po("ul");','''    const repair=issues106.size?repairs106(d,issues106,entries,archive,importing):null;
    if(warnings.size){
      const issues=Po("ul");''')
    edit('    ok.dataset.confirm="";footer.append(cancel,ok);d.append(footer);','''    const open106=Po("input");
    open106.type="checkbox";
    if(!importing&&repair){
      const label=Po("label","Neue Kopie zusätzlich in Documents öffnen","save106");
      label.prepend(open106);d.append(label);
    }
    ok.dataset.confirm="";footer.append(cancel,ok);d.append(footer);''')
    edit('share:share.checked,names:entries.map','share:share.checked,open106:open106.checked,names:entries.map')
    edit('    });\n  }\n  async function exportPackage(project){','''    }).then(choice=>repair?repair(choice):choice);
  }
  async function exportPackage(project){''')
    edit('missing.push(filename+" · Extern gespeichert. Lege bei Bedarf eine Projektkopie ab.");continue;', '''missing.push([...path.slice(path.findIndex(f=>f.id===project.id)+1).map(f=>f.name),filename]);continue;''')
    edit('missing.push(filename+" · Keine gespeicherte Kopie vorhanden.");continue', '''missing.push([...path.slice(path.findIndex(f=>f.id===project.id)+1).map(f=>f.name),filename]);continue''')
    edit('    const reviewExport=async archive=>{','''    let open106=false;
    const reviewExport=async archive=>{''')
    edit('      if(choice.share&&sources.length){','''      open106=choice.open106;
      if(choice.share&&sources.length){''')
    edit('    Jf(file,file.name);report("Projektpaket zum Speichern übergeben.");','''    Jf(file,file.name);report("Projektpaket zum Speichern übergeben.");
    if(open106)await importPackage(file);''')
    return header.replace('</head>','<style id="project106">'+(root/'project106.css').read_text()+'</style></head>'),bundle
