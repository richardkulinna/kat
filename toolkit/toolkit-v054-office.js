const toolkitOfficeValidationAttributes = {
  type: 16, errorStyle: 16, imeMode: 24, operator: 24,
  allowBlank: 5, showDropDown: 5, showInputMessage: 5, showErrorMessage: 5,
  errorTitle: 255, error: 255, promptTitle: 255, prompt: 255,
};
const toolkitOfficeValidationRange = /^\$?[A-Z]{1,3}\$?[1-9]\d{0,6}(?::\$?[A-Z]{1,3}\$?[1-9]\d{0,6})?$/u;

function toolkitOfficeValidations(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.slice(0, 4096).flatMap(entry => {
    if (typeof entry?.sqref !== "string" || entry.sqref.length > 32767) return [];
    const ranges = entry.sqref.trim().split(/\s+/u);
    if (!ranges.every(range => toolkitOfficeValidationRange.test(range))) return [];
    const rule = {sqref: ranges.join(" ")};
    for (const [attribute, maxLength] of Object.entries(toolkitOfficeValidationAttributes)) {
      if (typeof entry[attribute] === "string" && entry[attribute].length <= maxLength) {
        rule[attribute] = entry[attribute];
      }
    }
    for (const key of ["formula1", "formula2"]) {
      if (typeof entry[key] === "string" && entry[key].length <= 8192) rule[key] = entry[key];
    }
    return [rule];
  });
}

function toolkitOfficeReadValidations(worksheet) {
  const validations = Ua(worksheet.documentElement, "dataValidations");
  return toolkitOfficeValidations(_4(validations, "dataValidation").slice(0, 4096).map(rule => {
    const entry = {};
    for (const key of ["sqref", ...Object.keys(toolkitOfficeValidationAttributes)]) {
      if (rule.hasAttribute(key)) entry[key] = rule.getAttribute(key);
    }
    for (const key of ["formula1", "formula2"]) {
      const formula = Ua(rule, key);
      if (formula) entry[key] = formula.textContent;
    }
    return entry;
  }));
}

function toolkitOfficeWriteValidations(entries) {
  if (!entries?.length) return "";
  const rules = entries.map(({formula1, formula2, ...attributes}) => {
    const xmlAttributes = Object.entries(attributes).map(([key, value]) => ` ${key}="${uv(value)}"`).join("");
    const formulas = [formula1, formula2].map((formula, index) => {
      const name = `formula${index + 1}`;
      return formula === undefined ? "" : `<${name}>${uv(formula)}</${name}>`;
    }).join("");
    return `<dataValidation${xmlAttributes}>${formulas}</dataValidation>`;
  }).join("");
  return `<dataValidations count="${entries.length}">${rules}</dataValidations>`;
}

function toolkitOfficeElapsedFormat(formatId, exactFormat) {
  const format = exactFormat.trim().toLowerCase();
  if (format === "[h]:mm") return "elapsedMinutes";
  if (format === "[h]:mm:ss" || !format && formatId === 46) return "elapsedSeconds";
  return "";
}

function toolkitOfficeDisplayElapsed(value, format) {
  const includesSeconds = format === "elapsedSeconds";
  const unitsPerHour = includesSeconds ? 3600 : 60;
  const total = Math.round(Math.abs(value) * 24 * unitsPerHour);
  if (!Number.isSafeInteger(total)) return null;
  const pad = number => String(number).padStart(2, "0");
  const hours = Math.floor(total / unitsPerHour);
  const minutes = includesSeconds ? Math.floor(total / 60) % 60 : total % 60;
  return `${value < 0 && total ? "−" : ""}${hours}:${pad(minutes)}${includesSeconds ? `:${pad(total % 60)}` : ""}`;
}
