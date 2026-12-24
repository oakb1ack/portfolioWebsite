// An ASCII pendulum that swings by its real equation: θ″ = −(g/ℓ) sin θ.
// There is no friction, so it keeps whatever energy it is given.

const fontFamily = 'ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace';
const ramp = ':;=+*oxa#%8@';
const trailRamp = '.:-=+';
/** g/ℓ, which makes a small swing take about 2.7 seconds. */
const stiffness = 5.4;
const startAngle = .95;
/** The highest it may swing, which is a little above level with the pin. */
const maxAngle = 2;
const frameTime = 30;
const trailLife = 1.1;

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

export function createPendulum(canvas: HTMLCanvasElement, stage: HTMLElement) {
  const context = canvas.getContext('2d');
  if (!context) return null;
  const ctx = context;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let still = reducedMotion.matches;

  let width = 0;
  let height = 0;
  let cellW = 6;
  let cellH = 10;
  let cols = 0;
  let rows = 0;
  let pivot = { x: 0, y: 0 };
  let rod = 100;
  let radius = 20;
  /** Seconds left before each cell's trail has faded. */
  let trail = new Float32Array(0);

  // Measured from straight down, positive to the right.
  let angle = startAngle;
  let speed = 0;
  let drag: { id: number; offset: number; time: number } | null = null;
  let raf = 0;
  let last = 0;
  let visible = true;

  const bob = (at = angle) => ({ x: pivot.x + Math.sin(at) * rod, y: pivot.y + Math.cos(at) * rod });

  function layout() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    width = box.width;
    height = box.height;
    const ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const fontSize = clamp(width / 46, 8, 12);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    cellW = ctx.measureText('M').width;
    cellH = fontSize * 1.04;
    cols = Math.ceil(width / cellW);
    rows = Math.ceil(height / cellH);
    trail = new Float32Array(cols * rows);
    // As long as fits, with room for the bob at its highest and widest.
    const rise = -Math.cos(maxAngle);
    radius = Math.min(width * .1, height * .13);
    rod = Math.min(width / 2 - radius - cellW, (height - 2 * (radius + cellH)) / (1 + rise));
    pivot = { x: width / 2, y: radius + cellH + rod * rise };
    draw();
  }

  function put(x: number, y: number, glyph: string, color: string) {
    ctx.fillStyle = color;
    ctx.fillText(glyph, (x + .5) * cellW, (y + .5) * cellH);
  }

  function markTrail(from: number, to: number) {
    const steps = Math.max(1, Math.ceil(Math.abs(to - from) * rod / (cellW * .7)));
    for (let step = 0; step <= steps; step++) {
      const { x, y } = bob(from + (to - from) * step / steps);
      const cell = Math.floor(y / cellH) * cols + Math.floor(x / cellW);
      if (cell >= 0 && cell < trail.length) trail[cell] = trailLife;
    }
  }

  function draw() {
    if (!cols) return;
    ctx.clearRect(0, 0, width, height);
    const end = bob();

    trail.forEach((life, cell) => {
      if (life <= 0) return;
      const strength = life / trailLife;
      put(cell % cols, Math.floor(cell / cols), trailRamp[Math.min(trailRamp.length - 1, Math.floor(strength * trailRamp.length))],
        `rgba(126, 164, 208, ${(.12 + strength * .5).toFixed(2)})`);
    });

    // The rod: one glyph per cell along the longer axis, leaning with the angle.
    const dx = end.x - pivot.x;
    const dy = end.y - pivot.y;
    const slope = Math.atan2(Math.abs(dy), Math.abs(dx));
    const glyph = slope > 1.2 ? '|' : slope < .35 ? '-' : dx * dy > 0 ? '\\' : '/';
    const count = Math.max(1, Math.ceil(Math.max(Math.abs(dx) / cellW, Math.abs(dy) / cellH)));
    for (let step = 1; step < count; step++) {
      const x = Math.floor((pivot.x + dx * step / count) / cellW);
      const y = Math.floor((pivot.y + dy * step / count) / cellH);
      put(x, y, glyph, '#a9c1de');
    }

    // The bob: a sphere lit from the upper left, like the weapons.
    const reachX = Math.ceil(radius / cellW) + 1;
    const reachY = Math.ceil(radius / cellH) + 1;
    const middleX = Math.floor(end.x / cellW);
    const middleY = Math.floor(end.y / cellH);
    for (let y = middleY - reachY; y <= middleY + reachY; y++) for (let x = middleX - reachX; x <= middleX + reachX; x++) {
      const u = ((x + .5) * cellW - end.x) / radius;
      const v = ((y + .5) * cellH - end.y) / radius;
      const flat = u * u + v * v;
      if (flat > 1) continue;
      const light = clamp(-.45 * u - .6 * v + .66 * Math.sqrt(1 - flat), 0, 1);
      const shade = .16 + light * .84;
      ctx.fillStyle = `rgb(${Math.round(8 + 22 * light)}, ${Math.round(13 + 32 * light)}, ${Math.round(22 + 50 * light)})`;
      ctx.fillRect(x * cellW, y * cellH, cellW + .5, cellH + .5);
      put(x, y, ramp[Math.min(ramp.length - 1, Math.floor(shade * ramp.length))],
        `rgb(${Math.round(60 + 158 * light)}, ${Math.round(92 + 142 * light)}, ${Math.round(138 + 115 * light)})`);
    }

    const pinX = Math.floor(pivot.x / cellW);
    const pinY = Math.floor(pivot.y / cellH);
    [...'[@]'].forEach((mark, index) => put(pinX + index - 1, pinY, mark, '#d8b872'));
  }

  /** Slow a push that would carry it past its highest point. */
  function limitSpeed() {
    const limit = Math.sqrt(Math.max(0, 2 * stiffness * (Math.cos(angle) - Math.cos(maxAngle))));
    speed = clamp(speed, -limit, limit);
  }

  /** One fourth-order Runge–Kutta step, accurate enough not to gain or lose height. */
  function swing(dt: number) {
    const pull = (at: number) => -stiffness * Math.sin(at);
    const k1 = pull(angle);
    const v2 = speed + k1 * dt / 2;
    const k2 = pull(angle + speed * dt / 2);
    const v3 = speed + k2 * dt / 2;
    const k3 = pull(angle + v2 * dt / 2);
    const v4 = speed + k3 * dt;
    const k4 = pull(angle + v3 * dt);
    angle += (speed + 2 * v2 + 2 * v3 + v4) * dt / 6;
    speed += (k1 + 2 * k2 + 2 * k3 + k4) * dt / 6;
  }

  function frame(now: number) {
    raf = 0;
    if (still || !visible || document.hidden) return;
    raf = requestAnimationFrame(frame);
    if (now - last < frameTime) return;
    const dt = Math.min(.06, (now - last) / 1000);
    last = now;
    for (let cell = 0; cell < trail.length; cell++) if (trail[cell] > 0) trail[cell] -= dt;
    if (!drag) {
      const before = angle;
      for (let part = 0; part < 4; part++) swing(dt / 4);
      markTrail(before, angle);
    }
    draw();
  }
  function wake() {
    if (raf || still || !visible || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function pointerAngle(event: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    return Math.atan2(event.clientX - box.left - pivot.x, event.clientY - box.top - pivot.y);
  }
  const shortest = (turn: number) => Math.atan2(Math.sin(turn), Math.cos(turn));

  function onPointerDown(event: PointerEvent) {
    if (event.button || drag) return;
    stage.setPointerCapture(event.pointerId);
    // Hold the bob where it was grabbed instead of snapping it to the pointer.
    drag = { id: event.pointerId, offset: shortest(angle - pointerAngle(event)), time: event.timeStamp };
    speed = 0;
  }
  function onPointerMove(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return;
    const change = clamp(shortest(pointerAngle(event) + drag.offset - angle), -maxAngle - angle, maxAngle - angle);
    const dt = Math.max(.004, (event.timeStamp - drag.time) / 1000);
    speed += (change / dt - speed) * Math.min(1, dt * 22);
    if (!still) markTrail(angle, angle + change);
    angle += change;
    drag.time = event.timeStamp;
    if (still) draw();
  }
  function onPointerEnd(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return;
    // A pause before letting go means a drop, not a throw.
    if (still || event.timeStamp - drag.time > 90) speed = 0;
    limitSpeed();
    drag = null;
  }
  function onKeyDown(event: KeyboardEvent) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const direction = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    if (!direction) return;
    event.preventDefault();
    if (still) {
      angle = clamp(angle + direction * .15, -maxAngle, maxAngle);
      draw();
    } else {
      speed += direction * 1.2;
      limitSpeed();
    }
  }

  const events = new AbortController();
  const { signal } = events;
  const resizeObserver = new ResizeObserver(layout);
  const visibilityObserver = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); });
  resizeObserver.observe(canvas);
  visibilityObserver.observe(canvas);
  stage.addEventListener('pointerdown', onPointerDown, { signal });
  stage.addEventListener('pointermove', onPointerMove, { signal });
  stage.addEventListener('pointerup', onPointerEnd, { signal });
  stage.addEventListener('pointercancel', onPointerEnd, { signal });
  stage.addEventListener('keydown', onKeyDown, { signal });
  document.addEventListener('visibilitychange', wake, { signal });
  reducedMotion.addEventListener('change', () => {
    still = reducedMotion.matches;
    speed = 0;
    trail.fill(0);
    if (still) draw();
    else wake();
  }, { signal });
  layout();
  wake();

  return () => {
    events.abort();
    resizeObserver.disconnect();
    visibilityObserver.disconnect();
    cancelAnimationFrame(raf);
  };
}
