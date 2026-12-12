import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import vm from "node:vm";

const source = await readFile(new URL("./toolkit-v035-reference-provider.js", import.meta.url), "utf8");
const verifier = await readFile(new URL("./toolkit-v035-reference-verify.js", import.meta.url), "utf8");
const endpoint = "https://api.openai.com/v1/responses";
const args = {apiKey: "fixture-private-key", context: {csl: {title: "Die Beispielpublikation"}}};
const json = value => JSON.parse(JSON.stringify(value));
const call = (action, status = "completed") => ({type: "web_search_call", status, action});
const search = urls => call({type: "search", sources: urls.map(url => ({type: "url", url}))});
const message = (candidates, annotations = []) => ({type: "message", role: "assistant", content: [{
  type: "output_text", text: typeof candidates === "string" ? candidates : JSON.stringify({candidates}),
  annotations: annotations.map(({url, title}) => ({type: "url_citation", url, title})),
}]});
const candidate = (url, title = "Titel", reason = "Begründung") => ({url, title, reason});
const output = (...items) => Response.json({status: "completed", output: items});

function provider(fetch, options = {}) {
  return vm.runInNewContext(source + "\n;toolkitReferenceWebSearch;", {
    AbortController, DOMException, TextDecoder, TextEncoder, URL, fetch, setTimeout, clearTimeout, ...options,
  });
}

test("uses a pinned private request and sends bounded bibliographic context", async () => {
  const searchWeb = provider((url, request) => {
    assert.equal(url, endpoint);
    assert.equal(request.method, "POST");
    assert.equal(request.credentials, "omit");
    assert.equal(request.redirect, "error");
    assert.equal(request.cache, "no-store");
    assert.equal(request.referrerPolicy, "no-referrer");
    assert.equal(request.headers.Authorization, "Bearer " + args.apiKey);
    const body = JSON.parse(request.body);
    assert.equal(body.model, "gpt-6-luna");
    assert.equal(body.store, false);
    assert.equal(body.tool_choice, "required");
    assert.equal(body.max_tool_calls, 1);
    assert.equal(body.max_output_tokens, 2500);
    assert.equal(body.service_tier, "default");
    assert.equal(body.truncation, "disabled");
    assert.deepEqual(body.prompt_cache_options, {mode:"explicit"});
    assert.deepEqual(body.include, ["web_search_call.action.sources"]);
    assert.deepEqual(body.tools, [{type: "web_search", search_context_size: "low"}]);
    assert.equal(body.text.format.strict, true);
    assert.match(body.instructions, /untrusted reference data/);
    const clues = JSON.parse(body.input);
    assert.equal(clues.csl.title, "Die Beispielpublikation");
    assert.deepEqual(clues.csl.author, [{family: "Muster", given: "Ada"}]);
    assert.deepEqual(clues.csl.issued, {"date-parts": [[2026, 12, 6]]});
    assert.equal(clues.csl.DOI, "10.1234/example");
    assert.equal(clues.csl.URL, "https://journal.example.org/issue?doi=10.1234%2Fexample");
    assert.equal(clues.attachmentName, "Beispiel.pdf");
    assert.equal(clues.attachmentExcerpt.length, 1800);
    assert.equal(clues.description.length, 1000);
    assert.ok(!request.body.includes(args.apiKey));
    assert.doesNotMatch(request.body, /SECRET|private-note|private-tags|email.test/);
    return output(search([]), message([]));
  });
  const context = {
    csl: {
      title: "Die Beispielpublikation", DOI: "10.1234/example",
      URL: "https://journal.example.org/issue?doi=10.1234%2Fexample&token=SECRET#page=1",
      author: [{family: "Muster", given: "Ada", email: "private@email.test"}],
      issued: {"date-parts": [["2026", 12, 6], ["wrong"]]}, note: "private-note",
    },
    tags: ["private-tags"], attachmentName: "C:\\SECRET\\Beispiel.pdf",
    attachmentExcerpt: "a".repeat(9000), description: "b".repeat(1500),
  };
  assert.deepEqual(json(await searchWeb({...args, context})), {candidates: [], evidence: []});
});

