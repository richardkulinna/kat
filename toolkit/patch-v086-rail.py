from pathlib import Path
import json

def apply(header,bundle):
    def edit(a,b):
        nonlocal bundle
        assert bundle.count(a)==1,(a[:50],bundle.count(a))
        bundle=bundle.replace(a,b)
    def read(name):return Path(__file__).with_name('toolkit-v086-rail.'+name).read_text()
    header=header.replace('</head>','<style>'+read('css')+'</style></head>')
    default=json.dumps(['writer','slides','data','design','motion','separator:default','pdf','text','references','separator:billing','invoice','folder86:boards,notes,flow:Weitere'])
    anchor='function installToolkitNavigation(apps, goTo, current) {'
    edit(anchor,read('js')+'\n'+anchor)
    original='["writer", "slides", "data", "separator:default", "pdf", "text", "references"]'
    edit('const defaultLayout = '+original,'const defaultLayout = '+default)
    edit('appLayout: Object.freeze('+original,'appLayout: Object.freeze('+default)
    edit('toolkitSyncedAppIds.has(item) ||','toolkitSyncedAppIds.has(item) || folder86(item) || ["boards","notes","flow"].includes(item) ||')
    edit('  const separatorNodes = new Map();','''  const extra86=["boards","notes","flow"];
  for(const id of extra86)names.set(id,id[0].toUpperCase()+id.slice(1));
  nav.label86=labelFor;
  nav.mark86=railMark86;
  nav.folder86=folder86;
  nav.extra86=extra86;
  const separatorNodes = new Map();''')
    edit('  function menuLayout(layout) {','''  function menuLayout(layout) {
    layout=layout.flatMap(members86).filter(id=>!extra86.includes(id));''')
    edit('const first = layout.findIndex(id => appIds.includes(id));','const first = layout.findIndex(id => !separatorPattern.test(id));')
    edit('return placeLeadingSeparators([...new Set(saved.layout.filter(id => typeof id === "string" && (appIds.includes(id) || separatorPattern.test(id))))]);','''const used=new Set();
      const items=saved.layout.filter(id=>{
        if(typeof id!=="string"||!(appIds.includes(id)||extra86.includes(id)||folder86(id)||separatorPattern.test(id)))return false;
        if(members86(id).some(app=>used.has(app)))return false;
        members86(id).forEach(app=>used.add(app));return true;
      });
      if(!saved.folders86&&!items.some(id=>folder86(id)||extra86.includes(id))&&items.length<31)items.push(defaultLayout.at(-1));
      return placeLeadingSeparators(items);''')
    edit('appBar:{...stored.appBar,layout}', 'appBar:{...stored.appBar,layout,folders86:true}')
    edit('if(layout)updated.appBar={layout};','if(layout)updated.appBar={layout,folders86:true};')
    edit('current.appBar = {layout: changes[name]}','current.appBar = {layout:changes[name],folders86:true}')
    edit('const ordered = [...new Set([...preferences, ...appIds])];','''const pinned=preferences.flatMap(members86).filter(id=>!extra86.includes(id));
    const ordered = [...new Set([...pinned,...appIds])];''')
    edit('button.hidden = !preferences.includes(id) &&','button.hidden = !pinned.includes(id) &&')
    edit('return names.get(id) ?? "Trenner";','return folder86(id)?.name ?? names.get(id) ?? "Trenner";')
    edit('} else button.append(Po("span", "", "toolkit-drawer-separator"));','''} else if(folder86(id)||extra86.includes(id))button.append(railMark86(members86(id)[0]));
    else button.append(Po("span", "", "toolkit-drawer-separator"));''')
    edit('settings.append(hint, barTitle, drawerTitle, preview, drawer, controls);','''const create86=Po("button","Ordner erstellen","folder-create86");
  create86.type="button";
  create86.onclick=()=>folderEditor86(pending,selected,labelFor,(next,id)=>{
    pending=placeLeadingSeparators(next);selected=id;renderSettings();focusEntry(id);
  });
  settings.append(hint, barTitle, drawerTitle, preview, drawer, controls,create86);''')
    edit('    remove.disabled = index < 0;','''    remove.disabled = index < 0;
    create86.textContent=folder86(selected)?"Ordner bearbeiten":"Ordner erstellen";''')
    edit('if (anchor === undefined && appIds.includes(entry)) {','if (anchor === undefined && appIds.includes(entry) && !pending.some(id=>folder86(id)||extra86.includes(id))) {')
    edit('const available = [...menuLayout(pending).filter(id => appIds.includes(id) && !pending.includes(id)), "new-separator"];','const available = [...appIds,...extra86].filter(id=>!pending.flatMap(members86).includes(id)).concat("new-separator");')
    edit('actions.append(tools);','tools.hidden=true; document.body.append(tools);')
    start=bundle.index('    for(const area of names){',bundle.index('function toolkitStartTour(replay)'))
    end=bundle.index('    footer.append(button("Auswahl überspringen"',start)
    bundle=bundle[:start]+'    tourRail86(grid,nav);\n'+bundle[end:]
    edit('const layout=nav.toolkitMenuLayout().slice(2).filter(id=>!names.includes(id)||checked.has(id));','const layout=[...grid.querySelectorAll("input:checked")].map(el=>el.value);')
    edit('queue=ordered.filter(id=>names.includes(id));','queue=ordered.flatMap(members86).filter(id=>names.includes(id));')
    edit('queue=nav.toolkitAppLayout().filter(id=>names.includes(id));','queue=nav.toolkitAppLayout().flatMap(members86).filter(id=>names.includes(id));')
    return header,bundle
