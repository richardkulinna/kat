    const byId101=new Map();
    for(const cite of citations91){
      if(!byId101.has(cite.id))byId101.set(cite.id,[]);
      byId101.get(cite.id).push(cite.pos);
    }
    const rows101=records.map(record=>{
      const c=record.csl, positions=byId101.get(record.id)||[];
      const missing=[!c.title&&"Titel",!Hm(c)&&!c.editor?.length&&"Autor oder Organisation",
        !Bl(c)&&"Jahr",!doi(record)&&!c.URL&&!c.ISBN&&"DOI, URL oder ISBN"].filter(Boolean);
      return {id:record.id,title:hi(record),sub:[Hm(c),Bl(c)].filter(Boolean).join(" · "),
        missing,positions,needle:fold([hi(record),Hm(c),Bl(c),doi(record),c.ISBN,c.URL].join(" "))};
    });
    for(const [id,positions] of byId101)if(!_n(id)){
      const fallback=editor91.state.doc.nodeAt(positions[0])?.attrs.fallback;
      rows101.push({id,title:fallback?.title||"Quelle ohne Verknüpfung",sub:"",
        missing:["In der Bibliothek nicht vorhanden"],positions,needle:fold(fallback?.title||"")});
    }
    rows101.sort((a,b)=>(a.positions[0]??Infinity)-(b.positions[0]??Infinity)||
      b.missing.length-a.missing.length||a.title.localeCompare(b.title,"de"));
    if(rows101.length){
      const section=document.createElement("section");
      section.id="sources101";
      summary91.after(section);
      const individual=picker.closest("section");
      const heading=add(section,"h3","Quellen und Textstellen");
      heading.id="sources-heading101";
      section.setAttribute("aria-labelledby",heading.id);
      const controls=add(section,"div","");
      controls.className="sources-tools101";
      const search=add(controls,"input","");
      search.type="search";
      search.placeholder="Titel, Autor, Jahr oder DOI";
      search.setAttribute("aria-label","Quellen durchsuchen");
      const filter=add(controls,"select","");
      filter.setAttribute("aria-label","Quellen filtern");
      const inText=rows101.filter(r=>r.positions.length).length;
      const incomplete=rows101.filter(r=>r.missing.length).length;
      filter.add(new Option("Alle ("+rows101.length+")","all"));
      filter.add(new Option("Zitiert ("+inText+")","cited"));
      filter.add(new Option("Mit Lücken ("+incomplete+")","missing"));
      filter.value=inText&&document.body.dataset.activeWorkspace==="writer"?"cited":"all";
      const state=add(section,"small","");
      state.setAttribute("role","status");
      const list=add(section,"ul","");
      const more=button(section,"Mehr anzeigen",()=>{limit+=8;draw()});
      more.className="sources-more101";
      let limit=5;
      function draw(){
        const phrase=fold(search.value);
        const matches=rows101.filter(row=>row.needle.includes(phrase)&&
          (filter.value==="all"||(filter.value==="cited"?row.positions.length:row.missing.length)));
        state.textContent=matches.length?
          (Math.min(matches.length,limit)+" von "+matches.length+" · Fehlende Angaben je nach Quellenart prüfen."):
          "Keine passenden Quellen. Ändere die Suche oder den Filter.";
        list.replaceChildren();
        for(const row of matches.slice(0,limit)){
          const item=add(list,"li","");
          const info=add(item,"div","");
          if(_n(row.id)){
            const inspectButton=button(info,row.title,()=>{
              picker.value=row.id;inspect();picker.focus({preventScroll:true});
              individual.scrollIntoView({block:"start"});
            });
            inspectButton.title="Angaben zu „"+row.title+"“ prüfen";
          }else add(info,"strong",row.title);
          if(row.sub)add(info,"small",row.sub);
          if(row.missing.length)add(info,"span","Fehlt · "+row.missing.join(", "));
          if(row.positions.length){
            const jumps=add(item,"div","");
            jumps.className="citations101";
            const show=()=>{
              jumps.replaceChildren();
              row.positions.forEach((pos,i)=>{
                const node=editor91.state.doc.nodeAt(pos);
                const locator=node?.attrs?.locator;
                const jump=button(jumps,"Zitat "+(i+1)+(locator?" · S. "+locator:""),()=>jump91(pos));
                jump.setAttribute("aria-label",jump.textContent+" in „"+row.title+"“ aufrufen");
              });
            };
            if(row.positions.length<=4)show();
            else button(jumps,row.positions.length+" Zitate anzeigen",()=>{show();jumps.firstChild.focus()});
          }
        }
        more.hidden=limit>=matches.length;
      }
      filter.onchange=search.oninput=()=>{limit=5;draw()};
      draw();
      if(source91&&_n(source91))individual.after(section);
    }
