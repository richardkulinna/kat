"""One paint per hover frame, retained ruler buffers, local diagnostics."""
from pathlib import Path
import sys


def patch(html):
    def replace(old, new):
        nonlocal html
        if html.count(old) != 1:
            raise ValueError(f"Expected one anchor: {old[:80]}")
        html = html.replace(old, new)

    # Old drift duplicated the newer control motion, reading layout and
    # mutating style on every pointer event even before the next refresh.
    start = html.index("  let tracked;\n  let restingBounds;")
    end = html.index("  let lastView;", start)
    replace(html[start:end], "")
    start = html.index('  :root[data-motion="full"] body button[data-toolkit-control][data-toolkit-pointer]')
    end = html.index('\n}\n@media', start)
    replace(html[start:end], '''  :root[data-motion="full"] body button[data-toolkit-control][data-toolkit-ui-pull]:enabled:hover {
    box-shadow: var(--toolkit-control-pull-x, 0px) var(--toolkit-control-pull-y, 0px) 0.5rem color-mix(in srgb, var(--studio-action) 17%, transparent);
  }''')
    start = html.index('    if (!hovered || !pending || !hovered.control.isConnected)')
    end = html.index('    const inside = x > box.left', start)
    replace(html[start:end], '''    if (!pending) return;
    const {target, x, y} = pending;
    pending = undefined;
    const control = target instanceof Element && target.isConnected && target.closest(controlSelector);
    if (!control || control.matches(":disabled, [aria-disabled=true]") || control.closest(directSelector)) {
      reset();
      return;
    }
    if (hovered?.control !== control) {
      const box = control.getBoundingClientRect();
      reset();
      if (!box.width || !box.height) return;
      hovered = {control, box};
    }
    const {box} = hovered;
''')
    start = html.index("    const control = event.target instanceof Element && event.target.closest(controlSelector);", html.index('function installToolkitControlMotion()'))
    end = html.index('    frame ??= requestAnimationFrame(paint);', start)
    replace(html[start:end], '''    pending = {target:event.target, x:event.clientX, y:event.clientY};
''')
    replace('      if (hovered) reset();\n      return;\n    }\n    pending = {target:', '      if (pending || hovered) reset();\n      return;\n    }\n    pending = {target:')
    replace('    control.setAttribute("data-toolkit-ui-pull", "");','    if (!control.hasAttribute("data-toolkit-ui-pull")) control.setAttribute("data-toolkit-ui-pull", "");')
    replace('  window.addEventListener("resize", reset);\n  fine.addEventListener', '  window.addEventListener("resize", reset);\n  window.addEventListener("blur", reset);\n  fine.addEventListener')
    replace('''   canvas.width=(vertical?h:w)*ratio;canvas.height=(vertical?w:h)*ratio;
   const ctx=canvas.getContext("2d");ctx.scale(ratio,ratio);''','''   const pixelsX=Math.floor((vertical?h:w)*ratio),pixelsY=Math.floor((vertical?w:h)*ratio);
   if(canvas.width!==pixelsX)canvas.width=pixelsX;
   if(canvas.height!==pixelsY)canvas.height=pixelsY;
   const ctx=canvas.getContext("2d");
   ctx.setTransform(1,0,0,1,0,0);
   ctx.clearRect(0,0,canvas.width,canvas.height);
   ctx.scale(ratio,ratio);''')
    replace('    <fieldset><legend>Symbole</legend>', '''    <fieldset><legend>Leistung</legend><div class="toolkit-settings-group-rows">
      <div class="kit-setting-links"><button type="button" id="frame-test89">Bildfluss messen</button></div>
      <p class="toolkit-interface-help" role="status" id="frame-report89">Zehn Sekunden lokal messen. Wechsle währenddessen zwischen Apps und kehre hierher zurück.</p>
    </div></fieldset>
    <fieldset><legend>Symbole</legend>''')
    replace('installToolkitControlMotion();', '''installToolkitControlMotion();
(function installFrameTest89(){
  const button=document.getElementById("frame-test89");
  const report=document.getElementById("frame-report89");
  button.addEventListener("click",()=>{
    if(button.disabled)return;
    button.disabled=true;
    report.textContent="Messung läuft … Wechsle jetzt die App oder scrolle durch ein Dokument.";
    let renderer="WebGL nicht verfügbar";
    try{
      const gl=document.createElement("canvas").getContext("webgl");
      if(gl){
        const info=gl.getExtension("WEBGL_debug_renderer_info");
        renderer=gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    }catch{}
    const samples=[];
    let first,last,frame;
    function finish(message){
      document.removeEventListener("visibilitychange",abort);
      cancelAnimationFrame(frame);
      report.textContent=message;
      button.disabled=false;
    }
    function abort(){if(document.hidden)finish("Messung abgebrochen. Lass das Fenster im Vordergrund.");}
    function tick(now){
      first??=now;
      if(last!==undefined)samples.push(now-last);
      last=now;
      if(now-first<10000){frame=requestAnimationFrame(tick);return;}
      samples.sort((a,b)=>a-b);
      const ms=q=>samples[Math.ceil(q*samples.length)-1].toFixed(1).replace(".",",")+" ms";
      const fps=Math.round(samples.length*1000/(now-first));
      finish(fps+" Bilder/s im Mittel · Median "+ms(.5)+" · 95. Perzentil "+ms(.95)+" · längste Pause "+ms(1)+" · "+innerWidth+" × "+innerHeight+" CSS-Pixel · Faktor "+devicePixelRatio+" · WebGL "+renderer);
    }
    document.addEventListener("visibilitychange",abort);
    frame=requestAnimationFrame(tick);
  });
})();''')
    return html


if __name__ == "__main__":
    path = Path(sys.argv[1])
    path.write_text(patch(path.read_text(encoding="utf-8")),encoding="utf-8")
