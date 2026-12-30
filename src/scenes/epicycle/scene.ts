// Draws the chain at the time the page's CSS animation holds in --t. Each
// frame draws the way epicycle's src/render/epicycles.ts does: the trail,
// then circles biggest first, then arrows tip to tail.
import { arrowTips, chain, isJump, SAMPLES, TAU, trailX, trailY } from "./fourier";

const WIDTH = 320;
const HEIGHT = 200;
const MARGIN = 8;

const TRAIL_LENGTH = Math.round(SAMPLES * 1.499); // it fades over 1.5 loops
const FADE_STEPS = 24;
const JUMP_ALPHA = 0.25;
const TRAIL_STRIDE = 4; // draw through every 4th sample

const root = document.documentElement;
const styles = getComputedStyle(root);
const cssVar = (name: string) => styles.getPropertyValue(name).trim();
const colors = {
  background: cssVar("--base"),
  trail: cssVar("--mauve"),
  circle: cssVar("--surface-2"),
  arrow: cssVar("--subtext-0"),
};

const canvas = document.querySelector("canvas")!;
const ctx = canvas.getContext("2d")!;

// Fit the drawing to the stage.
const minX = Math.min(...trailX);
const maxX = Math.max(...trailX);
const minY = Math.min(...trailY);
const maxY = Math.max(...trailY);
const scale = Math.min(
  (WIDTH - 2 * MARGIN) / (maxX - minX),
  (HEIGHT - 2 * MARGIN) / (maxY - minY),
);
const toStageX = (x: number) => WIDTH / 2 + (x - (minX + maxX) / 2) * scale;
const toStageY = (y: number) => HEIGHT / 2 + (y - (minY + maxY) / 2) * scale;

interface Point {
  x: number;
  y: number;
}

/**
 * Strokes trail samples `from` to `to` (wrapping), either the jumps or the
 * lines. Each unbroken stretch is one polyline: thousands of separate
 * segments, each with its own round caps, cost Firefox most of a frame, and
 * the samples sit far closer than a pixel. The newest stretch ends at `tip`.
 */
function strokeTrail(from: number, to: number, jumps: boolean, tip?: Point) {
  const matches = (sample: number) => Boolean(isJump[sample]) === jumps;
  ctx.beginPath();
  let penDown = false;
  for (let s = from; s < to; s++) {
    const i = ((s % SAMPLES) + SAMPLES) % SAMPLES;
    const next = (i + 1) % SAMPLES;
    if (!matches(i)) {
      penDown = false;
      continue;
    }
    if (!penDown) {
      ctx.moveTo(toStageX(trailX[i]), toStageY(trailY[i]));
      penDown = true;
    }
    const isLast = s + 1 === to;
    if (isLast && tip) ctx.lineTo(tip.x, tip.y);
    else if (isLast || s % TRAIL_STRIDE === 0 || !matches(next))
      ctx.lineTo(toStageX(trailX[next]), toStageY(trailY[next]));
  }
  ctx.stroke();
}

/**
 * The trail ends at the tip and fades with age, in steps. It is longer than a
 * loop, so it wraps and newer passes go on top.
 */
function drawTrail(t: number, tip: Point) {
  const newest = Math.floor(t * SAMPLES);
  const oldest = newest - TRAIL_LENGTH + 1;
  const stepStart = (step: number) =>
    oldest + Math.floor((step * (TRAIL_LENGTH - 1)) / FADE_STEPS);

  ctx.strokeStyle = colors.trail;
  ctx.lineWidth = 1.5;
  for (let step = 0; step < FADE_STEPS; step++) {
    const isNewest = step === FADE_STEPS - 1;
    const from = stepStart(step);
    const to = isNewest ? newest + 1 : stepStart(step + 1);
    const alpha = ((step + 1) / FADE_STEPS) ** 1.6;
    ctx.globalAlpha = alpha * JUMP_ALPHA;
    strokeTrail(from, to, true, isNewest ? tip : undefined);
    ctx.globalAlpha = alpha;
    strokeTrail(from, to, false, isNewest ? tip : undefined);
  }
  ctx.globalAlpha = 1;
}

/** Circles and arrows, skipping the sub-pixel ones as the app does. */
function drawChain(tips: Point[], tip: Point) {
  const firstTiny = chain.findIndex(({ radius }, i) => i > 0 && radius * scale < 0.5);
  const shown = firstTiny === -1 ? chain.length : firstTiny;

  ctx.beginPath();
  for (let i = 1; i < shown; i++) {
    const centre = tips[i - 1];
    const radius = chain[i].radius * scale;
    ctx.moveTo(centre.x + radius, centre.y);
    ctx.arc(centre.x, centre.y, radius, 0, TAU);
  }
  ctx.strokeStyle = colors.circle;
  ctx.lineWidth = 0.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(tips[0].x, tips[0].y);
  for (let i = 1; i < shown; i++) ctx.lineTo(tips[i].x, tips[i].y);
  ctx.lineTo(tip.x, tip.y);
  ctx.strokeStyle = colors.arrow;
  ctx.lineWidth = 0.75;
  ctx.stroke();
}

function draw() {
  // scene.ts zooms the page to fit its frame; draw at that size, not upscaled.
  const pixels = parseFloat(root.style.zoom || "1") * devicePixelRatio;
  if (canvas.width !== Math.round(WIDTH * pixels)) {
    canvas.width = Math.round(WIDTH * pixels);
    canvas.height = Math.round(HEIGHT * pixels);
  }
  ctx.setTransform(pixels, 0, 0, pixels, 0, 0);
  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const t = parseFloat(cssVar("--t")) || 0;
  const tips = arrowTips(t).map(({ x, y }) => ({ x: toStageX(x), y: toStageY(y) }));
  const tip = tips.at(-1)!;
  drawTrail(t, tip);
  drawChain(tips, tip);
}

// Draw every frame while the animation moves, then stop: a held scene draws
// nothing.
let looping = false;
function loop() {
  draw();
  looping = document.getAnimations().some((a) => a.playState === "running");
  if (looping) requestAnimationFrame(loop);
}
function wake() {
  if (looping) return;
  looping = true;
  requestAnimationFrame(loop);
}
wake();
addEventListener("scene:move", wake);
addEventListener("resize", wake);
