"""Incremental updates for the Code command bar, without replacing editor nodes."""


def apply(header, bundle):
    def replace_function(name, following, source):
        nonlocal bundle
        start = 'function ' + name + '(){'
        if bundle.count(start) != 1:
            raise ValueError(f'Unexpected Code command bar anchor {name}')
        first = bundle.index(start)
        last = bundle.index(following, first)
        if last - first > 1500:
            raise ValueError(f'Unexpected Code command bar body {name}')
        bundle = bundle[:first] + source + bundle[last:]

    # Compare against live controls, since shortcuts and session restore can
    # change them outside the CodeMirror update listener.
    replace_function('knt', 'At("text-undo").addEventListener', '''
function codeProperty79(node, key, value) {
  if (node[key] !== value) node[key] = value;
}
function codePressed79(node, pressed) {
  const value = String(Boolean(pressed));
  if (node.getAttribute("aria-pressed") !== value) node.setAttribute("aria-pressed", value);
}
function knt(){
  codeProperty79(At("text-undo"), "disabled", !nt || rtt(zn.state) === 0);
  codeProperty79(At("text-redo"), "disabled", !nt || itt(zn.state) === 0);
}
''')
    replace_function('Snt', 'function bk(){', '''
function Snt(){
  const empty = !nt || R0(zn.state).length === 0;
  codeProperty79(dve, "disabled", !nt);
  codeProperty79(hnt, "disabled", empty);
  codeProperty79(fnt, "disabled", empty);
  codePressed79(dve, nt && Ztt(zn.state));
}
''')
    replace_function('bk', 'function Cnt(', '''
function bk(){
  for (const control of [vB,fK,cnt,unt,dnt,At("code-citation-style"),At("code-citation-mode")])
    codeProperty79(control, "disabled", !nt);
  for (const control of zZt) codeProperty79(control, "disabled", Boolean(uK || !nt));
  const mode = nt && zs(nt);
  codeProperty79(At("code-latex"), "hidden", mode !== "latex");
  codeProperty79(At("code-run"), "hidden", !nt || !Q_(mode));
  const hideAssets = !nt || !toolkitCodeCanInsertAssets(mode);
  for (const id of ["code-media","code-table-insert","code-placeholder","code-image-add","code-icon-add"])
    codeProperty79(At(id), "hidden", hideAssets);
  codeProperty79(At("code-citation-mode"), "value", nt?.citationMode || "auto");
  codeProperty79(At("code-citation-style"), "value", nt?.citationStyle || "apa");
  codeProperty79(vB, "value", nt?.mode ?? "auto");
  const automatic = nt && zs({name:nt.name,mode:"auto"});
  codeProperty79(vB.options[0], "textContent", "Automatisch (" + vF(automatic || "plain") + ")");
  Snt();
  const preview = Boolean(nt && Ont(nt));
  codePressed79(fK, preview);
  const title = nt?.path || nt?.name || "";
  codeProperty79(cve, "textContent", title);
  codeProperty79(cve, "title", title);
  codeProperty79(gve, "hidden", !preview);
  codeProperty79(hK.dataset, "preview", String(preview));
  zn.requestMeasure();
  Cnt(0);
}
''')
    return header, bundle
