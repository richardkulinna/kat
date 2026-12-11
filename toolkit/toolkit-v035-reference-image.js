const toolkitReferenceImageSide = 72;
const toolkitReferenceImageCells = 14;
const toolkitReferenceEditNames = {crop: "Ausschnitt", filter: "Farb- oder Kontrastbearbeitung", mask: "Formmaske",
  transform: "Geometrische Bearbeitung"};

async function toolkitReferenceLoadImage(url, signal) {
  signal.throwIfAborted();
  const image = new Image();
  if (!url.startsWith("data:")) image.crossOrigin = "anonymous";
  const cancel = () => { image.removeAttribute("src"); };
  signal.addEventListener("abort", cancel, {once: true});
  try {
    image.src = url;
    await image.decode();
    signal.throwIfAborted();
    return image;
  } finally { signal.removeEventListener("abort", cancel); }
}

function toolkitReferenceMakeImageGrid(data, aspect) {
  const luminance = new Float32Array(data.length / 4);
  for (let pixel = 0; pixel < luminance.length; pixel++) {
    const offset = pixel * 4;
    luminance[pixel] = data[offset] * .2126 + data[offset + 1] * .7152 + data[offset + 2] * .0722;
  }
  return {data, luminance, aspect};
}

async function toolkitReferenceImageGrid(url, signal) {
  const image = await toolkitReferenceLoadImage(url, signal);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = toolkitReferenceImageSide;
  const context = canvas.getContext("2d", {willReadFrequently: true});
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return toolkitReferenceMakeImageGrid(context.getImageData(0, 0, canvas.width, canvas.height).data,
    image.naturalWidth / image.naturalHeight);
}

function toolkitReferenceImageSamples(grid, {x, y, width, height, mirrored}, channel = null,
  samples = new Float32Array(toolkitReferenceImageCells ** 2)) {
  const side = toolkitReferenceImageSide;
  const cells = toolkitReferenceImageCells;
  const data = channel === null ? grid.luminance : grid.data;
  const stride = channel === null ? 1 : 4;
  const offset = channel ?? 0;
  for (let row = 0; row < cells; row++) {
    const py = Math.min(side - 1.001, Math.max(0, (y + height * (row + .5) / cells) * side - .5));
    const iy = Math.floor(py), v = py - iy;
    for (let column = 0; column < cells; column++) {
      const u = (column + .5) / cells;
      const px = Math.min(side - 1.001, Math.max(0, (x + width * (mirrored ? 1 - u : u)) * side - .5));
      const ix = Math.floor(px), t = px - ix;
      const index = (iy * side + ix) * stride + offset;
      const lower = index + side * stride;
      samples[row * cells + column] = (1 - v) * ((1 - t) * data[index] + t * data[index + stride]) +
        v * ((1 - t) * data[lower] + t * data[lower + stride]);
    }
  }
  return samples;
}

function toolkitReferenceImageSimilarity(a, b) {
  const cells = toolkitReferenceImageCells;
  let sumA = 0, sumB = 0, squaresA = 0, squaresB = 0, products = 0;
  let slopeA = 0, slopeB = 0, slopeProduct = 0;
  for (let index = 0; index < a.length; index++) {
    const left = a[index], right = b[index];
    sumA += left;
    sumB += right;
    squaresA += left * left;
    squaresB += right * right;
    products += left * right;
    if (index % cells && index >= cells) {
      const horizontalA = left - a[index - 1], horizontalB = right - b[index - 1];
      const verticalA = left - a[index - cells], verticalB = right - b[index - cells];
      slopeA += horizontalA ** 2 + verticalA ** 2;
      slopeB += horizontalB ** 2 + verticalB ** 2;
      slopeProduct += horizontalA * horizontalB + verticalA * verticalB;
    }
  }
  if (Math.min(slopeA, slopeB) < 70 * a.length) return 0;
  const varianceA = squaresA - sumA ** 2 / a.length;
  const varianceB = squaresB - sumB ** 2 / b.length;
  const luma = (products - sumA * sumB / a.length) / Math.sqrt(varianceA * varianceB);
  const edges = slopeProduct / Math.sqrt(slopeA * slopeB);
  return Math.min(luma, edges) * .55 + luma * .25 + edges * .2;
}

