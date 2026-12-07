import nspell from "nspell";

let activeLanguage;
let dictionary;
let start;
const cache = new Map();

async function decode(base64) {
  const block = Uint8Array.from(atob(base64), char => char.charCodeAt(0));
  const gzip = new DecompressionStream("gzip");
  const stream = new Blob([block]).stream().pipeThrough(gzip);
  return new Response(stream).text();
}

function hasGermanCompound(text) {
  const noun = /^[A-ZÄÖÜ][a-zäöüß]{6,}$/u;
  if (!noun.test(text) || text.length > 45) return false;
  const memo = new Map();
  function compound(start, remaining) {
    if (memo.has(start * 10 + remaining)) return memo.get(start * 10 + remaining);
    if (start > 0) {
      const ending = text.slice(start);
      if (ending.length >= 3 && dictionary.correct(ending[0].toUpperCase() + ending.slice(1))) return true;
    }
    if (!remaining) return false;
    for (let split = start + 3; split <= text.length - 3; split++) {
      const part = text.slice(start, split);
      if (!dictionary.correct(part[0].toUpperCase() + part.slice(1))) continue;
      for (const join of ["", "s", "es", "n", "en", "er"]) {
        if (text.startsWith(join, split) && compound(split + join.length, remaining - 1)) return true;
      }
    }
    memo.set(start * 10 + remaining, false);
    return false;
  }
  return compound(0, 3);
}

self.onmessage = async ({data}) => {
  const {kind, language, id} = data;
  if (kind === "load") {
    activeLanguage = language;
    cache.clear();
    start = Promise.all([decode(data.aff), decode(data.dic)]).then(([aff, dic]) => nspell({aff, dic}));
    try { dictionary = await start; }
    catch {
      self.postMessage({kind: "error", language});
    }
    return;
  }
  if (kind !== "check" || language !== activeLanguage || !start) return;
  try {
    await start;
    const misspelled = [];
    for (const original of data.words) {
      const word = original.normalize("NFC").replaceAll("’", "'");
      if (!cache.has(word)) {
        const correct = dictionary.correct(word) || language === "de-DE" && hasGermanCompound(word);
        if (cache.size >= 10000) cache.clear();
        cache.set(word, correct);
      }
      if (!cache.get(word)) misspelled.push(original);
    }
    self.postMessage({kind: "result", id, language, misspelled});
  } catch {
    self.postMessage({kind: "error", language});
  }
};
