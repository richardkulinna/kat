declare global {
  interface Window {
    ktCoverPeek84?: (anchor: HTMLButtonElement, delay: number | null) => void
  }
}

/** Bind only once. The existing document popover handles Escape and navigation. */
export function installPreview84() {
  const covers = document.getElementById("at-covers")
  if (!covers || covers.hasAttribute("data-preview84")) return
  covers.setAttribute("data-preview84", "")
  for (const tile of covers.querySelectorAll<HTMLButtonElement>("button")) {
    const stop = () => window.ktCoverPeek84?.(tile, null)
    tile.addEventListener("pointerenter", event => {
      if (event.pointerType !== "touch" && !tile.disabled) window.ktCoverPeek84?.(tile, 220)
    })
    tile.addEventListener("focus", () => {
      if (tile.matches(":focus-visible")) window.ktCoverPeek84?.(tile, 105)
    })
    for (const event of ["pointerleave", "pointercancel", "blur", "click", "contextmenu"])
      tile.addEventListener(event, stop, true)
  }
}
