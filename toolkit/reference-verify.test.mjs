import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import vm from "node:vm";

const source = await readFile(new URL("./toolkit-v035-reference-verify.js", import.meta.url), "utf8");
const first = "10.1234/alpha";
const second = "10.1234/beta";
const title = "Über den Einfluss verschiedener Stichproben auf die Messung";
const author = [{family: "Müller", given: "Johann"}];
const issued = {"date-parts": [[2023]]};
const video = "https://youtu.be/jNQXAC9IVRw";
const videoTitle = "Me at the zoo";
const evidence = (url, title) => ({url, title});
const doiUrl = doi => "https://doi.org/" + doi;
const record = (DOI = first, extra = {}) => ({type: "article-journal", DOI, title, author, issued, publisher: "Fachverlag", ...extra});

function fixture({network} = {}) {
  const calls = [];
  const sandbox = vm.createContext({URL, URLSearchParams, fetch: async (target, options) => {
    const url = new URL(target);
    calls.push({url, options});
    assert.equal(options.credentials, "omit");
    assert.equal(options.redirect, "error");
    assert.equal(options.referrerPolicy, "no-referrer");
    assert.equal(options.headers, undefined);
    return network ? network(url, options) : new Response(null, {status: 404});
  }});
  vm.runInContext(source, sandbox);
  return {verify: async input => JSON.parse(JSON.stringify(await sandbox.toolkitVerifyReferenceCandidates(input))), calls};
}

test("A DOI from the draft matches the exact registry record without relying on search copy", async () => {
  const {verify, calls} = fixture();
  const controller = new AbortController();
  const found = await verify({context: {csl: {DOI: " DOI:10.1234/ALPHA ", author, issued}}, signal: controller.signal,
    lookupIdentifier: ({identifier, provider}, signal) => {
      assert.equal(identifier, first);
      assert.equal(provider, "Crossref");
      assert.equal(signal, controller.signal);
      return record(first, {id: "discard", URL: "javascript:alert(42)"});
    }});
  assert.equal(found[0].certainty, "verified");
  assert.equal(found[0].csl.URL, doiUrl(first));
  assert.equal(found[0].csl.publisher, "Fachverlag");
  assert.equal(found[0].csl.id, undefined);
  assert.deepEqual(calls, []);
});

test("Observed aliases deduplicate, generated title and unsupported URLs do not become citation facts", async () => {
  const {verify, calls} = fixture();
  const found = await verify({context: {csl: {URL: "https://magazine.example/paper"}}, results: {
    candidates: [evidence("https://magazine.example/paper#page", "Fabricated title"), evidence("https://invented.example/", "Fabricated")],
    evidence: [evidence("https://magazine.example/paper?utm_campaign=x", "Printed headline"), evidence("https://magazine.example/paper", "Second headline"),
      evidence("https://name:password@magazine.example/secret", "Secret"), evidence("javascript:alert(1)", "Bad")],
  }});
  assert.deepEqual(found, [{url: "https://magazine.example/paper",
    csl: {type: "webpage", URL: "https://magazine.example/paper", title: "Printed headline"},
    certainty: "review", evidenceTitle: "Printed headline"}]);
  assert.deepEqual(calls, []);
});

test("Matching scholarly title and author corroborate publisher DOI, with text normalization", async () => {
  const {verify} = fixture();
  const link = "https://journals.example/doi/full/" + first;
  const found = await verify({context: {csl: {title: "Uber den Einfluss verschiedener Stichproben auf die Messung", author: [{literal: "Müller, J."}], issued}},
    results: {evidence: [evidence(link, "Short search title")]}, lookupIdentifier: () => record()});
  assert.equal(found[0].certainty, "verified");
  assert.equal(found[0].url, doiUrl(first));
  assert.equal(found[0].csl.title, title);
  assert.equal(found[0].evidenceTitle, "Short search title");
});

