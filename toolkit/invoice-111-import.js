      let current=null, pending=false;
      const linkLabel=Po("label"),connect=Po("input"),note=Po("span"),choices=Po("select");
      linkLabel.dataset.link111="";linkLabel.hidden=true;
      choices.hidden=true;choices.setAttribute("aria-label","Markierung aus Data");
      connect.type="checkbox";
      linkLabel.append(connect,note);
      field.before(choices,linkLabel);
      function sourceInfo(){
        linkLabel.hidden=!current||current.selection.text!==field.value;
        note.textContent=current?"Mit "+current.selection.title+" verknüpfen. Die Tabelle wird lokal als Quelle gespeichert.":"";
        inspect();
      }
      const offers=[];
      function use(i){
        current=offers[i];
        field.value=current.selection.text;
        choices.value=String(i);
        connect.checked=true;
        sourceInfo();
      }
      function offer({selection,token}){
        if(!d.open||pending||!selection||!xE(selection.id)||!selection.text||offers.some(o=>o.selection.id===selection.id))return;
        offers.push({selection,token});
        choices.add(new Option(selection.title,String(offers.length-1)));
        choices.hidden=offers.length<2;
        if(!field.value)use(offers.length-1);
        else if(!current){choices.hidden=false;choices.selectedIndex=-1}
      }
      choices.onchange=()=>use(Number(choices.value));
      field.oninput=sourceInfo;
      connect.onchange=inspect;
      function attached(){return connect.checked&&!linkLabel.hidden?current:null}
      function linkedRows(lines,skip){
        const source=attached()?.selection,offsets=invoiceColumns111(source);
        const duplicates=new Set(),values=new Set();
        const identity=link=>link.id+"/"+link.range.split(":")[0].toUpperCase();
        const key=row=>JSON.stringify([row.description.toLowerCase(),toolkitInvoiceUnits(row.quantity),row.unit.toLowerCase(),toolkitInvoiceUnits(row.price),toolkitInvoiceRate(row.rate)]);
        for(const row of form.items){
          const link=invoiceLink111(row);
          if(link)duplicates.add(identity(link));
          values.add(key(row));
        }
        return lines.map((cells,i)=>{
          const y=source&&source.top+offsets[i+Number(skip)];
          const link=source?{id:source.id,title:source.title,range:fc({...source,top:y,bottom:y})}:null;
          const row=invoiceRow111(cells,i,link);
          if(link?duplicates.has(identity(link)):values.has(key(row)))
            throw Error("Zeile "+(i+1)+" ist bereits enthalten. Prüfe die vorhandene Position oder wähle nur neue Zeilen.");
          values.add(key(row));
          return row;
        });
      }
      cancel.onclick=()=>d.close();
      accept.onclick=async()=>{
        if(pending)return;
        pending=true;
        accept.disabled=field.disabled=choices.disabled=connect.disabled=true;
        try{
          const {rows,replace}=parse();
          const source=attached();
          if(source)await invoiceConnect111(source.selection,source.token);
          await editable111(entry,form);
          if(!d.open)return;
          form.items.splice(replace?0:form.items.length,replace?1:0,...rows);
          renderLines();change();d.close();
          items.children[form.items.length-rows.length]?.querySelector("input").focus();
        }catch(error){status.textContent=error.message}
        finally{pending=false;accept.disabled=field.disabled=choices.disabled=connect.disabled=false}
      };
      document.body.append(d);d.showModal();field.focus();
      const stop=invoiceRequest111("query",null,offer);
      d.addEventListener("close",()=>{stop();d.remove()},{once:true});
      offer({selection:invoiceSelection111()});
      inspect();
