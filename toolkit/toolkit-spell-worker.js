import nspell from "nspell";

const languages = ["de-DE", "en-US"];
const dictionaries = new Map();
const verdicts = new Map();
const suggestions = new Map();
const intentionalRepeats = new Set("a as bye can cancan das dem den der die du had haben has have he hee hi ich ihr ihre it ja nein noch no now oh so that was wenn were well wir yes you your zu".split(" "));
const contextWords = {
  "de-DE": new Set("aber als auch auf aus bei bis das dass dem den der des die doch durch ein eine einer eines für gegen haben hat ich ihr ihre im ist kann kein mit muss nach nicht noch nur oder ohne sein sich sind über um und uns vom von vor war was welche wenn werden wie wir wird wurde zu zum zur".split(" ")),
  "en-US": new Set("about after also any are because before been both but can could does each every for from had has have how into just more most must only other our shall should some than that the their them then there these they this those through too under until upon was were what when where which while will with would you your".split(" ")),
};


// Closed-class cues recognize a switch of language, without pretending to have
// a dictionary for that language. A single foreign word or cue is insufficient.
const unspacedForeignScript = /^[\p{Script_Extensions=Han}\p{Script_Extensions=Hiragana}\p{Script_Extensions=Katakana}\p{Script_Extensions=Thai}\p{M}]{4,}$/u;
const otherLanguageCues = [
  ["bonjour bonsoir merci beaucoup allez vous nous voudrais avec chez sommes cette comme donc quoi toujours pourquoi quand c'est j'ai français française après enfin bien", "le la les du au des un une qui que où pour pas par ce ces mes ses sont est très"],
  ["hola gracias buenos buenas estamos quiero necesito eres cómo dónde ahora cuando mañana hasta muchas pueden nosotros ustedes español española también después", "el los las un una unos unas que de del al en para por no si con muy está este esta eso"],
  ["buongiorno buonasera grazie ciao siamo vorrei questo questa anche allora adesso nella nello dove come perché possono delle molto oggi domani italiano italiana", "il lo la gli le un una dei con che per tra fra non più così qui sono"],
  ["olá obrigado obrigada você vocês são não também então pode fazer hoje amanhã nosso nossa português portuguesa até muito depois", "os as uma uns umas que do da dos das pelo pela para por com são seu sua"],
  ["bedankt goedemorgen goedendag jullie alstublieft graag moeten kunnen deze zullen zijn geweest wordt heeft omdat terwijl nederlands vandaag morgen", "de het een en naar met ook niet voor hoe wat zij dat van dit als"],
].map(([strong, weak]) => [new Set(strong.split(" ")), new Set(weak.split(" "))]);

function foreignSpans(batch) {
  const skip = new Set();
  let first = 0;
  for (let index = 0; index <= batch.length; index++) {
    if (batch[index]?.nonLatin) {
      if (unspacedForeignScript.test(batch[index].lower)) skip.add(index);
      continue;
    }
    if (index - first >= 2) for (let p = first; p < index; p++) skip.add(p);
    first = index + 1;
  }
  for (const [strong, weak] of otherLanguageCues) {
    let cues = [];
    const finish = () => {
      if (cues.length < 2 || new Set(cues.map(index => batch[index].lower)).size < 2 ||
          !cues.some(index => strong.has(batch[index].lower) && !batch[index].correct)) return;
      const firstCue = cues[0];
      const lastCue = cues.at(-1);
      // A word immediately before or after a recognized phrase may be its noun/verb.
      // Known German/English words and explicit language cues form hard boundaries.
      const first = firstCue > 0 && !batch[firstCue - 1].correct && !batch[firstCue - 1].evidence ? firstCue - 1 : firstCue;
      const last = lastCue + 1 < batch.length && !batch[lastCue + 1].correct && !batch[lastCue + 1].evidence ? lastCue + 1 : lastCue;
      if (last - first < 2) return;
      for (let index = first; index <= last; index++) skip.add(index);
    };
    for (const [index, item] of batch.entries()) {
      const cue = strong.has(item.lower) || weak.has(item.lower);
      if (cues.length && (index - cues.at(-1) > 3 || Math.abs(item.evidence) >= 3 && !cue)) {
        finish();
        cues = [];
      }
      if (cue) cues.push(index);
    }
    finish();
  }
  return skip;
}

async function decode(base64) {
  const block = Uint8Array.from(atob(base64), char => char.charCodeAt(0));
  const gzip = new DecompressionStream("gzip");
  const stream = new Blob([block]).stream().pipeThrough(gzip);
  return new Response(stream).text();
}

