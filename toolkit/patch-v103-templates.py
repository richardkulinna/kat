"""Cross-format previews and persistent, per-object exceptions for project styles."""
from pathlib import Path


def apply(header, bundle):
    def edit(old, new, count=1):
        nonlocal bundle
        if bundle.count(old) != count:
            raise ValueError(f'0.103 template anchor {old!r} occurs {bundle.count(old)} times')
        bundle = bundle.replace(old, new)

    def asset(ext):
        return Path(__file__).with_name('project103.' + ext).read_text(encoding='utf-8')

    # Preserve flags through the normal import, save and undo serializers.
    lock = '...t.styleLock103===true&&{styleLock103:true},'
    for anchor, count in [('...Dz(t.sceneRoles),...typeof t?.generatedCaption', 2),
                          ('type:r,entrance:kb(t.entrance),', 1)]:
        edit(anchor, lock + anchor, count)
    edit('{types:Ibe,attributes:{suppressLineNumbers:', """{types:Ibe,attributes:{
      styleLock103:{default:false,parseHTML:t=>t.hasAttribute('data-style-lock103'),
      renderHTML:t=>t.styleLock103?{'data-style-lock103':''}:{}},suppressLineNumbers:""")
    edit('for(let s of t.layers){let l=s.sceneRoles||fje(s,o,n)',
         'for(let s of t.layers){if(s.styleLock103){a.push(s);continue}let l=s.sceneRoles||fje(s,o,n)')
    edit('for(let a of i.objects){if(!a.templateStyle)continue;',
         'for(let a of i.objects){if(a.styleLock103||!a.templateStyle)continue;')
    edit('...(Array.isArray(layer.mesh) && layer.mesh.length===4',
         '...(valid(layer.printFill103) && {printFill103:layer.printFill103}),\n    '
         '...(Array.isArray(layer.mesh) && layer.mesh.length===4')
    # B2 is the common Design output path for print, SVG, PNG and placed graphics.
    edit('HT(r,t);let i=yr("clipPath",{id:"design-page-boundary"})',
         'HT(r,projectPrint103(t));let i=yr("clipPath",{id:"design-page-boundary"})')

    edit('Bewegung für Motion und Present<select name="effect">', 'Bewegung<select name="effect" aria-label="Bewegung für Motion und Present">')
    edit('Nur angehakte Stellen im aktuellen Dokument ändern sich. Gesperrte Ebenen, eigene Textmarken und bestehende Animationen bleiben erhalten.',
         'Wähle die Stellen zum Ändern. Das Schloss schützt lokale Stile vor künftigen Vorlagen.')
    edit('function openProject95(app){', asset('js') + '\nfunction openProject95(app){')
    edit("app==='motion'?qt().background:null;", "app==='motion'?qt().background:app==='slides'?yt().background:'#ffffff';")
    edit("if(items.length)row(node.textContent,items,node.type.name==='heading');",
         """if(items.length||node.attrs.styleLock103){
          row(node.textContent,items,node.type.name==='heading');
          Object.assign(rows.at(-1),{node,pos});
        }""")
    edit("if(text||accent||moving)row(prefix+", "if(text||accent||moving||printable103(l)||l.styleLock103)row(prefix+")
    edit("label.append(r.check,r.name,r.info);list.append(label);",
         """label.append(r.check,r.name,r.info);
    addProjectChoice103(list,label,r,update,design,original.background);""")
    edit('  function ratio95(hex){\n    const lum=luminance95(hex);\n    return (Math.max(lum,bg95)+.05)/(Math.min(lum,bg95)+.05);\n  }',
         """  const compare103=projectCompare103({app,original,dialog,rows,surface,update,luminance95,bg95});
  function ratio95(hex,key){
    const lum=luminance95(hex);
    return Math.min(...compare103.tones[key].map(bg=>(Math.max(lum,bg)+.05)/(Math.min(lum,bg)+.05)));
  }""")
    edit('if(ratio95(field(k).value)>=4.5)', 'if(ratio95(field(k).value,k)>=4.5)')
    edit('field(k).value=candidates.find(v=>ratio95(v)>=4.5);',
         'field(k).value=candidates.find(v=>ratio95(v,k)>=4.5) || candidates.sort((a,b)=>ratio95(b,k)-ratio95(a,k))[0];')
    edit("update();say('Vorschaufarben angepasst. Deine gespeicherte Vorlage bleibt erhalten.');",
         "update();say(find('[data-contrast]').hidden?'Vorschaufarben angepasst.':'Der Hintergrund ist zu unruhig. Verschiebe den Text oder ändere das Bild.');")
    edit("const low=[['Titel',t.accent],['Text',t.ink]].filter(([,v])=>ratio95(v)<4.5);",
         """compare103.draw(t,ratio95);
    const low=[['Titel',t.accent,'accent'],['Text',t.ink,'ink']].filter(([,v,k])=>ratio95(v,k)<4.5);""")
    edit("r.check.disabled=!parts.length;", """r.check.disabled=r.locked||!parts.length;
      if(r.locked)r.info.textContent='Stil gesperrt';
      if(r.output)r.output.disabled=r.locked;""")
    edit('apply.disabled=!count;', """const local=rows.filter(changedProject103).length;
    if(local)find('footer span').textContent=count+' ausgewählt · '+local+' lokale Änderungen';
    apply.disabled=!count&&!local;""")
    edit("const t=read(),sample=find('strong');", "const t=read(),sample=find('[data-motion103]');")
    edit('changes=rows.filter(r=>r.check.checked&&!r.check.disabled);',
         'changes=rows.filter(r=>changedProject103(r)||(r.check.checked&&!r.check.disabled));')
    edit('const edit=(l,r)=>{\n      const {text,accent,moving}',
         """const edit=(l,r)=>{
      if(r.locked)l.styleLock103=true;else delete l.styleLock103;
      if(r.locked)return;
      if(r.output){
        if(r.output.checked)l.printFill103=r.fill.value;
        else delete l.printFill103;
      }
      if(!r.check.checked||r.check.disabled)return;
      const {text,accent,moving}""")
    edit('for(const r of changes){\n        const {color,font}=palette(r,t);',
         """for(const r of changes){
        if(r.locked!==r.wasLocked)tr.setNodeMarkup(r.pos,undefined,{...r.node.attrs,styleLock103:r.locked});
        if(!r.check.checked||r.check.disabled)continue;
        const {color,font}=palette(r,t);""")
    edit("dialog.onclose=()=>dialog.remove();\n  document.body.append(dialog);update();dialog.showModal();",
         "dialog.onclose=()=>{dialog.remove();if(writer&&De?.editor&&!De.editor.isDestroyed)De.editor.view.focus()};\n  document.body.append(dialog);preview();dialog.showModal();")
    return header.replace('</head>', '<style>'+asset('css')+'</style></head>', 1), bundle
