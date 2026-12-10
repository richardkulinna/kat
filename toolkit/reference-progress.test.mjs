import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("./toolkit-v035-reference-search.js", import.meta.url), "utf8");

function fakeClock() {
  let now = 0;
  let id = 0;
  const timers = new Map();
  return {
    now: () => now,
    pending: () => timers.size,
    setTimeout(run, delay) {
      timers.set(++id, {run, at: now + delay});
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    advance(milliseconds) {
      const until = now + milliseconds;
      while (timers.size) {
        const [key, next] = [...timers.entries()].sort((a, b) => a[1].at - b[1].at)[0];
        if (next.at > until) break;
        now = next.at;
        timers.delete(key);
        next.run();
      }
      now = until;
    },
  };
}

function fixture(random = 0) {
  const clock = fakeClock();
  const elements = new Map();
  const record = {id: "source-1", csl: {title: "Beispielquelle"}};
  const timeout = new AbortController();
  const element = id => {
    if (!elements.has(id)) elements.set(id, {dataset: {}, value: "", replaceChildren() {}});
    return elements.get(id);
  };
  const hints = element("refs-research-hints");
  const session = {
    origin: "https://tools.kulinna.art",
    headers: {},
    preview: false,
    requests: [],
  };
  const suite = vm.createContext({
    setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout,
    Math: Object.assign(Object.create(Math), {random: () => random}),
    AbortController, AbortSignal: {any: AbortSignal.any, timeout: () => timeout.signal},
    Ne: element, Ah: () => record, _n: () => record, _s: value => value,
    Hm: () => "", Po: () => ({append() {}}),
    document: {documentElement: {hasAttribute: name => name === "data-toolkit-website-preview" && session.preview}},
    location: {get origin() { return session.origin; }},
    toolkitManagedAccountHeaders: async () => session.headers,
    fetch: async (url, options) => {
      session.requests.push({url, options});
      return {ok: true, json: async () => ({candidates: [], evidence: []})};
    },
    toolkitReferenceFixture: {fingerprint: "original", find: null},
  });
  const api = vm.runInContext(source + `
    toolkitReferenceSearchSource = Ah;
    toolkitReferenceSearchFingerprint = () => toolkitReferenceFixture.fingerprint;
    toolkitReferenceSearchResultsClear = () => {};
    toolkitReferenceSearchControls = () => {};
    toolkitReferenceFinderLink = () => "";
    toolkitReferenceFind = (...args) => toolkitReferenceFixture.find(...args);
    ({
      progress: toolkitReferenceSearchProgress,
      start: toolkitReferenceSearchStart,
      managed: toolkitManagedReferenceSearch,
      abort: () => toolkitReferenceSearchState.request.controller.abort(),
      inputs: toolkitReferenceFixture
    });`, suite);
  hints.value = "";
  return {api, clock, element, session, timeout};
}

test("starts at zero and changes ceilings without jumping between real stages", () => {
  const {api, clock} = fixture();
  const seen = [];
  const meter = api.progress(value => seen.push(value), new AbortController().signal);
  meter.stage("prepare");
  assert.deepEqual(seen, [0]);
  clock.advance(125);
  assert.deepEqual(seen, [0, 4]);
  for (const phase of ["registry", "pdf", "pdfRegistry", "commons", "ai"]) meter.stage(phase);
  assert.deepEqual(seen, [0, 4]);
  clock.advance(375);
  assert.deepEqual(seen, [0, 4, 8, 12, 16]);
  meter.stop();
  assert.equal(clock.pending(), 0);
});

test("sampled thresholds use the exact endpoints and slow the increment cadence", () => {
  for (const [random, threshold] of [[0, 70], [.49, 77], [.999999, 85]]) {
    const {api, clock} = fixture(random);
    const seen = [];
    const meter = api.progress(value => seen.push([clock.now(), value]), new AbortController().signal);
    meter.stage("ai");
    const arrival = Math.ceil(threshold / 4) * 125;
    clock.advance(arrival);
    assert.deepEqual(seen.at(-1), [arrival, threshold]);
    clock.advance(719);
    assert.deepEqual(seen.at(-1), [arrival, threshold]);
    clock.advance(1);
    assert.deepEqual(seen.at(-1), [arrival + 720, threshold + 1]);
    meter.stage("verify");
    clock.advance(720);
    assert.deepEqual(seen.at(-1), [arrival + 1440, threshold + 2]);
    clock.advance(110000);
    assert.equal(seen.at(-1)[1], 99);
    assert.equal(clock.pending(), 0);
  }
});

test("consecutive searches use different slowdown thresholds even with the same random draw", () => {
  const {api, clock} = fixture();
  for (const threshold of [70, 71, 70]) {
    const seen = [];
    const meter = api.progress(value => seen.push(value), new AbortController().signal);
    meter.stage("ai");
    clock.advance(Math.ceil(threshold / 4) * 125);
    assert.equal(seen.at(-1), threshold);
    meter.stop();
  }
});

test("an early AI response starts verification promptly and respects the same threshold", () => {
  const {api, clock} = fixture(.999999);
  const values = [];
  const meter = api.progress(value => values.push(value), new AbortController().signal);
  meter.stage("ai");
  clock.advance(125);
  meter.stage("verify");
  clock.advance(2625);
  assert.equal(values.at(-1), 85);
  clock.advance(719);
  assert.equal(values.at(-1), 85);
  clock.advance(1);
  assert.equal(values.at(-1), 86);
});

test("completion reaches 100 only after findings are available", async () => {
  const {api, clock, element} = fixture();
  let resolve;
  api.inputs.find = (_source, _clues, _signal, stage) => {
    stage("KI sucht nach dem Original im Web …", "ai");
    return new Promise(done => { resolve = done; });
  };
  const search = api.start();
  assert.equal(element("refs-research-progress").value, 0);
  assert.equal(element("refs-research-status").textContent, "KI sucht nach dem Original im Web …");
  clock.advance(110000);
  assert.equal(element("refs-research-progress").value, 94);
  assert.equal(element("refs-research-progress-wrap").hidden, false);
  resolve({message: "Keine belegte Originalquelle gefunden."});
  await search;
  assert.equal(element("refs-research-progress").value, 100);
  assert.equal(element("refs-research-progress-wrap").hidden, false);
  assert.equal(clock.pending(), 0);
});

test("cancellation, timeout, failure, stale source, and missing input never show completion", async () => {
  for (const outcome of ["cancel", "timeout", "error", "stale", "needsInput"]) {
    const {api, clock, element, timeout} = fixture();
    let settle;
    api.inputs.find = (_source, _clues, signal) => new Promise((resolve, reject) => {
      settle = resolve;
      if (outcome === "error") settle = () => reject(new Error("Fehler beim Anbieter."));
      signal.addEventListener("abort", () => reject(signal.reason), {once: true});
    });
    const search = api.start();
    clock.advance(250);
    const prior = element("refs-research-progress").value;
    if (outcome === "cancel") api.abort();
    else if (outcome === "timeout") timeout.abort(new DOMException("Zeitüberschreitung", "TimeoutError"));
    else {
      if (outcome === "stale") api.inputs.fingerprint = "different";
      settle({message: "Keine Fundstelle.", needsInput: outcome === "needsInput"});
    }
    await search;
    assert.equal(element("refs-research-progress-wrap").hidden, true, outcome);
    assert.equal(element("refs-research-progress").value, prior, outcome);
    assert.ok(element("refs-research-status").textContent.length > 0, outcome);
    clock.advance(5000);
    assert.equal(clock.pending(), 0, outcome);
    assert.equal(element("refs-research-progress").value, prior, outcome);
  }
});


test("the managed search sends evidence only to the Toolkit account service", async () => {
  const {api, session} = fixture();
  const context = {csl: {title: "Beispielquelle"}};
  const signal = new AbortController().signal;
  assert.equal((await api.managed(context, signal)).candidates.length, 0);
  assert.equal(session.requests.length, 1);
  const browser = session.requests[0];
  assert.equal(browser.url, "https://tools.kulinna.art/api/toolkit/account/reference-ai");
  assert.equal(browser.options.credentials, "same-origin");
  assert.equal(browser.options.headers.Authorization, undefined);
  assert.deepEqual(JSON.parse(browser.options.body), context);

  session.origin = "https://toolkit.kulinna.invalid";
  assert.equal((await api.managed(context, signal)).code, "account");
  assert.equal(session.requests.length, 1);
  session.headers = {Authorization: "Bearer toolkit-session-fixture"};
  assert.equal((await api.managed(context, signal)).evidence.length, 0);
  const desktop = session.requests[1];
  assert.equal(desktop.url, browser.url);
  assert.equal(desktop.options.credentials, "omit");
  assert.equal(desktop.options.headers.Authorization, session.headers.Authorization);
  assert.deepEqual(JSON.parse(desktop.options.body), context);

  session.preview = true;
  assert.equal((await api.managed(context, signal)).code, "preview");
  assert.equal(session.requests.length, 2);
});
