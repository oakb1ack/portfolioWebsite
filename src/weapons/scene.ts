// Draws a weapon and the cavern behind it as text characters on one canvas.
// The weapon floats over a separate "stage" element, which also takes the input.
import { materials } from './mesh';
import type { Vec3, Weapon } from './mesh';
import { approach, cross, dot, fromVector, multiply, normalize, rotate, scaled, turn } from './rotation';
import type { Quaternion } from './rotation';

export interface WeaponScene {
  /** Shows a weapon over the stage, or none without a stage. */
  setStage(stage: HTMLElement | null, shown: Weapon): void;
  destroy(): void;
}

interface Ember { x: number; y: number; vx: number; vy: number; life: number }
interface Wave { x: number; y: number; age: number }
interface Drag { id: number; ball: Vec3; time: number; start: number; x: number; y: number; moved: boolean }

const background = '#05080d';
const fontFamily = 'ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace';
const ramp = ':;=+*oxa#%8@';
// Every character cell is sampled as 2 × 3 sub-cells, so edges can pick a fitting glyph.
const subX = 2;
const subY = 3;
const frameTime = 30;
const waveLife = 1.5;
const waveSpeed = 430;
const strikeDelay = 220;
const maxSpin = 22;
const entranceTime = .7;
const light = normalize<Vec3>([-.45, .65, .72]);
const highlight = normalize<Vec3>([light[0], light[1], light[2] + 1]);
const keyTurns: Record<string, Vec3> = {
  ArrowLeft: [0, -1, 0], ArrowRight: [0, 1, 0], ArrowUp: [-1, 0, 0], ArrowDown: [1, 0, 0],
};

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const random = (x: number, y: number) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
function smoothNoise(x: number, y: number) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = (x - i) ** 2 * (3 - 2 * (x - i));
  const v = (y - j) ** 2 * (3 - 2 * (y - j));
  return (random(i, j) * (1 - u) + random(i + 1, j) * u) * (1 - v) + (random(i, j + 1) * (1 - u) + random(i + 1, j + 1) * u) * v;
}

/** Bits, from least significant: top left, top right, middle left, middle right, bottom left, bottom right. */
function edgeGlyph(bits: number) {
  const top = bits & 3;
  const middle = bits & 12;
  const bottom = bits & 48;
  if (!top && !middle) return bottom === 48 ? '_' : '.';
  if (!bottom && !middle) return top === 3 ? '"' : "'";
  if (!(bits & 42) || !(bits & 21)) return top && bottom ? '|' : top ? "'" : '.';
  if ((!(bits & 1) && bits & 16) || (!(bits & 32) && bits & 2)) return '/';
  if ((!(bits & 2) && bits & 32) || (!(bits & 16) && bits & 1)) return '\\';
  return top ? '"' : '_';
}

