"""Write cell groups use validated, persisted cell attributes. Native rectangles keep spans."""
from pathlib import Path

def apply(header,bundle):
    source=Path(__file__).with_name('merge130.js').read_text(encoding='utf-8')
    edits={
        '...source.manualText===true && {manualText:true}, text:toolkitTableColor(source.text)':'''...groupAttributes130(source.group130),
    ...source.manualText===true && {manualText:true}, text:toolkitTableColor(source.text)''',
        '  return properties.join(";");\n}\n\nfunction toolkitPaintTableCell':'''  for (const side of format.group130?.inside ?? []) properties.push("border-"+side+":hidden");
  return properties.join(";");
}

function toolkitPaintTableCell''',
        '...toolkitResolveTableCell(style,"writer",row,hasHeader),...existing?.manualText':
            '...toolkitResolveTableCell(style,"writer",row,hasHeader),...groupAttributes130(existing?.group130),...existing?.manualText',
        'return {kulinnaCell, align, ...(keepWidth':
            'return {kulinnaCell:kulinnaCell?.group130?{...kulinnaCell,group130:undefined}:kulinnaCell, align, ...(keepWidth',
        'function inherit130(cell, keepWidth) {':source+'\nfunction inherit130(cell, keepWidth) {',
        "gear.title='Tabelle formatieren';":"gear.title='Tabelle formatieren · Strg + Klick wählt weitere Zellen';",
        '    const area=app;\n    const answer=await Kt("Tabelle formatieren",':
            '''    const area=app;
    const picked=area==='writer' ? selectedGroup130() : null;
    const answer=await Kt("Tabelle formatieren",''',
        '["theme","Tabellenvorlage"]\n    ])}],"Weiter");':
            '''["theme","Tabellenvorlage"],
      ...(area==='writer'?[["merge","Zellen verbinden · Strg + Klick"],["split","Verbund teilen"]]:[])
    ])}],"Weiter");''',
        "if(answer.setting==='colors')return tableColors130(area);":
            """if(answer.setting==='merge'||answer.setting==='split')return changeGroup130(picked,answer.setting);
    if(answer.setting==='colors')return tableColors130(area);"""
    }
    for old,new in edits.items():
        if bundle.count(old)!=1:
            raise ValueError(f'Write merge missing unique marker {old}')
        bundle=bundle.replace(old,new,1)
    return header,bundle
