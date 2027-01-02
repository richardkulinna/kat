"""Write title style and individual directory inclusion, preserving TOC target indices."""
import re
import json

def apply(header,bundle):
    def patch(a,b):
        nonlocal bundle
        assert bundle.count(a)==1, (a,bundle.count(a))
        bundle=bundle.replace(a,b)
    def insert(k,v):
        nonlocal header
        assert header.count(k)==1,k
        header=header.replace(k,k+v)
    key='<select id="writer-block" aria-label="Absatzformat" hidden><option value="p">Standard</option>'
    insert(key,'<option value="title">Titel</option>')
    key=re.search(r'<button [^>]+data-writer-format-choice="p"[^>]+>Standard</button>',header)[0]
    insert(key,key.replace('"p"','"title"').replace('true','false').replace('pilcrow','type').replace('Standard','Titel'))
    key=re.search(r'<div class="standards-writer-format" data-writer-format-panel="p">.*?</div>\s*</div>',header,re.S)[0]
    insert(key,key.replace('panel="p">','panel="title" hidden>').replace('-p"','-title"').replace('Standard','Titel'))
    css=''' :is(.writer-document, .writer-print-content) h1[data-title131]:not([data-toolkit-writer-format-preview]) {
      font-size:calc(var(--title-size,2em) * 1.2);
      color:var(--writer-format-title-color,var(--writer-format-1-color,var(--heading-color,currentColor)));
      margin-block-start:var(--writer-format-title-before,0pt);
      margin-block-end:var(--writer-format-title-after,12pt);
      break-after:avoid-page;
      break-before:auto;
    }'''
    header=header.replace('</head>','<style>'+css+'</style></head>')
    key='n.textContent+=o5(t.settings.paragraphStyles,"article")+'
    patch(key,key+json.dumps(css)+'+')
    patch('const toolkitWriterFormatKeys = ["p",','const toolkitWriterFormatKeys = ["p", "title",')
    patch('const row = saved?.[key];','const row = saved?.[key] ?? (key==="title"?{before:0,after:12,colorId:saved?.[1]?.colorId}:undefined);')
    patch('for(let level=1;level<=6;level++) {\n    const row=preset.writerFormats[level];','Object.assign(preset.writerFormats.title,{before:0,after:after*1.5,colorId:brand?"color-1":""});\n  for(let level=1;level<=6;level++) {\n    const row=preset.writerFormats[level];')
    patch('const heading=!formats.hidden&&Number(key);','const heading=!formats.hidden&&(Number(key)||key==="title");')
    patch('title.textContent="Überschrift "+key;', 'title.textContent=key==="title"?"Titel":"Überschrift "+key;')
    patch('key==="1"?profile.headingFont','key==="title"||key==="1"?profile.headingFont')
    patch('key==="1"?profile.headingScale','key==="title"?1.2*profile.headingScale:key==="1"?profile.headingScale')
    patch('key==="1"?"800":"400"', 'key==="title"||key==="1"?"800":"400"')
    patch('},{types:Ibe,attributes:{','''},{types:["heading"],attributes:{title131:{
      default:null,keepOnSplit:false,
      parseHTML:t=>t.hasAttribute("data-title131")?(t.dataset.title131==="include"?"include":"omit"):null,
      renderHTML:t=>t.title131?{"data-title131":t.title131}:{}
    }}},{types:Ibe,attributes:{''')
    patch('const sample = Po(tag, label);','const sample = Po(value==="title"?"h1":tag, label);if(value==="title")sample.dataset.title131="omit";')
    patch('ft("writer-block").value=t.isActive("heading")?', 'ft("writer-block").value=t.getAttributes("heading").title131?"title":t.isActive("heading")?')
    key='o.unsetBlockquote().setHeading({level:Number(i.value)}).run()'
    patch(key,'''i.value==="title"?o.unsetBlockquote().setHeading({level:1}).updateAttributes("heading",{title131:De.editor.getAttributes("heading").title131||"omit"}).run():o.unsetBlockquote().setHeading({level:Number(i.value)}).updateAttributes("heading",{title131:null}).run()''')
    patch('select.dispatchEvent(new Event("change", {bubbles: true}));\n      });\n      return item;\n    });\n    menu.replaceChildren(...items);\n    menu.style.removeProperty("max-block-size");','''select.dispatchEvent(new Event("change", {bubbles: true}));
      });
      return item;
    });
    const titleMode=current.editor.getAttributes("heading").title131;
    if(titleMode){
      const toggle=Po("button",titleMode==="include"?"Aus Inhaltsverzeichnis entfernen":"Ins Inhaltsverzeichnis aufnehmen");
      toggle.type="button";toggle.tabIndex=-1;toggle.dataset.toolkitNoIcon="";
      toggle.setAttribute("role","menuitem");
      toggle.addEventListener("pointerenter",()=>{if(session) toolkitWriterFormatPreview(session,"")});
      toggle.addEventListener("click",()=>{
        toolkitCloseWriterFormats();
        if(current===De&&current.editor.state.doc===doc)
          current.editor.chain().focus().updateAttributes("heading",{title131:titleMode==="include"?"omit":"include"}).run();
      });
      items.push(toggle);
    }
    menu.replaceChildren(...items);
    menu.style.removeProperty("max-block-size");''')
    patch('text:n.textContent,level:n.attrs.level,pos:r+1','text:n.textContent,level:n.attrs.level,pos:r+1,title131:n.attrs.title131')
    patch('settings.levels.includes(heading.level) ?', 'heading.title131!=="omit" && settings.levels.includes(heading.level) ?')
    patch('text:s.textContent,level:Number(s.tagName.slice(1))','text:s.textContent,level:Number(s.tagName.slice(1)),title131:s.dataset.title131')
    patch('const heading = {text, level:node.attrs?.level ?? 1, target:raster','if(node.attrs?.title131==="omit") customized=true;\n          const heading = {text,title131:node.attrs?.title131, level:node.attrs?.level ?? 1, target:raster')
    patch('if (toolkitWriterTocIsDefault(attrs)) {','if (toolkitWriterTocIsDefault(attrs) && !targets.headings.some(row=>row.title131==="omit")) {')
    patch('const items = headings.map(({level}, index) =>','const items = headings.map(({level,title131}, index) => title131==="omit"?"":')
    return header,bundle
