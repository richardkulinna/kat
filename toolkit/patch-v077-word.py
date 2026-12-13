"""Use the visible Write profile and CSS dimensions in the Word exporter."""
def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Word export anchor missing or ambiguous: {old}")
        bundle = bundle.replace(old, new)

    # A document can carry a saved brand standard while displaying its own profile.
    patch("r=ig(n),i=Rd(n),o=new Set(n.paragraphStyles",
          "r=ig(n),i=n.useDocumentStyle?null:Rd(n),o=new Set(n.paragraphStyles")
    patch("...i&&le<2&&{size:Math.round(r.size*(le===0?r.headingScale:r.subtitleScale)*2)}",
          "size:Math.round(2*toolkitWordFontSize(r,le+1))")
    patch("i&&le!==0?r.secondary:r.accent", "i&&le===1?r.secondary:r.accent")
    patch("after:i?Math.round(r.size*r.gap*20):130,line:Math.round(r.leading*240)",
          'after:Math.round(r.size*r.gap*20),line:Math.round(r.size*r.leading*20),lineRule:"atLeast"')
    patch("function toolkitWriterWordSpacing(node, settings, quote) {", """
function toolkitWordFontSize(typography, level) {
  return typography.size * ([1, typography.headingScale ?? 2.1, typography.subtitleScale ?? 1.6, 1.25, 1.1, 1, .9][level] || 1);
}
function toolkitWordInlinePoints(size) {
  const numeric = parseFloat(size);
  return /px$/i.test(size) ? numeric * 72 / 96 : numeric;
}
function toolkitWriterWordSpacing(node, settings, quote) {""")
    patch("l=parseFloat(i?.fontSize),c=new pd", "l=toolkitWordInlinePoints(i?.fontSize),c=new pd")
    patch("const fontSize = typography.size * ([1, typography.headingScale ?? 2.1, typography.subtitleScale ?? 1.6, 1.25, 1.1, 1, .9][level] || 1);",
          "const fontSize = toolkitWordFontSize(typography, level);")
    patch("""  const line = node.attrs?.lineSpacing ?? ownStyle?.line;
  if (line) {
    spacing.line = Math.round(line * 240);
    spacing.lineRule = "auto";
  }""", """  // Word's auto spacing scales the font's native leading. CSS scales its point size.
  // Minimum height allows larger runs, math and inline pictures to expand the line.
  const line = node.attrs?.lineSpacing ?? ownStyle?.line ?? (level ? 1.18 : typography.leading);
  spacing.line = Math.round(fontSize * line * 20);
  spacing.lineRule = "atLeast";""")
    return header, bundle
