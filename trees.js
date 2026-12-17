// trees.js: all drawing and animation. Recursive functions only, no loops.

const calmMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const easeOut = (t) => 1 - (1 - t) ** 3;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function readColors() {
  const style = getComputedStyle(document.documentElement);
  return {
    ink: style.getPropertyValue("--ink"),
    leaf: style.getPropertyValue("--leaf"),
    cache: style.getPropertyValue("--cache"),
    paper: style.getPropertyValue("--paper"),
  };
}

// Makes the canvas sharp on every screen and returns an empty drawing area.
function preparePen(canvas) {
  const scale = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
  }
  const pen = canvas.getContext("2d");
  pen.setTransform(scale, 0, 0, scale, 0, 0);
  pen.clearRect(0, 0, width, height);
  return { pen, width, height };
}

/* ---------- Living tree on the first screen: it is fibonacci(10) ---------- */

const LIVING_SIZE = 10;

// One branch is one call. It grows two more branches: n - 1 and n - 2.
function drawBranch(scene, x, y, angle, n, depth) {
  const grown = easeOut(clamp(scene.growth - depth, 0, 1));
  if (grown === 0) return;
  const { pen, unit, colors } = scene;
  const sway = (Math.sin(scene.time * 0.9 + depth * 0.7) * 0.007 + scene.wind * 0.016) * Math.min(depth, 6);
  const direction = angle + sway;
  const length = unit * (1.6 + n * 0.42) * grown;
  const endX = x + Math.sin(direction) * length;
  const endY = y - Math.cos(direction) * length;

  pen.strokeStyle = colors.ink;
  pen.lineWidth = Math.max(1, unit * 0.065 * n * grown);
  pen.beginPath();
  pen.moveTo(x, y);
  pen.lineTo(endX, endY);
  pen.stroke();

  if (n < 2) {
    drawLeaf(scene, endX, endY, direction, n, grown); // base case: a leaf
    return;
  }
  const side = depth % 2 === 0 ? -1 : 1; // changes every level, so the tree stays balanced
  drawBranch(scene, endX, endY, angle + side * 0.3, n - 1, depth + 1);
  drawBranch(scene, endX, endY, angle - side * 0.6, n - 2, depth + 1);
}

function drawLeaf({ pen, unit, colors }, x, y, direction, n, grown) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(direction);
  pen.fillStyle = n === 1 ? colors.leaf : colors.cache;
  pen.beginPath();
  pen.ellipse(0, -unit * 0.45 * grown, unit * 0.32 * grown, unit * 0.6 * grown, 0, 0, Math.PI * 2);
  pen.fill();
  pen.restore();
}

function startLivingTree(canvas) {
  const scene = { growth: 0, time: 0, wind: 0, colors: readColors() };
  const full = LIVING_SIZE + 1;
  let targetWind = 0;
  let visible = true;
  let frame = 0;
  let last = 0;

  function draw() {
    const { pen, width, height } = preparePen(canvas);
    scene.pen = pen;
    scene.unit = Math.min(height / 41, width / 46);
    pen.lineCap = "round";
    drawBranch(scene, width * 0.5, height, 0, LIVING_SIZE, 0);
  }

  function tick(now) {
    const seconds = Math.min((now - last) / 1000, 0.05);
    last = now;
    scene.time += seconds;
    scene.growth = Math.min(full, scene.growth + seconds * 3.6);
    scene.wind += (targetWind - scene.wind) * Math.min(1, seconds * 2);
    draw();
    frame = visible ? requestAnimationFrame(tick) : 0;
  }

  function wake() {
    if (frame || calmMotion.matches) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  window.addEventListener("resize", draw);
  if (calmMotion.matches) {
    scene.growth = full;
    draw();
    return;
  }
  // The pointer is a light wind.
  window.addEventListener("pointermove", (event) => {
    targetWind = (event.clientX / window.innerWidth - 0.5) * 2;
  });
  // No work while the tree is off the screen.
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  }).observe(canvas);
  wake();
}

/* ---------- Call trees in the lab: the calls appear in real order ---------- */

