const toolkitReferenceVerifyLimits = {candidates: 14, evidence: 60, lookups: 8, dataCite: 5, videos: 3, reviews: 5, results: 12};
const toolkitReferenceVerifyTextFields = [
  "container-title", "publisher", "publisher-place", "volume", "issue", "edition", "ISSN", "language", "genre",
];
const toolkitReferencePageTypes = new Set(["article", "article-journal", "article-magazine", "article-newspaper",
  "chapter", "paper-conference", "entry", "entry-dictionary", "entry-encyclopedia", "review", "review-book"]);
const toolkitReferenceWebTypes = new Set(["webpage", "post", "post-weblog"]);
const toolkitReferenceScopedFields = ["container-title", "publisher", "publisher-place", "volume", "issue",
  "page", "edition", "ISBN", "ISSN", "DOI", "genre", "editor", "translator"];
const toolkitReferenceCrossrefTypes = new Map(Object.entries({
  "journal-article": "article-journal", "book-chapter": "chapter", "book-section": "chapter", "book-part": "chapter",
  "reference-entry": "entry", book: "book", monograph: "book", "edited-book": "book", "reference-book": "book",
  dissertation: "thesis", "proceedings-article": "paper-conference", proceedings: "book",
  report: "report", dataset: "dataset", posted_content: "manuscript", "posted-content": "manuscript",
  "journal-issue": "periodical", journal: "periodical", standard: "standard", "peer-review": "review",
  "other": "document", component: "document",
}));
const toolkitReferenceDataCiteTypes = new Map(Object.entries({
  Audiovisual: "motion_picture", Book: "book", BookChapter: "chapter", Collection: "collection",
  ConferencePaper: "paper-conference", ConferenceProceeding: "book", Dataset: "dataset", Dissertation: "thesis",
  Image: "graphic", Journal: "periodical", JournalArticle: "article-journal", Preprint: "manuscript",
  Report: "report", Software: "software", Standard: "standard",
}));
const toolkitReferencePageStructuredTypes = new Map(Object.entries({
  Article: "article", ScholarlyArticle: "article-journal", NewsArticle: "article-newspaper",
  BlogPosting: "post-weblog", Book: "book", Chapter: "chapter", Report: "report", Dataset: "dataset",
  WebPage: "webpage", TechArticle: "article", Thesis: "thesis",
}));
const toolkitReferenceVerifyTracking = /^(?:utm_[a-z0-9_]+|fbclid|gclid|dclid|mc_cid|mc_eid|yclid|msclkid)$/iu;
const toolkitReferenceVerifyYoutubeHosts = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"]);

function toolkitReferenceVerifyText(value, limit = 500) {
  if (typeof value !== "string" && typeof value !== "number") return "";
  return String(value).slice(0, limit * 2).replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]+/gu, " ").replace(/\s+/gu, " ").trim().slice(0, limit);
}