function dictionaryWithHomographs(aff, dic) {
  const flags = Object.fromEntries([...aff.matchAll(/^(FORBIDDENWORD|ONLYINCOMPOUND|NEEDAFFIX)\s+(\S+)/gmu)]
    .map(([, directive, flag]) => [directive, flag]));
  const spellings = new Map();
  const duplicate = 1;
  const standalone = 2;
  const forbidden = 4;
  for (const line of dic.split("\n")) {
    const entry = /^([^/\t]+?)(?:\/([^\s]+))?(?:\t|$)/u.exec(line);
    if (!entry || !/\p{L}/u.test(entry[1])) continue;
    const [, word, wordFlags = ""] = entry;
    const flag = name => flags[name] && wordFlags.includes(flags[name]);
    const allowed = !(flag("FORBIDDENWORD") || flag("ONLYINCOMPOUND") || flag("NEEDAFFIX"));
    const previous = spellings.get(word);
    spellings.set(word, (previous ?? 0) | (previous !== undefined ? duplicate : 0) |
      (allowed ? standalone : 0) | (flag("FORBIDDENWORD") ? forbidden : 0));
  }
  // Some Hunspell stems have multiple entries and only one allows the bare form.
  // Keep the allowed homograph when nspell has kept the compound-only variant.
  const literals = new Set();
  for (const [word, type] of spellings) {
    if ((type & duplicate) && (type & standalone) && !(type & forbidden)) literals.add(word);
  }
  return {engine: nspell({aff, dic}), literals};
}

function remember(cache, key, value, limit) {
  if (cache.size >= limit) cache.delete(cache.keys().next().value);
  cache.set(key, value);
  return value;
}

function normalize(word) {
  return word.normalize("NFC").replaceAll("’", "'");
}

function hasGermanCompound(text, dictionary) {
  const noun = /^[A-ZÄÖÜ][a-zäöüß]{6,}$/u;
  if (!noun.test(text) || text.length > 45) return false;
  const memo = new Map();
  const asNoun = part => part[0].toUpperCase() + part.slice(1);
  function compound(start, remaining) {
    const key = start * 10 + remaining;
    if (memo.has(key)) return false;
    const ending = text.slice(start);
    if (start > 0 && ending.length >= 3 && dictionary.correct(asNoun(ending))) return true;
    if (!remaining) return false;
    for (let split = start + 3; split <= text.length - 3; split++) {
      if (!dictionary.correct(asNoun(text.slice(start, split)))) continue;
      for (const join of ["", "s", "es", "n", "en", "er"]) {
        if (text.startsWith(join, split) && compound(split + join.length, remaining - 1)) return true;
      }
    }
    memo.set(key, false);
    return false;
  }
  return compound(0, 3);
}

function dictionaryResult(word, language, loaded) {
  const key = language + ":" + word;
  if (verdicts.has(key)) return verdicts.get(key);
  const {engine, literals} = loaded[language];
  const lower = word.toLowerCase();
  const allowedLiteral = literals.has(word) || word === lower[0]?.toUpperCase() + lower.slice(1) && literals.has(lower);
  return remember(verdicts, key, engine.correct(word) || allowedLiteral || language === "de-DE" && hasGermanCompound(word, engine), 12000);
}

function evidence(word, german, english) {
  const lower = word.toLowerCase();
  if (/[äöüß]/iu.test(word) && german) return 4;
  if (contextWords["de-DE"].has(lower)) return 3;
  if (contextWords["en-US"].has(lower)) return -3;
  if (german === english) return 0;
  return german ? 1 : -1;
}

function languageNear(group, index, hint) {
  let score = hint === "en-US" ? -1 : 1;
  for (let position = Math.max(0, index - 6); position <= Math.min(group.length - 1, index + 6); position++) {
    const weight = Math.abs(position - index) <= 2 ? 3 : 1;
    score += group[position].evidence * weight;
  }
  return score >= 0 ? "de-DE" : "en-US";
}

function mixedCaseWord(word, loaded) {
  const parts = word.split(/(?<=\p{Ll})(?=\p{Lu})|(?<=\p{Lu})(?=\p{Lu}\p{Ll})/u);
  return parts.length > 1 && parts.every(part => part.length >= 2 &&
    languages.some(language => dictionaryResult(part, language, loaded)));
}