test("Conflicting user metadata and unsupported publisher claims stay review-only", async () => {
  const {verify} = fixture();
  const link = "https://journals.example/doi/full/" + first;
  const results = {evidence: [evidence(link, title)]};
  for (const csl of [
    {URL: link}, {DOI: first, title: "Andere Arbeit"}, {title, author: [{literal: "Müller, Jutta"}]}, {DOI: first, issued: {"date-parts": [[2024]]}},
  ]) {
    const found = await verify({context: {csl}, results, lookupIdentifier: () => record(first, {author: [{literal: "Müller, Johann"}]})});
    assert.equal(found[0].certainty, "review");
  }
});

test("Ambiguous DOI matches need review, and a distinct work with an exact publication year may verify", async () => {
  const {verify} = fixture();
  const single = {context: {csl: {title, issued}}, lookupIdentifier: ({identifier}) => record(identifier)};
  const found = await verify({...single, results: {evidence: [evidence(doiUrl(first))]}});
  assert.equal(found[0].certainty, "verified");
  const ambiguous = await verify({...single, results: {evidence: [evidence(doiUrl(first)), evidence(doiUrl(second))]}});
  assert.deepEqual(ambiguous.map(item => item.certainty), ["review", "review"]);
});

test("Open Library URL verifies a book and equivalent ISBNs deduplicate", async () => {
  const {verify} = fixture();
  const link = "https://openlibrary.org/isbn/9780451524935";
  let calls = 0;
  const found = await verify({context: {csl: {URL: link, title: "1984", author: [{literal: "Orwell, George"}]}},
    results: {evidence: [evidence("https://www.worldcat.org/isbn/0451524934")]}, lookupIdentifier: ({identifier, provider}) => {
      calls++;
      assert.equal(provider, "Open Library");
      assert.equal(identifier, "9780451524935");
      return {type: "book", ISBN: "0451524934", title: "1984", author: [{literal: "George Orwell"}]};
    }});
  assert.equal(calls, 1);
  assert.equal(found[0].certainty, "verified");
  assert.equal(found[0].url, link);
});

test("A book edition without an ISBN or year requires review", async () => {
  const {verify} = fixture();
  const book = {type: "book", ISBN: "9780143039433", title: "The Portable Dorothy Parker", author: [{literal: "Dorothy Parker"}]};
  const results = {evidence: [evidence("https://openlibrary.org/isbn/" + book.ISBN)]};
  const found = await verify({context: {csl: {title: book.title, author: book.author}}, results, lookupIdentifier: () => book});
  assert.equal(found[0].certainty, "review");
});

test("A file DOI can prioritize evidence but cannot confirm the source on its own", async () => {
  const {verify} = fixture();
  const queries = [];
  const results = {evidence: [evidence(doiUrl(first)), evidence(doiUrl(second))]};
  const found = await verify({context: {attachmentExcerpt: "Bibliography DOI:10.1234/beta"}, results,
    lookupIdentifier: ({identifier}) => { queries.push(identifier); return record(identifier); }});
  assert.deepEqual(queries, [second, first]);
  assert.deepEqual(found.map(item => item.certainty), ["review", "review"]);
});

test("DataCite provides authoritative metadata when the existing DOI lookup misses", async () => {
  const {verify, calls} = fixture({network: url => {
    assert.equal(url.href, "https://api.datacite.org/dois/" + first);
    return Response.json({data: {type: "dois", attributes: {
      doi: first, types: {resourceTypeGeneral: "Dataset"}, language: "de",
      titles: [{title: "An alternative", titleType: "AlternativeTitle"}, {title}],
      creators: [{givenName: "Johann", familyName: "Müller"}], publisher: {name: "Messarchiv"}, publicationYear: "2023",
    }}});
  }});
  const found = await verify({context: {csl: {DOI: first}}, lookupIdentifier: () => { throw new Error("Missing in Crossref"); }});
  assert.equal(found[0].certainty, "verified");
  assert.equal(found[0].csl.type, "dataset");
  assert.equal(found[0].csl.title, title);
  assert.equal(found[0].csl.publisher, "Messarchiv");
  assert.deepEqual(found[0].csl.author, author);
  assert.equal(calls.length, 1);
});

