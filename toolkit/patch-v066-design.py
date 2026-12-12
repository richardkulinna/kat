"""Shared preset defaults, heading controls and actual document preview styles."""
from pathlib import Path

ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Unexpected design anchor {old[:80]} ({bundle.count(old)})")
        bundle = bundle.replace(old, new)

    css = (ROOT / 'toolkit-v066-design.css').read_text(encoding='utf-8')
    js = (ROOT / 'toolkit-v066-design.js').read_text(encoding='utf-8')
    header = header.replace('</head>', '<style>\n' + css + '\n</style></head>')
    header = header.replace('<div class="standard-preview-desk">', '<div id="standard-live-sample" hidden></div><div class="standard-preview-desk">')
    header = header.replace('Vorlage für neues Profil <select', 'Design als Ausgangspunkt <select')
    header = header.replace('>Absatzformate</button>', '>Absätze und Überschriften</button>')
    for level in range(1, 7):
        start = header.index(f'data-writer-format-panel="{level}"')
        pos = header.index('<fieldset class="standards-format-flow">', start)
        controls = ''.join(f'<label>Zusätzlich {label} in pt <input type="number" min="0" max="72" step=".5" placeholder="0" name="writer-extra-{key}-{level}" aria-label="Zusatzabstand {side} Überschrift {level} in pt"></label>'
                           for key, label, side in (('before', 'davor', 'vor'), ('after', 'danach', 'nach')))
        header = header[:pos] + '<div class="standards-extra-gaps">' + controls + '</div>' + header[pos:]

    patch('function Xr(t){', js+'\nfunction Xr(t){')
    patch('N4=t=>Xr({basis:t,...oE[t]})', 'N4=toolkitDesignPreset')
    patch('...(Number(key) && {keepNext: row?.keepNext', '''...(Number(key) && {
        extraBefore: toolkitWriterHeadingSpacing(row?.extraBefore),
        extraAfter: toolkitWriterHeadingSpacing(row?.extraAfter),
        keepNext: row?.keepNext''')
    patch('...(Number(key) && {keepNext: fields[', '''...(Number(key) && {
      extraBefore: fields["writer-extra-before-" + key].value,
      extraAfter: fields["writer-extra-after-" + key].value,
      keepNext: fields[''')
    patch('fields["writer-keep-" + key].checked = row.keepNext;', '''fields["writer-extra-before-" + key].value = row.extraBefore ?? "";
    fields["writer-extra-after-" + key].value = row.extraAfter ?? "";
    fields["writer-keep-" + key].checked = row.keepNext;''')
    patch('rule?.before == null ? "initial" : rule.before + "pt"', 'toolkitDesignGap(rule?.before,rule?.extraBefore,rule?.extraBefore?"1em":"initial")')
    patch('after === null ? "initial" : after + "pt"', 'toolkitDesignGap(after,rule?.extraAfter,rule?.extraAfter?".3em":"initial")')
    patch('L2t(P?N4(P):ne(),I,!!P)', 'const preview=P?N4(P):ne();L2t(preview,I,!!P);toolkitDesignLiveSample(n,preview)')
    patch('U==="pairs"&&Q()}function Q()', 'U==="pairs"&&Q();B()}n.querySelector(".standards-format-list").addEventListener("click",B);function Q()')
    patch('return o||points===null?g*t.gap:points*96/72', 'return o?g*t.gap:(points===null?g*t.gap:points*96/72)+(t.writerFormats[key].extraAfter||0)*96/72')
    patch('let z=A+w*1.05+writerPreviewGap("1")', 'let z=A+w*1.05+writerPreviewGap("1")+(o?0:(t.writerFormats["2"].extraBefore||0)*96/72)')
    patch('preview(s=null){return yOe(i,a(s))}', 'preview(s=null){const settings=a(s);return yOe(toolkitDesignTemplateRows(i,settings),settings)}')
    patch('content:toolkitExpandWriterTemplate(t,i)', 'content:toolkitDesignTemplateRows(toolkitExpandWriterTemplate(t,i),a(s))')
    patch('return e?"<"+e+">"+n+"</"+e+">":n}function yOe', '''const format=toolkitTableCellFormat(t.attrs?.kulinnaCell);
    const style=format?' style="'+F4(toolkitTableCellCSS(format,true))+'"':"";
    return e?"<"+e+style+">"+n+"</"+e+">":n}function yOe''')
    patch('for(let i of t.content??[])r.append(fet(i,templateStyles));return r}', '''if(t.type==="tableCell"||t.type==="tableHeader")toolkitDesignPreviewCell(r,e);
    if(t.type==="heading"){
      const level=Math.min(6,Math.max(1,Number(e.level)||1));
      r.dataset.headingLevel=level;
      r.style.color="var(--writer-format-"+level+"-color,var(--"+(level===2?"subtitle":"heading")+"-color))";
      r.style.marginBlockStart="var(--writer-format-"+level+"-before,1em)";
      r.style.marginBlockEnd="var(--writer-format-"+level+"-after,.3em)";
    }
    if(t.type==="paragraph"&&["start","left","center","right","justify"].includes(e.textAlign))r.style.textAlign=e.textAlign;
    for(let i of t.content??[])r.append(fet(i,templateStyles));return r}''')
    patch('if (model) panel.append(fet(model));','if (model) panel.append(fet(model,true));')
    patch('else e.append(fet(i));break}case"invoice"', 'else e.append(fet(i,true));break}case"invoice"')
    patch('h.append(Oo("td",_a(r(d,f))||p?.alt||p?.text||""))', '''const value=r(d,f),format=n.formats?.get(tr(d,f));
      const cell=Oo("td",(V8(value,format,n.date1904)??_a(value))||p?.alt||p?.text||"");
      HF(cell,format);toolkitPaintTableCell(cell,toolkitDataTableCell(n,d,f));h.append(cell)''')
    patch('spacing.before = Math.round(before * 20);', 'spacing.before = Math.round((before+(ownStyle?.before==null?rule?.extraBefore??0:0)) * 20);')
    patch('spacing.after = Math.round(after * 20);', 'spacing.after = Math.round((after+(ownStyle?.after==null?rule?.extraAfter??0:0)) * 20);')
    patch('let V=[t[I].name,L.title,L.description].join(" ").toLocaleLowerCase("de");if(!M.every(ne=>V.includes(ne)))',
          'let V=toolkitDesignKeywords([t[I].name,L.title,L.description,toolkitDesignTemplateKeywords(I)].join(" "));if(!M.every(ne=>V.includes(toolkitDesignKeywords(ne))))')
    patch('Q.dataset.previewId=L.id,Q.setAttribute("aria-label",', 'Q.dataset.previewId=L.id,Q.setAttribute("aria-description",L.description||t[I].name),Q.setAttribute("aria-label",')
    patch('_.textContent=I==="references"?"Quellen importieren":"Original verwenden"', '_.textContent=I==="references"?"Quellen importieren":"Mit Vorlage starten"')
    return header,bundle
