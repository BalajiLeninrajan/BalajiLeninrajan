// Turns the shared path into a chain of circles and the trail they trace.
import { JUMP, PATH } from "./path";

export const TAU = 2 * Math.PI;
export const SAMPLES = 8192; // along the line, a power of two for the FFT
const CIRCLES = 1000;

export interface Circle {
  /** Turns per loop. Negative ones spin the other way. */
  frequency: number;
  re: number;
  im: number;
  radius: number;
}

/**
 * Evenly spaced samples by arc length around the closed line, each carrying
 * the jump flag of the link it falls on.
 */
function samplePath() {
  const points = PATH.length / 2;
  const lengthUpTo: number[] = [];
  let total = 0;
  for (let i = 0; i < points; i++) {
    const j = (i + 1) % points;
    total += Math.hypot(PATH[2 * j] - PATH[2 * i], PATH[2 * j + 1] - PATH[2 * i + 1]);
    lengthUpTo.push(total);
  }

  const x = new Float64Array(SAMPLES);
  const y = new Float64Array(SAMPLES);
  const isJump = new Uint8Array(SAMPLES);
  for (let s = 0, i = 0; s < SAMPLES; s++) {
    const distance = (s / SAMPLES) * total;
    while (lengthUpTo[i] < distance) i++;
    const j = (i + 1) % points;
    const length = lengthUpTo[i] - (i ? lengthUpTo[i - 1] : 0);
    const along = length ? 1 - (lengthUpTo[i] - distance) / length : 0;
    x[s] = PATH[2 * i] + (PATH[2 * j] - PATH[2 * i]) * along;
    y[s] = PATH[2 * i + 1] + (PATH[2 * j + 1] - PATH[2 * i + 1]) * along;
    isJump[s] = JUMP[i] === "1" ? 1 : 0;
  }
  return { x, y, isJump };
}

/** In-place radix-2 FFT, c_k = sum z_j e^(-2 pi i k j / N). */
function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const stepRe = Math.cos(-TAU / size);
    const stepIm = Math.sin(-TAU / size);
    for (let start = 0; start < n; start += size) {
      let wRe = 1;
      let wIm = 0;
      for (let k = 0; k < size / 2; k++) {
        const p = start + k;
        const q = p + size / 2;
        const oddRe = re[q] * wRe - im[q] * wIm;
        const oddIm = re[q] * wIm + im[q] * wRe;
        re[q] = re[p] - oddRe;
        im[q] = im[p] - oddIm;
        re[p] += oddRe;
        im[p] += oddIm;
        [wRe, wIm] = [wRe * stepRe - wIm * stepIm, wRe * stepIm + wIm * stepRe];
      }
    }
  }
}

const samples = samplePath();
export const isJump = samples.isJump;

// The biggest circles. The first is the constant term, which places the chain.
const re = samples.x;
const im = samples.y;
fft(re, im);
const biggest = Array.from({ length: SAMPLES }, (_, bin) => ({
  bin,
  frequency: bin < SAMPLES / 2 ? bin : bin - SAMPLES,
  re: re[bin] / SAMPLES,
  im: im[bin] / SAMPLES,
  radius: Math.hypot(re[bin], im[bin]) / SAMPLES,
}))
  .sort((a, b) => b.radius - a.radius)
  .slice(0, CIRCLES);
export const chain: Circle[] = biggest;

// The trail is the curve those circles trace: the inverse FFT of just them,
// taken as the conjugate of the FFT of the conjugate.
export const trailX = new Float64Array(SAMPLES);
export const trailY = new Float64Array(SAMPLES);
for (const circle of biggest) {
  trailX[circle.bin] = circle.re;
  trailY[circle.bin] = -circle.im;
}
fft(trailX, trailY);
for (let i = 0; i < SAMPLES; i++) trailY[i] = -trailY[i];

/** Where each circle's arrow ends at time `t` in [0, 1], tip to tail. */
export function arrowTips(t: number) {
  let x = 0;
  let y = 0;
  return chain.map((circle) => {
    const cos = Math.cos(TAU * circle.frequency * t);
    const sin = Math.sin(TAU * circle.frequency * t);
    x += circle.re * cos - circle.im * sin;
    y += circle.re * sin + circle.im * cos;
    return { x, y };
  });
}
