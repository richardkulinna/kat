const toolkitWriterSearchBlocks = new WeakMap();
const toolkitWriterSearchMarks = new WeakMap();
const toolkitWriterSearchPending = new WeakMap();
let toolkitSearchGraphemes;

function toolkitWriterFindBlock(block) {
  let index = toolkitWriterSearchBlocks.get(block);
  if (index) return index;
  const raw = block.textBetween(0, block.content.size, " ", "\uFFFC");
  const text = raw.normalize("NFC");
  // A composed match still needs offsets into the underlying ProseMirror document.
  if (raw !== text && typeof Intl.Segmenter === "function") {
    toolkitSearchGraphemes ??= new Intl.Segmenter(undefined, {granularity:"grapheme"});
    const spans = [];
    let offset = 0;
    for (const {segment, index:source} of toolkitSearchGraphemes.segment(raw)) {
      const length = segment.normalize("NFC").length;
      if (length !== segment.length) spans.push({offset, length, source, sourceEnd:source + segment.length});
      offset += length;
    }
    function boundary(position, end) {
      let low = 0, high = spans.length;
      while (low < high) {
        const middle = (low + high) >>> 1;
        if (spans[middle].offset < position) low = middle + 1;
        else high = middle;
      }
      const span = spans[low - 1];
      if (!span) return position;
      if (position < span.offset + span.length) return end ? span.sourceEnd : span.source;
      return position + span.sourceEnd - span.offset - span.length;
    }
    index = {text, boundary};
  } else index = {text:raw};
  toolkitWriterSearchBlocks.set(block, index);
  return index;
}

function toolkitWriterFindMatches(doc, input, matchCase, wholeWord) {
  if (!input) return [];
  const query = input.normalize("NFC").replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  const letter = "[\\p{L}\\p{M}\\p{N}\\p{Pc}]";
  const pattern = new RegExp(wholeWord ? "(?<!" + letter + ")" + query + "(?!" + letter + ")" : query, matchCase ? "gu" : "giu");
  const key = pattern.source + "\0" + pattern.flags;
  const matches = [];
  doc.descendants((node, at) => {
    if (!node.isTextblock) return;
    const block = toolkitWriterFindBlock(node);
    if (block.queryKey !== key) {
      const {text, boundary} = block;
      block.ranges = Array.from(text.matchAll(pattern), item => {
        const start = item.index;
        const end = start + item[0].length;
        return [boundary ? boundary(start, false) : start, boundary ? boundary(end, true) : end];
      });
      block.queryKey = key;
    }
    for (const [from,to] of block.ranges) matches.push({from:at + 1 + from, to:at + 1 + to});
    return false;
  });
  return matches;
}

function toolkitWriterFindDecorations(state) {
  const {matches, index} = Ok.getState(state);
  if (!matches.length) return Vr.empty;
  const mark = ({from, to}, active) => Na.inline(from, to, {class:active ? "writer-search-current" : "writer-search-hit"});
  const previous = toolkitWriterSearchMarks.get(matches);
  let set = previous?.set;
  if (!set) set = Vr.create(state.doc, matches.map((entry, i) => mark(entry, i === index)));
  else if (previous.index !== index) {
    for (const i of [previous.index, index]) {
      const range = matches[i];
      if (!range) continue;
      const name = i === previous.index ? "writer-search-current" : "writer-search-hit";
      const found = set.find(range.from, range.to).filter(item =>
        item.from === range.from && item.to === range.to && item.type.attrs.class === name);
      set = set.remove(found).add(state.doc, [mark(range, i === index)]);
    }
  }
  toolkitWriterSearchMarks.set(matches, {set, index});
  return set;
}

function toolkitWriterFindCapture(current) {
  Object.assign(current.find, {query:Tk.value, matchCase:Kbe.checked, wholeWord:Zbe.checked, resultsVisible:true});
}

function toolkitFlushWriterFind(current) {
  const pending = toolkitWriterSearchPending.get(current);
  clearTimeout(pending);
  toolkitWriterSearchPending.delete(current);
  if (!current?.find.mode) return;
  const {query, matchCase, wholeWord} = current.find;
  const previous = dC(current.editor);
  if (current === De) {
    rA.removeAttribute("aria-busy");
    IZ();
  }
  if (previous.query !== query || previous.matchCase !== matchCase || previous.wholeWord !== wholeWord) {
    Tbe(current.editor, query, matchCase, wholeWord);
  }
}

function toolkitScheduleWriterFind(event) {
  if (event.isComposing || !De?.find.mode) return;
  const current = De;
  toolkitWriterFindCapture(current);
  clearTimeout(toolkitWriterSearchPending.get(current));
  rA.setAttribute("aria-busy", "true");
  toolkitWriterSearchPending.set(current, setTimeout(() => toolkitFlushWriterFind(current), 70));
}

function toolkitSameCodeQuery(a, b) {
  return a === b || Boolean(a && b && a.search === b.search && a.caseSensitive === b.caseSensitive &&
    a.regexp === b.regexp && a.literal === b.literal && a.wholeWord === b.wholeWord);
}

document.addEventListener("keydown", event => {
  if (event.defaultPrevented || event.isComposing || event.shiftKey || event.altKey ||
      (!event.ctrlKey && !event.metaKey) || event.key.toLowerCase() !== "f") return;
  const field = event.target;
  if (!(field instanceof HTMLInputElement) || !field.matches(
    "#writer-query, #editor .cm-search input[name=search], #home-filter, #overview-document-search, #slides-find-query, #pdf-search-query, #refs-search, #refs-pdf-search, #design-layer-search, #invoice-filter"
  )) return;
  event.preventDefault();
  event.stopPropagation();
  field.select();
}, {capture:true});
