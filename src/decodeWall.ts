// The chapter transition: a wall of cipher text covers the page, decodes into the
// destination's title and words, then falls away. Drawn as text on one canvas.

export interface WallMessage { title: string; crest: string; text: string }
export interface Point { x: number; y: number }

const background = '#05080d';
const fontFamily = 'ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace';
const cipher = '01<>/\\|=+*:;-_#%&$?!{}[]()xX7LVTZNKHAEFYΔΛΣΠΩΨΞΦ';
const crestRamp = '+xo#%@';
const titleRamp = '+*xo#8@';
// Drawn in this order, so a tone is also an index here.
const tones = ['#243b57', '#4a688c', '#56779e', '#8f3d38', '#a9bfd8'];
const [dim, plain, bright, crimson, title] = [0, 1, 2, 3, 4];

const coverTime = 240;
const decodeTime = 440;
const revealTime = 300;
const frameTime = 30;
/** How long a newly turned cell stays lit, as a share of its phase. */
const glow = .1;
/** Share of the cipher left blank, so the wall stays light. */
const gaps = .35;

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const pickCipher = () => Math.random() < gaps ? ' ' : cipher[Math.floor(Math.random() * cipher.length)];

// Decode the crests up front, so they are ready before the first navigation.
const crestImages = new Map<string, HTMLImageElement>();
export function preloadCrests(crests: string[]) {
  for (const crest of crests) {
    const image = new Image();
    image.src = `data:image/svg+xml,${encodeURIComponent(crest)}`;
    crestImages.set(crest, image);
  }
}

export class DecodeWall {
  private context: CanvasRenderingContext2D;
  private cols = 0;
  private rows = 0;
  private cellW = 1;
  private cellH = 1;
  private glyphs: string[] = [];
  /** Whether each glyph is exactly one cell wide in the visitor's font. */
  private regular = new Map<string, boolean>();
  private shown = new Uint8Array(0);
  /** When each cell turns during the current phase, from 0 to 1. */
  private turns = new Float32Array(0);
  /** What each cell decodes to, and in which tone. */
  private answer: string[] = [];
  private answerTone = new Uint8Array(0);
  private raf = 0;

  constructor(private canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is unavailable');
    this.context = context;
  }

  /** Spread cipher text outwards from a point. Continues from an interrupted wall. */
  cover(origin: Point) {
    const interrupted = this.shown.includes(1);
    if (!interrupted) this.layout();
    const { cols, rows, cellW, cellH } = this;
    const reach = Math.hypot(
      Math.max(origin.x, cols * cellW - origin.x), Math.max(origin.y, rows * cellH - origin.y),
    );
    this.eachCell((cell, x, y) => {
      this.turns[cell] = this.shown[cell] ? -1
        : clamp(Math.hypot(x * cellW - origin.x, y * cellH - origin.y) / reach * .62 + Math.random() * .24, 0, .86);
    });
    this.canvas.style.visibility = 'visible';
    return this.play(interrupted ? coverTime * .6 : coverTime, progress => {
      this.eachCell(cell => { this.shown[cell] = progress >= this.turns[cell] ? 1 : 0; });
      this.scramble();
      this.draw(cell => this.turns[cell] >= 0 && progress - this.turns[cell] < glow && progress < 1 ? bright : dim);
    });
  }

  /** Settle the cipher into the title, its crest and the page's own words. */
  decode(message: WallMessage) {
    this.compose(message);
    this.eachCell(cell => {
      this.turns[cell] = this.answerTone[cell] >= crimson ? Math.random() * .45 : .1 + Math.random() * .75;
    });
    return this.play(decodeTime, progress => {
      this.scramble(cell => progress < this.turns[cell]);
      this.eachCell(cell => { if (progress >= this.turns[cell]) this.glyphs[cell] = this.answer[cell]; });
      this.draw(cell => {
        const age = progress - this.turns[cell];
        if (age < 0) return dim;
        if (this.answerTone[cell] >= crimson) return this.answerTone[cell];
        return age < glow * .5 ? plain : dim;
      });
    });
  }

  /** Let the characters drop out until only the page is left, the title last. */
  async reveal() {
    this.eachCell(cell => {
      this.turns[cell] = this.answerTone[cell] >= crimson ? .4 + Math.random() * .6 : Math.random() * .8;
    });
    await this.play(revealTime, progress => {
      this.eachCell(cell => { this.shown[cell] = progress < this.turns[cell] ? 1 : 0; });
      this.draw(cell => this.answerTone[cell] >= crimson ? this.answerTone[cell]
        : this.turns[cell] - progress < glow ? plain : dim);
    });
    this.clear();
  }

