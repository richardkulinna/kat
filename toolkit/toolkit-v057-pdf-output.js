async function toolkitWritePdfOutput(entry, options) {
  const bytes = await H3(entry, options);
  return toolkitCanExportUnmarked("pdf") ? bytes : ope(bytes, "pdf", false);
}
