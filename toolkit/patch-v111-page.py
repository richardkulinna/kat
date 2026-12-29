"""100 positions per invoice, matching import and draft limits, progressive paper preview."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement)
    if header.count("</head>") != 1: raise ValueError("Missing HTML header")
    # Keep every position accessible to direct focus, find, comments and undo.
    # Native content visibility skips layout of off-screen controls only.
    header=header.replace("</head>", """<style>
@media screen {
  .toolkit-invoice-line:nth-child(n+7) {
    content-visibility:auto;
    contain-intrinsic-block-size:auto 166px;
  }
}
</style></head>""")
    edit('form.items.length > 50 ||','form.items.length > 100 ||')
    edit('form.items.length >= 50) throw new Error("Je Rechnung sind bis zu 50 Positionen möglich.");',
         'form.items.length >= 100) throw new Error("Je Rechnung sind bis zu 100 Positionen möglich.");')
    edit('if(bottom-top>=51||right-left<2||right-left>4)return "";',
         'if(bottom-top>=101||right-left<2||right-left>4)return "";')
    edit('if(field.value.length>40000)throw Error("Bitte höchstens 50 Positionen einfügen.");',
         'if(field.value.length>80000)throw Error("Bitte höchstens 80.000 Zeichen einfügen.");')
    edit('if(lines.length+(replace?0:form.items.length)>50)throw Error("Die Rechnung darf insgesamt höchstens 50 Positionen enthalten.");',
         'if(lines.length+(replace?0:form.items.length)>100)throw Error("Die Rechnung darf insgesamt höchstens 100 Positionen enthalten.");')
    edit('''          paint(page, operations, logo);
          return page;''','''          if (options.preview && plan.pages.length > 2) {
            // Reserve each A4 sheet immediately. Yield to the first paint before
            // building the remaining SVG trees. Drop work on edits or tab switches.
            requestAnimationFrame(() => {
              if (revision === paintRevision && page.isConnected) paint(page, operations, logo);
            });
          } else paint(page, operations, logo);
          return page;''')
    return header,bundle
