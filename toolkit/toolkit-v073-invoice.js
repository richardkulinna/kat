  // Plan, review and export locally. Only the existing invoice editor issues invoices.
  const financeKey73="invoice-workbench-v1"+toolkitIsolationChannel();
  const blank73=()=>({offers:[],time:[],rules:[],reminders:[],version:0});
  const money73=toolkitInvoiceMoney;
  const date73=toolkitInvoiceDate;
  const remaining73=r=>r.issue&&!r.supersededBy?Math.max(0,r.issue.gross-paid(r)):0;
  const number73=value=>(value/100).toFixed(2).replace(".",",");
  function next73(rule){
    const d=new Date(rule.next+"T00:00:00Z");
    d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+rule.months);
    const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
    d.setUTCDate(Math.min(last,rule.day));
    return d.toISOString().slice(0,10);
  }
  function epc73(r){
    const iban=r.form.iban.replace(/\s/g,"").toUpperCase();
    const amount=remaining73(r);
    const bank=r.form.links?.bank;
    const holder=(bank?.iban?.replace(/\s/g,"").toUpperCase()===iban&&bank.holder?.trim())||r.form.issuerName.trim();
    const purpose="Rechnung "+r.issue.number;
    if(!toolkitInvoiceValidIban(iban)||iban.length>34)throw Error("Prüfe die IBAN der ausgestellten Rechnung.");
    if(!holder||holder.length>70||purpose.length>140||/[\x00-\x1f]/.test(holder+purpose))throw Error("Kontoinhaber oder Verwendungszweck unzulässig.");
    if(!Number.isSafeInteger(amount)||amount<1||amount>99999999999)throw Error("Der offene Betrag ist außerhalb des SEPA-Bereichs.");
    const text=["BCD","002","1","SCT","",holder,iban,"EUR"+(amount/100).toFixed(2),"","",purpose].join("\n");
    if(new TextEncoder().encode(text).length>331)throw Error("SEPA-Daten zu lang.");
    return text;
  }
  function csv73(records,from,to){
    const rows=[["Datum","Nummer","Kunde","USt %","Netto EUR","USt EUR","Brutto EUR","Status","Ersetzt"]];
    for(const r of records){
      if(!r.issue||r.issue.date<from||r.issue.date>to)continue;
      const total=toolkitInvoiceTotals(r.form);
      if(total.gross!==r.issue.gross)throw Error("Beträge prüfen für "+r.issue.number);
      for(const g of total.groups)rows.push([r.issue.date,r.issue.number,r.form.recipientName,String(g.rate).replace(".",","),
        number73(g.net),number73(g.tax),number73(g.net+g.tax),statusLabel(r,false),r.issue.corrects||""]);
    }
    if(rows.length===1)throw Error("Keine ausgestellten Rechnungen im Zeitraum.");
    const quote=s=>'"'+String(s).replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"';
    return "\ufeff"+rows.map(row=>row.map(quote).join(";")).join("\r\n")+"\r\n";
  }
  async function finance73(){
    if(document.getElementById("invoice73"))return;
    const dialog=document.createElement("dialog");
    dialog.id="invoice73";dialog.setAttribute("aria-label","Aufträge und Finanzen");
    dialog.innerHTML='<header><strong>Aufträge und Finanzen</strong><button>Schließen</button></header><nav></nav><section></section><footer role="status">Laden …</footer>';
    const nav=dialog.querySelector("nav"),body=dialog.querySelector("section"),status=dialog.querySelector("footer");
    const abort=new AbortController();
    const say=text=>status.textContent=text;
    const fail=e=>say(e.message||"Nicht verfügbar.");
    const finish=()=>dialog.close();
    dialog.querySelector("button").onclick=finish;
    dialog.onclose=()=>{abort.abort();dialog.remove();};
    document.body.append(dialog);dialog.showModal();
    let data,mode="Übersicht",pending=false,lastSource=active;
    const add=(parent,tag,text="",cls="")=>{
      const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el;
    };
    const paragraph=t=>add(body,"p",t);
    const title=t=>add(body,"h3",t);
    const row=(text,parent=body)=>{const box=add(parent,"div","","i73-row");add(box,"span",text);return box;};
    function button(parent,text,fn){
      const b=add(parent,"button",text);b.type="button";
      b.onclick=async()=>{
        if(pending)return;
        pending=true;b.disabled=true;say("");
        try{await fn();}catch(e){fail(e);}finally{pending=false;b.disabled=false;}
      };
      return b;
    }
    function field(parent,label,type,value=""){
      const wrap=add(parent,"label",label),el=add(wrap,type==="select"||type==="textarea"?type:"input");
      if(el.tagName==="INPUT")el.type=type;
      el.value=value;return el;
    }
    const select=(parent,label,list)=>{
      const el=field(parent,label,"select");
      for(const [id,text] of list)el.add(new Option(text,id));
      el.disabled=!list.length;return el;
    };
    const list=()=>[...new Set([...tabs.keys(),...register.records.map(r=>r.id)])].map(id=>{
      const saved=recordFor(id);
      return saved?.issue?saved:tabs.get(id)||saved;
    }).filter(Boolean);
    const invoices=()=>register.records.filter(r=>r.issue);
    const source=(onlyIssued=false)=>{
      const options=onlyIssued?invoices().filter(r=>remaining73(r)>0):list();
      const el=select(body,onlyIssued?"Offene Rechnung":"Vorlage",options.map(r=>[r.id,
        (r.issue?.number||"Entwurf")+" · "+(r.form.recipientName||"Ohne Kunde")+" · "+(onlyIssued?money73(remaining73(r)):displayAmount(r))]));
      if(options.some(r=>r.id===lastSource))el.value=lastSource;
      el.onchange=()=>{lastSource=el.value;};
      if(!options.length)paragraph(onlyIssued?"Keine offenen Rechnungen.":"Erstelle zuerst einen Rechnungsentwurf mit Kunde und Positionen.");
      return ()=>{
        const r=options.find(r=>r.id===el.value);
        if(!r)throw Error("Wähle zuerst eine Vorlage.");
        return r;
      };
    };
    const formFrom=record=>{
      const form=structuredClone(record.form);
      if(!form.recipientName.trim())throw Error("Ergänze zunächst den Kunden im Entwurf.");
      toolkitInvoiceTotals(form);
      form.correctsId="";
      return form;
    };
    async function change(operation){
      let next;
      await write((state,store,saved)=>{
        const local=saved||blank73();
        if(local.version!==data.version)throw Error("Die Daten wurden in einem anderen Fenster geändert. Öffne die Ansicht erneut.");
        operation(local,state);
        local.version++;store.put(local,financeKey73);next=local;
        return state;
      },financeKey73);
      data=next;notify();
    }
    async function draft(make){
      const id=$e();
      await change((local,state)=>{
        const form=structuredClone(make(local,id));form.correctsId="";
        form.due=toolkitInvoiceDueAfter(14);
        validateDraftFile(form);
        state.records.push({id,form,version:1,modified:Date.now()});
      });
      finish();openDocument(id);report("Neuer Entwurf. Prüfe Leistung, Steuer und Zahlungsziel vor dem Ausstellen.");
    }
    function overview(){
      title("Liquidität und offene Posten");
      const amounts=invoices().filter(r=>!r.supersededBy);
      const sum=fn=>amounts.reduce((s,r)=>s+fn(r),0);
      const expired=r=>r.form.due<date73();
      const within=toolkitInvoiceDueAfter(30);
      const stats=add(body,"div","","i73-stats");
      for(const [name,value] of [["Eingegangen",sum(paid)],["Noch offen",sum(remaining73)],["Überfällig",sum(r=>expired(r)?remaining73(r):0)],
        ["In 30 Tagen fällig",sum(r=>!expired(r)&&r.form.due<=within?remaining73(r):0)]]){
        add(add(stats,"div",name),"strong",money73(value));
      }
      paragraph("Ausgestellte, nicht ersetzte Rechnungen und erfasste Zahlungen. Kein Kontostand. Zahlungseingänge sind nicht garantiert.");
      const initial=field(body,"Verfügbares Guthaben (€)","text","0,00");
      const costs=field(body,"Geplante Ausgaben in 30 Tagen (€)","text","0,00");
      const forecast=paragraph("");
      initial.oninput=costs.oninput=()=>{
        const result=toolkitInvoiceUnits(initial.value)-toolkitInvoiceUnits(costs.value)+sum(r=>!expired(r)&&r.form.due<=within?remaining73(r):0);
        forecast.textContent=Number.isFinite(result)?"Planwert in 30 Tagen bei pünktlicher Zahlung · "+money73(result):"Bitte positive Eurobeträge eingeben.";
      };initial.oninput();
      for(const r of amounts.filter(remaining73).sort((a,b)=>a.form.due.localeCompare(b.form.due))){
        const line=row([r.issue.number,r.form.recipientName,toolkitFormatDate(r.form.due),money73(remaining73(r))].join(" · "));
        button(line,"Öffnen",()=>{finish();openDocument(r.id);});
      }
    }
    function offers(){
      title("Angebot aus einer Vorlage");
      const read=source();
      const until=field(body,"Gültig bis","date",toolkitInvoiceDueAfter(30));
      button(body,"Angebot anlegen",async()=>{
        const form=formFrom(read());
        if(!toolkitIsInvoiceDate(until.value)||until.value<date73())throw Error("Wähle ein gültiges Datum.");
        await change(book=>book.offers.push({id:$e(),number:"A-"+String(book.offers.length+1).padStart(5,"0"),form,date:date73(),until:until.value}));
        render();
      });
      for(const offer of [...data.offers].reverse()){
        const {number,form}=offer,total=toolkitInvoiceTotals(form);
        const line=row(number+" · "+form.recipientName+" · "+money73(total.gross)+" · bis "+toolkitFormatDate(offer.until));
        button(line,"Angebots-PDF",async()=>{
          if(!form.issuerName.trim()||!form.issuerAddress.trim()||!form.recipientAddress.trim())throw Error("Ergänze Aussteller und Anschriften in der Vorlage und erstelle das Angebot neu.");
          const pdf=await toolkitInvoicePdf("Angebot "+number,[
            ["Aussteller",form.issuerName,form.issuerAddress],["Auftraggeber",form.recipientName,form.recipientAddress],
            ["Gültigkeit","Erstellt am "+toolkitFormatDate(offer.date),"Gültig bis "+toolkitFormatDate(offer.until)],
            ["Leistungen",...total.lines.map(l=>l.description+" · "+l.quantity+" "+l.unit+" × "+l.price+" € · "+money73(l.net)+" netto")],
            ["Gesamt",money73(total.net)+" netto",...total.groups.map(g=>money73(g.tax)+" Umsatzsteuer ("+g.rate+" %)"),money73(total.gross)+" brutto",
            ...(form.smallBusiness?[toolkitInvoiceSmallBusinessNotice(form)]:[])],
          ]);
          Jf(pdf,number+".pdf");
        });
        if(offer.draftId){
          if(recordFor(offer.draftId))button(line,"Rechnung öffnen",()=>{finish();openDocument(offer.draftId);});
          else add(line,"span","Bereits übernommen");
        }else button(line,"Als Rechnungsentwurf",()=>draft((book,id)=>{
          const item=book.offers.find(o=>o.id===offer.id);item.draftId=id;
          return item.form;
        }));
      }
    }
    function timing(){
      title("Zeit erfassen");
      const customer=field(body,"Kunde","text",tabs.get(active)?.form.recipientName||"");
      const task=field(body,"Leistung","text",data.running?.task||"");
      const minutes=field(body,"Minuten","number","60");
      const price=field(body,"Stundensatz netto (€)","text","85,00");
      customer.maxLength=130;task.maxLength=240;
      if(data.running){
        customer.value=data.running.customer;price.value=data.running.price;
        paragraph("Timer läuft seit "+new Date(data.running.start).toLocaleString("de-DE"));
        minutes.disabled=true;
      }
      const details=()=>{
        if(!customer.value.trim()||!task.value.trim()||!(toolkitInvoiceUnits(price.value)>0))throw Error("Kunde, Leistung und Stundensatz ergänzen.");
        return {task:task.value.trim(),customer:customer.value.trim(),price:price.value};
      };
      if(!data.running)button(body,"Timer starten",async()=>{
        const values=details();await change(book=>book.running={...values,start:Date.now()});render();
      });
      button(body,data.running?"Timer stoppen und speichern":"Zeit speichern",async()=>{
        const values=details(),min=data.running?Math.max(1,Math.ceil((Date.now()-data.running.start)/60000)):Number(minutes.value);
        if(!Number.isSafeInteger(min)||min<1||min>60000)throw Error("Bitte 1 bis 60.000 Minuten eingeben.");
        const cents=Math.round(toolkitInvoiceUnits(values.price)*min/60);
        if(!Number.isFinite(toolkitInvoiceUnits(number73(cents))))throw Error("Teile den Betrag in kleinere Positionen.");
        await change(book=>{book.time.push({...values,id:$e(),minutes:min,cents,date:date73()});delete book.running;});
        render();
      });
      for(const t of [...data.time].reverse()){
        const line=row(t.customer+" · "+t.task+" · "+t.minutes+" Min. · "+money73(t.cents)+" netto");
        if(t.draftId)add(line,"span","Übernommen");
        else button(line,"Entwurf erstellen",()=>draft((book,id)=>{
          book.time.find(i=>i.id===t.id).draftId=id;
          const form=defaultForm();
          form.recipientName=t.customer;form.service=toolkitFormatDate(t.date);
          form.items=[{...toolkitInvoiceEmptyRow(),unit:"Pauschale",description:t.task+" ("+t.minutes+" Min. zu "+t.price+" €/Std.)",price:number73(t.cents)}];
          return form;
        }));
      }
    }
    function history73(){
      title("Kundenhistorie");
      const filter=field(body,"Kunde suchen","search");
      const results=add(body,"div");
      filter.oninput=()=>{
        results.replaceChildren();
        const matches=n=>n.toLocaleLowerCase().includes(filter.value.trim().toLocaleLowerCase());
        for(const r of list().filter(r=>matches(r.form.recipientName))){
          const line=row([r.form.recipientName,r.issue?.number||"Entwurf",displayAmount(r),statusLabel(r)].join(" · "),results);
          for(const e of paymentEvents(r))add(line,"small",toolkitFormatDate(e.date)+" · "+money73(e.cents));
          button(line,"Öffnen",()=>{finish();openDocument(r.id);});
        }
        for(const o of data.offers.filter(o=>matches(o.form.recipientName)))row([o.form.recipientName,"Angebot "+o.number,toolkitFormatDate(o.date)].join(" · "),results);
        for(const t of data.time.filter(t=>matches(t.customer)))row([t.customer,t.task,t.minutes+" Minuten",toolkitFormatDate(t.date)].join(" · "),results);
        for(const r of data.reminders.filter(r=>matches(r.customer)))row([r.customer,"Erinnerung zu "+r.number,toolkitFormatDate(r.date)].join(" · "),results);
        if(!results.childElementCount)add(results,"p","Keine Einträge gefunden.");
      };filter.oninput();
    }
    function recurring(){
      title("Wiederkehrende Rechnungsentwürfe");
      paragraph("Jeder fällige Termin erzeugt erst auf deinen Klick einen Entwurf. Nichts wird automatisch ausgestellt oder versendet.");
      const read=source(),next=field(body,"Erster Termin","date",date73());
      const frequency=select(body,"Intervall",[[1,"Monatlich"],[3,"Vierteljährlich"],[12,"Jährlich"]]);
      button(body,"Reihe anlegen",async()=>{
        if(!toolkitIsInvoiceDate(next.value))throw Error("Termin prüfen.");
        const form=formFrom(read());
        await change(book=>book.rules.push({id:$e(),form,next:next.value,months:Number(frequency.value),day:Number(next.value.slice(-2))}));render();
      });
      for(const rule of data.rules){
        const line=row(rule.form.recipientName+" · "+toolkitFormatDate(rule.next)+" · alle "+rule.months+" Monate");
        if(rule.next<=date73()&&!rule.paused)button(line,"Fälligen Entwurf erstellen",()=>draft(book=>{
          const item=book.rules.find(i=>i.id===rule.id);
          const form=structuredClone(item.form);form.service=toolkitFormatDate(item.next);form.performanceDate=item.next;
          item.next=next73(item);return form;
        }));
        button(line,rule.paused?"Fortsetzen":"Pausieren",async()=>{
          await change(book=>{book.rules.find(i=>i.id===rule.id).paused=!rule.paused;});render();
        });
      }
    }
    function payments(){
      title("SEPA-QR für offene Rechnungen");
      paragraph("Empfänger, IBAN, Verwendungszweck und Restbetrag vor Verwendung prüfen. Das Toolkit führt keine Zahlung aus.");
      const read=source(true);
      const result=add(body,"div");
      button(body,"QR-Code anzeigen",async()=>{
        result.replaceChildren();
        const selected=read();await load();
        if(!result.isConnected||read().id!==selected.id)return;
        const r=recordFor(selected.id);
        if(!r||remaining73(r)!==remaining73(selected))throw Error("Zahlungsstatus hat sich geändert. Öffne die Ansicht erneut.");
        const payload=epc73(r),canvas=invoiceQR73(payload);
        canvas.setAttribute("aria-label","SEPA-Überweisungsdaten");
        result.append(canvas);add(result,"p",[payload.split("\n")[5],r.form.iban,r.issue.number,money73(remaining73(r))].join(" · "));
        button(result,"QR als PNG",async()=>{
          await load();
          if(!canvas.isConnected||read().id!==r.id)return;
          const latest=recordFor(r.id);
          if(!latest||remaining73(latest)!==remaining73(r)||epc73(latest)!==payload){
            result.replaceChildren();throw Error("Die Zahlungsdaten haben sich geändert. Erstelle den QR-Code erneut.");
          }
          canvas.toBlob(blob=>{if(blob&&canvas.isConnected&&read().id===r.id)Jf(blob,"SEPA-"+r.issue.number+".png")});
        });
      });
      body.querySelector("select").addEventListener("change",()=>result.replaceChildren());
    }
    function reminders(){
      title("Zahlungserinnerung vorbereiten");
      paragraph("Nur überfällige Restbeträge. Prüfe Zahlungseingang, Frist und Empfänger. Erst nach Bestätigung wird ein PDF lokal erstellt. Es erfolgt kein Versand.");
      const due=invoices().filter(r=>r.form.due<date73()&&remaining73(r));
      if(!due.length)paragraph("Keine überfälligen Rechnungen.");
      for(const r of due){
        const amount=remaining73(r);
        const line=row([r.form.recipientName,r.issue.number,"fällig am "+toolkitFormatDate(r.form.due),money73(amount)].join(" · "));
        const last=data.reminders.filter(i=>i.id===r.id).at(-1);
        if(last)add(line,"small","Zuletzt erstellt am "+toolkitFormatDate(last.date));
        button(line,"Erinnerung prüfen",()=>{
          if(line.querySelector("section"))return;
          const review=add(line,"section");
          const text=field(review,"Text der Erinnerung","textarea","Für die Rechnung "+r.issue.number+" vom "+toolkitFormatDate(r.issue.date)+" sind noch "+money73(amount)+" offen. Bitte prüfen Sie die Zahlung. Falls Sie bereits gezahlt haben, betrachten Sie dieses Schreiben als gegenstandslos.");
          const check=field(review,"Ich habe den offenen Betrag und die Frist geprüft.","checkbox");
          text.oninput=()=>{check.checked=false;};
          button(review,"Bestätigen und PDF erstellen",async()=>{
            if(!check.checked||!text.value.trim())throw Error("Prüfe und bestätige den Text und den offenen Betrag.");
            const pdf=await toolkitInvoicePdf("Zahlungserinnerung "+r.issue.number,[["Aussteller",r.form.issuerName,r.form.issuerAddress],["Empfänger",r.form.recipientName,r.form.recipientAddress],["Datum",toolkitFormatDate(date73())],["Mitteilung",text.value]]);
            await change((book,state)=>{
              const current=state.records.find(i=>i.id===r.id);
              if(!current||current.issue?.number!==r.issue.number||current.issue.digest!==r.issue.digest||current.form.due!==r.form.due||remaining73(current)!==amount||current.form.due>=date73())throw Error("Rechnungsstatus geändert. Keine Erinnerung erstellt.");
              book.reminders.push({id:r.id,number:r.issue.number,customer:r.form.recipientName,date:date73(),amount});
            });
            Jf(pdf,"Zahlungserinnerung-"+r.issue.number+".pdf");render();
          });
        });
      }
    }
    function taxes(){
      title("Steuerexport als CSV");
      paragraph("Ausgestellte Rechnungen je Umsatzsteuersatz mit Berichtigungsstatus. Ersetzte Originale bleiben ausgewiesen. Keine DATEV-Datei oder Steuererklärung.");
      const from=field(body,"Von","date",date73().slice(0,4)+"-01-01"),to=field(body,"Bis","date",date73());
      button(body,"CSV herunterladen",async()=>{
        if(!toolkitIsInvoiceDate(from.value)||!toolkitIsInvoiceDate(to.value)||from.value>to.value)throw Error("Zeitraum prüfen.");
        await load();
        const csv=csv73(invoices(),from.value,to.value);
        Jf(new Blob([csv],{type:"text/csv;charset=utf-8"}),"Steuerexport-"+from.value+"-"+to.value+".csv");
      });
    }
    function ocr(){
      title("Beleg lesen");
      paragraph("Erst mit „Text erkennen“ lädt das Toolkit bis zu 7 MB OCR-Dateien von jsDelivr. Das Bild bleibt auf deinem Gerät. Prüfe den erkannten Text vor der Übernahme.");
      const image=field(body,"Beleg als PNG oder JPEG","file");image.accept="image/png,image/jpeg";
      const text=field(body,"Erkannter Text","textarea");
      image.onchange=()=>{text.value="";say("");};
      button(body,"Text erkennen",async()=>{
        const file=image.files[0];if(!file||!["image/png","image/jpeg"].includes(file.type))throw Error("Wähle ein PNG- oder JPEG-Bild.");
        say("Text wird erkannt …");
        const result=await toolkitOcr73(file,"deu",abort.signal);
        if(abort.signal.aborted||image.files[0]!==file)return;
        text.value=result.text;say("Erkennungssicherheit · "+Math.round(result.confidence)+" %");
      });
      button(body,"Als Notiz in neuem Entwurf",()=>{
        const content=(text.value.slice(text.selectionStart,text.selectionEnd)||text.value).trim();
        if(!content||content.length>500)throw Error("Markiere einen Abschnitt bis 500 Zeichen für die Notiz.");
        return draft(()=>({...defaultForm(),notes:content}));
      });
    }
    const views={"Übersicht":overview,"Angebote":offers,"Zeit":timing,"Kundenhistorie":history73,"Wiederholungen":recurring,"SEPA-QR":payments,"Mahnwesen":reminders,"Steuerexport":taxes,"Beleg-OCR":ocr};
    function render(){
      body.replaceChildren();body.scrollTop=0;
      for(const b of nav.children)b.setAttribute("aria-pressed",String(mode===b.textContent));
      views[mode]();
    }
    try{
      data=await Br("decks",financeKey73)||blank73();await load();
      if(!dialog.open)return;
      for(const name of Object.keys(views))button(nav,name,()=>{mode=name;render();});
      say("");render();
    }catch(e){fail(e);}
  }
  queueMicrotask(()=>registerToolkitAdvancedPanel("invoice",{key:"finance73",title:"Aufträge und Finanzen",mount(container){
    const b=Po("button","Angebote, Zeit und Zahlungen");b.id="finance73-open";b.type="button";b.onclick=finance73;container.append(b);
  }}));
