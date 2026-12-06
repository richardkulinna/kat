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
          't?.type==="logout"&&(Eb++,W6("")),t?.type==="validated"&&h3t(),t?.type==="session"')
    patch('location.origin==="https://tools.kulinna.art"&&!sessionStorage.getItem("kulinna.account.signed-out")&&jwe().then(h=>h&&!ma()&&Nz(h)).catch(()=>{}),', '')
    patch('sessionStorage.setItem("kulinna.account.signed-out","1"),await vje()',
          'sessionStorage.setItem("kulinna.account.signed-out","1"),await toolkitSignOutAccount()')
    patch('await Nz(p,h),h.aborted||(sessionStorage.removeItem("kulinna.account.signed-out"),e.close())',
          'await Nz(p,h),h.aborted||(await toolkitAccountSignedOut(false),sessionStorage.removeItem("kulinna.account.signed-out"),e.close())')
    patch('let k=await Nz(v,h);h.aborted||(e.close(),k||',
          'let k=await Nz(v,h);h.aborted||(await toolkitAccountSignedOut(false),sessionStorage.removeItem("kulinna.account.signed-out"),e.close(),k||')
    patch(r'ma()?"Angemeldet \xB7 ohne Wasserzeichen":"Gast \xB7 mit Wasserzeichen"',
          r'ma()?"Angemeldet \xB7 ohne Wasserzeichen"+(Q6===toolkitServerExpiredTicket?" \xB7 Anmeldung beim Server abgelaufen":""):"Gast \xB7 mit Wasserzeichen"')
    return header, bundle
