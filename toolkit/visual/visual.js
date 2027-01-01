;(() => {
  const rail = document.getElementById("at-rail");
  if (document.documentElement.dataset.toolkitIsolated) rail.querySelector(".at-logo").disabled = true;
  for (const button of rail.querySelectorAll("[data-at],.at-logo")) button.removeAttribute("title");

  // Unfold the existing navigation only. No document, editor or preview work.
  function setExpanded(open) {
    rail.classList.toggle("kt-expanded",open);
    for (const folder of rail.querySelectorAll(".folder86")) {
      folder.setAttribute("aria-expanded",String(open));
      folder.nextElementSibling.hidden = !open;
    }
  }
  function collapse() {
    if (rail.classList.contains("kt-expanded")) setExpanded(false);
  }
  rail.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse" && !event.buttons) setExpanded(true);
  });
  rail.addEventListener("pointerleave", event => {
    if (event.pointerType === "mouse" && !event.buttons && !rail.querySelector(":focus-visible")) collapse();
  });
  rail.addEventListener("focusin", event => {
    if (event.target.matches(":focus-visible") && !rail.classList.contains("kt-expanded")) setExpanded(true);
  });
  rail.addEventListener("focusout", event => {
    if (!rail.contains(event.relatedTarget) && !rail.matches(":hover")) collapse();
  });
  rail.addEventListener("click", event => {
    const folder = event.target.closest(".folder86");
    if (!folder) {
      if (event.target.closest("button")) collapse();
      return;
    }
    setExpanded(true);
    const members = folder.nextElementSibling;
    members.firstElementChild.focus({preventScroll:true});
    members.scrollIntoView({block:"nearest",behavior:"instant"});
  });
  rail.addEventListener("keydown",event=>{
    if(event.key!=="Escape")return;
    const group=event.target.closest(".rail-members");
    if(group)group.previousElementSibling.focus({preventScroll:true});
    collapse();
  });
  window.addEventListener("pointerdown", event => {
    if (!rail.contains(event.target)) collapse();
  },true);
  window.addEventListener("blur",collapse);
  window.ktSwap = action => {
    collapse();
    return action();
  };
})();
