// Records where people click and rest the mouse, for PostHog's heatmaps. The
// points go out in one batch when the page is hidden or left.
import { capture } from "./analytics";

type PointType = "click" | "rageclick" | "mousemove";
interface Point {
  x: number;
  y: number;
  target_fixed: boolean;
  type: PointType;
}

// These match PostHog's SDK, so old and new points compare.
const MAX_POINTS = 1000;
const REST_MS = 500; // how long the mouse stays still to count
const RAGE_CLICKS = 3; // this many clicks...
const RAGE_PX = 30; // ...each this close to the last...
const RAGE_MS = 1000; // ...and this soon after it

let points: Point[] = [];

/** Whether an element stays put on the screen while the page scrolls. */
function isFixed(el: Element | null): boolean {
  if (!el || el === document.body) return false;
  return /fixed|sticky/.test(getComputedStyle(el).position) || isFixed(el.parentElement);
}

function record(e: MouseEvent, type: PointType) {
  if (points.length >= MAX_POINTS) return;
  const fixed = isFixed(e.target as Element);
  points.push({
    x: Math.round(e.clientX + (fixed ? 0 : scrollX)),
    y: Math.round(e.clientY + (fixed ? 0 : scrollY)),
    target_fixed: fixed,
    type,
  });
}

let lastClick: MouseEvent | undefined;
let clicksInARow = 0;
function isRageClick(e: MouseEvent) {
  const repeats =
    lastClick &&
    e.timeStamp - lastClick.timeStamp < RAGE_MS &&
    Math.abs(e.clientX - lastClick.clientX) + Math.abs(e.clientY - lastClick.clientY) < RAGE_PX;
  clicksInARow = repeats ? clicksInARow + 1 : 1;
  lastClick = e;
  return clicksInARow === RAGE_CLICKS;
}

document.addEventListener(
  "click",
  (e) => {
    // Clicks made by the keyboard, or by a label on its input, have no place.
    if (e.detail === 0) return;
    if (isRageClick(e)) record(e, "rageclick");
    record(e, "click");
  },
  true,
);

let resting: ReturnType<typeof setTimeout>;
document.addEventListener(
  "mousemove",
  (e) => {
    clearTimeout(resting);
    resting = setTimeout(record, REST_MS, e, "mousemove");
  },
  { passive: true },
);

function send() {
  if (!points.length) return;
  // Without the query string, or every campaign link would get its own heatmap.
  const page = location.origin + location.pathname;
  capture("$$heatmap", { $heatmap_data: { [page]: points } });
  points = [];
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") send();
});
addEventListener("pagehide", send);
