function createToolkitOverviewShader(canvas) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: true,
    premultipliedAlpha: false,
    stencil: false,
  });
  if (!gl) return null;

  const vertexSource = `
    attribute vec2 position;
    void main() {
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `;
  const fragmentSource = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif

    uniform vec2 resolution;
    uniform vec2 vanishingPoint;
    uniform vec3 tint;
    uniform float phase;
    uniform float time;
    uniform float strength;

    void main() {
      vec2 view = 2.0 * gl_FragCoord.xy / resolution - 1.0;
      float aspect = resolution.x / resolution.y;
      vec2 metric = vec2(1.42, 1.02);
      vec2 origin = vec2(0.08 * sin(phase), 0.12 * cos(phase)) / metric;
      vec2 ray = (view - vanishingPoint) * vec2(aspect, 1.0) / metric;

      // Intersect the view ray with an elliptical passage. Its open end recedes
      // along camera Z, while the light travels continuously along the walls.
      float a = max(dot(ray, ray), 0.00005);
      float b = dot(origin, ray);
      float c = dot(origin, origin) - 1.0;
      float depth = (-b + sqrt(b * b - a * c)) / a;
      vec2 wall = normalize(origin + ray * depth + vec2(0.0001));

      float heading = phase + 0.17 * time - 0.26 * depth;
      vec2 key = vec2(cos(heading), sin(heading));
      float sideLight = smoothstep(-0.74, 0.94, dot(wall, key));
      float drift = 0.5 + 0.5 * sin(0.73 * depth - 0.68 * time + 1.9 * wall.y + 0.85 * wall.x);
      float gleam = mix(0.25, 1.0, sideLight) * mix(0.64, 1.0, drift);
      float fog = exp(-0.59 * depth);
      vec3 color = mix(0.49 * tint, tint, 0.31 + 0.69 * sideLight);
      gl_FragColor = vec4(color, strength * fog * gleam);
    }
  `;

  function compile(kind, source) {
    const shader = gl.createShader(kind);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
  }

  const vertex = compile(gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  if (program && vertex && fragment) {
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
  }
  if (vertex) gl.deleteShader(vertex);
  if (fragment) gl.deleteShader(fragment);
  if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (program) gl.deleteProgram(program);
    return null;
  }

  gl.useProgram(program);
  const geometry = gl.createBuffer();
  if (!geometry) {
    gl.deleteProgram(program);
    return null;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, geometry);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(position);

  const uniforms = Object.fromEntries(
    ["resolution", "vanishingPoint", "tint", "phase", "time", "strength"].map(name => [name, gl.getUniformLocation(program, name)]),
  );
  return {
    configure(width, height, style, light) {
      // The soft scenery only needs a small fraction of the display resolution.
      const scale = Math.min(0.66, 680 / width, 460 / height, Math.sqrt(238000 / (width * height)));
      const pixelsWide = Math.max(1, Math.round(width * scale));
      const pixelsHigh = Math.max(1, Math.round(height * scale));
      if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
        canvas.width = pixelsWide;
        canvas.height = pixelsHigh;
      }
      gl.viewport(0, 0, pixelsWide, pixelsHigh);
      gl.uniform2f(uniforms.resolution, pixelsWide, pixelsHigh);
      gl.uniform2f(uniforms.vanishingPoint, style.x, style.y);
      gl.uniform3fv(uniforms.tint, style.color);
      gl.uniform1f(uniforms.phase, style.phase);
      gl.uniform1f(uniforms.strength, (light ? .225 : .36) * (width <= 720 ? .76 : 1));
    },
    draw(seconds) {
      gl.uniform1f(uniforms.time, seconds);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

function installToolkitOverviewScenes() {
  const app = document.getElementById("app-overview");
  const home = document.getElementById("home-workspace");
  const homeDashboard = home.querySelector(".home-content");
  const invoice = document.getElementById("invoice-workspace");
  const invoiceDashboard = document.getElementById("invoice-dashboard");
  const settings = document.getElementById("toolkit-preferences");
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const forced = matchMedia("(forced-colors: active)");
  const styles = {
    home: ["#FB0C7F", -.07, -.10, 2.3],
    writer: ["#4E98FC", .09, .04, 2.6],
    slides: ["#FC6260", -.12, .09, -.3],
    data: ["#04DEA6", .13, -.09, 3.9],
    design: ["#997DFC", .17, .08, .9],
    motion: ["#FBA529", -.16, -.11, 1.3],
    pdf: ["#E56A82", .11, -.07, -1.4],
    text: ["#568BF6", -.18, .07, 3.2],
    invoice: ["#FFCF46", .13, .02, -2.1],
  };
  const scene = document.createElement("div");
  scene.className = "tk-overview-scenery";
  scene.setAttribute("aria-hidden", "true");
  scene.inert = true;
  const canvas = document.createElement("canvas");
  scene.append(canvas);

  let shader;
  let unavailable = false;
  let frame = 0;
  let lastFrame;
  let elapsed = 0;
  let style;
  let changed = true;

  function canAnimate() {
    return scene.isConnected && !document.hidden && !reduced.matches && !forced.matches &&
      root.dataset.motion !== "reduce" && !unavailable;
  }

  function draw(now) {
    frame = 0;
    if (!canAnimate()) return;
    if (!shader) {
      try { shader = createToolkitOverviewShader(canvas); } catch { shader = null; }
      if (!shader) {
        unavailable = true;
        refresh();
        return;
      }
    }
    const interval = lastFrame === undefined ? 0 : now - lastFrame;
    if (changed || lastFrame === undefined || interval >= 39) {
      if (changed) {
        const {clientWidth: width, clientHeight: height} = scene;
        if (!width || !height) return;
        shader.configure(width, height, style, root.dataset.theme === "light");
        changed = false;
      }
      elapsed += Math.min(interval, 68) / 1000;
      lastFrame = now;
      shader.draw(elapsed);
      if (scene.dataset.sceneRenderer !== "webgl") scene.dataset.sceneRenderer = "webgl";
    }
    frame = requestAnimationFrame(draw);
  }

  function refresh() {
    changed = true;
    if (!canAnimate()) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = undefined;
      scene.dataset.sceneRenderer = "static";
    } else if (!frame) frame = requestAnimationFrame(draw);
  }

  function followViewport() {
    scene.style.translate = `0 ${scene.parentElement?.scrollTop ?? 0}px`;
  }

  function update() {
    const appShown = !app.hidden;
    const homeShown = !home.hidden && !homeDashboard.hidden && settings.hidden;
    const invoiceShown = !invoice.hidden && !invoiceDashboard.hidden;
    const surface = appShown ? app : homeShown ? home : invoiceShown ? invoice : null;
    const workspace = appShown ? document.body.dataset.overview : homeShown ? "home" : "invoice";
    if (surface === scene.parentElement && workspace === scene.dataset.sceneWorkspace) return;
    if (!surface || !Object.hasOwn(styles, workspace)) {
      scene.remove();
      refresh();
      return;
    }
    const [accent, x, y, phase] = styles[workspace];
    const color = [1, 3, 5].map(start => parseInt(accent.slice(start, start + 2), 16) / 255);
    style = {x, y, color, phase};
    scene.dataset.sceneWorkspace = workspace;
    scene.style.setProperty("--scene-tint", accent);
    scene.style.setProperty("--scene-void-x", 50 + 50 * x + "%");
    scene.style.setProperty("--scene-void-y", 50 - 50 * y + "%");
    surface.prepend(scene);
    followViewport();
    refresh();
  }

  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    shader = null;
    unavailable = true;
    refresh();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    unavailable = false;
    refresh();
  });
  for (const surface of [home, invoice]) surface.addEventListener("scroll", () => {
    if (surface === scene.parentElement) followViewport();
  }, {passive: true});
  document.addEventListener("kulinna:overview", update);
  document.addEventListener("kulinna:workspace-changed", update);
  document.addEventListener("visibilitychange", refresh);
  reduced.addEventListener("change", refresh);
  forced.addEventListener("change", refresh);
  new ResizeObserver(refresh).observe(scene);
  const viewObserver = new MutationObserver(update);
  for (const panel of [app, home, homeDashboard, invoice, invoiceDashboard, settings]) {
    viewObserver.observe(panel, {attributes: true, attributeFilter: ["hidden"]});
  }
  new MutationObserver(refresh).observe(root, {attributes: true, attributeFilter: ["data-motion", "data-theme"]});
  update();
}