// onChange receives the number of the last call shown and if it is playing.
function createTreePlayer(plainCanvas, memoCanvas, onChange) {
  let trees = null;
  let total = 1;
  let span = 1; // how many calls are growing at the same moment
  let shown = 0;
  let playing = false;
  let frame = 0;
  let last = 0;

  const end = () => total + span;
  const duration = () => clamp(1800 + total * 40, 2200, 6000);

  function draw() {
    if (!trees) return;
    const leaves = Math.max(trees.plain.leaves, trees.memo.leaves);
    const depth = Math.max(trees.plain.maxDepth, trees.memo.maxDepth, 1);
    const colors = readColors();
    drawCallTree(plainCanvas, trees.plain, { leaves, depth, colors, shown, span });
    drawCallTree(memoCanvas, trees.memo, { leaves, depth, colors, shown, span });
    onChange(clamp(Math.ceil(shown), 1, total), playing, shown >= end());
  }

  function tick(now) {
    shown = Math.min(end(), shown + ((now - last) / duration()) * end());
    last = now;
    if (shown >= end()) playing = false;
    draw();
    frame = playing ? requestAnimationFrame(tick) : 0;
  }

  function pause() {
    playing = false;
    cancelAnimationFrame(frame);
    frame = 0;
    draw();
  }

  function play() {
    if (!trees || playing) return;
    if (shown >= end()) shown = 0;
    if (calmMotion.matches) shown = end();
    playing = shown < end();
    last = performance.now();
    if (playing) frame = requestAnimationFrame(tick);
    else draw();
  }

  return {
    load(run) {
      pause();
      trees = { plain: buildCallTree(run.plain.trace), memo: buildCallTree(run.memo.trace) };
      total = Math.max(run.plain.calls, run.memo.calls);
      span = Math.max(1, total * 0.08);
      shown = 0;
      draw();
    },
    play,
    toggle: () => (playing ? pause() : play()),
    showCall(number) {
      shown = number >= total ? end() : number;
      pause();
    },
    redraw: draw,
  };
}

function drawCallTree(canvas, tree, options) {
  const { pen, width, height } = preparePen(canvas);
  const margin = 16;
  const space = height - 2 * margin;
  const stepX = (width - 2 * margin) / options.depth;
  // Same scale for both trees, but rows stay 6 px apart if there is space.
  const sharedStep = Math.max(6, space / Math.max(options.leaves - 1, 1));
  const stepY = Math.min(36, sharedStep, space / Math.max(tree.leaves - 1, 1));
  const top = (height - stepY * (tree.leaves - 1)) / 2;
  drawCall({
    pen,
    colors: options.colors,
    radius: clamp(Math.min(stepY * 0.42, stepX * 0.35), 0.7, 11),
    place: (node) => [margin + node.depth * stepX, top + node.row * stepY],
    grown: (node) => easeOut(clamp((options.shown - node.order) / options.span, 0, 1)),
  }, tree.root);
}

function drawCall(view, node) {
  const grown = view.grown(node);
  if (grown === 0) return; // this call has not happened yet
  drawCallBranches(view, node);
  const { pen, colors } = view;
  const [x, y] = view.place(node);
  const radius = view.radius * grown;
  pen.fillStyle = node.cached ? colors.cache : colors.leaf;
  pen.beginPath();
  pen.arc(x, y, radius, 0, Math.PI * 2);
  pen.fill();
  if (radius < 8) return;
  pen.fillStyle = node.cached ? colors.ink : colors.paper;
  pen.font = `700 ${Math.round(radius * 1.2)}px "Schibsted Grotesk", sans-serif`;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(node.n, x, y + 0.5);
}

function drawCallBranches(view, node, i = 0) {
  if (i === node.children.length) return;
  const child = node.children[i];
  const grown = view.grown(child);
  if (grown > 0) {
    drawCurve(view, view.place(node), view.place(child), grown, child.cached);
    drawCall(view, child);
  }
  drawCallBranches(view, node, i + 1);
}

// Draws only the first part of the curve, so a branch can grow smoothly.
function drawCurve({ pen, colors, radius }, from, to, part, cached) {
  const middle = (from[0] + to[0]) / 2;
  const bend1 = [middle, from[1]];
  const bend2 = [middle, to[1]];
  const a = mix(from, bend1, part);
  const b = mix(bend1, bend2, part);
  const c = mix(bend2, to, part);
  const d = mix(a, b, part);
  const e = mix(b, c, part);
  const tip = mix(d, e, part);
  pen.strokeStyle = cached ? colors.cache : colors.leaf;
  pen.globalAlpha = 0.5;
  pen.lineWidth = clamp(radius / 4, 0.5, 2);
  pen.beginPath();
  pen.moveTo(from[0], from[1]);
  pen.bezierCurveTo(a[0], a[1], d[0], d[1], tip[0], tip[1]);
  pen.stroke();
  pen.globalAlpha = 1;
}