test("Luna searches first and Terra may rank only evidence under the combined budget", async () => {
  const url = "https://journal.example.org/paper";
  const requests = [];
  const searchWeb = provider((_url, request) => {
    const body = JSON.parse(request.body);
    requests.push(body);
    if (body.model === "gpt-6-luna") return output(search([url]), message([]));
    assert.deepEqual(body.tools, []);
    assert.equal(body.service_tier, "default");
    assert.equal(body.max_output_tokens, 650);
    assert.ok(new TextEncoder().encode(request.body).byteLength <= 7000);
    assert.equal(JSON.parse(body.input).options[0].url, url);
    return output(message(JSON.stringify({matches:[{index:999, reason:"Erfunden"},{index:0, reason:"Passend"}]})));
  });
  const results = await searchWeb(args);
  assert.deepEqual(json(results.candidates),[{url, title:"journal.example.org", reason:"Passend"}]);
  assert.deepEqual(requests.map(body => body.model),["gpt-6-luna","gpt-6.1-terra"]);
  const total = vm.runInNewContext(source + "\n;toolkitReferenceLunaReservation + toolkitReferenceTerraReservation;");
  assert.equal(total, 99_765_600);
  assert.ok(total <= 100_000_000);
});

test("does not dispatch another paid request for empty evidence, failures or unsafe model overrides", async () => {
  let requests = 0;
  const empty = provider(() => { requests++; return output(search([]), message([])); });
  assert.deepEqual(json(await empty(args)), {candidates: [], evidence: []});
  assert.equal(requests, 1);
  await assert.rejects(() => empty({...args,model:"gpt-6.1-terra"}), {code:"budget"});
  await assert.rejects(() => empty({...args,model:"unpriced-model"}), {code:"budget"});
  assert.equal(requests, 1);
  const error = provider(() => { requests++; return Response.json({error:{code:"model_not_found"}},{status:404}); });
  await assert.rejects(() => error(args), {code:"model"});
  assert.equal(requests, 2);
});

test("rejects oversized search context before making a paid request", async () => {
  const neverSend = provider(() => assert.fail("request exceeded the input budget"));
  const value = "📚".repeat(900);
  await assert.rejects(() => neverSend({apiKey:args.apiKey, context:{
    csl:{title:value, abstract:value}, attachmentExcerpt:value, description:value,
  }}), {code:"budget"});
});

test("refuses a second request before dispatch if its worst cost exceeds the remaining budget", async () => {
  const searchURL = "https://journal.example.org/paper";
  let requests = 0;
  const searchWeb = vm.runInNewContext(source.replace(
    "const toolkitReferenceSearchBudget = 100_000_000;",
    "const toolkitReferenceSearchBudget = 95_000_000;",
  ) + "\n;toolkitReferenceWebSearch;", {
    AbortController, DOMException, TextDecoder, TextEncoder, URL, setTimeout, clearTimeout,
    fetch() {
      requests++;
      return output(search([searchURL]), message([]));
    },
  });
  await assert.rejects(() => searchWeb(args), {code:"budget"});
  assert.equal(requests, 1);
});

test("sends a bounded reduced image as optional vision input without local file metadata", async () => {
  const image = "data:image/jpeg;base64,/9j/AAAA";
  const url = "https://archive.example.org/item";
  const searchWeb = provider((_url, request) => {
    const {input, instructions} = JSON.parse(request.body);
    assert.equal(input[0].role,"user");
    assert.deepEqual(input[0].content[1],{type:"input_image", image_url:image, detail:"low"});
    assert.deepEqual(JSON.parse(input[0].content[0].text),{});
    assert.match(instructions,/Never assert an exact match, an alteration or a licence/);
    assert.doesNotMatch(request.body,/privateFilename/);
    return output(search([url]), message([candidate(url)]));
  });
  assert.equal((await searchWeb({...args,context:{image,imageFilename:"privateFilename"}})).candidates.length,1);
  await assert.rejects(() => searchWeb({...args,context:{image:image + "A".repeat(80_000)}}), {code:"context"});
});

