"""Simplify Documents controls and adapt showcase artwork to the active theme."""

from pathlib import Path
import re


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Documents refresh expected one occurrence of {old[:110]!r}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    tabs = re.search(
        r'(          <button type="button" role="tab" id="home-tab-projects"[^>]+>Projekte</button>\n)'
        r'(          <button type="button" role="tab" id="home-tab-library"[^>]+>Lokal [^\n]+</button>\n)',
        header,
    )
    if not tabs:
        raise ValueError("Documents tab order anchor changed")
    header = replace(header, tabs[0], tabs[2] + tabs[1])
    project = '<label><input type="radio" name="docs" value="projects"><span>Projekte</span></label>'
    local = '<label><input type="radio" name="docs" value="library"><span>Lokal</span></label>'
    header = replace(header, project + local, local + project)
    styles = Path(__file__).with_name("toolkit-v058-documents.css").read_text(encoding="utf-8")
    header = replace(header, "</head>", "<style>\n" + styles + "\n</style>\n</head>")

    start = bundle.index("function toolkitHomeArtwork(id) {")
    end = bundle.index("function toolkitHomeMotionAllowed", start)
    artwork = bundle[start:end]
    artwork = replace(
        artwork,
        "  if (toolkitHomeArtCache.has(id)) return toolkitHomeArtCache.get(id);",
        """  const {theme, toolkitTheme} = document.documentElement.dataset;
  const lightTheme = theme === "light";
  const dimensional = toolkitTheme === "glass";
  const minimal = toolkitTheme === "symbols";
  const cacheKey = [theme, toolkitTheme, id].join(":");
  if (toolkitHomeArtCache.has(cacheKey)) return toolkitHomeArtCache.get(cacheKey);
  const color = (light, dark) => lightTheme ? light : dark;
  function tint(hex, base, amount) {
    const components = hex.slice(1).match(/../gu);
    const neutral = base.slice(1).match(/../gu);
    const channels = components.map((part, index) =>
      Math.round(parseInt(part, 16) * amount + parseInt(neutral[index], 16) * (1 - amount))
        .toString(16).padStart(2, "0"));
    return "#" + channels.join("");
  }""",
    )
    artwork = replace(artwork, "toolkitHomeArtCache.set(id, url);", "toolkitHomeArtCache.set(cacheKey, url);")
    artwork = replace(
        artwork,
        """    ctx.shadowColor = "#080d2046";
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 14;""",
        """    if (dimensional) {
      ctx.shadowColor = "#080d2066";
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 14;
    }""",
    )
    artwork = replace(artwork, "    paint();\n    ctx.restore();", """    paint();
    if (dimensional) {
      const glaze = ctx.createLinearGradient(0, 0, width * .35, height);
      glaze.addColorStop(0, "#ffffff2b");
      glaze.addColorStop(.52, "#ffffff00");
      glaze.addColorStop(1, "#10152416");
      rect(0, 0, width, height, glaze);
      rect(0, 0, width, 1.5, "#ffffff55");
    }
    ctx.restore();""")
    artwork = replace(
        artwork,
        """    const gradient = ctx.createLinearGradient(650, 0, 140, 470);
    gradient.addColorStop(0, light);
    gradient.addColorStop(1, dark);
    rect(0, 0, 900, 470, gradient);""",
        """    if (minimal) {
      rect(0, 0, 900, 470, color("#edf0f4", "#232933"));
      return;
    }
    const gradient = ctx.createLinearGradient(650, 0, 140, 470);
    gradient.addColorStop(0, color(tint(light, "#f7f9fc", .32), tint(light, "#161b29", .61)));
    gradient.addColorStop(1, color(tint(dark, "#edf0f7", .26), tint(dark, "#111622", .62)));
    rect(0, 0, 900, 470, gradient);
    if (dimensional) {
      const reflection = ctx.createRadialGradient(650, 70, 0, 650, 70, 750);
      reflection.addColorStop(0, "#ffffff20");
      reflection.addColorStop(1, "#ffffff00");
      rect(0, 0, 900, 470, reflection);
    }""",
    )

    # Keep authored graphics and paper intact. Adapt the chrome and content of UI samples.
    palettes = {
        "data": {
            "#e8f0ed": ('"#e8f0ed"', '"#203831"'), "#316d59": ('"#316d59"', '"#2c6755"'),
            "#cadfd7": ('"#cadfd7"', '"#2e4a40"'), "#aec9be": ('"#aec9be"', '"#416254"'),
            "#264940": ('"#264940"', '"#d5ebe1"'), "#f0f5f0": ('"#f0f5f0"', '"#233a31"'),
            "#245a4a": ('"#245a4a"', '"#d5ebe1"'), "#659282": ('"#659282"', '"#81b5a2"'),
        },
        "text": {
            "#344763": ('"#e6eefb"', '"#344763"'), "#d3dfee": ('"#29435e"', '"#d3dfee"'),
            "#192137": ('"#f5f8fe"', '"#192137"'),
            "#2c3b57": ('"#d4e3f6"', '"#2c3b57"'), "#bed2e9": ('"#294361"', '"#bed2e9"'),
            "#242e46": ('"#e7effa"', '"#242e46"'), "#8499b9": ('"#47617f"', '"#8499b9"'),
            "#dfa9d2": ('"#793960"', '"#dfa9d2"'), "#b8d7e8": ('"#234e76"', '"#b8d7e8"'),
            "#9bc5a8": ('"#326348"', '"#9bc5a8"'),
        },
        "references": {
            "#f3edf9": ('"#f3edf9"', '"#302840"'), "#675090": ('"#675090"', '"#574278"'),
            "#44345f": ('"#44345f"', '"#f0e5f9"'), "#684f83": ('"#684f83"', '"#d4c3e6"'),
            "#d4c6e4": ('"#d4c6e4"', '"#645474"'),
        },
    }
    for app, palette in palettes.items():
        case_start = artwork.index(f'    case "{app}":')
        case_end = artwork.index("      break;", case_start)
        case = artwork[case_start:case_end]
        for original, (light, dark) in palette.items():
            case = case.replace(f'"{original}"', f"color({light}, {dark})")
        artwork = artwork[:case_start] + case + artwork[case_end:]

    bundle = bundle[:start] + artwork + bundle[end:]
    bundle = replace(
        bundle,
        '  reduced.addEventListener("change", scheduleAdvance);',
        """  reduced.addEventListener("change", scheduleAdvance);
  new MutationObserver(() => {
    for (const image of artwork.querySelectorAll(".toolkit-home-art-frame img")) {
      const source = toolkitHomeArtwork(image.parentElement.dataset.art);
      if (image.src !== source) image.src = source;
    }
  }).observe(document.documentElement, {attributes: true, attributeFilter: ["data-theme", "data-toolkit-theme"]});""",
    )
    return header, bundle
