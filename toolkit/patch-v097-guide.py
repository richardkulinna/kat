"""When moving between machines, distinguish an additive project from a profile restore."""
def apply(header,bundle):
    for old,new in [
        ("if(file)action(file)};", r"""if(file){
      if(/\.kproject$/i.test(file.name))return status("Ein Projektpaket ergänzt deine Ablage. Öffne Documents → Projekte → Projektpaket importieren.");
      action(file);
    }};"""),
        ('    try { await importPackage(file); }', r'''    if(/\.(zip|ktransfer)$/i.test(file.name)){
      readPackage.disabled=false;
      return report("Für eine vollständige Profilsicherung öffne Einstellungen → Konto und Updates → Gerätewechsel → Sicherung öffnen. Eine gewöhnliche ZIP ist kein Projektpaket.");
    }
    try { await importPackage(file); }''')
    ]:
        assert bundle.count(old)==1,old
        bundle=bundle.replace(old,new)
    for old,new in [
        ("Aufgaben, Quellen und Kartenreihenfolge bleiben lokal auf diesem Gerät.", "Aufgaben und Kartenreihenfolge bleiben hier. Die Quellenliste kannst du beim Paketexport als RIS-Datei mitnehmen."),
        ("async function exportProject(projectId, metadata = {}, {documents = []} = {})", "async function exportProject(projectId, metadata = {}, {documents = [], review97} = {})"),
        ("const records = await getRecords(projectId, true);", "const records = await getRecords(projectId, true);\n    if(review97 && !await review97({records,metadata,documents}))return null;")
    ]:
        assert bundle.count(old)==1,old
        bundle=bundle.replace(old,new)
    marker='<p id="restore-tip96">'
    assert header.count(marker)==1
    return header.replace(marker,'<p>Einzelne .kproject-Dateien öffnest du in Documents → Projekte → Projektpaket importieren.</p>'+marker),bundle