function toolkitReferenceCompareImages(query, original) {
  if (!Number.isFinite(query?.aspect / original?.aspect) || !query.aspect || !original.aspect) return null;
  const full = {x: 0, y: 0, width: 1, height: 1};
  const samples = toolkitReferenceImageSamples(query, full);
  const comparison = new Float32Array(samples.length);
  const ratio = query.aspect / original.aspect;
  const baseWidth = Math.min(1, ratio), baseHeight = Math.min(1, 1 / ratio);
  let best = {score: 0};
  const evaluate = (width, height, x, y, mirrored) => {
    const region = {width, height, x: Math.max(0, Math.min(1 - width, x)), y: Math.max(0, Math.min(1 - height, y)), mirrored};
    const score = toolkitReferenceImageSimilarity(samples, toolkitReferenceImageSamples(original, region, null, comparison));
    if (score > best.score) best = {...region, score};
  };
  for (const mirrored of [false, true]) {
    for (const scale of [1, .9, .8, .7, .6, .5, .4]) {
      const width = baseWidth * scale, height = baseHeight * scale;
      const columns = Math.max(1, Math.ceil((1 - width) / .07)), rows = Math.max(1, Math.ceil((1 - height) / .07));
      for (let column = 0; column <= columns; column++) for (let row = 0; row <= rows; row++)
        evaluate(width, height, (1 - width) * column / columns, (1 - height) * row / rows, mirrored);
    }
  }
  if (best.score < .7) return null;
  for (const step of [.025, .009]) {
    const region = best;
    for (const delta of [-step, 0, step]) {
      const width = Math.min(baseWidth, region.width + delta * baseWidth);
      const height = Math.min(baseHeight, region.height + delta * baseHeight);
      for (const shiftX of [-step, 0, step]) for (const shiftY of [-step, 0, step])
        evaluate(width, height, region.x + shiftX, region.y + shiftY, region.mirrored);
    }
  }
  if (best.score < .91) return null;
  const changes = [];
  if (Math.min(best.width, best.height) < .93) changes.push("crop");
  if (best.mirrored) changes.push("transform");
  let colourDifference = 0;
  for (const channel of [0, 1, 2]) {
    const observed = toolkitReferenceImageSamples(query, full, channel);
    const expected = toolkitReferenceImageSamples(original, best, channel);
    colourDifference += observed.reduce((total, value, index) => total + Math.abs(value - expected[index]), 0);
  }
  if (colourDifference / (samples.length * 3) > 23) changes.push("filter");
  return {score: best.score, changes};
}

