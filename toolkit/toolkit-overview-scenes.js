function createToolkitOverviewShader(canvas) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: true,
    premultipliedAlpha: true,
    stencil: false,
  });
  if (!gl) return null;

  const precision = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
  `;
  const wallMask = `
    float outsideVoid(vec2 screen, vec2 center) {
      return smoothstep(0.52, 0.94, length((screen - 0.28 * center) * vec2(0.96, 0.59)));
    }
  `;
  const surfaceVertex = `
    attribute vec2 position;
    void main() {
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `;
  const surfaceFragment = precision + wallMask + `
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

      // Intersect a view ray with the passage. The central wall absorbs both
      // the color field and particles before they reach the reading area.
      float a = max(dot(ray, ray), 0.00005);
      float b = dot(origin, ray);
      float c = dot(origin, origin) - 1.0;
      float depth = (-b + sqrt(b * b - a * c)) / a;
      vec2 wall = normalize(origin + ray * depth + vec2(0.0001));

      float heading = phase + 0.36 * time - 0.32 * depth;
      vec2 key = vec2(cos(heading), sin(heading));
      float sideLight = smoothstep(-0.74, 0.94, dot(wall, key));
      float inward = 0.5 + 0.5 * sin(0.92 * depth - 2.28 * time + 1.6 * wall.y + 0.72 * wall.x);
      float fog = exp(-0.77 * depth);
      float alpha = strength * fog * mix(0.48, 1.0, sideLight) * mix(0.75, 1.0, inward) *
        outsideVoid(view, vanishingPoint);
      vec3 color = mix(vec3(0.035, 0.051, 0.091), tint, 0.54 + 0.19 * sideLight);
      gl_FragColor = vec4(color * alpha, alpha);
    }
  `;
  const particleVertex = wallMask + `
    attribute float seed;
    uniform vec2 vanishingPoint;
    uniform float time;
    uniform float strength;
    uniform float phase;
    varying mediump float opacity;

    void main() {
      float lane = fract(seed * 0.61803398875 + phase * 0.117);
      float lifetime = fract(time * (0.28 + 0.10 * lane) + seed * 0.75487766);
      float angle = 6.2831853 * lane + 0.024 * sin(0.7 * time + seed);
      float startRadius = 0.86 + 0.47 * fract(seed * 0.423);
      float radius = mix(startRadius, 0.045, lifetime * lifetime);
      vec2 screen = vanishingPoint + vec2(cos(angle), 0.8 * sin(angle)) * radius;
      gl_Position = vec4(screen, 0.0, 1.0);
      gl_PointSize = 1.5 * (1.0 + 1.35 * (1.0 - lifetime) * (0.6 + 0.4 * lane));
      opacity = strength * outsideVoid(screen, vanishingPoint) *
        smoothstep(0.04, 0.22, lifetime) * (1.0 - smoothstep(0.62, 0.94, lifetime));
    }
  `;
  const particleFragment = precision + `
    uniform vec3 tint;
    varying mediump float opacity;
    void main() {
      float softness = 1.0 - smoothstep(0.12, 0.48, length(gl_PointCoord - 0.5));
      float alpha = softness * opacity;
      gl_FragColor = vec4(tint * alpha, alpha);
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

  function build(vertexSource, fragmentSource, attribute, data, names) {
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
    const geometry = gl.createBuffer();
    if (!geometry) {
      gl.deleteProgram(program);
      return null;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, geometry);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    return {
      program, geometry, attribute: gl.getAttribLocation(program, attribute),
      uniforms: Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, name)])),
    };
  }

  const fields = ["vanishingPoint", "tint", "phase", "time", "strength"];
  const surface = build(surfaceVertex, surfaceFragment, "position", [-1, -1, 3, -1, -1, 3], [...fields, "resolution"]);
  if (!surface) return null;
  const particles = build(particleVertex, particleFragment, "seed", Array.from({length: 28}, (_, index) => index), fields);
  let particleCount = 28;

  function setStyle(layer, style, strength) {
    gl.useProgram(layer.program);
    gl.uniform2f(layer.uniforms.vanishingPoint, style.x, style.y);
    gl.uniform1f(layer.uniforms.phase, style.phase);
    gl.uniform1f(layer.uniforms.strength, strength);
  }

  function paint(layer, stride, mode, count, seconds, color) {
    gl.useProgram(layer.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, layer.geometry);
    gl.vertexAttribPointer(layer.attribute, stride, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(layer.attribute);
    gl.uniform3fv(layer.uniforms.tint, color);
    gl.uniform1f(layer.uniforms.time, seconds);
    gl.drawArrays(mode, 0, count);
  }

  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    configure(width, height, style, light) {
      const scale = Math.min(0.66, 680 / width, 460 / height, Math.sqrt(238000 / (width * height)));
      const pixelsWide = Math.max(1, Math.round(width * scale));
      const pixelsHigh = Math.max(1, Math.round(height * scale));
      if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
        canvas.width = pixelsWide;
        canvas.height = pixelsHigh;
      }
      gl.viewport(0, 0, pixelsWide, pixelsHigh);
      const compact = width <= 720;
      setStyle(surface, style, (light ? .115 : .2) * (compact ? .72 : 1));
      gl.uniform2f(surface.uniforms.resolution, pixelsWide, pixelsHigh);
      if (particles) setStyle(particles, style, 1.5 * (light ? .14 : .22) * (compact ? .66 : 1));
      particleCount = compact ? 17 : 28;
    },
    draw(seconds, color) {
      gl.disable(gl.BLEND);
      paint(surface, 2, gl.TRIANGLES, 3, seconds, color);
      if (particles) {
        gl.enable(gl.BLEND);
        paint(particles, 1, gl.POINTS, particleCount, seconds, color);
      }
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
  let wakeup = 0;
  let idle = 0;
  let lastFrame;
  let elapsed = 0;
  let style;
  let transition;
  let changed = true;

  let sceneHidden = true;
  function canAnimate() {
    return !sceneHidden && scene.isConnected && !document.hidden && !reduced.matches && !forced.matches &&
      !root.hasAttribute("data-toolkit-booting") &&
      root.dataset.motion !== "reduce" && !unavailable;
  }

  function sceneColor() {
    if (!transition) return style.color;
    const progress = Math.min(1, (elapsed - transition.start) / .56);
    if (progress === 1) {
      transition = null;
      return style.color;
    }
    const blend = progress * progress * (3 - 2 * progress);
    return transition.from.map((channel, index) => channel + (style.color[index] - channel) * blend);
  }

  function prepareShader() {
    idle = 0;
    if (!canAnimate()) return;
    try { shader = createToolkitOverviewShader(canvas); } catch { shader = null; }
    unavailable = !shader;
    refresh();
  }

  function draw() {
    frame = 0;
    if (!canAnimate()) return;
    if (!shader) {
      // The static background is already visible. Compile the decorative shader
      // outside the paint that brings up the controls.
      if (typeof requestIdleCallback === "function") idle = requestIdleCallback(prepareShader, {timeout: 250});
      else wakeup = setTimeout(() => { wakeup = 0; prepareShader(); }, 0);
      return;
    }
    const now = performance.now();
    const interval = lastFrame === undefined ? 0 : now - lastFrame;
    if (changed) {
      const {clientWidth: width, clientHeight: height} = scene;
      if (!width || !height) return;
      shader.configure(width, height, style, root.dataset.theme === "light");
      changed = false;
    }
    elapsed += Math.min(interval, 68) / 1000;
    lastFrame = now;
    shader.draw(elapsed, sceneColor());
    if (scene.dataset.sceneRenderer !== "webgl") scene.dataset.sceneRenderer = "webgl";
    // The effect draws at most once per 39 ms. Do not wake on every display
    // frame just to skip it, especially on high-refresh screens.
    wakeup = setTimeout(() => {
      wakeup = 0;
      if (canAnimate()) frame = requestAnimationFrame(draw);
    }, Math.max(0, Math.ceil(lastFrame + 39 - performance.now())));
  }

  function refresh() {
    changed = true;
    clearTimeout(wakeup);
    wakeup = 0;
    if (!canAnimate()) {
      if (frame) cancelAnimationFrame(frame);
      if (idle) cancelIdleCallback(idle);
      frame = 0;
      idle = 0;
      lastFrame = undefined;
      transition = null;
      scene.dataset.sceneRenderer = "static";
    } else if (!frame && !idle) frame = requestAnimationFrame(draw);
  }

  let viewportFrame;
  function followViewport() {
    viewportFrame ??= requestAnimationFrame(() => {
      viewportFrame = undefined;
      if (scene.parentElement) scene.style.translate = `0 ${scene.parentElement.scrollTop}px`;
    });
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
    transition = style && scene.isConnected && canAnimate() ? {from: sceneColor(), start: elapsed} : null;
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
  new ResizeObserver(([entry]) => {
    sceneHidden = !entry.contentRect.width || !entry.contentRect.height;
    refresh();
  }).observe(scene);
  const viewObserver = new MutationObserver(update);
  for (const panel of [app, home, homeDashboard, invoice, invoiceDashboard, settings]) {
    viewObserver.observe(panel, {attributes: true, attributeFilter: ["hidden"]});
  }
  new MutationObserver(refresh).observe(root, {attributes: true, attributeFilter: ["data-motion", "data-theme"]});
  new MutationObserver((_records, observer) => {
    if (root.hasAttribute("data-toolkit-booting")) return;
    observer.disconnect();
    refresh();
  }).observe(root, {attributes: true, attributeFilter: ["data-toolkit-booting"]});
  update();
}