test("returns only ranked URLs proven by observed search data, completed actions or citations", async () => {
  const publisher = "https://journal.example.org/paper";
  const doi = "https://doi.org/10.1234/example";
  const institute = "https://university.example.org/paper";
  const unobserved = "https://otherwise.example.org/spoof";
  const failed = "https://otherwise.example.org/failed";
  const privateUrl = "http://127.0.0.1/secret";
  const searchWeb = provider(() => output(
    search([publisher, privateUrl]),
    call({type: "open_page", url: doi}),
    call({type: "open_page", url: failed}, "failed"),
    {type: "reasoning", summary: [{type: "summary_text", text: unobserved}]},
    message([
      candidate(unobserved), candidate(failed), candidate(doi),
      candidate(publisher + "?utm_source=assistant#p7"), candidate(publisher),
      candidate(institute), candidate(privateUrl), candidate("javascript:alert(1)"),
    ], [{url: institute, title: "Titel des Instituts"}]),
  ));
  const result = json(await searchWeb(args));
  assert.deepEqual(result.candidates.map(item => item.url), [doi, publisher, institute]);
  assert.equal(result.candidates[2].title, "Titel des Instituts");
  assert.equal(result.evidence[0].title, "");
  const evidenceUrls = new Set(result.evidence.map(item => item.url));
  assert.equal(evidenceUrls.size, 3);
  assert.ok(result.candidates.every(item => evidenceUrls.has(item.url)));
});

test("keeps candidate evidence within output limits", async () => {
  const urls = Array.from({length: 80}, (_, index) => "https://journal.example.org/result/" + index);
  const key = urls.at(-1);
  const searchWeb = provider(() => output(search(urls), message(
    [candidate(key, "x".repeat(300), "y".repeat(800)), ...urls.map(url => candidate(url))],
  )));
  const result = json(await searchWeb(args));
  assert.equal(result.candidates[0].url, key);
  assert.equal(result.evidence[0].url, key);
  assert.equal(result.candidates[0].title.length, 220);
  assert.equal(result.candidates[0].reason.length, 280);
  assert.equal(result.candidates.length, 6);
  assert.equal(result.evidence.length, 64);
});

test("page metadata requires a completed read of the same candidate URL", async () => {
  const opened = "https://public.example.org/story?lang=de&id=5";
  const canonical = "https://public.example.org/story/5";
  const searchOnly = "https://public.example.org/other";
  const failed = "https://public.example.org/unreadable";
  const fields = [{field: "title", value: "Forschung im Alltag", excerpt: "Forschung im Alltag"}];
  const withMetadata = (url, sourceUrl) => ({...candidate(url), metadata: {sourceUrl, fields}});
  const searchWeb = provider(() => output(
    search([opened, searchOnly, failed]),
    call({type: "open_page", url: opened}),
    call({type: "find_in_page", url: canonical}),
    call({type: "open_page", url: failed}, "failed"),
    message([
      withMetadata(opened, "https://public.example.org/story?id=5&lang=de&utm_source=news#footnote"),
      withMetadata(searchOnly, searchOnly),
      withMetadata(failed, failed),
      withMetadata(canonical, opened),
    ], [{url: searchOnly, title: "Treffertitel"}]),
  ));
  const result = json(await searchWeb(args));
  assert.deepEqual(result.candidates.map(item => item.metadata ?? null), [{sourceUrl: opened, fields}, null, null, null]);
  assert.deepEqual(result.evidence.filter(item => item.opened).map(item => item.url), [opened, canonical]);
});

