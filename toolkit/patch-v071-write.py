"""Write tools and recipient controls for the existing DOCX merge."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    def patch(s,anchor,value):
        if s.count(anchor)!=1:
            raise ValueError(f'Write 0.71: {anchor[:85]}')
        return s.replace(anchor,value)
    for section,mode,label,icon in [
        ('review','type','Typografie und Lesbarkeit','spell-check'),
        ('insert','blocks','Textbausteine','file-text'),
        ('references','study','Wissenschaftliches Arbeiten','book-open-text'),
    ]:
        anchor=f'id="writer-{section}" role="tabpanel" aria-labelledby="writer-menu-{section}" hidden>'
        header=patch(header,anchor,anchor+f'<button type="button" data-write71="{mode}" data-ui-icon="{icon}" aria-haspopup="dialog">{label}</button>')
    anchor='<button type="button" data-cmd="toc" data-ui-icon="list-tree">Inhaltsverzeichnis</button>'
    header=patch(header,anchor,anchor+'<button type="button" data-write71="index" data-ui-icon="list-tree" aria-haspopup="dialog">Verzeichnisse</button>')
    header=patch(header,'</head>','<style>'+(root/'toolkit-v071-write.css').read_text()+'</style></head>')
    anchor='function Wnt(t){let e=document.createElement("dialog");'
    bundle=patch(bundle,anchor,(root/'toolkit-v071-write.js').read_text()+'\n'+anchor)
    anchor='<pre data-merge-preview hidden></pre>'
    bundle=patch(bundle,anchor,anchor+'''
    <label>Ausgabe<select data-write71-merge><option value="all">Alle Briefe</option><option value="one">Nur angezeigter Brief</option><option value="filled">Nur vollständig ausgefüllte Briefe</option></select></label>
    <p data-write71-report></p>''')
    anchor='i=n.querySelector("select"),o=n.querySelector("[data-merge-preview]")'
    bundle=patch(bundle,anchor,anchor+',scope=n.querySelector("[data-write71-merge]"),report=n.querySelector("[data-write71-report]")')
    anchor='function p(){let{fields:m,doc:g,message:w}=f(),b=!!u;'
    bundle=patch(bundle,anchor,'''function selected(fields){
        const used=[...new Set(fields.map(item=>item.name))];
        const full=u.records.filter(row=>used.every(name=>row.get(name)?.trim()));
        const rows=scope.value==="filled"?full:scope.value==="one"?[u.records[Number(i.value)||0]]:u.records;
        report.textContent=rows.length+" zur Ausgabe · "+(u.records.length-full.length)+" mit leeren Serienfeldern in der Liste";
        return rows;
    }scope.onchange=p;'''+anchor+'report.textContent="";')
    anchor='l.disabled=!b||!!w||d,i.parentElement.hidden=o.hidden=!b'
    bundle=patch(bundle,anchor,'l.disabled=!b||!!w||d||!selected(m).length,i.parentElement.hidden=o.hidden=!b')
    anchor='let v=u.records;d=c.disabled=r.disabled=l.disabled=!0;'
    bundle=patch(bundle,anchor,'let v=selected(g);if(!v.length)return;scope.disabled=i.disabled=true;d=c.disabled=r.disabled=l.disabled=!0;')
    anchor='finally{d=c.disabled=r.disabled=l.disabled=!1;for(let k of s.children)'
    bundle=patch(bundle,anchor,'finally{scope.disabled=i.disabled=false;d=c.disabled=r.disabled=l.disabled=!1;for(let k of s.children)')
    bundle=patch(bundle,'case"citation":yg(De.settings.citationStyle).then','case"citation":write71Citation(De).then')
    return header,bundle
