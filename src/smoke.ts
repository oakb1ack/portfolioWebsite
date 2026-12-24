// The chapter transition: a band of ASCII smoke drifts over the page, leaving it
// dark, and a second one uncovers the next page. Drawn on one canvas.

export interface Point { x: number; y: number }

const background = '#05080d';
const fontFamily = 'ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace';
/** Thin to dense. Only marks, so the smoke never looks like writing. */
const ramp = ' .:-=+*#%@';
// From faint to bright, so a tone is also an index here.
const tones = ['#1f3249', '#35506f', '#5a7da6', '#94b4d8'];

const coverTime = 300;
const revealTime = 380;
const frameTime = 30;
/** Width of the smoke, as a share of the whole drift. */
const band = .34;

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
  return (random(i, j) * (1 - u) + random(i + 1, j) * u) * (1 - v)
    + (random(i, j + 1) * (1 - u) + random(i + 1, j + 1) * u) * v;
}
/** Noise bent by more noise, which curls it into wisps. */
function wisps(x: number, y: number) {
  const bendX = smoothNoise(x + 5.2, y + 1.3);
  const bendY = smoothNoise(x + 9.7, y + 8.1);
  return smoothNoise(x + bendX * 2.4, y + bendY * 2.4) * .72 + smoothNoise(x * 2.7 + bendY, y * 2.7 + bendX) * .28;
}

export class Smoke {
  private context: CanvasRenderingContext2D;
  private cols = 0;
  private rows = 0;
  private cellW = 1;
  private cellH = 1;
  private shown = new Uint8Array(0);
  /** When the smoke reaches each cell during the current phase, from 0 to 1. */
  private turns = new Float32Array(0);
  /** Fine variation that breaks the band into strands. */
  private grain = new Float32Array(0);
  private raf = 0;

  constructor(private canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is unavailable');
    this.context = context;
  }

  /** Spread from a point until the page is hidden. Continues from interrupted smoke. */
  cover(origin: Point) {
    const interrupted = this.shown.includes(1);
    if (!interrupted) this.layout();
    this.drift(origin);
    this.eachCell(cell => { if (this.shown[cell]) this.turns[cell] = -1; });
    this.canvas.style.visibility = 'visible';
    return this.play(coverTime, progress => {
      const front = progress * (1 + band);
      this.eachCell(cell => { this.shown[cell] = front >= this.turns[cell] ? 1 : 0; });
      // Dense where the smoke has just arrived, thinning out behind it.
      this.draw(cell => 1 - (front - this.turns[cell]) / band);
    });
  }

  /** Clear away from the middle until only the page is left. */
  async reveal() {
    this.drift({ x: this.cols * this.cellW / 2, y: this.rows * this.cellH / 2 });
    await this.play(revealTime, progress => {
      const front = progress * (1 + band) - band;
      this.eachCell(cell => { this.shown[cell] = front < this.turns[cell] ? 1 : 0; });
      this.draw(cell => 1 - (this.turns[cell] - front) / band);
    });
    this.clear();
  }

  /** Freeze the smoke. A phase stopped here never resolves. */
  stop() { cancelAnimationFrame(this.raf); }

  clear() {
    this.stop();
    this.shown.fill(0);
    this.canvas.style.visibility = 'hidden';
  }

  private play(duration: number, frame: (progress: number) => void) {
    this.stop();
    return new Promise<void>((resolve, reject) => {
      const start = performance.now();
      let last = -Infinity;
      const tick = (now: number) => {
        const progress = clamp((now - start) / duration, 0, 1);
        if (progress === 1 || now - last >= frameTime - 4) {
          last = now;
          try { frame(progress); } catch (error) { reject(error); return; }
        }
        if (progress === 1) resolve();
        else this.raf = requestAnimationFrame(tick);
      };
      tick(start);
    });
  }

  private eachCell(visit: (cell: number, x: number, y: number) => void) {
    for (let y = 0, cell = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++, cell++) visit(cell, x, y);
  }

  private layout() {
    const { canvas, context } = this;
    const width = innerWidth;
    const height = innerHeight;
    const ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    // Characters grow with the screen, which also bounds the work per frame.
    const fontSize = clamp(Math.min(width, height) / 80, 7, 16);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.font = `700 ${fontSize}px ${fontFamily}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    this.cellW = context.measureText('M').width;
    this.cellH = fontSize * 1.04;
    this.cols = Math.ceil(width / this.cellW);
    this.rows = Math.ceil(height / this.cellH);
    const cells = this.cols * this.rows;
    this.shown = new Uint8Array(cells);
    this.turns = new Float32Array(cells);
    this.grain = new Float32Array(cells);
  }

  /** Plan a new drift: mostly curling noise, leaning away from a point. */
  private drift(from: Point) {
    const { cols, rows, cellW, cellH, turns, grain } = this;
    const width = cols * cellW;
    const height = rows * cellH;
    const reach = Math.hypot(Math.max(from.x, width - from.x), Math.max(from.y, height - from.y));
    const size = Math.max(width, height) / 5;
    const seed = Math.random() * 100;
    let low = Infinity;
    let high = -Infinity;
    this.eachCell((cell, x, y) => {
      const px = x * cellW;
      const py = y * cellH;
      const turn = wisps(px / size + seed, py / size) * .6 + Math.hypot(px - from.x, py - from.y) / reach * .4;
      turns[cell] = turn;
      low = Math.min(low, turn);
      high = Math.max(high, turn);
      grain[cell] = smoothNoise(px / size * 6 + seed, py / size * 6) * .7 + random(x, y) * .3;
    });
    for (let cell = 0; cell < turns.length; cell++) turns[cell] = (turns[cell] - low) / (high - low);
  }

  private draw(densityOf: (cell: number) => number) {
    const { context, cols, rows, cellW, cellH, shown, grain } = this;
    context.clearRect(0, 0, cols * cellW, rows * cellH);
    context.fillStyle = background;
    for (let y = 0; y < rows; y++) for (let x = 0, run = -1; x <= cols; x++) {
      const visible = x < cols && shown[y * cols + x] === 1;
      if (visible && run < 0) run = x;
      else if (!visible && run >= 0) {
        // Overlap by a pixel, so no seams show between rows.
        context.fillRect(run * cellW, y * cellH, (x - run) * cellW + 1, cellH + 1);
        run = -1;
      }
    }
    this.eachCell((cell, x, y) => {
      if (!shown[cell]) return;
      const density = clamp(densityOf(cell), 0, 1) * (.35 + grain[cell] * .75);
      const glyph = ramp[clamp(Math.floor(density * ramp.length), 0, ramp.length - 1)];
      if (glyph === ' ') return;
      context.fillStyle = tones[clamp(Math.floor(density * tones.length), 0, tones.length - 1)];
      context.fillText(glyph, (x + .5) * cellW, (y + .5) * cellH);
    });
  }
}
