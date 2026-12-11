function toolkitImageIdentity(value) {
  const {sha1, size} = value || {};
  return typeof sha1 === "string" && /^[a-f0-9]{40}$/u.test(sha1) && Number.isSafeInteger(size) && size > 0
    ? {sha1, size} : null;
}

function toolkitImageOriginalSource(value) {
  const {sourceId, libraryId, sourceUrl, title, author, creditLine, license, licenseUrl} = value || {};
  const credit = Zn({sourceId, libraryId, sourceUrl, title, author, creditLine, license, licenseUrl});
  return credit.sourceId || credit.libraryId || credit.sourceUrl || credit.author || credit.creditLine
    ? Object.fromEntries(Object.entries(credit).filter(([, field]) => field)) : null;
}

function toolkitNormalizeImageProvenance(value) {
  if (!Array.isArray(value?.changes)) return null;
  const allowed = ["crop", "filter", "mask", "transform"];
  const changes = allowed.filter(change => value.changes.includes(change));
  if (!changes.length) return null;
  const original = toolkitImageOriginalSource(value.original);
  const originalIdentity = toolkitImageIdentity(value.originalIdentity);
  return {changes, ...(original && {original}), ...(originalIdentity && {originalIdentity})};
}

function toolkitImageCreditWithIdentity(credit, value) {
  const imageIdentity = toolkitImageIdentity(value);
  return imageIdentity ? {...credit, imageIdentity} : credit;
}

function toolkitImageChangedCredit(credit, change) {
  const known = Zn(credit);
  const previous = known?.imageProvenance;
  const imageProvenance = toolkitNormalizeImageProvenance({
    changes: [...(previous?.changes ?? []), change],
    original: previous?.original ?? known,
    originalIdentity: previous?.originalIdentity ?? known?.imageIdentity,
  });
  return {...known, imageProvenance};
}

function toolkitImageAttribution(text, credit, bibliography = false) {
  const provenance = credit?.imageProvenance;
  if (!provenance?.changes?.length) return text;
  const original = provenance.original;
  const source = original?.sourceUrl || credit.sourceUrl;
  const description = bibliography ? "Im Dokument in bearbeiteter Fassung verwendet" : "Bearbeitete Fassung";
  const missingOriginal = source ? !text.includes(source) && source :
    [original?.title, original?.author, original?.creditLine].filter(value => value && !text.includes(value)).join(", ");
  const originalCredit = missingOriginal ? "Originalquelle " + missingOriginal : "";
  return [text, description, originalCredit].filter(Boolean).join(" · ");
}

function toolkitImageFrameCredit(credit, {shape, width, height, image}) {
  const renderedRatio = width / height;
  const imageRatio = image.naturalWidth / image.naturalHeight;
  const cropped = renderedRatio > 0 && Math.abs(Math.log(imageRatio / renderedRatio)) > .02;
  if (cropped) credit = toolkitImageChangedCredit(credit, "crop");
  if (shape && shape !== "rectangle") credit = toolkitImageChangedCredit(credit, "mask");
  return credit;
}

function toolkitImageEffectChanges(type, amount, options) {
  if (type === "crop") {
    return Number(options.x) !== 0 || Number(options.y) !== 0 ||
      Number(options.w) !== 100 || Number(options.h) !== 100;
  }
  const unchanged = {
    grayscale: 0, sepia: 0, invert: 0, brightness: 100, contrast: 100, saturation: 100,
    blur: 0, hue: 0, vignette: 0, temperature: 0, duotone: 0, sharpen: 0,
  };
  return Number(amount) !== unchanged[type];
}
