from pathlib import Path
def apply(header,bundle):
    key="let contextCells130"
    assert bundle.count(key)==1
    bundle=bundle.replace(key,Path(__file__).with_name("move131.js").read_text()+"\n"+key)
    key='{label:"Zellgröße",icon:"settings",action:()=>dimensions86("writer")},'
    assert bundle.count(key)==1
    bundle=bundle.replace(key,key+'\n    {label:"Seitenformatierung folgen",icon:"table",action:()=>resetTable131(picked)},')
    key="const w=Number(settings.width)||null,h=Number(settings.height)||null;"
    assert bundle.count(key)==1
    bundle=bundle.replace(key,key.replace("const ","let ")+"\n  if(writer)[w,h]=snapTableSize131(editor,doc,start,map,row,column,w,h,width,height);")
    bundle=bundle.replace("function resetTable131(picked){",Path(__file__).with_name("clipboard131.js").read_text()+"\nfunction resetTable131(picked){")
    return header,bundle
