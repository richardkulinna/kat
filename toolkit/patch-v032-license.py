"""Validate Toolkit accounts on one shared, randomly scheduled local minute per day."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f'Unexpected Toolkit account anchor: {old[:100]!r}')
        bundle = bundle.replace(old, new, 1)

    patch('function wje(){', (ROOT / 'toolkit-v032-license.js').read_text(encoding='utf-8') + '\nfunction wje(){')
    patch('e&&await mae(e)&&Eb===t&&W6(e)', 'e&&await mae(e)&&await toolkitStoredAccountAllowed(e)&&Eb===t&&W6(e)')
    patch('await mae(t.ticket)&&Eb===e&&W6(t.ticket)', 'await mae(t.ticket)&&await toolkitStoredAccountAllowed(t.ticket)&&Eb===e&&W6(t.ticket)')
    patch('n?.(e)}),h3t();try{V6=', 'n?.(e)}),toolkitInstallDailyLicense(h3t());try{V6=')
    patch('t?.type==="logout"&&(Eb++,W6("")),t?.type==="session"',
          't?.type==="logout"&&(Eb++,W6(""),toolkitSetPairedAccount(null)),t?.type==="paired"&&toolkitRestorePairedAccount(),t?.type==="validated"&&h3t(),t?.type==="session"')
    patch('location.origin==="https://tools.kulinna.art"&&!sessionStorage.getItem("kulinna.account.signed-out")&&jwe().then(h=>h&&!ma()&&Nz(h)).catch(()=>{}),', '')
    patch('sessionStorage.setItem("kulinna.account.signed-out","1"),await vje()',
          'sessionStorage.setItem("kulinna.account.signed-out","1"),await toolkitSignOutAccount()')
    patch('await Nz(p,h),h.aborted||(sessionStorage.removeItem("kulinna.account.signed-out"),e.close())',
          'await Nz(p,h),h.aborted||(await toolkitAccountSignedOut(false),sessionStorage.removeItem("kulinna.account.signed-out"),e.close())')
    patch('let k=await Nz(v,h);h.aborted||(e.close(),k||',
          'let k=typeof v==="string"?await Nz(v,h):true;h.aborted||(await toolkitAccountSignedOut(false),sessionStorage.removeItem("kulinna.account.signed-out"),e.close(),k||')
    patch(r'ma()?"Angemeldet \xB7 ohne Wasserzeichen":"Gast \xB7 mit Wasserzeichen"', 'toolkitAccountDisplayState()')
    signing_key = (ROOT / 'account-signing-key.public.json').read_text(encoding='utf-8').strip()
    patch('function ma(){return!!Q6}', f'const toolkitAccountPublicKey={signing_key};function ma(){{return!!Q6}}')
    patch('let o=Object.hasOwn(i,"exp")?uae:pje;return o===uae&&',
          'let o=i.iss===toolkitAccountIssuer?toolkitAccountPublicKey:Object.hasOwn(i,"exp")?uae:pje;return o!==pje&&')
    patch('let e=await Twe("device/start",{method:"POST",signal:t});',
          'const {response:e,legacy}=await toolkitBeginAccountPairing(t);')
    patch('return{deviceCode:n,verify:o,deadline:Date.now()+Math.min(900,i)*1e3}',
          'return{deviceCode:n,verify:o,deadline:Date.now()+Math.min(900,i)*1e3,legacy}')
    patch('async function Fet(t,e){let n=await Twe("device/status?"+new URLSearchParams({code:t}),{signal:e});',
          'async function Fet(t,e,legacy){let n=await toolkitPollAccountPairing(t,e,legacy);')
    patch(r'let{ticket:r}=await n.json();if(typeof r!="string"||!r)throw new Error("Kulinna Tools hat keine g\xFCltige Lizenz geliefert.");return r',
          'return toolkitAcceptPairingStatus(await n.json(),t,e,legacy)')
    patch('await Fet(m.deviceCode,h)','await Fet(m.deviceCode,h,m.legacy)')
    patch('let e=await Twe("license",{signal:t});return e.ok&&(await e.json()).ticket||""',
          'let e=await Twe("account/license",{signal:t});if(e.status===404)e=await Twe("license",{signal:t});return e.ok&&(await e.json()).ticket||""')
    patch('r.textContent=ma()?"Abmelden":"Anmelden\\u2026"',
          'r.textContent=ma()||toolkitIsPairedAccount(toolkitPairedAccount)?"Abmelden":"Anmelden\\u2026"')
    patch('r.onclick=async()=>{if(ma()){', 'r.onclick=async()=>{if(ma()||toolkitIsPairedAccount(toolkitPairedAccount)){')
    patch('if(go)for(let h of[i,t("account-api-settings")])h.addEventListener("click",',
          'if(go)for(let h of[i])h.addEventListener("click",')
    header = header.replace(
      '<a id="account-api-settings" href="https://tools.kulinna.art/toolkit/einstellungen/api/" target="_blank" rel="noopener" data-ui-icon="key-round">API-Einstellungen öffnen</a>',
      '<a href="https://tools.kulinna.art/konto/" target="_blank" rel="noopener" data-ui-icon="user-round">Konto verwalten</a>', 1)
    header = header.replace('    <p role="status" id="account-feedback"></p>',
      '    <p>Melde dich im Browser mit deinem Nutzernamen und Passwort an, um dieses Toolkit zu verbinden.</p>\n'
      '    <p role="status" id="account-feedback"></p>', 1)
    header = header.replace('Wenn du angemeldet bist, kann der Lizenzdienst deine Sitzung oder dein Zugriffstoken zur Prüfung des Kontos und der Lizenz verwenden.',
      'Das Konto verwendet deinen Nutzernamen, einen geschützten Passwortprüfwert und eine zufällige Browser- oder Toolkit-Kennung. Der Lizenzdienst prüft damit deine Freigaben. '
      'Die verbundenen Geräte kannst du unter <a href="https://tools.kulinna.art/konto/" target="_blank" rel="noopener">Mein Konto</a> einsehen und trennen.', 1)
    return header, bundle