test("Registry responses with the wrong identifier or misleading paths stay review-only", async () => {
  const {verify, calls} = fixture({network: () => Response.json({data: {type: "dois", attributes: {doi: second, titles: [{title}]}}})});
  const found = await verify({context: {csl: {DOI: first}}, lookupIdentifier: () => record(second)});
  assert.equal(found[0].certainty, "review");
  assert.equal(found[0].csl.title, undefined);
  assert.equal(calls.length, 1);
  const none = await verify({context: {csl: {DOI: "10.1234/../../unrelated"}}});
  assert.deepEqual(none, []);
});

test("Known YouTube links and exact title/channel can verify through the fixed official endpoint", async () => {
  const {verify, calls} = fixture({network: url => {
    assert.equal(url.origin + url.pathname, "https://www.youtube.com/oembed");
    assert.equal(url.searchParams.get("url"), "https://www.youtube.com/watch?v=jNQXAC9IVRw");
    return Response.json({type: "video", provider_name: "YouTube", title: videoTitle, author_name: "jawed"});
  }});
  for (const csl of [{URL: video}, {title: videoTitle, author: [{literal: "Jawed"}]}]) {
    const found = await verify({context: {csl}, results: {evidence: [evidence(video + "?si=tracking", "Search title")]}});
    assert.equal(found[0].certainty, "verified");
    assert.equal(found[0].csl.title, videoTitle);
    assert.deepEqual(found[0].csl.author, [{literal: "jawed"}]);
    assert.equal(found[0].csl.genre, "Video");
  }
  assert.equal(calls.length, 2);
});

test("Opaque YouTube metadata, copied video URLs and unobserved hints are never auto-filled", async () => {
  const {verify, calls} = fixture({network: () => { throw new TypeError("CORS rejection"); }});
  const found = await verify({context: {csl: {URL: video}}, results: {
    evidence: [evidence(video, "Verified search result label"), evidence("https://youtube.com.example.org/watch?v=jNQXAC9IVRw", "Unrelated")],
  }});
  assert.deepEqual(found.map(item => item.certainty), ["review"]);
  assert.equal(found[0].csl.author, undefined);
  assert.equal(calls.length, 1);
  const noKnown = await verify({context: {description: "DOI:10.1234/alpha"}, results: {candidates: [evidence(doiUrl(first))]}});
  assert.deepEqual(noKnown, []);
});

test("Cancelling the in-progress lookup propagates the original abort reason", async () => {
  const {verify, calls} = fixture();
  const controller = new AbortController();
  const task = verify({context: {csl: {DOI: first}}, signal: controller.signal, lookupIdentifier: (_target, signal) =>
    new Promise((resolve, reject) => signal.addEventListener("abort", () => reject(signal.reason), {once: true}))});
  controller.abort();
  await assert.rejects(task, error => error.name === "AbortError");
  assert.deepEqual(calls, []);
});

test("Review results omit incidental raw links and cap explicitly proposed ones", async () => {
  const {verify, calls} = fixture();
  const candidates = Array.from({length: 7}, (_, index) => evidence("https://news.example/edition/" + index, "Candidate " + index));
  const results = {candidates, evidence: [...candidates, evidence("https://other.example/unrelated", "Incidental result")]};
  const found = await verify({results});
  assert.equal(found.length, 5);
  assert.ok(found.every(item => item.certainty === "review" && item.url.startsWith("https://news.example/edition/")));
  assert.deepEqual(await verify({results: {...results, candidates: []}}), []);
  assert.deepEqual(calls, []);
});

test("A user-entered publisher DOI link is eligible even when search offers no result", async () => {
  const {verify} = fixture();
  const publisher = "https://journals.example/doi/full/" + first;
  const found = await verify({context: {csl: {URL: publisher}}, lookupIdentifier: () => record()});
  assert.equal(found[0].certainty, "review");
  assert.equal(found[0].url, doiUrl(first));
  assert.equal(found[0].csl.title, title);
  const distinct = await verify({context: {csl: {URL: "https://commons.datacite.org/doi.org/" + first}}, lookupIdentifier: () => record()});
  assert.equal(distinct[0].certainty, "verified");
});
