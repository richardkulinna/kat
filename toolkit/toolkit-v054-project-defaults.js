function toolkitProjectStandardChoices() {
  return aE().map(profile => ({label: profile.name, value: profile.id}));
}

function toolkitProjectDefaultCaption(profile) {
  return profile?.name || "Toolkit-Standard";
}

async function toolkitSaveProjectDefault(projectId, profile) {
  await toolkitDocumentsMutate((entries, folders) => {
    const project = folders.get(projectId);
    if (!project?.project) throw new Error("Dieses Projekt ist nicht mehr verfügbar.");
    const {toolkitProjectStandard: previous, ...record} = project;
    return [[projectId, profile ? {...record, toolkitProjectStandard: profile} : record]];
  });
}

async function toolkitCreateProjectDocument(projectId, workspace, title, standard) {
  const format = workspace === "writer" ? "kwrite" : "kpresent";
  const id = $e();
  const content = workspace === "writer" ? {
    format: "kulinna-writer", version: 1, title,
    presentation: {...standard && {standard, margins: standard.writerMargins}},
    content: {type: "doc", content: [{type: "paragraph"}]},
  } : q6(Sb({title, standard, design: standard?.presentationGrid}));
  const record = {
    id, documentId: id, title, workspace, folder: projectId,
    filename: toolkitSuggestedSaveFilename(title, format),
    modified: Date.now(), blob: new Blob([JSON.stringify(content)], {type: "application/json"}),
    destination: "library",
  };
  await toolkitDocumentsMutate((entries, folders) => {
    if (!folders.get(projectId)?.project) throw new Error("Dieses Projekt ist nicht mehr verfügbar.");
    return [[id, record]];
  });
  return record;
}

async function toolkitRenderProjectDefaults(projectId, slot, openFile) {
  const render = Symbol();
  slot.toolkitProjectDefaultsRender = render;
  try {
    const project = await Br("documents", projectId);
    if (slot.toolkitProjectDefaultsRender !== render) return;
    if (!project?.project) {
      slot.replaceChildren();
      return;
    }
    const selected = Xr(project.toolkitProjectStandard);
    const message = Po("p", "", "toolkit-project-default-feedback");
    message.setAttribute("role", "status");
    const run = action => async () => {
      try { await action(); } catch (error) { message.textContent = error.message; }
    };
    const customProfile = profileId => aE().find(profile => profile.id === profileId);
    const settings = toolkitDocumentsControl("Projektstandard ändern", "sliders-horizontal", run(async () => {
      const current = selected ? [{label: "Gespeicherte Vorgabe · " + selected.name, value: "project"}] : [];
      const choice = await Kt("Projektstandard", [{
        name: "profile", label: "Standard für neue Projektdokumente", value: selected ? "project" : "",
        options: [...current, {label: "Toolkit-Standard", value: ""}, ...toolkitProjectStandardChoices()],
      }], "Übernehmen");
      if (!choice || choice.profile === "project") return;
      const profile = customProfile(choice.profile);
      if (choice.profile && !profile) throw new Error("Dieses Profil ist nicht mehr verfügbar.");
      await toolkitSaveProjectDefault(projectId, profile);
      await toolkitRenderProjectDefaults(projectId, slot, openFile);
    }));
    const createButton = (workspace, label, icon) => toolkitDocumentsControl(label, icon, run(async () => {
      const choice = await Kt(label, [
        {name:"title", label:"Dokumentname", required:true, maxLength:100},
        {name:"profile", label:"Standard dieses Dokuments", value:"project", options:[
          {label:"Projektvorgabe · " + toolkitProjectDefaultCaption(selected), value:"project"},
          ...(selected ? [{label:"Toolkit-Standard", value:""}] : []),
          ...toolkitProjectStandardChoices(),
        ]},
      ], "Anlegen");
      if (!choice) return;
      const title = toolkitDocumentsFolderName(choice.title);
      const latest = await Br("documents", projectId);
      const profile = choice.profile === "project" ? Xr(latest?.toolkitProjectStandard) ?? Gn() :
        choice.profile ? customProfile(choice.profile) : Gn();
      if (choice.profile && choice.profile !== "project" && !profile) {
        throw new Error("Dieses Profil ist nicht mehr verfügbar.");
      }
      const record = await toolkitCreateProjectDocument(projectId, workspace, title, profile);
      try {
        await openFile(record);
      } catch {
        message.textContent = "Das Dokument wurde abgelegt. Öffne es in der Projektliste.";
      }
    }));
    const description = Po("p", "Projektstandard · " + toolkitProjectDefaultCaption(selected), "toolkit-project-default-caption");
    const actions = Po("div", "", "toolkit-project-default-actions");
    actions.append(settings, createButton("writer", "Write-Dokument anlegen", "file-plus"),
      createButton("slides", "Präsentation anlegen", "presentation"));
    slot.replaceChildren(description, actions, message);
  } catch {
    if (slot.toolkitProjectDefaultsRender === render) {
      slot.replaceChildren(Po("p", "Der Projektstandard ließ sich nicht laden."));
    }
  }
}
