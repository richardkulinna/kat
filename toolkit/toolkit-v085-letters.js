// Splice into Present's animation scope. Only the ephemeral playback DOM is touched.
function playLetters85(content, preset, duration, delay, elapsed) {
  if (!content || !zFe) return false;
  const frames = {
    letterRise: [{opacity:0,top:".75em"},{opacity:1,top:"0em"}],
    letterFade: [{opacity:0},{opacity:1}],
    letterBounce: [{opacity:0,top:".65em"},{opacity:1,top:"-.19em",offset:.55},
                   {opacity:1,top:".05em",offset:.83},{opacity:1,top:"0em"}]
  }[preset];
  if (!frames) return false;
  const doc = content.ownerDocument;
  const walker = doc.createTreeWalker(content, NodeFilter.SHOW_TEXT);
  const runs = [], letters = [];
  // Bound animation count on pasted long passages by moving groups together.
  const stride = Math.max(1, Math.ceil(content.textContent.length / 480));
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.data.trim()) continue;
    const run = doc.createElement("span");
    let group = "", length = 0;
    function flush() {
      if (!group) return;
      const span = doc.createElement("span");
      // Relative positioning preserves line breaks, kerning and wrapping in the original text box.
      span.style.position = "relative";
      span.textContent = group;
      letters.push(span);
      run.append(span);
      group = "";
      length = 0;
    }
    for (const {segment} of zFe.segment(node.data)) {
      if (stride === 1 && /^\s+$/u.test(segment)) {
        flush();
        run.append(segment);
      } else {
        group += segment;
        if (++length === stride) flush();
      }
    }
    flush();
    runs.push({node, run});
  }
  if (!letters.length) return false;
  for (const {node,run} of runs) node.replaceWith(run);
  const time = letters.length === 1 ? duration : Math.max(duration * .36, Math.min(175, duration * .7));
  const interval = (duration - time) / Math.max(1, letters.length - 1);
  let remaining = 0;
  function clean() {
    for (const {node,run} of runs) run.replaceWith(node);
  }
  function finish() { if (--remaining === 0) clean(); }
  for (const [index, letter] of letters.entries()) {
    const item = letter.parentElement.parentElement;
    const start = delay + interval * index;
    if (elapsed >= start + time) continue;
    if (item.localName === "li" && letter === letter.parentElement.firstElementChild && elapsed < start) {
      const marker = item.animate([{opacity:0},{opacity:1}],{duration:1,delay:start,fill:"backwards"});
      marker.currentTime = elapsed;
    }
    const animation = letter.animate(frames, {
      duration:time, delay:start, easing:"cubic-bezier(.22,.7,.25,1)", fill:"backwards"
    });
    if (elapsed > 0) animation.currentTime = elapsed;
    remaining++;
    animation.finished.then(finish, finish);
  }
  if (!remaining) clean();
  return true;
}

function letterSample85(button, sample, preset, name) {
  button.dataset.toolkitNoIcon = "";
  button.title = "Buchstaben einzeln · " + name;
  button.setAttribute("aria-label",button.title);
  sample.textContent = "Abc";
  sample.style.display = "block";
  Object.assign(sample.style,{fontWeight:"600",fontSize:"17px",lineHeight:"28px"});
  function preview() {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches && !sample.childElementCount)
      playLetters85(sample,preset,700,0,0);
  }
  button.addEventListener("pointerenter",preview);
  button.addEventListener("focus",preview);
}
