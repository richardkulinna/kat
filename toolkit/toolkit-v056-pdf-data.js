function toolkitPdfOpeningZoom() {
  const control = document.getElementById("toolkit-pdf-opening-zoom");
  const saved = vr("pdf.opening-zoom", "1");
  return Array.from(control.options).some(option => option.value === saved) ? saved : "1";
}

function toolkitBindPdfOpeningZoom() {
  const control = document.getElementById("toolkit-pdf-opening-zoom");
  control.value = toolkitPdfOpeningZoom();
  control.addEventListener("change", () => Cr("pdf.opening-zoom", control.value));
  window.addEventListener("storage", () => {
    control.value = toolkitPdfOpeningZoom();
  });
}

function toolkitDataParsedFormula(expression) {
  // The evaluator recalculates values after every edit. Only reuse syntax trees.
  const cache = toolkitDataParsedFormula.cache ??= new Map();
  const parsed = cache.get(expression);
  if (parsed) {
    cache.delete(expression);
    cache.set(expression, parsed);
    return parsed;
  }
  const syntax = LOe(expression);
  if (expression.length <= 512) {
    if (cache.size >= 2048) cache.delete(cache.keys().next().value);
    cache.set(expression, syntax);
  }
  return syntax;
}