export function createWeaponScene(canvas: HTMLCanvasElement, first: Weapon): WeaponScene | null {
  const context = canvas.getContext('2d');
  const rock = document.createElement('canvas');
  const rockContext = rock.getContext('2d');
  if (!context || !rockContext) return null;
  const ctx = context;
  const rockCtx = rockContext;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let still = reducedMotion.matches;
  let stage: HTMLElement | null = null;
  let weapon = first;
  let width = 0;
  let height = 0;
  let cellW = 6;
  let cellH = 10;
  let cols = 0;
  let rows = 0;
  let depths = new Float32Array(0);
  let lights = new Float32Array(0);
  let surfaces = new Uint8Array(0);

  let area = { x: 0, y: 0, width: 0, height: 0 };
  let scale = 30;
  let lean = -.7;

  let clock = 0;
  let sway = 0;
  let idle = 9;
  let sinceStrike = 9;
  let sinceSwap = 9;
  let strikeTimer: number | undefined;
  const restingPose = () => multiply(fromVector([0, 0, lean]), multiply(fromVector([weapon.pitch ?? .22, 0, 0]), fromVector([0, Math.sin(sway) * .55, 0])));
  let pose: Quaternion = restingPose();
  let spin: Vec3 = [0, 0, 0];
  let drag: Drag | null = null;
  let lantern: { x: number; y: number } | null = null;
  let waves: Wave[] = [];
  let embers: Ember[] = [];

  let raf = 0;
  let last = 0;
  let visible = true;

  /* ---------- layout ---------- */
  function placeWeapon() {
    if (!stage) return;
    const box = canvas.getBoundingClientRect();
    const target = stage.getBoundingClientRect();
    area = { x: target.left - box.left, y: target.top - box.top, width: target.width, height: target.height };
    if (!area.width || !area.height) return;
    lean = weapon.lean ?? -Math.min(.78, Math.atan2(area.width * .9, area.height));
    let reachX = 0;
    let reachY = 0;
    for (const { a, b, c } of weapon.triangles) for (const point of [a, b, c]) {
      const [x, y] = rotate(fromVector([0, 0, lean]), point);
      reachX = Math.max(reachX, Math.abs(x));
      reachY = Math.max(reachY, Math.abs(y));
    }
    scale = Math.min(area.width / reachX, area.height / reachY) * .45;
  }

  /** Follows a stage that moves over the canvas as the page scrolls. */
  function followStage() {
    if (!stage) return;
    const box = canvas.getBoundingClientRect();
    const target = stage.getBoundingClientRect();
    const x = target.left - box.left;
    const y = target.top - box.top;
    if (Math.abs(x - area.x) < .5 && Math.abs(y - area.y) < .5) return;
    area = { ...area, x, y };
    if (still) draw();
  }

  function layout() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    width = box.width;
    height = box.height;
    const ratio = Math.min(2, devicePixelRatio || 1);
    // Characters grow with the screen, which also bounds the work per frame.
    const fontSize = clamp(Math.min(width, innerHeight) / 98, 7, 14);
    for (const [target, surface] of [[ctx, canvas], [rockCtx, rock]] as const) {
      surface.width = Math.round(width * ratio);
      surface.height = Math.round(height * ratio);
      target.setTransform(ratio, 0, 0, ratio, 0, 0);
      target.font = `700 ${fontSize}px ${fontFamily}`;
      target.textAlign = 'center';
      target.textBaseline = 'middle';
    }
    cellW = ctx.measureText('M').width;
    cellH = fontSize * 1.04;
    cols = Math.ceil(width / cellW);
    rows = Math.ceil(height / cellH);
    const samples = cols * subX * rows * subY;
    depths = new Float32Array(samples);
    lights = new Float32Array(samples);
    surfaces = new Uint8Array(samples);
    placeWeapon();
    paintRock();
    draw();
  }

  /* ---------- strikes ---------- */
  /** How far through a strike the weapon is: drawn back, then past 1 at the hit, then settling to 0. */
  function strikeAmount() {
    const t = sinceStrike;
    if (still || t > 1.4) return 0;
    if (t < .14) return -.42 * Math.sin(t / .14 * Math.PI / 2);
    if (t < .24) return -.42 + 1.42 * (t - .14) / .1;
    return Math.exp(-(t - .24) * 5) * Math.cos((t - .24) * 7);
  }
  /** A model that replaces another turns and grows into place: 1 as it appears, 0 once settled. */
  const entranceLeft = () => still ? 0 : Math.max(0, 1 - sinceSwap / entranceTime) ** 3;
  /** The pose as drawn, including any swing. */
  function currentPose() {
    const entering = multiply(pose, fromVector([0, -2.2 * entranceLeft(), 0]));
    return weapon.strike.kind === 'swing' ? turn(entering, [0, 0, weapon.strike.angle * strikeAmount()]) : entering;
  }
  /** Where a loosed arrow is along its flight, or null while it is out of sight. */
  function shotOffset(): Vec3 | null {
    if (weapon.strike.kind !== 'shoot' || still || sinceStrike > 1.5) return [0, 0, 0];
    const t = sinceStrike;
    if (t < .2) return scaled(weapon.strike.by, -1.8 * Math.sin(t / .2 * Math.PI / 2));
    if (t < .75) return scaled(weapon.strike.by, -1.8 + (t - .2) * 75);
    // A new arrow slides into place from behind the string.
    return t < 1.1 ? null : scaled(weapon.strike.by, -5 * (1 - (t - 1.1) / .4) ** 2);
  }

  /* ---------- projection ---------- */
  function centre(): Vec3 {
    const [x, y, z] = weapon.strike.kind === 'push' ? rotate(pose, scaled(weapon.strike.by, strikeAmount())) : [0, 0, 0];
    const bob = still ? 0 : Math.sin(clock * 1.3) * 4;
    return [area.x + area.width / 2 + x * scale, area.y + area.height / 2 - y * scale + bob, z];
  }
  function project(point: Vec3, origin: Vec3): Vec3 {
    const size = scale * (1 - .4 * entranceLeft()) * 34 / (34 - point[2] - origin[2]);
    return [origin[0] + point[0] * size, origin[1] - point[1] * size, point[2] + origin[2]];
  }
  const positionOf = (point: Vec3) => project(rotate(currentPose(), point), centre());

  function rasterize() {
    depths.fill(-Infinity);
    const origin = centre();
    const view = currentPose();
    const shot = shotOffset();
    const gridW = cols * subX;
    const gridH = rows * subY;
    const toX = subX / cellW;
    const toY = subY / cellH;
    const vertex = (point: Vec3, loose: boolean) =>
      rotate(view, loose && shot ? [point[0] + shot[0], point[1] + shot[1], point[2] + shot[2]] : point);
    for (const triangle of weapon.triangles) {
      if (triangle.loose && !shot) continue;
      const a = vertex(triangle.a, triangle.loose);
      const b = vertex(triangle.b, triangle.loose);
      const c = vertex(triangle.c, triangle.loose);
      const face = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
      if (Math.hypot(...face) < 1e-9) continue;
      const normal = scaled(normalize(face), face[2] < 0 ? -1 : 1);
      const brightness = .36 + .62 * Math.max(0, dot(normal, light))
        + .55 * Math.max(0, dot(normal, highlight)) ** 22 + .12 * (1 - normal[2]);
      const pa = project(a, origin);
      const pb = project(b, origin);
      const pc = project(c, origin);
      const x0 = pa[0] * toX, y0 = pa[1] * toY;
      const x1 = pb[0] * toX - x0, y1 = pb[1] * toY - y0;
      const x2 = pc[0] * toX - x0, y2 = pc[1] * toY - y0;
      const size = x1 * y2 - x2 * y1;
      if (Math.abs(size) < 1e-6) continue;
      const left = Math.max(0, Math.floor(x0 + Math.min(0, x1, x2)));
      const right = Math.min(gridW - 1, Math.ceil(x0 + Math.max(0, x1, x2)));
      const top = Math.max(0, Math.floor(y0 + Math.min(0, y1, y2)));
      const bottom = Math.min(gridH - 1, Math.ceil(y0 + Math.max(0, y1, y2)));
      for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
        const px = x + .5 - x0;
        const py = y + .5 - y0;
        const u = (px * y2 - x2 * py) / size;
        const v = (x1 * py - px * y1) / size;
        if (u < -.001 || v < -.001 || u + v > 1.001) continue;
        const depth = pa[2] + (pb[2] - pa[2]) * u + (pc[2] - pa[2]) * v;
        const i = y * gridW + x;
        if (depth > depths[i]) {
          depths[i] = depth;
          lights[i] = brightness;
          surfaces[i] = triangle.material;
        }
      }
    }
  }

  /* ---------- drawing ---------- */
  const cellX = (x: number) => (x + .5) * cellW;
  const cellY = (y: number) => (y + .5) * cellH;
  const waterline = () => Math.floor(rows * .86);
  function cavernColor(strength: number) {
    const k = .22 + Math.min(9, Math.floor(strength * 10)) * .085;
    return `rgb(${Math.round(120 * k)},${Math.round(168 * k)},${Math.round(240 * k)})`;
  }

  // The rock never moves, so it is painted once and copied into each frame.
  function paintRock() {
    rockCtx.fillStyle = background;
    rockCtx.fillRect(0, 0, width, height);
    const end = waterline();
    for (let y = 0; y < end; y++) for (let x = 0; x < cols; x++) {
      const px = cellX(x);
      const py = cellY(y);
      const wall = smoothNoise(px / 70, py / 190) * .6 + smoothNoise(px / 26, py / 75) * .4 + Math.abs(px / width - .5) ** 2 * 1.2;
      const grain = random(x, y);
      if (wall <= .57 || grain <= .35) continue;
      rockCtx.fillStyle = cavernColor(.1 + (wall - .57) * .55);
      rockCtx.fillText(wall > .74 && grain > .7 ? '|' : wall > .64 ? ':' : '.', px, py);
    }
  }

  function drawWater() {
    for (let y = waterline(); y < rows; y++) for (let x = 0; x < cols; x++) {
      const swell = Math.sin(x * .21 + y * 1.7 + clock * .9) + Math.sin(x * .083 - y * .9 - clock * .6) + random(x, y) - .5;
      if (swell <= .55) continue;
      ctx.fillStyle = cavernColor(.15 + (swell - .55) * .12);
      ctx.fillText(swell > 1.5 ? '~' : '-', cellX(x), cellY(y));
    }
  }

  function drawLantern() {
    if (!lantern || still) return;
    const reach = 110;
    const x1 = Math.min(cols - 1, Math.ceil((lantern.x + reach) / cellW));
    const y1 = Math.min(rows - 1, Math.ceil((lantern.y + reach) / cellH));
    for (let y = Math.max(0, Math.floor((lantern.y - reach) / cellH)); y <= y1; y++)
      for (let x = Math.max(0, Math.floor((lantern.x - reach) / cellW)); x <= x1; x++) {
        const distance = Math.hypot(cellX(x) - lantern.x, cellY(y) - lantern.y);
        if (distance >= reach || random(x, y) < .62) continue;
        ctx.fillStyle = cavernColor(.1 + .4 * (1 - distance / reach) ** 2);
        ctx.fillText('.', cellX(x), cellY(y));
      }
  }

  function drawWaves() {
    for (const wave of waves) {
      const radius = wave.age * waveSpeed;
      const fade = Math.max(0, 1 - wave.age / waveLife);
      const y1 = Math.min(rows - 1, Math.ceil((wave.y + radius + 40) / cellH));
      for (let y = Math.max(0, Math.floor((wave.y - radius - 40) / cellH)); y <= y1; y++) for (let x = 0; x < cols; x++) {
        const offset = Math.hypot(cellX(x) - wave.x, cellY(y) - wave.y) - radius;
        if (Math.abs(offset) > 36 || random(x, y) < .25) continue;
        const strength = Math.exp(-offset * offset / 500) * fade;
        if (strength < .08) continue;
        ctx.fillStyle = cavernColor(.1 + strength * .7);
        ctx.fillText(strength > .6 ? '*' : strength > .3 ? '+' : '.', cellX(x), cellY(y));
      }
    }
  }

  function drawEmbers() {
    for (const ember of embers) {
      ctx.fillStyle = `rgba(190,218,255,${Math.min(1, ember.life / .6) * .9})`;
      ctx.fillText(ember.life > 1 ? '*' : ember.life > .4 ? '+' : '.', cellX(Math.floor(ember.x / cellW)), cellY(Math.floor(ember.y / cellH)));
    }
  }

  function drawWeapon() {
    rasterize();
    const gridW = cols * subX;
    const pulse = still ? 1 : .88 + .12 * Math.sin(clock * 2.6);
    const cells: { x: number; y: number; glyph: string; color: string; tint: string }[] = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      let bits = 0, count = 0, brightness = 0, r = 0, g = 0, b = 0;
      for (let j = 0; j < subY; j++) for (let k = 0; k < subX; k++) {
        const i = (y * subY + j) * gridW + x * subX + k;
        if (depths[i] === -Infinity) continue;
        const { color, glow } = materials[surfaces[i]];
        const value = Math.min(1.15, lights[i] * (1 - glow * .5) + glow * pulse);
        bits |= 1 << (j * subX + k);
        count++;
        brightness += value;
        r += color[0] * value;
        g += color[1] * value;
        b += color[2] * value;
      }
      if (!count) continue;
      const level = clamp(Math.floor(brightness / count * ramp.length), 0, ramp.length - 1);
      const lit = (value: number) => Math.min(255, Math.round(value / count * 1.12 + 18));
      const dim = (value: number) => Math.round(value / count * .3);
      cells.push({
        x, y,
        glyph: count < 5 ? edgeGlyph(bits) : ramp[level],
        color: `rgb(${lit(r)},${lit(g)},${lit(b)})`,
        // A faint fill keeps the weapon solid instead of letting the rock show through.
        tint: count > 3 ? `rgb(${dim(r)},${dim(g)},${dim(b)})` : background,
      });
    }
    ctx.fillStyle = background;
    for (const { x, y } of cells) ctx.fillRect((x - 1) * cellW, y * cellH, cellW * 3, cellH + .5);
    for (const { x, y, tint } of cells) {
      ctx.fillStyle = tint;
      ctx.fillRect(x * cellW, y * cellH, cellW + .5, cellH + .5);
    }
    for (const { x, y, glyph, color } of cells) {
      ctx.fillStyle = color;
      ctx.fillText(glyph, cellX(x), cellY(y));
    }
  }

  function draw() {
    if (!cols) return;
    ctx.drawImage(rock, 0, 0, width, height);
    drawWater();
    drawLantern();
    drawWaves();
    drawEmbers();
    if (stage) drawWeapon();
  }

  /* ---------- motion ---------- */
  function spark(x: number, y: number, vx: number, vy: number) {
    if (embers.length < 160) embers.push({ x, y, vx, vy, life: .6 + Math.random() * 1.3 });
  }

  function step(dt: number) {
    clock += dt;
    sinceStrike += dt;
    sinceSwap += dt;
    if (stage && !drag) {
      const speed = Math.hypot(...spin);
      pose = turn(pose, scaled(spin, dt));
      spin = scaled(spin, Math.exp(-dt * (speed > 3 ? .75 : 1.5)));
      if (speed > 9 && Math.random() < speed * dt * 3) {
        const [x, y] = positionOf(weapon.tips[Math.floor(Math.random() * weapon.tips.length)]);
        spark(x, y, (Math.random() - .5) * 160, (Math.random() - .5) * 160);
      }
      idle = speed < .5 ? idle + dt : 0;
      sway += dt * .55;
      if (idle > 1) pose = approach(pose, restingPose(), 1 - Math.exp(-dt * Math.min(6, (idle - 1) * 1.6)));
    }
    if (stage) for (const flame of weapon.flames ?? []) if (Math.random() < dt * 7) {
      const [x, y] = positionOf(flame);
      spark(x + (Math.random() - .5) * scale, y, (Math.random() - .5) * 30, -40 - Math.random() * 40);
    }
    if (Math.random() < dt * 5) spark(Math.random() * width, height * (.6 + Math.random() * .4), 0, -18 - Math.random() * 26);
    for (const ember of embers) {
      ember.x += (ember.vx + Math.sin(clock * 2 + ember.y * .03) * 8) * dt;
      ember.y += ember.vy * dt;
      ember.vx *= 1 - dt;
      ember.vy += (-24 - ember.vy) * dt;
      ember.life -= dt * .6;
    }
    embers = embers.filter(ember => ember.life > 0);
    for (const wave of waves) wave.age += dt;
    waves = waves.filter(wave => wave.age < waveLife);
  }

  function frame(now: number) {
    raf = 0;
    if (still || !visible || document.hidden) return;
    raf = requestAnimationFrame(frame);
    if (now - last < frameTime) return;
    step(Math.min(.06, (now - last) / 1000));
    last = now;
    draw();
  }
  function wake() {
    if (raf || still || !visible || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  /* ---------- input ---------- */
  // A virtual trackball: the part of the weapon under the pointer follows the hand.
  function ballPoint(event: PointerEvent): Vec3 {
    const box = canvas.getBoundingClientRect();
    const radius = Math.min(area.width, area.height) * .48;
    const x = (event.clientX - box.left - area.x - area.width / 2) / radius;
    const y = -(event.clientY - box.top - area.y - area.height / 2) / radius;
    const d = x * x + y * y;
    return normalize<Vec3>([x, y, d < .5 ? Math.sqrt(1 - d) : .5 / Math.sqrt(d)]);
  }

  function strike() {
    if (still) return;
    sinceStrike = 0;
    idle = 0;
    window.clearTimeout(strikeTimer);
    strikeTimer = window.setTimeout(() => {
      if (!stage) return;
      const tips = weapon.tips.map(positionOf);
      const middle = (axis: 0 | 1) => tips.reduce((sum, tip) => sum + tip[axis], 0) / tips.length;
      waves.push({ x: middle(0), y: middle(1), age: 0 });
      for (let i = 0; i < 26; i++) {
        const [x, y] = tips[i % tips.length];
        const angle = Math.random() * 2 * Math.PI;
        const speed = 60 + Math.random() * 200;
        spark(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed);
      }
    }, strikeDelay);
  }

  function onPointerDown(event: PointerEvent) {
    if (event.button || drag) return;
    placeWeapon();
    stage?.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, ball: ballPoint(event), time: event.timeStamp, start: event.timeStamp, x: event.clientX, y: event.clientY, moved: false };
    spin = [0, 0, 0];
  }
  function onPointerMove(event: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    if (event.pointerType === 'mouse') lantern = { x: event.clientX - box.left, y: event.clientY - box.top };
    if (!drag || event.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 5) return;
    drag.moved = true;
    const ball = ballPoint(event);
    const axis = cross(drag.ball, ball);
    const length = Math.hypot(...axis);
    const angle = Math.atan2(length, dot(drag.ball, ball)) * 1.35;
    const vector = length > 1e-7 ? scaled(axis, angle / length) : [0, 0, 0] as Vec3;
    const dt = Math.max(.004, (event.timeStamp - drag.time) / 1000);
    const mix = Math.min(1, dt * 22);
    pose = turn(pose, vector);
    spin = spin.map((value, i) => value + (vector[i] / dt - value) * mix) as Vec3;
    drag.ball = ball;
    drag.time = event.timeStamp;
    if (still) draw();
  }
  function onPointerEnd(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return;
    const { moved, start, time } = drag;
    drag = null;
    idle = 0;
    if (still || event.timeStamp - time > 90) spin = [0, 0, 0];
    const speed = Math.hypot(...spin);
    if (speed > maxSpin) spin = scaled(spin, maxSpin / speed);
    if (!moved && event.type === 'pointerup' && event.timeStamp - start < 350) strike();
  }
  function onPointerLeave() { lantern = null; }
  function onKeyDown(event: KeyboardEvent) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const direction = keyTurns[event.key];
    if (direction) {
      event.preventDefault();
      idle = 0;
      if (still) {
        pose = turn(pose, scaled(direction, .2));
        draw();
      } else spin = spin.map((value, i) => clamp(value + direction[i] * 2.5, -14, 14)) as Vec3;
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) strike();
    }
  }

  /* ---------- lifecycle ---------- */
  const events = new AbortController();
  let stageEvents: AbortController | null = null;
  const resizeObserver = new ResizeObserver(layout);
  const stageObserver = new ResizeObserver(() => { placeWeapon(); if (still) { pose = restingPose(); draw(); } });
  const visibilityObserver = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); });
  resizeObserver.observe(canvas);
  visibilityObserver.observe(canvas);
  document.addEventListener('visibilitychange', wake, { signal: events.signal });
  reducedMotion.addEventListener('change', () => {
    still = reducedMotion.matches;
    if (still) {
      embers = [];
      waves = [];
      spin = [0, 0, 0];
      draw();
    } else wake();
  }, { signal: events.signal });
  layout();
  wake();

  return {
    setStage(next, shown) {
      if (next === stage && shown === weapon) return;
      const swapped = !!stage && next === stage;
      stageEvents?.abort();
      stageObserver.disconnect();
      stage = next;
      weapon = shown;
      sinceStrike = 9;
      window.clearTimeout(strikeTimer);
      drag = null;
      lantern = null;
      spin = [0, 0, 0];
      if (stage) {
        stageEvents = new AbortController();
        const { signal } = stageEvents;
        stage.addEventListener('pointerdown', onPointerDown, { signal });
        stage.addEventListener('pointermove', onPointerMove, { signal });
        stage.addEventListener('pointerup', onPointerEnd, { signal });
        stage.addEventListener('pointercancel', onPointerEnd, { signal });
        stage.addEventListener('pointerleave', onPointerLeave, { signal });
        stage.addEventListener('keydown', onKeyDown, { signal });
        window.addEventListener('scroll', followStage, { signal, passive: true });
        stageObserver.observe(stage);
        placeWeapon();
        pose = restingPose();
        sinceSwap = swapped ? 0 : 9;
      }
      draw();
    },
    destroy() {
      cancelAnimationFrame(raf);
      window.clearTimeout(strikeTimer);
      events.abort();
      stageEvents?.abort();
      resizeObserver.disconnect();
      stageObserver.disconnect();
      visibilityObserver.disconnect();
    },
  };
}