async function toolkitReferenceImageClue(thumbnail, signal) {
  const image = await toolkitReferenceLoadImage(thumbnail, signal);
  const scale = Math.min(1, 384 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d");
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  for (const quality of [.8, .55, .3]) {
    const encoded = toolkitReferenceImageInput(canvas.toDataURL("image/jpeg", quality));
    if (encoded) return encoded;
  }
  return "";
}

function toolkitReferenceImageProposal(credit, source, changes, score = 1) {
  const {sourceUrl, title, author, license, licenseUrl, creditLine} = credit;
  const original = {...credit.imageProvenance?.original, sourceUrl, title, author, license, licenseUrl, creditLine};
  const originalIdentity = credit.imageProvenance?.originalIdentity || credit.imageIdentity;
  const imageProvenance = changes.length ? {changes, original, ...(originalIdentity && {originalIdentity})} : credit.imageProvenance;
  const attributed = {...credit, ...(imageProvenance && {imageProvenance})};
  return {...UB(attributed, source.csl.title), url: credit.sourceUrl,
    origin: "visual-image", certainty: "review", imageChanges: changes, score};
}

function toolkitReferenceImageEditDescription(changes) {
  const details = [...new Set(changes.map(change => toolkitReferenceEditNames[change]).filter(Boolean))];
  return details.length ? details.join(", ") : "Bearbeitet";
}

function toolkitReferenceDocumentedImage(source) {
  const provenance = source.credit?.imageProvenance;
  if (!provenance?.changes?.length || !provenance.original) return null;
  const original = provenance.original;
  const linked = original.sourceId && _n(original.sourceId);
  const sourceUrl = toolkitReferenceVerifyUrl(original.sourceUrl || linked?.credit?.sourceUrl || linked?.csl?.URL)?.url.href;
  if (!sourceUrl) return null;
  const credit = {...linked?.credit, ...source.credit, sourceUrl,
    title: original.title || linked?.credit?.title || source.credit.title,
    author: original.author || linked?.credit?.author || source.credit.author};
  return {...toolkitReferenceImageProposal(credit, source, provenance.changes), origin: "image-history"};
}

async function toolkitReferenceFindVisualImages(source, clues, signal) {
  const known = fa().filter(item => item.id !== source.id && item.thumbnail && item.credit?.sourceUrl &&
    !item.credit.imageProvenance?.changes?.length).slice(0, 7);
  const text = [source.credit?.title || source.csl.title, source.credit?.author || Hm(source.csl), clues]
    .map(value => toolkitReferenceProviderText(value, 120)).filter(Boolean).join(" ").slice(0, 240);
  let hits = [];
  if (text) {
    try { hits = (await AEe(text, AbortSignal.any([signal, AbortSignal.timeout(6000)]))).slice(0, 7); }
    catch { signal.throwIfAborted(); }
  }
  return toolkitReferenceCompareImageCandidates(source, [...known, ...hits], signal);
}

async function toolkitReferenceCompareImageCandidates(source, candidates, signal) {
  if (!candidates.length) return [];
  const query = await toolkitReferenceImageGrid(source.thumbnail, signal);
  const found = await Promise.all(candidates.slice(0, 12).map(async candidate => {
    try {
      const thumbnail = candidate.thumbnail || Yq(candidate.preview);
      if (!thumbnail || !toolkitReferenceVerifyUrl(candidate.credit?.sourceUrl)) return null;
      const original = await toolkitReferenceImageGrid(thumbnail, AbortSignal.any([signal, AbortSignal.timeout(6000)]));
      const match = toolkitReferenceCompareImages(query, original);
      return match && {...toolkitReferenceImageProposal(candidate.credit, source, match.changes, match.score), comparisonPreview: thumbnail};
    } catch { signal.throwIfAborted(); return null; }
  }));
  const unique = new Map();
  for (const candidate of found.filter(Boolean).sort((a, b) => b.score - a.score)) {
    if (!unique.has(candidate.url)) unique.set(candidate.url, candidate);
  }
  return [...unique.values()].slice(0, 3);
}

async function toolkitReferenceCommonsImageUrls(results, signal) {
  const titles = [];
  for (const item of results.candidates ?? []) {
    const url = toolkitReferenceProviderUrl(item.url);
    if (url?.origin !== "https://commons.wikimedia.org" || !url.pathname.startsWith("/wiki/File:")) continue;
    try {
      const title = decodeURIComponent(url.pathname.slice(6)).replaceAll("_", " ");
      if (title.length <= 240 && !title.includes("|")) titles.push(title);
    } catch { /* Skip malformed file paths. */ }
  }
  if (!titles.length) return [];
  const query = new URL("https://commons.wikimedia.org/w/api.php");
  query.search = new URLSearchParams({action: "query", titles: titles.slice(0, 5).join("|"), redirects: "1",
    prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: "320", iiextmetadatafilter: yEe,
    origin: "*", formatversion: "2", format: "json"});
  const answer = await xEe(query, signal);
  return (answer.query?.pages ?? []).flatMap(page => {
    const image = page.imageinfo?.[0];
    const credit = image && kEe(page, image);
    const preview = image && Yq(image.thumburl);
    return credit && preview ? [{credit, preview}] : [];
  });
}