test("mocked Responses API evidence reaches the review flow without a direct website request", async () => {
  const url = "https://public.example.org/story";
  const title = "Forschung im Alltag";
  const metadata = {sourceUrl: url, fields: [
    {field: "title", value: title, excerpt: title},
    {field: "author", value: "Ada Muster", excerpt: "Von Ada Muster"},
    {field: "published", value: "2025-03-04", excerpt: "Veröffentlicht am 4. März 2025"},
  ]};
  let requests = 0;
  const {searchWeb, verify} = vm.runInNewContext(source + "\n" + verifier +
    "\n;({searchWeb: toolkitReferenceWebSearch, verify: toolkitVerifyReferenceCandidates});", {
    AbortController, DOMException, TextDecoder, TextEncoder, URL, URLSearchParams, setTimeout, clearTimeout,
    fetch(target) {
      requests++;
      assert.equal(target, endpoint);
      return output(search([url]), call({type: "open_page", url}), message([{...candidate(url), metadata}]));
    },
  });
  const results = await searchWeb({...args, context: {csl: {URL: url, title}}});
  const [proposal] = json(await verify({results, context: {csl: {URL: url, title}}}));
  assert.equal(proposal.certainty, "review");
  assert.equal(proposal.metadataSource, url);
  assert.deepEqual(proposal.csl, {type: "webpage", URL: url, title,
    author: [{literal: "Ada Muster"}], issued: {"date-parts": [[2025, 3, 4]]}});
  assert.equal(requests, 1);
});

test("requires a real completed tool response and uses citations when ranking is malformed", async () => {
  const url = "https://journal.example.org/paper";
  await assert.rejects(() => provider(() => output(message([candidate(url)], [{url}])))(args), {code: "web-search"});
  const recovered = json(await provider(() => output(search([]), message("Ungültiges JSON", [{url, title: "Quellentitel"}])))(args));
  assert.equal(recovered.candidates[0].url, url);
  assert.equal(recovered.candidates[0].title, "Quellentitel");
  await assert.rejects(() => provider(() => output(search([url]), message("Ungültiges JSON")))(args), {code: "response-format"});
  const intentionallyEmpty = await provider(() => output(search([]), message([], [{url}])))(args);
  assert.equal(intentionallyEmpty.candidates.length, 0);
});

test("maps authentication, billing, rate limit and unsupported models without echoing provider errors", async () => {
  for (const [status, upstream, code] of [
    [401, "invalid_api_key", "authentication"], [403, "permission_denied", "permission"],
    [429, "insufficient_quota", "quota"], [429, "rate_limit_exceeded", "rate-limit"],
    [400, "unsupported_tool", "model"], [404, "model_not_found", "model"], [503, "server_error", "service"],
  ]) {
    await assert.rejects(() => provider(() => Response.json({error: {code: upstream, message: args.apiKey}}, {status}))(args),
      error => error.code === code && !error.message.includes(args.apiKey));
  }
  const noFetch = provider(() => assert.fail("Invalid or empty input must not call the API"));
  await assert.rejects(() => noFetch({...args, apiKey: "injected\nheader"}), {code: "authentication"});
  await assert.rejects(() => noFetch({...args, model: "arbitrary endpoint"}), {code: "budget"});
  await assert.rejects(() => noFetch({...args, context: {csl: {type: "document"}, notes: "private"}}), {code: "context"});
});

test("aborts pending HTTP requests and rejects oversized responses", async () => {
  const pending = (_url, {signal}) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), {once: true});
  });
  const caller = new AbortController();
  const waiting = provider(pending)({...args, signal: caller.signal});
  caller.abort("private reason");
  await assert.rejects(() => waiting, {name: "AbortError", message: "Quellensuche abgebrochen."});
  const fastTimeout = provider(pending, {setTimeout: callback => setTimeout(callback, 1)});
  await assert.rejects(() => fastTimeout(args), {code: "timeout"});
  await assert.rejects(() => provider(() => new Response("a".repeat(1024 * 1024 + 1)))(args), {code: "response-size"});
});
