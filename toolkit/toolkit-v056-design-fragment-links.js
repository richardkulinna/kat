const toolkitDesignFragmentOfferLifetime = 20 * 60 * 1000;
const toolkitDesignFragmentOffers = new Map();
const toolkitDesignFragmentJobs = new Map();
const toolkitDesignFragmentStates = new WeakMap();
let toolkitDesignFragmentChannel;
let toolkitDesignFragmentPeer;
let toolkitDesignFragmentBusy = false;
let toolkitDesignFragmentTimer;

function toolkitDesignFragmentId(id) {
  return typeof id === "string" && /^[a-z0-9-]{1,90}$/iu.test(id) ? id : "";
}

function toolkitDesignFragmentValues(type, object) {
  if (!object) return null;
  if (type === "text") {
    return typeof object.text === "string" && object.text.length <= 8000 ? {text:Yz(object.text)} : null;
  }
  if (!["rectangle", "ellipse"].includes(type)) return null;
  const {fill, stroke, shapeStyle} = object;
  if (![fill, stroke].every(value => typeof value === "string" && /^#[0-9a-f]{6}$/iu.test(value)) ||
      !["both", "solid", "outline"].includes(shapeStyle)) return null;
  return {fill:fill.toLowerCase(), stroke:stroke.toLowerCase(), shapeStyle};
}

function toolkitDesignFragmentEqual(first, second) {
  return Boolean(first && second) && Object.keys(first).every(key => first[key] === second[key]);
}

function toolkitDesignFragmentOrigin(link) {
  const {documentId, artboardId, layerId, type} = link ?? {};
  if (![documentId, artboardId, layerId].every(toolkitDesignFragmentId) ||
      !["text", "rectangle", "ellipse"].includes(type)) return null;
  return {documentId, artboardId, layerId, type};
}

function toolkitLoadDesignFragmentLink(object, link) {
  const origin = toolkitDesignFragmentOrigin(link);
  const base = origin && toolkitDesignFragmentValues(origin.type, link.base);
  if (base && origin.type === object.type) object.designFragmentLink = {...origin, base};
}

function toolkitDesignFragmentOfferKey() {
  return "design-fragment-offer:v1" + toolkitIsolationChannel();
}

function toolkitOfferDesignFragment(packet, session) {
  if (packet.items.length !== 1) return;
  const item = packet.items[0];
  const layer = item.raw;
  if (!layer.visible || layer.locked || layer.group || layer.captionFor) return;
  const origin = toolkitDesignFragmentOrigin({documentId:session.document.fragmentSourceId,
    artboardId:session.document.artboardId, layerId:layer.id, type:layer.type});
  const base = origin && toolkitDesignFragmentValues(origin.type, layer);
  if (!base) return;
  const token = $e();
  const offer = {...origin, token, base, expires:Date.now() + toolkitDesignFragmentOfferLifetime};
  packet.designFragmentOffer = token;
  const saved = dr([{table:"decks", key:toolkitDesignFragmentOfferKey(), value:offer}]).then(() => offer).catch(() => null);
  toolkitDesignFragmentOffers.set(token, saved);
  if (toolkitDesignFragmentOffers.size > 24) toolkitDesignFragmentOffers.delete(toolkitDesignFragmentOffers.keys().next().value);
  setTimeout(() => toolkitDesignFragmentOffers.delete(token), toolkitDesignFragmentOfferLifetime);
}

async function toolkitReadDesignFragmentOffer(packet) {
  const token = packet.designFragmentOffer;
  if (packet.area !== "design" || packet.items.length !== 1 || !toolkitClipboardValidId(token)) return null;
  let offer = await toolkitDesignFragmentOffers.get(token);
  for (const delay of [0, 40, 100, 250]) {
    if (offer) break;
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    const stored = await Br("decks", toolkitDesignFragmentOfferKey()).catch(() => null);
    if (stored?.token === token) offer = stored;
  }
  const origin = toolkitDesignFragmentOrigin(offer);
  const base = origin && toolkitDesignFragmentValues(origin.type, offer.base);
  if (!base || offer.expires <= Date.now() || packet.items[0].id !== origin.layerId ||
      packet.items[0].type !== origin.type) return null;
  return {...origin, base};
}

function toolkitDesignFragmentFind(link) {
  const matches = kd.filter(session => session.document.fragmentSourceId === link.documentId);
  if (matches.length !== 1) return {state:matches.length ? "ambiguous" : "offline"};
  const session = matches[0];
  const boards = Ax(session.document);
  const boardIndex = boards.findIndex(board => board.artboardId === link.artboardId);
  const board = boards[boardIndex];
  const layer = board?.layers.find(layer => layer.id === link.layerId && layer.type === link.type);
  if (!layer) return {state:"missing"};
  return {state:"available", session, boards, boardIndex, board, layer};
}

function toolkitDesignFragmentApply(query) {
  const origin = toolkitDesignFragmentOrigin(query.link);
  if (!origin) return null;
  const source = toolkitDesignFragmentFind(origin);
  if (source.state === "offline") return null;
  if (source.state !== "available") return {state:source.state};
  const current = toolkitDesignFragmentValues(origin.type, source.layer);
  if (!current) return {state:"incompatible"};
  if (!query.edit) return {state:"available", values:current};
  const base = toolkitDesignFragmentValues(origin.type, query.link.base);
  const edit = toolkitDesignFragmentValues(origin.type, query.edit);
  if (!base || !edit) return {state:"incompatible"};
  const values = {...current};
  for (const key of Object.keys(edit)) {
    if (edit[key] === base[key]) continue;
    if (current[key] !== base[key] && current[key] !== edit[key]) return {state:"conflict"};
    values[key] = edit[key];
  }
  if (!toolkitDesignFragmentEqual(values, current)) {
    if (source.layer.locked || ss && source.session === Re || tc && source.session === Re) return {state:"locked"};
    const {boards, boardIndex, board, session, layer} = source;
    boards[boardIndex] = {...board, layers:board.layers.map(item => item === layer ? {...item, ...values} : item)};
    ec(FT(session.document, boards, session.document.artboardIndex), session.selected, session);
  }
  return {state:"available", values};
}

async function toolkitRequestDesignFragment(link, edit) {
  const query = {link, edit};
  const local = toolkitDesignFragmentApply(query);
  if (local || !toolkitDesignFragmentChannel) return local;
  if (!edit) return (await toolkitSendDesignFragmentQuery(query))?.result;
  const source = await toolkitSendDesignFragmentQuery({link}, null, true);
  if (source?.result?.state !== "available") return source?.result;
  return (await toolkitSendDesignFragmentQuery(query, source.peer))?.result;
}

function toolkitSendDesignFragmentQuery(query, target, discover = false) {
  const id = $e();
  return new Promise(resolve => {
    const sources = new Map();
    const timeout = setTimeout(() => {
      if (sources.size > 1) finish({result:{state:"ambiguous"}});
      else finish(sources.values().next().value ?? null);
    }, discover ? 350 : 650);
    function finish(result) {
      clearTimeout(timeout);
      toolkitDesignFragmentJobs.delete(id);
      resolve(result);
    }
    toolkitDesignFragmentJobs.set(id, message => {
      if (target && message.peer !== target) return;
      if (discover) sources.set(message.peer, message);
      else finish(message);
    });
    toolkitDesignFragmentChannel.postMessage({type:"request", id, query, target});
  });
}

function toolkitPresentDesignFragmentControl(object) {
  const button = toolkitLinkedChartButton("", "settings", "toolkit-linked-chart-control");
  button.title = "Design-Verknüpfung";
  button.setAttribute("aria-label", button.title);
  button.addEventListener("pointerdown", event => event.stopPropagation());
  button.addEventListener("click", event => {
    event.stopPropagation();
    if (!yt().objects.includes(object)) return;
    const state = toolkitDesignFragmentStates.get(object);
    const status = {
      offline:"Design-Quelle ist geschlossen. Änderungen werden bei erneutem Öffnen abgeglichen.",
      missing:"Die Ebene fehlt im Design-Entwurf. Die Folie behält ihre Kopie.",
      conflict:"Die Ebene wurde auf beiden Seiten unterschiedlich geändert. Die Folie behält ihre Bearbeitung.",
      locked:"Die Ebene ist gesperrt oder wird gerade bearbeitet.",
      incompatible:"Die Ebene enthält einen nicht unterstützten Inhalt.",
      ambiguous:"Schließe weitere Kopien des Design-Entwurfs, um die Quelle eindeutig zuzuordnen.",
    }[state] ?? "Text oder Formfarben werden zwischen Design und Present synchronisiert.";
    const {left, bottom} = button.getBoundingClientRect();
    sd({x:left, y:bottom, anchor:button, items:[
      {label:status, icon:"info", disabled:true},
      {label:"Verknüpfung trennen", icon:"unlink", action:() => en(() => { delete object.designFragmentLink; })},
    ]});
  });
  return button;
}

function toolkitScheduleDesignFragmentRefresh() {
  clearTimeout(toolkitDesignFragmentTimer);
  toolkitDesignFragmentTimer = setTimeout(() => void toolkitRefreshDesignFragments().catch(() => {}), 250);
}

async function toolkitRefreshDesignFragments() {
  if (toolkitDesignFragmentBusy || !rh || ld.hidden || document.hidden || qi ||
      Xt.querySelector("textarea, [contenteditable=true]")) return;
  const deck = ze;
  const objects = deck.slides.flatMap(slide => slide.objects.filter(object => object.designFragmentLink)).slice(0, 30);
  if (!objects.length) return;
  toolkitDesignFragmentBusy = true;
  try {
    const responses = await Promise.all(objects.map(async object => {
      const link = object.designFragmentLink;
      const local = toolkitDesignFragmentValues(link.type, object);
      if (!local) return {object, link, local, result:{state:"incompatible"}};
      const edit = !toolkitDesignFragmentEqual(local, link.base) ? local : null;
      const result = await toolkitRequestDesignFragment(link, edit);
      return {object, link, local, edit, result};
    }));
    if (ze !== deck) return;
    let changed = false;
    for (const {object, link, local, edit, result} of responses) {
      if (object.designFragmentLink !== link) continue;
      const state = result?.state ?? "offline";
      if (state === "conflict" && toolkitDesignFragmentStates.get(object) !== state) {
        Yr("Die Design-Ebene wurde in beiden Apps geändert. Deine Bearbeitung bleibt auf der Folie erhalten.");
      }
      toolkitDesignFragmentStates.set(object, state);
      const values = state === "available" && toolkitDesignFragmentValues(link.type, result.values);
      if (!values) continue;
      const now = toolkitDesignFragmentValues(link.type, object);
      if (!toolkitDesignFragmentEqual(now, local) || qi || Xt.querySelector("textarea, [contenteditable=true]")) {
        if (edit && !toolkitDesignFragmentEqual(link.base, values)) {
          object.designFragmentLink = {...link, base:values};
          changed = true;
        }
        continue;
      }
      if (!toolkitDesignFragmentEqual(values, now) || !toolkitDesignFragmentEqual(values, link.base)) {
        Object.assign(object, values, {designFragmentLink:{...link, base:values}});
        changed = true;
      }
    }
    if (changed) {
      ff = Symbol();
      vD++;
      if (!qi && !Xt.querySelector("textarea, [contenteditable=true]")) u0();
      Hp();
      r1();
    }
  } finally { toolkitDesignFragmentBusy = false; }
}

function toolkitInstallDesignFragments() {
  try {
    toolkitDesignFragmentPeer = $e();
    toolkitDesignFragmentChannel = new BroadcastChannel("kulinna-design-fragments-v1" + toolkitIsolationChannel());
    toolkitDesignFragmentChannel.onmessage = ({data}) => {
      if (!toolkitClipboardValidId(data?.id)) return;
      if (data.type === "reply" && toolkitClipboardValidId(data.peer)) toolkitDesignFragmentJobs.get(data.id)?.(data);
      if (data.type === "request" && (!data.target || data.target === toolkitDesignFragmentPeer) &&
          (!data.query?.edit || data.target === toolkitDesignFragmentPeer)) {
        const result = toolkitDesignFragmentApply(data.query ?? {});
        if (result) toolkitDesignFragmentChannel.postMessage({type:"reply", id:data.id, result, peer:toolkitDesignFragmentPeer});
      }
    };
  } catch {}
  document.addEventListener("kulinna:documents", toolkitScheduleDesignFragmentRefresh);
  window.addEventListener("focus", toolkitScheduleDesignFragmentRefresh);
  setInterval(() => void toolkitRefreshDesignFragments().catch(() => {}), 1300);
}

queueMicrotask(toolkitInstallDesignFragments);