function checkGroup(group, mode, hint, loaded) {
  const batch = group.map(original => {
    const word = normalize(original);
    const german = Boolean(loaded["de-DE"] && dictionaryResult(word, "de-DE", loaded));
    const english = Boolean(loaded["en-US"] && dictionaryResult(word, "en-US", loaded));
    const correct = german || english || (mode === "document" && mixedCaseWord(word, loaded));
    return {correct, evidence: evidence(word, german, english), lower: word.toLowerCase(),
      nonLatin: /[^\p{Script_Extensions=Latin}\p{M}']/u.test(word)};
  });
  const foreign = mode === "document" ? foreignSpans(batch) : new Set();
  const errors = [];
  const duplicates = [];
  for (const [index, entry] of batch.entries()) {
    if (foreign.has(index)) continue;
    if (!entry.correct) errors.push({index, language: mode === "document" ? languageNear(batch, index, hint) : mode});
    const prior = batch[index - 1];
    if (entry.correct && prior?.correct && !foreign.has(index - 1) && entry.lower === prior.lower &&
      !intentionalRepeats.has(entry.lower)) duplicates.push(index);
  }
  return {errors, duplicates};
}

function editDistance(left, right) {
  const a = Array.from(left.toLowerCase());
  const b = Array.from(right.toLowerCase());
  let prior;
  let row = b.map((_, index) => index + 1);
  row.unshift(0);
  for (let i = 0; i < a.length; i++) {
    const next = [i + 1];
    for (let j = 0; j < b.length; j++) {
      const swapped = i > 0 && j > 0 && a[i] === b[j - 1] && a[i - 1] === b[j];
      next.push(Math.min(next[j] + 1, row[j + 1] + 1, row[j] + (a[i] === b[j] ? 0 : 1),
        swapped ? prior[j - 1] + 1 : Infinity));
    }
    prior = row;
    row = next;
  }
  return row.at(-1);
}

function suggest(word, mode, preferred, loaded, custom) {
  const normalized = normalize(word);
  const key = `${mode}:${preferred}:${word}`;
  let ranked = suggestions.get(key);
  if (!ranked) {
    const options = new Map();
    for (const [language, dictionary] of Object.entries(loaded)) {
      for (const [index, candidate] of dictionary.engine.suggest(normalized).slice(0, 20).entries()) {
        if (candidate.length > 54 || /[\r\n]/u.test(candidate)) continue;
        let raw = candidate;
        if (/^\p{Ll}\p{Lu}{3,}$/u.test(raw)) {
          const title = raw[0].toUpperCase() + raw.slice(1).toLowerCase();
          if (!dictionary.engine.correct(title)) continue;
          raw = title;
        }
        if (raw === normalized) continue;
        const score = editDistance(normalized, raw) * 10 + index * 0.3 + (language === preferred ? 0 : 4);
        if (!options.has(raw) || options.get(raw) > score) options.set(raw, score);
      }
    }
    ranked = remember(suggestions, key, [...options], 250);
  }
  const options = new Map(ranked);
  for (const raw of custom ?? []) {
    if (typeof raw !== "string" || raw === normalized || raw.length > 48 || !/^\p{L}[\p{L}\p{M}']*$/u.test(raw)) continue;
    if (editDistance(normalized, raw) === 1) options.set(raw, Math.min(options.get(raw) ?? Infinity, 9.5));
  }
  return [...options].sort((a, b) => a[1] - b[1]).slice(0, 5)
    .map(([replacement]) => word.includes("’") ? replacement.replaceAll("'", "’") : replacement);
}

self.onmessage = async ({data}) => {
  const {kind, language, id} = data;
  if (kind === "load") {
    if (!languages.includes(language) || dictionaries.has(language)) return;
    const ready = Promise.all([decode(data.aff), decode(data.dic)]).then(([aff, dic]) => dictionaryWithHomographs(aff, dic));
    dictionaries.set(language, ready);
    try { await ready; }
    catch { self.postMessage({kind: "error", language}); }
    return;
  }
  if (!(kind === "check" || kind === "suggest")) return;
  const relevant = language === "document" ? languages : [language];
  if (!relevant.every(locale => dictionaries.has(locale))) return;
  try {
    const loaded = Object.fromEntries(await Promise.all(relevant.map(async locale => [locale, await dictionaries.get(locale)])));
    if (kind === "suggest") {
      const choices = typeof data.word === "string" && data.word.length <= 48
        ? suggest(data.word, language, data.preferred, loaded, data.custom) : [];
      self.postMessage({kind: "suggestions", id, choices});
    } else {
      const groups = data.groups ?? [data.words];
      const checked = groups.map(group => checkGroup(group, language, data.hint, loaded));
      const errors = checked.map(group => group.errors);
      const duplicates = checked.map(group => group.duplicates);
      // A single word list is also used by the standalone dictionary regression tests.
      const misspelled = data.words && errors[0].map(({index}) => data.words[index]);
      self.postMessage({kind: "result", id, language, errors, duplicates, misspelled});
    }
  } catch { self.postMessage({kind: "error", id, language}); }
};