  /** Freeze the wall. A phase stopped here never resolves. */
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
    const fontSize = clamp(Math.min(width, height) / 80, 6, 16);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.font = `700 ${fontSize}px ${fontFamily}`;
    context.textBaseline = 'middle';
    this.cellW = context.measureText('M'.repeat(100)).width / 100;
    this.regular.clear();
    this.cellH = fontSize * 1.12;
    this.cols = Math.ceil(width / this.cellW);
    this.rows = Math.ceil(height / this.cellH);
    const cells = this.cols * this.rows;
    this.glyphs = Array.from({ length: cells }, () => pickCipher());
    this.answer = new Array<string>(cells).fill(' ');
    this.answerTone = new Uint8Array(cells);
    this.shown = new Uint8Array(cells);
    this.turns = new Float32Array(cells);
  }

  private scramble(applies: (cell: number) => boolean = () => true) {
    this.eachCell(cell => {
      if (Math.random() < .22 && applies(cell)) this.glyphs[cell] = pickCipher();
    });
  }

  private compose({ title: heading, crest, text }: WallMessage) {
    const { cols, rows, cellW, cellH } = this;
    const words = Array.from(`${text.replace(/\s+/g, ' ').trim() || heading} / `);
    this.eachCell((cell, x, y) => {
      // Start each line at a different word, so a short page does not form columns.
      this.answer[cell] = words[(y * (cols + 17) + x) % words.length];
      this.answerTone[cell] = dim;
    });

    const mask = document.createElement('canvas');
    mask.width = cols;
    mask.height = rows;
    const context = mask.getContext('2d', { willReadFrequently: true });
    if (!context) return;
    // Draw in page pixels, so one mask pixel is the ink inside one character cell.
    const width = cols * cellW;
    const height = rows * cellH;
    context.scale(1 / cellW, 1 / cellH);
    const stamp = (ramp: string, tone: number, threshold: number) => {
      const { data } = context.getImageData(0, 0, cols, rows);
      this.eachCell(cell => {
        const ink = data[cell * 4 + 3] / 255;
        if (ink < threshold) return;
        this.answer[cell] = ramp[Math.min(ramp.length - 1, Math.floor(ink * ramp.length))];
        this.answerTone[cell] = tone;
      });
      context.clearRect(0, 0, width, height);
    };

    // The largest size at which the wrapped title fits; long titles take more lines.
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const room = width * (width < 700 ? .78 : .6);
    let size = Math.min(width * .24, height * .2, 190);
    let lines: string[] = [];
    for (; size > cellH * 3; size *= .92) {
      context.font = `800 ${size}px "Alegreya Sans SC", "Arial Narrow", sans-serif`;
      lines = [];
      for (const word of heading.split(' ')) {
        const joined = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
        if (lines.length && context.measureText(joined).width <= room) lines[lines.length - 1] = joined;
        else lines.push(word);
      }
      if (lines.length * size * .9 <= height * .5 && lines.every(line => context.measureText(line).width <= room)) break;
    }
    const crestSize = Math.min(height * .12, width * .2, 110);
    const gap = crestSize * .2;
    const top = (height - crestSize - gap - lines.length * size * .9) / 2;

    // A clear margin keeps the letters apart from the words around them.
    context.lineJoin = 'round';
    context.lineWidth = cellH * 2.4;
    const eachLine = (paint: (line: string, x: number, y: number) => void) =>
      lines.forEach((line, index) => paint(line, width / 2, top + crestSize + gap + (index + .5) * size * .9));
    eachLine((line, x, y) => context.strokeText(line, x, y));
    stamp(' ', dim, .3);
    eachLine((line, x, y) => context.fillText(line, x, y));
    stamp(titleRamp, title, .35);
    const image = crestImages.get(crest);
    if (image?.complete && image.naturalWidth) {
      context.drawImage(image, (width - crestSize) / 2, top, crestSize, crestSize);
      stamp(crestRamp, crimson, .35);
    }
  }

  private isRegular(glyph: string) {
    let regular = this.regular.get(glyph);
    if (regular === undefined) {
      regular = Math.abs(this.context.measureText(glyph).width - this.cellW) < .02;
      this.regular.set(glyph, regular);
    }
    return regular;
  }

  private draw(toneOf: (cell: number) => number) {
    const { context, cols, rows, cellW, cellH, shown, glyphs } = this;
    context.clearRect(0, 0, cols * cellW, rows * cellH);
    for (let y = 0; y < rows; y++) {
      const lines = tones.map(() => '');
      const strays: number[] = [];
      context.fillStyle = background;
      for (let x = 0, run = -1; x <= cols; x++) {
        const cell = y * cols + x;
        const visible = x < cols && shown[cell] === 1;
        if (visible && run < 0) run = x;
        else if (!visible && run >= 0) {
          // Overlap by a pixel, so no seams show between rows.
          context.fillRect(run * cellW, y * cellH, (x - run) * cellW + 1, cellH + 1);
          run = -1;
        }
        if (!visible) continue;
        const tone = toneOf(cell);
        if (this.isRegular(glyphs[cell])) lines[tone] = lines[tone].padEnd(x) + glyphs[cell];
        else if (glyphs[cell] !== ' ') strays.push(x, tone);
      }
      // One string per row and tone is far cheaper than drawing cell by cell.
      lines.forEach((line, tone) => {
        if (!line.trim()) return;
        context.fillStyle = tones[tone];
        context.fillText(line, 0, (y + .5) * cellH);
      });
      // Fallback fonts have other widths, which would push the rest of the row along.
      context.textAlign = 'center';
      for (let index = 0; index < strays.length; index += 2) {
        context.fillStyle = tones[strays[index + 1]];
        context.fillText(glyphs[y * cols + strays[index]], (strays[index] + .5) * cellW, (y + .5) * cellH);
      }
      context.textAlign = 'left';
    }
  }
}