function toolkitReferencePageType(value) {
  const name = typeof value === "string" ? value.trim().replace(/^https?:\/\/schema\.org\//u, "") : "";
  return toolkitReferencePageStructuredTypes.get(name) || "";
}

function toolkitReferencePdfType(aggregationType, dcType, fallback) {
  const declared = typeof aggregationType === "string" ? aggregationType.trim().toLowerCase() : "";
  const prismTypes = {journal: "article-journal", newspaper: "article-newspaper", magazine: "article-magazine",
    book: "book", report: "report"};
  return (Object.hasOwn(prismTypes, declared) && prismTypes[declared]) || toolkitReferencePageType(dcType) || fallback;
}

function toolkitReferenceSourceType(value, fallback = "document") {
  if (typeof value !== "string") return fallback;
  return toolkitReferenceCrossrefTypes.get(value) ||
    (/^[a-z][a-z_-]{0,47}$/u.test(value) ? value : fallback);
}

function toolkitReferencePublicationPage(value) {
  const text = toolkitReferenceVerifyText(value, 160).replace(/[\p{Pd}\u2212]/gu, "-");
  const token = "(?:[a-z]{0,3}\\d{1,8}[a-z]?|[ivxlcdm]{1,14})";
  const span = `${token}(?:\\s*-\\s*${token})?`;
  if (!new RegExp(`^${span}(?:\\s*[,;]\\s*${span})*$`, "iu").test(text)) return "";
  return text.replace(/\s*-\s*/gu, "–").replace(/\s*[,;]\s*/gu, ", ");
}

function toolkitReferencePageRange(first, last) {
  const start = toolkitReferencePublicationPage(first);
  const end = toolkitReferencePublicationPage(last);
  if (!start) return undefined;
  return end && start !== end && !/[–,]/u.test(start + end) ? start + "–" + end : start;
}

function toolkitReferenceCrossrefCsl(record, doi) {
  const type = toolkitReferenceSourceType(record.type);
  return {
    type, title: record.title[0], author: record.author, editor: record.editor, translator: record.translator,
    DOI: record.DOI, URL: "https://doi.org/" + doi,
    issued: record.published || record.issued || record["published-print"] || record["published-online"],
    "container-title": record["container-title"]?.[0], publisher: record.publisher,
    volume: record.volume, issue: record.issue, ISBN: record.ISBN?.[0], ISSN: record.ISSN?.[0],
    edition: record["edition-number"], language: record.language,
    page: toolkitReferencePageTypes.has(type) ? toolkitReferencePublicationPage(record.page) : undefined,
  };
}

// Keep this operation on the CSL record. The selected source's notes, collections,
// annotations and attachment belong to the enclosing References item.
function toolkitReferenceMergeCsl(current = {}, candidate = {}) {
  const incoming = candidate.csl ?? {};
  const oldType = toolkitReferenceSourceType(current.type);
  const type = toolkitReferenceSourceType(incoming.type, oldType);
  const previousDoi = toolkitReferenceVerifyDoi(current.DOI);
  const nextDoi = toolkitReferenceVerifyDoi(incoming.DOI);
  const previousIsbn = toolkitReferenceVerifyIsbn(current.ISBN);
  const nextIsbn = toolkitReferenceVerifyIsbn(incoming.ISBN);
  const previousUrl = toolkitReferenceVerifyUrl(current.URL)?.url.href;
  const nextUrl = toolkitReferenceVerifyUrl(incoming.URL)?.url.href;
  const sourceUrl = toolkitReferenceVerifyUrl(candidate.metadataSource)?.url.href;
  const sameIdentifier = previousDoi && previousDoi === nextDoi ||
    previousIsbn && nextIsbn && toolkitReferenceVerifyIsbnKey(previousIsbn) === toolkitReferenceVerifyIsbnKey(nextIsbn);
  const newWork = !sameIdentifier && (previousDoi && nextDoi || previousIsbn && nextIsbn ||
    previousUrl && nextUrl && previousUrl !== nextUrl && previousUrl !== sourceUrl);
  const result = {...current};
  if (oldType !== type || newWork) {
    for (const field of toolkitReferenceScopedFields) delete result[field];
  }
  if (newWork) {
    for (const field of ["title", "language", "issued", "author", "accessed", "abstract"]) delete result[field];
  }
  for (const [field, value] of Object.entries(incoming)) {
    if (!["id", "page", "__proto__"].includes(field) && value != null && value !== "" &&
        (!Array.isArray(value) || value.length)) result[field] = value;
  }
  result.type = type;
  if (toolkitReferenceWebTypes.has(type)) {
    for (const field of ["volume", "issue", "page", "edition", "ISBN", "ISSN"]) delete result[field];
  } else if (type === "book") {
    for (const field of ["container-title", "issue", "page", "ISSN"]) delete result[field];
  } else if (toolkitReferencePageTypes.has(type)) {
    const page = toolkitReferencePublicationPage(incoming.page);
    if (candidate.authoritative) {
      if (page) result.page = page;
      else delete result.page;
    }
  } else delete result.page;
  return result;
}

function toolkitReferenceVerifyVideo(url) {
  if (url.port || !toolkitReferenceVerifyYoutubeHosts.has(url.hostname)) return "";
  const parts = url.pathname.split("/").filter(Boolean);
  const id = url.hostname === "youtu.be" && parts.length === 1 ? parts[0] :
    parts[0] === "watch" && parts.length === 1 ? url.searchParams.get("v") :
    ["shorts", "live", "embed"].includes(parts[0]) && parts.length === 2 ? parts[1] : "";
  return /^[\w-]{11}$/u.test(id ?? "") ? id : "";
}

function toolkitReferenceVerifyUrl(value) {
  if (typeof value !== "string" || value.length > 2000 || /[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(value)) return null;
  let url;
  try { url = new URL(value.trim()); } catch { return null; }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
  const video = toolkitReferenceVerifyVideo(url);
  if (video) return {url: new URL("https://www.youtube.com/watch?v=" + video), video};
  url.hash = "";
  for (const key of [...url.searchParams.keys()]) if (toolkitReferenceVerifyTracking.test(key)) url.searchParams.delete(key);
  url.searchParams.sort();
  return {url, video: ""};
}

function toolkitReferenceVerifyDoi(value) {
  if (typeof value !== "string") return "";
  let identifier = value.trim().replace(/^doi:\s*/iu, "");
  const url = toolkitReferenceVerifyUrl(identifier)?.url;
  if (url && ["doi.org", "dx.doi.org"].includes(url.hostname)) {
    try { identifier = decodeURIComponent(url.pathname.slice(1)); } catch { return ""; }
  }
  const valid = /^10\.\d{4,9}\/[a-z\d._;()/:+-]{1,230}$/iu.test(identifier) &&
    identifier.split("/").every(segment => segment && segment !== "." && segment !== "..");
  return valid ? identifier.toLowerCase() : "";
}

function toolkitReferenceVerifyIsbn(value) {
  if (typeof value !== "string") return "";
  const isbn = value.trim().replace(/^isbn(?:-1[03])?:?\s*/iu, "").replace(/[\s\p{Pd}]/gu, "").toUpperCase();
  if (/^\d{9}[\dX]$/u.test(isbn)) {
    const total = [...isbn].reduce((sum, digit, index) => sum + (digit === "X" ? 10 : Number(digit)) * (10 - index), 0);
    return total % 11 === 0 ? isbn : "";
  }
  if (!/^97[89]\d{10}$/u.test(isbn)) return "";
  const total = [...isbn].reduce((sum, digit, index) => sum + Number(digit) * (index % 2 ? 3 : 1), 0);
  return total % 10 === 0 ? isbn : "";
}

function toolkitReferenceVerifyIsbnKey(isbn) {
  return isbn.length === 10 ? "978" + isbn.slice(0, 9) : isbn.slice(0, 12);
}

function toolkitReferenceVerifyIdentifier(kind, value) {
  const identifier = kind === "doi" ? toolkitReferenceVerifyDoi(value) : toolkitReferenceVerifyIsbn(value);
  if (!identifier) return null;
  const key = kind === "doi" ? identifier : toolkitReferenceVerifyIsbnKey(identifier);
  return {kind, identifier, key: kind + ":" + key, provider: kind === "doi" ? "Crossref" : "Open Library"};
}

function toolkitReferenceVerifyRegistryUrl(entry) {
  return entry.kind === "doi" ? "https://doi.org/" + entry.identifier.split("/").map(encodeURIComponent).join("/") :
    "https://openlibrary.org/isbn/" + entry.identifier;
}

function toolkitReferenceVerifyIdAtUrl(url, allowEmbedded = true) {
  if (!url || url.port) return null;
  let path;
  try { path = decodeURIComponent(url.pathname); } catch { return null; }
  const host = url.hostname;
  if (["doi.org", "dx.doi.org"].includes(host)) return toolkitReferenceVerifyIdentifier("doi", path.slice(1));
  if (host === "api.crossref.org" && path.startsWith("/works/")) return toolkitReferenceVerifyIdentifier("doi", path.slice(7));
  if (host === "api.datacite.org" && path.startsWith("/dois/")) return toolkitReferenceVerifyIdentifier("doi", path.slice(6));
  if (host === "commons.datacite.org" && path.startsWith("/doi.org/")) return toolkitReferenceVerifyIdentifier("doi", path.slice(9));
  if (["openlibrary.org", "www.openlibrary.org", "search.worldcat.org", "www.worldcat.org", "worldcat.org"].includes(host)) {
    if (path === "/api/books" && host === "openlibrary.org") {
      return toolkitReferenceVerifyIdentifier("isbn", url.searchParams.get("bibkeys"));
    }
    const isbn = /^\/isbn\/([^/]+)\/?$/u.exec(path)?.[1];
    if (isbn) return toolkitReferenceVerifyIdentifier("isbn", isbn);
  }
  // Publisher links often expose a DOI, but the registry still has to identify the work independently.
  if (!allowEmbedded) return null;
  const embedded = /(?:^|\/)doi\/(?:abs\/|full\/|pdf\/|epdf\/|abstract\/)?(10\.[^/]+\/.+)$/iu.exec(path)?.[1];
  return toolkitReferenceVerifyIdentifier("doi", embedded);
}

function toolkitReferenceVerifyNames(source) {
  if (!Array.isArray(source)) return [];
  return source.slice(0, 120).flatMap(name => {
    if (!name || typeof name !== "object") return [];
    const result = {};
    for (const field of ["literal", "family", "given", "suffix", "dropping-particle", "non-dropping-particle"]) {
      const value = toolkitReferenceVerifyText(name[field], 165);
      if (value) result[field] = value;
    }
    return result.literal || result.family || result.given ? [result] : [];
  });
}

function toolkitReferenceVerifyDate(value) {
  const raw = value?.["date-parts"]?.[0];
  if (!Array.isArray(raw)) return null;
  const parts = raw.slice(0, 3).map(Number);
  if (!Number.isInteger(parts[0]) || parts[0] < 1 || parts[0] > 9999) return null;
  if (Number.isInteger(parts[1]) && parts[1] >= 1 && parts[1] <= 12) {
    if (Number.isInteger(parts[2]) && parts[2] >= 1 && parts[2] <= 31) return {"date-parts": [parts]};
    return {"date-parts": [parts.slice(0, 2)]};
  }
  return {"date-parts": [[parts[0]]]};
}

function toolkitReferenceVerifyTokens(value) {
  return toolkitReferenceVerifyText(value).normalize("NFKD").toLowerCase().replace(/\p{M}+/gu, "").replace(/ß/gu, "ss")
    .match(/[\p{L}\p{N}]+/gu) ?? [];
}

function toolkitReferenceVerifyNameIdentity(name) {
  if (name.literal) {
    const parts = name.literal.split(",", 2);
    const tokens = toolkitReferenceVerifyTokens(parts[0]);
    if (parts.length === 2) {
      const given = toolkitReferenceVerifyTokens(parts[1]);
      return {family: tokens, given, literal: [...given, ...tokens].join(" ")};
    }
    return {family: tokens.slice(-1), given: tokens.slice(0, -1), literal: tokens.join(" ")};
  }
  return {family: toolkitReferenceVerifyTokens(name.family), given: toolkitReferenceVerifyTokens(name.given), literal: ""};
}

function toolkitReferenceVerifyNameMatch(left, right) {
  const a = toolkitReferenceVerifyNameIdentity(left);
  const b = toolkitReferenceVerifyNameIdentity(right);
  if (a.literal && a.literal === b.literal) return true;
  if (!a.family.length || !b.family.length) return false;
  const stringA = a.family.join(" ");
  const stringB = b.family.join(" ");
  const ends = a.literal && b.family.length > 1 ? a.literal === stringB || a.literal.endsWith(" " + stringB) :
    b.literal && a.family.length > 1 ? b.literal === stringA || b.literal.endsWith(" " + stringA) : false;
  if (stringA !== stringB && !ends) return false;
  const first = a.given[0];
  const second = b.given[0];
  if (!first || !second) return stringA.length >= 3 && stringB.length >= 3;
  return first === second || (first.length === 1 || second.length === 1) && first[0] === second[0];
}

function toolkitReferenceVerifyCsl(raw, identifier) {
  if (!raw || typeof raw !== "object") return null;
  const title = toolkitReferenceVerifyText(raw.title);
  if (!title) return null;
  const doi = toolkitReferenceVerifyDoi(raw.DOI);
  const isbn = toolkitReferenceVerifyIsbn(raw.ISBN);
  const returned = toolkitReferenceVerifyIdentifier(identifier.kind, identifier.kind === "doi" ? doi : isbn);
  if (returned?.key !== identifier.key) return null;

  const type = toolkitReferenceSourceType(raw.type, identifier.kind === "isbn" ? "book" : "document");
  const csl = {type, title, URL: toolkitReferenceVerifyUrl(raw.URL)?.url.href || toolkitReferenceVerifyRegistryUrl(identifier)};
  if (doi) csl.DOI = doi;
  if (isbn) csl.ISBN = isbn;
  for (const field of toolkitReferenceVerifyTextFields) {
    const value = toolkitReferenceVerifyText(raw[field]);
    if (value) csl[field] = value;
  }
  const page = toolkitReferencePageTypes.has(type) && toolkitReferencePublicationPage(raw.page);
  if (page) csl.page = page;
  for (const role of ["author", "editor", "translator"]) {
    const names = toolkitReferenceVerifyNames(raw[role]);
    if (names.length) csl[role] = names;
  }
  const issued = toolkitReferenceVerifyDate(raw.issued);
  if (issued) csl.issued = issued;
  return csl;
}

function toolkitReferenceVerifyIdentity(draft, csl, identifier, explicit) {
  const known = explicit.filter(entry => entry.kind === identifier.kind);
  if (known.length && !known.some(entry => entry.key === identifier.key)) return 0;
  const draftTitle = toolkitReferenceVerifyTokens(draft.title);
  const recordTitle = toolkitReferenceVerifyTokens(csl.title);
  const matchingTitle = draftTitle.length > 0 && draftTitle.join(" ") === recordTitle.join(" ");
  const expectedNames = toolkitReferenceVerifyNames(draft.author).concat(toolkitReferenceVerifyNames(draft.editor));
  const suppliedNames = (csl.author ?? []).concat(csl.editor ?? []);
  const matchingName = expectedNames.some(left => suppliedNames.some(right => toolkitReferenceVerifyNameMatch(left, right)));
  const expectedYear = toolkitReferenceVerifyDate(draft.issued)?.["date-parts"][0][0];
  const suppliedYear = csl.issued?.["date-parts"][0][0];
  const matchingYear = Boolean(expectedYear && expectedYear === suppliedYear);
  const conflicting = draftTitle.length && !matchingTitle ||
    expectedNames.length && suppliedNames.length && !matchingName ||
    expectedYear && suppliedYear && !matchingYear;
  if (conflicting) return 0;
  if (known.some(entry => entry.key === identifier.key)) return 2;
  if (!matchingTitle) return 0;

  // Without an ISBN, editions of the same book need author and publication year.
  if (identifier.kind === "isbn") return matchingName && matchingYear ? 1 : 0;
  const distinctTitle = draftTitle.length >= 2 && draftTitle.join("").length >= 12;
  const veryDistinctTitle = draftTitle.length >= 4 && draftTitle.join("").length >= 24;
  if (matchingName && (distinctTitle || matchingYear) || matchingYear && veryDistinctTitle && !expectedNames.length) return 1;
  return 0;
}

async function toolkitReferenceVerifyRegistryJson(url, signal, limit) {
  const response = await fetch(url, {method: "GET", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", mode: "cors", signal});
  if (!response.ok || Number(response.headers.get("content-length")) > limit) return null;
  const body = await response.text();
  return body.length <= limit ? JSON.parse(body) : null;
}

async function toolkitReferenceVerifyDataCite(entry, signal) {
  const encoded = entry.identifier.split("/").map(encodeURIComponent).join("/");
  const endpoint = new URL("https://api.datacite.org/dois/" + encoded);
  const response = await toolkitReferenceVerifyRegistryJson(endpoint, signal, 131_072);
  const data = response?.data;
  const fields = data?.attributes;
  if (data?.type !== "dois" || toolkitReferenceVerifyDoi(fields?.doi) !== entry.identifier) return null;
  const titles = Array.isArray(fields.titles) ? fields.titles : [];
  const title = titles.find(item => item?.title && !item.titleType)?.title ?? titles.find(item => item?.title)?.title;
  const author = Array.isArray(fields.creators) ? fields.creators.slice(0, 120).flatMap(name => {
    if (!name || typeof name !== "object") return [];
    if (!name.familyName) return name.name ? [{literal: name.name}] : [];
    return [{family: name.familyName, given: name.givenName}];
  }) : [];
  const year = Number(fields.publicationYear);
  const type = toolkitReferenceDataCiteTypes.get(fields.types?.resourceTypeGeneral) ||
    toolkitReferenceSourceType(fields.types?.citeproc);
  const container = fields.container;
  return {
    DOI: entry.identifier, URL: toolkitReferenceVerifyRegistryUrl(entry), type, title, author,
    ...(Number.isInteger(year) && {issued: {"date-parts": [[year]]}}),
    publisher: fields.publisher?.name ?? fields.publisher, "container-title": container?.title,
    volume: container?.volume, issue: container?.issue, language: fields.language,
    page: toolkitReferencePageRange(container?.firstPage, container?.lastPage),
  };
}

async function toolkitReferenceVerifyYoutubeMetadata(video, signal) {
  const canonical = "https://www.youtube.com/watch?v=" + video;
  const endpoint = new URL("https://www.youtube.com/oembed");
  endpoint.search = new URLSearchParams({url: canonical, format: "json"});
  const data = await toolkitReferenceVerifyRegistryJson(endpoint, signal, 16_384);
  const title = toolkitReferenceVerifyText(data?.title);
  const author = toolkitReferenceVerifyText(data?.author_name, 165);
  if (data?.provider_name !== "YouTube" || data.type !== "video" || !title || !author) return null;
  return {type: "webpage", genre: "Video", title, author: [{literal: author}], URL: canonical};
}

function toolkitReferenceVerifyYoutubeIdentity(draft, csl, video, explicitVideo) {
  if (explicitVideo && explicitVideo !== video) return 0;
  const title = toolkitReferenceVerifyTokens(draft.title).join(" ");
  const channel = toolkitReferenceVerifyTokens(csl.author[0].literal).join(" ");
  const sameTitle = title && title === toolkitReferenceVerifyTokens(csl.title).join(" ");
  const authors = toolkitReferenceVerifyNames(draft.author);
  const sameAuthor = authors.some(name => toolkitReferenceVerifyTokens(name.literal || [name.given, name.family].filter(Boolean).join(" ")).join(" ") === channel);
  if (title && !sameTitle || authors.length && !sameAuthor) return 0;
  return explicitVideo === video ? 2 : sameTitle && sameAuthor ? 1 : 0;
}

function toolkitReferenceVerifyHintIds(context) {
  const hintIds = new Map();
  function add(kind, value) {
    const parsed = toolkitReferenceVerifyIdentifier(kind, value);
    if (parsed) hintIds.set(parsed.key, parsed);
  }
  const structured = Array.isArray(context.fileHints) ? context.fileHints.slice(0, 3) : [context.fileHints];
  for (const hint of structured) {
    add("doi", hint?.DOI ?? hint?.doi);
    add("isbn", hint?.ISBN ?? hint?.isbn);
  }
  for (const hint of [context.attachmentName, context.attachmentExcerpt, context.description]) {
    const head = typeof hint === "string" ? hint.slice(0, 1800) : "";
    for (const match of head.matchAll(/(?:^|[\s(])doi:\s*(10\.\d{4,9}\/[a-z\d._;()/:+-]+)/giu)) {
      add("doi", match[1]);
    }
    for (const match of head.matchAll(/(?:^|[\s(])isbn(?:-1[03])?:?\s*((?:[\dX][\s-]?){10,13})/giu)) {
      add("isbn", match[1]);
    }
  }
  return [...hintIds.values()].slice(0, 3);
}

function toolkitReferenceVerifyPublicPage(url) {
  const host = url.hostname.replace(/\.$/u, "");
  return !url.port && host.includes(".") && !host.includes(":") && !/^\d+(?:\.\d+){3}$/u.test(host) &&
    !/\.(?:localhost|local|internal|test|invalid|example|onion)$/iu.test(host);
}

function toolkitReferenceVerifyPageWords(text) {
  return text.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "").match(/[\p{L}\p{N}]+/gu) ?? [];
}

function toolkitReferenceVerifyPageDate(value, excerpt, language) {
  if (!/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/u.test(value)) return null;
  if (/\b(?:dateModified|last.modified|last updated|updated|aktualisiert|mise a jour)\b/iu
    .test(excerpt.normalize("NFKD").replace(/\p{M}/gu, ""))) return null;
  const parts = value.split("-").map(Number);
  const [year, month, day] = parts;
  if (!year) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.valueOf()) || day && day !== date.getUTCDate()) return null;
  const words = toolkitReferenceVerifyPageWords(excerpt).filter(word => !["de", "del", "den", "of"].includes(word));
  const yearText = value.slice(0, 4);
  if (!words.includes(yearText)) return null;
  if (!month || new RegExp(`(?:^|\\D)${value}(?!\\d)`, "u").test(excerpt)) return {"date-parts": [parts]};

  const months = new Set();
  for (const locale of new Set([language, "de", "en"].filter(Boolean))) {
    for (const width of ["long", "short"]) {
      try {
        const label = new Intl.DateTimeFormat(locale, {month: width, timeZone: "UTC"}).format(date);
        const tokens = toolkitReferenceVerifyPageWords(label);
        if (tokens.length === 1 && /\p{L}/u.test(tokens[0])) months.add(tokens[0]);
      } catch { /* the page language may not be a supported locale */ }
    }
  }
  const days = new Set([String(day), String(day).padStart(2, "0")]);
  const localized = day && excerpt.match(/\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/u);
  if (localized && localized[3] === yearText && Number(localized[1]) === day && Number(localized[2]) === month) {
    return {"date-parts": [parts]};
  }
  const corroborated = words.some((word, i) => {
    if (!months.has(word)) return false;
    if (!day) return words[i - 1] === yearText || words[i + 1] === yearText;
    return days.has(words[i - 1]) && words[i + 1] === yearText ||
      days.has(words[i + 1]) && (words[i + 2] === yearText || words[i - 1] === yearText);
  });
  return corroborated ? {"date-parts": [parts]} : null;
}

function toolkitReferenceVerifyPageMetadata(metadata, page, evidence) {
  if (!page.opened || !toolkitReferenceVerifyPublicPage(page.url) ||
      toolkitReferenceVerifyUrl(metadata?.sourceUrl)?.url.href !== page.url.href || !Array.isArray(metadata.fields)) return null;
  const names = {type: "type", title: "title", author: "author", published: "issued", site: "container-title",
    publisher: "publisher", edition: "edition", language: "language", canonical: "URL"};
  const observed = new Map();
  for (const item of metadata.fields.slice(0, 24)) {
    const field = typeof item?.field === "string" && Object.hasOwn(names, item.field) ? names[item.field] : "";
    if (!field || typeof item.value !== "string" || typeof item.excerpt !== "string") continue;
    const limit = field === "URL" ? 1800 : 480;
    if (item.value.length > limit || item.excerpt.length > Math.max(limit, 640)) continue;
    const value = toolkitReferenceVerifyText(item.value, limit);
    const excerpt = toolkitReferenceVerifyText(item.excerpt, Math.max(limit, 640));
    const words = toolkitReferenceVerifyPageWords(value).join(" ");
    if (!words || !excerpt) continue;
    const excerptWords = " " + toolkitReferenceVerifyPageWords(excerpt).join(" ") + " ";
    const phrase = " " + words + " ";
    const corroborated = field === "URL" ? excerpt.includes(value) && /\bcanonical\b/iu.test(excerpt.replace(value, "")) :
      field === "issued" || excerptWords.includes(phrase);
    if (!corroborated) continue;
    if (field === "publisher" && !/\b(?:publisher|verlag|editeur|edizione|editore|editorial|editora|uitgever)\b/u
      .test(excerptWords.replace(phrase, " "))) continue;
    if (field === "type" && !/(?:["']@type["']\s*:|itemtype\s*=)/iu.test(excerpt)) continue;
    if (!observed.has(field)) observed.set(field, new Map());
    observed.get(field).set(value, excerpt);
  }

  const csl = {};
  const language = observed.get("language");
  if (language?.size === 1) {
    const [value] = language.keys();
    if (/^[a-z]{2,3}(?:-[a-z\d]{2,8}){0,3}$/iu.test(value)) csl.language = value;
  }
  for (const [field, values] of observed) {
    if (field === "language") continue;
    if (field === "author") {
      csl.author = [...values.keys()].slice(0, 12).map(literal => ({literal}));
      continue;
    }
    if (values.size !== 1) continue;
    const [[value, excerpt]] = values;
    if (field === "type") {
      const type = toolkitReferencePageType(value);
      if (type) csl.type = type;
    } else if (field === "issued") {
      const date = toolkitReferenceVerifyPageDate(value, excerpt, csl.language);
      if (date) csl.issued = date;
    } else if (field === "URL") {
      const canonical = toolkitReferenceVerifyUrl(value)?.url;
      if (canonical?.origin === page.url.origin && canonical.href !== page.url.href &&
          evidence.get(canonical.href)?.opened) csl.URL = canonical.href;
    } else csl[field] = value;
  }
  return Object.keys(csl).length ? csl : null;
}

function toolkitReferenceVerifyObserved(results) {
  const evidence = new Map();
  const items = Array.isArray(results?.evidence) ? results.evidence.slice(0, toolkitReferenceVerifyLimits.evidence) : [];
  for (const source of items) {
    const parsed = toolkitReferenceVerifyUrl(source?.url);
    if (!parsed) continue;
    const url = parsed.url.href;
    const title = toolkitReferenceVerifyText(source.title);
    const existing = evidence.get(url);
    evidence.set(url, {...parsed, title: existing?.title || title, opened: existing?.opened || source.opened === true});
  }
  const candidates = Array.isArray(results?.candidates) ? results.candidates.slice(0, toolkitReferenceVerifyLimits.candidates) : [];
  const observed = new Map();
  for (const candidate of candidates) {
    const url = toolkitReferenceVerifyUrl(candidate?.url)?.url.href;
    const page = evidence.get(url);
    if (!page || observed.has(url)) continue;
    const metadata = toolkitReferenceVerifyPageMetadata(candidate.metadata, page, evidence);
    observed.set(url, {...page, proposed: true, metadata});
  }
  for (const [url, source] of evidence) if (observed.size < toolkitReferenceVerifyLimits.candidates && !observed.has(url)) observed.set(url, source);
  return [...observed.values()];
}

async function toolkitVerifyReferenceCandidates({context = {}, results, signal, lookupIdentifier} = {}) {
  signal?.throwIfAborted();
  const draft = context?.csl ?? context ?? {};
  const draftUrl = toolkitReferenceVerifyUrl(draft.URL);
  const explicitByKind = [
    toolkitReferenceVerifyIdentifier("doi", draft.DOI), toolkitReferenceVerifyIdentifier("isbn", draft.ISBN),
    toolkitReferenceVerifyIdAtUrl(draftUrl?.url, false),
  ].filter(Boolean);
  const explicit = [...new Map(explicitByKind.map(entry => [entry.key, entry])).values()];
  const explicitVideo = draftUrl?.video;
  const observed = toolkitReferenceVerifyObserved(results);
  const hintIds = new Set(toolkitReferenceVerifyHintIds(context ?? {}).map(entry => entry.key));
  const candidates = new Map();

  function addIdentifier(entry, title = "", canReview = false) {
    const current = candidates.get(entry.key);
    candidates.set(entry.key, {entry: current?.entry ?? entry, title: current?.title || title, canReview: current?.canReview || canReview});
  }

  for (const entry of explicit) addIdentifier(entry, "", true);
  const draftEntry = toolkitReferenceVerifyIdAtUrl(draftUrl?.url);
  if (draftEntry) addIdentifier(draftEntry, "", true);
  if (draftUrl && !draftEntry) {
    const url = draftUrl.url.href;
    candidates.set(url, {url, title: "", video: explicitVideo, canReview: true});
  }
  const proposed = observed.map(source => ({source, entry: toolkitReferenceVerifyIdAtUrl(source.url)}));
  // Attachment clues prioritize already-observed registry records without claiming their identity.
  for (const {source, entry} of proposed) if (entry && hintIds.has(entry.key)) addIdentifier(entry, source.title, source.proposed);
  for (const {source, entry} of proposed) {
    if (entry) addIdentifier(entry, source.title, source.proposed);
    else {
      const url = source.url.href;
      if (source.proposed || source.video || candidates.has(url)) {
        candidates.set(url, {url, title: source.title, video: source.video, metadata: source.metadata,
          canReview: Boolean(source.proposed || candidates.get(url)?.canReview)});
      }
    }
  }

  async function lookup(operation) {
    try {
      const value = await operation();
      signal?.throwIfAborted();
      return value;
    } catch {
      signal?.throwIfAborted();
      return null;
    }
  }

  let lookups = 0;
  let dataCite = 0;
  let videos = 0;
  const ranked = await Promise.all([...candidates.values()].map(async ({entry, url, title, video, metadata, canReview}) => {
    const evidence = title ? {evidenceTitle: title} : {};
    if (!entry) {
      const authoritative = video && videos++ < toolkitReferenceVerifyLimits.videos ?
        await lookup(() => toolkitReferenceVerifyYoutubeMetadata(video, signal)) : null;
      const webpage = !video && metadata;
      const csl = authoritative ?? {type: "webpage", URL: url, ...(title && {title}), ...(video && {genre: "Video"}), ...webpage};
      return {url: csl.URL, csl, canReview, rank: authoritative ? toolkitReferenceVerifyYoutubeIdentity(draft, csl, video, explicitVideo) : 0,
        ...evidence, ...(webpage && {metadataSource: url}), ...(authoritative && {authoritative: true})};
    }

    const registry = toolkitReferenceVerifyRegistryUrl(entry);
    const raw = typeof lookupIdentifier === "function" && lookups++ < toolkitReferenceVerifyLimits.lookups ?
      await lookup(() => lookupIdentifier({identifier: entry.identifier, provider: entry.provider}, signal)) : null;
    let csl = toolkitReferenceVerifyCsl(raw, entry);
    if (!csl && entry.kind === "doi" && (explicit.some(item => item.key === entry.key) || dataCite++ < toolkitReferenceVerifyLimits.dataCite)) {
      csl = toolkitReferenceVerifyCsl(await lookup(() => toolkitReferenceVerifyDataCite(entry, signal)), entry);
    }
    if (csl) return {url: registry, csl, canReview: true, authoritative: true,
      rank: toolkitReferenceVerifyIdentity(draft, csl, entry, explicit), ...evidence};
    return {url: registry, csl: {type: entry.kind === "isbn" ? "book" : "document", URL: registry, ...(title && {title}),
      [entry.kind === "isbn" ? "ISBN" : "DOI"]: entry.identifier}, rank: 0, canReview, ...evidence};
  }));
  signal?.throwIfAborted();

  const inferred = ranked.filter(item => item.rank === 1).length;
  const exact = ranked.some(item => item.rank === 2);
  const verified = [];
  const review = [];
  for (const {rank, canReview, ...item} of ranked) {
    if (rank === 2 || rank === 1 && !exact && inferred === 1) verified.push({...item, certainty: "verified"});
    else if (canReview || rank === 1) {
      const existing = review.findIndex(match => match.url === item.url);
      const choice = {...item, certainty: "review"};
      if (existing < 0) review.push(choice);
      else if (item.metadataSource && !review[existing].metadataSource) review[existing] = choice;
    }
  }
  return [...verified, ...review.slice(0, toolkitReferenceVerifyLimits.reviews)].slice(0, toolkitReferenceVerifyLimits.results);
}
