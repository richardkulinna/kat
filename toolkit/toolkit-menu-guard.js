let toolkitSettingsNavigation;

function toolkitGuardWorkspaceChange(continueNavigation, cancelNavigation) {
  return toolkitSettingsNavigation?.(continueNavigation, cancelNavigation) ?? false;
}

function toolkitMenuExit({dirty, save, discard = () => {}, name}) {
  let confirmation;
  let saving = false;
  return function requestExit(leave, trigger = document.activeElement, cancel) {
    if (confirmation?.open || saving) {
      cancel?.();
      return true;
    }
    if (!dirty()) return false;
    confirmation = document.createElement("dialog");
    confirmation.className = "toolkit-dialog toolkit-menu-confirmation";
    confirmation.setAttribute("aria-labelledby", "toolkit-menu-confirmation-title");
    confirmation.setAttribute("aria-describedby", "toolkit-menu-confirmation-description");
    const heading = document.createElement("h2");
    heading.id = "toolkit-menu-confirmation-title";
    heading.textContent = "Ungespeicherte Änderungen";
    const description = document.createElement("p");
    description.id = "toolkit-menu-confirmation-description";
    description.textContent = "Was möchtest du mit den Änderungen in „" + name() + "“ machen?";
    const controls = document.createElement("div");
    controls.className = "dialog-actions";
    const edit = Frn("pencil", "Weiter bearbeiten", () => confirmation.close("edit"));
    const drop = Frn("undo-2", "Verwerfen", () => {
      discard();
      confirmation.close("discard");
      leave();
    });
    const apply = Frn("save", "Speichern", async () => {
      saving = true;
      confirmation.close("save");
      try {
        if (await save()) leave();
        else cancel?.();
      } catch (error) {
        e4("Die Änderungen konnten nicht gespeichert werden. " + (error?.message ?? ""));
        cancel?.();
      } finally {
        saving = false;
      }
    });
    for (const button of [edit, drop, apply]) {
      button.className = "toolkit-menu-confirmation-button";
      button.append(document.createTextNode(button.getAttribute("aria-label")));
      controls.append(button);
    }
    apply.classList.add("primary");
    edit.autofocus = true;
    const dialog = confirmation;
    dialog.append(heading, description, controls);
    dialog.addEventListener("cancel", event => {
      event.preventDefault();
      dialog.close("edit");
    });
    dialog.addEventListener("close", () => {
      dialog.remove();
      if (["edit", "cancel", ""].includes(dialog.returnValue)) {
        cancel?.();
        if (trigger?.isConnected) trigger.focus({preventScroll: true});
      }
      if (confirmation === dialog) confirmation = undefined;
    }, {once: true});
    document.body.append(dialog);
    dialog.showModal();
    return true;
  };
}

function toolkitGuardDialog(dialog, {dirty, save, discard, closeSelector}) {
  const requestExit = toolkitMenuExit({
    dirty, save, discard,
    name: () => dialog.querySelector("h2, h3")?.textContent.trim() || dialog.getAttribute("aria-label") || "Dialog",
  });
  const controller = new AbortController();
  const options = {signal: controller.signal, capture: true};
  let replaying = false;

  function replay(action) {
    if (!dialog.open) return;
    replaying = true;
    try { action(); } finally { replaying = false; }
  }

  dialog.addEventListener("cancel", event => {
    const dismiss = () => replay(() => {
      if (typeof dialog.requestClose === "function") dialog.requestClose("cancel");
      else if (dialog.dispatchEvent(new Event("cancel", {cancelable: true})) && dialog.open) dialog.close("cancel");
    });
    if (replaying || event.defaultPrevented || !requestExit(dismiss)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, options);
  dialog.addEventListener("click", event => {
    const button = event.target.closest?.(closeSelector);
    if (replaying || !button || !dialog.open || !requestExit(() => replay(() => button.click()), button)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, options);
  return () => controller.abort();
}

function toolkitGuardDraftDialog(dialog, fields, original, clearDraft, key) {
  const temporaryForm = /^(?:commands\.|code\.(?:filename|project)\.|pdf\.extract\.|data\.sort\.)/u;
  if (!dialog.matches("dialog") || temporaryForm.test(key) || !dialog.querySelector('form button[type="submit"]')) return;
  const trackedIndices = fields.flatMap((field, index) => field.matches('[readonly], [type=search], [type=password], [autocomplete="one-time-code"]') ? [] : [index]);
  if (!trackedIndices.length) return;
  const baseline = JSON.parse(original);
  const primary = () => [...dialog.querySelectorAll('form button[type="submit"]')].find(button => !button.disabled && button.getClientRects().length);
  const dispose = toolkitGuardDialog(dialog, {
    dirty: () => trackedIndices.some(index => Cne(fields[index]) !== baseline[index]),
    save: () => {
      const submit = primary();
      if (!submit) return false;
      submit.click();
      if (!dialog.open || !submit.disabled) return !dialog.open;
      return new Promise(resolve => {
        function finish(saved) {
          observer.disconnect();
          dialog.removeEventListener("close", closed);
          resolve(saved);
        }
        const closed = () => finish(true);
        const observer = new MutationObserver(() => {
          if (!dialog.open || !submit.disabled) finish(!dialog.open);
        });
        dialog.addEventListener("close", closed, {once: true});
        observer.observe(submit, {attributes: true, attributeFilter: ["disabled"]});
      });
    },
    discard: clearDraft,
    closeSelector: "[data-dismiss], [data-slide-dialog-close], [data-toolkit-form-cancel], #writer-dialog-cancel, #pdf-insert-cancel, button[value=cancel], button[data-action=cancel]",
  });
  dialog.addEventListener("close", dispose, {once: true});
}
