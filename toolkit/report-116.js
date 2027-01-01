  // Only versions and known status codes enter the report. Never copy a raw
  // exception, request ID, URL, token, document title or filesystem path.
  const report116 = (() => {
    const launcher=document.createElement("button");
    launcher.type="button";
    launcher.id="open-report116";
    launcher.setAttribute("aria-haspopup","dialog");
    launcher.innerHTML=_t("copy")+"<span>Updatebericht</span>";
    settingsStatus.after(launcher);
    const dialog=document.createElement("dialog");
    dialog.id="report116";
    dialog.setAttribute("aria-labelledby","report116-heading");
    dialog.innerHTML='<h2 id="report116-heading">Updatebericht</h2><p>Die Angaben bleiben auf diesem Gerät. Du kannst sie für den Support kopieren.</p><pre tabindex="0"></pre><small role="status"></small><footer><button type="button" data-close>Schließen</button><button type="button" data-copy>'+_t("copy")+'<span>Bericht kopieren</span></button></footer>';
    const out=dialog.querySelector("pre"), feedback=dialog.querySelector("small");
    let bridge="", native=false, applied=null, phase="", manual=false;
    const names={
      native:"Windows-Setup und Oberfläche",
      delta:"Inkrementelles Update",
      full:"Vollständiges Oberflächenpaket"
    };
    function route(result) {
      if (!go) return hosted?"Browser-Update":"Browser-Version öffnen";
      if (result?.state==="setup-saved") return "Manuelles Windows-Setup";
      if (["manual-available","host","setup-available"].includes(result?.state) ||
          result?.state==="available" && !canCloseForUpdate) return "Direktupdate · erneute Prüfung beim Speichern";
      if (!["available","staged","restart"].includes(result?.state)) return "Kein Update ausgewählt";
      if (planned(result)) return names.native+" · Signaturprüfung vor Installation";
      return ["delta","full"].includes(result.updateRoute) ? names[result.updateRoute] : "Direktupdate · Pakettyp nicht gemeldet";
    }
    function planned(result) {
      return !!go && native && canCloseForUpdate===true && result?.state==="available" &&
        result.updateRoute==="native" && result.nativePlanned===true;
    }
    function refresh(){
      if(!dialog.open)return;
      const target=release && newer(release.version)?release.version:installed;
      const check=phase || (release?.state==="current"?"Aktuell":
        release?.state==="staged"?"Paket vorbereitet":
        release?.state==="restart"?"Neustart erforderlich":
        target!==installed?"Update verfügbar":"Noch nicht geprüft");
      const lines=["Kulinna Toolkit · Updatebericht","Host: "+host99.textContent+bridge];
      if(applied)lines.push("","Letzte Aktualisierung","Ausgangsversion: "+applied.from,
        "Zielversion: "+installed,"Updateweg: "+applied.path,"Prüfergebnis: "+applied.result);
      lines.push("","Aktuelle Prüfung","Ausgangsversion: "+installed,
        "Zielversion: "+(manual || release?target:"Noch offen"),
        "Updateweg: "+(manual?"Manuelles Windows-Setup":route(release)),"Prüfergebnis: "+check);
      const text=lines.join("\n");
      if(out.textContent!==text){out.textContent=text;feedback.textContent="";}
    }
    launcher.onclick=()=>{
      if(!dialog.isConnected)document.body.append(dialog);
      feedback.textContent="";
      dialog.showModal();
      refresh();
    };
    dialog.querySelector("[data-close]").onclick=()=>dialog.close();
    dialog.querySelector("[data-copy]").onclick=async()=>{
      const text=out.textContent;
      try{
        await navigator.clipboard.writeText(text);
        if(out.textContent===text)feedback.textContent="Bericht kopiert.";
      }catch{
        const selection=window.getSelection();
        out.focus();
        selection.selectAllChildren(out);
        feedback.textContent="Bericht markiert. Kopiere ihn über das Kontextmenü.";
      }
    };
    function features(info){
      const version=info.componentBridge;
      bridge=Number.isSafeInteger(version)&&version>0&&version<1000?" · Bridge "+version:"";
      native=info.nativeAutoUpdate===true;
      const path=info.appliedUpdateRoute;
      if(info.updateFailure){
        applied=null;
        phase="Update fehlgeschlagen";
      }else if(info.appliedUpdateVersion===installed && validVersion(info.appliedUpdateFrom) &&
          info.appliedUpdateFrom!==installed && !newer(info.appliedUpdateFrom) &&
          (path==="delta" || path==="full" || path==="native" && native)){
        applied={from:info.appliedUpdateFrom,path:names[path],
          result:path==="native"?"Signatur geprüft und Version gestartet":"Integrität geprüft und Version gestartet"};
      }
    }
    function resume(mark){
      if(!go && mark?.target===installed && validVersion(mark.source) && mark.source!==installed &&
        !newer(mark.source) && Number.isFinite(mark.at) && mark.at<=Date.now() && Date.now()-mark.at<=7*86400000)
        applied={from:mark.source,path:"Browser-Update",result:"Zielversion gestartet"};
    }
    function status(text,setup=false){phase=text;manual=setup;refresh();}
    return {features,refresh,resume,status,planned};
  })();
