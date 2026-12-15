from pathlib import Path

def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1: raise ValueError((old,bundle.count(old)))
        bundle=bundle.replace(old,new)
    edit('settingsHeader.append(actions[1], setupButton, feedback);','''const stack86=document.createElement("div");
  stack86.className="update-stack86";
  checkButton.parentElement.after(stack86);
  stack86.append(checkButton,actions[1],setupButton,feedback);
  setupButton.lastChild.textContent="Setup herunterladen";''')
    edit('button.hidden = !offer?.[0] || index === 1 && requiresSetup;', '''button.hidden = index===0 ? !offer?.[0] : !go && !offer?.[0];''')
    edit('button.disabled = busy;\n      button.setAttribute("aria-busy", String(saving));','''button.disabled = busy || (index===1 && (!offer?.[0] || requiresSetup));
      button.setAttribute("aria-busy", String(saving));''')
    edit('if (offer?.[0]) button.lastChild.textContent = needsNewUpdater ?', '''if(index===1 && go)button.lastChild.textContent="Speichern & Updaten";
      else if (offer?.[0]) button.lastChild.textContent = needsNewUpdater ?''')
    edit('if (action === "check" && validVersion(result.version)', '''if(action==="check" && go && result.state==="manual-available" && canCloseForUpdate && navigator.onLine){
        await new Promise(done=>setTimeout(done,500));
        const retry=await nativeUpdate("check");
        if(retry.state==="available" && retry.version===result.version)Object.assign(result,retry);
      }
      if (action === "check" && validVersion(result.version)''')
    bundle=bundle.replace("Diese Version benötigt ein Windows-Setup.","Das Direktupdate konnte nicht bestätigt werden. Prüfe die Verbindung oder lade das Setup.")
    edit('state.delta - pixels * .045','state.delta - pixels * .085')
    edit('if(De!==t)toolkitWriterCloseTocOptions(false);','''if(De!==t){
      toolkitWriterCloseTocOptions(false);
      if(De) De.zoom86=kh;
      if(t.zoom86!=null)kh=t.zoom86;
    }''')
    edit('function toolkitInstallTabOrder(apps) {','function toolkitInstallTabOrder(apps) {\n'+Path(__file__).with_name('switch86.js').read_text())
    return header.replace('</head>','<style>'+Path(__file__).with_name('core86.css').read_text()+'</style></head>'),bundle
