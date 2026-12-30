// The avocado at 1000px and up. It falls down the sidebar as the page scrolls
// and lands on the computer above the footer. This script moves it and picks
// its pose; styles/avocado-sidebar.css does the rest.

type Pose = "wave" | "fall" | "flat";

// Sprite sizes in cells; see styles/avocado-sidebar.css.
const FRAME_WIDTH = 62;
const FRAME_HEIGHT = 53;
const HEADROOM = 6; // empty rows above the waving head
const COMPUTER_HEIGHT = 30; // from the footer up to where it lies

const root = document.documentElement;
const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const intro = $(".intro");
const icons = $(".hero-actions");
const split = $(".split");
const perch = $(".avo-perch");
const rail = $(".avo-rail");
const avocado = $(".avo");
const footer = $(".page-footer");
const parked = matchMedia("(max-width: 999px), (prefers-reduced-motion: reduce)");

let cell = 4; // px per sprite pixel
let startTop = 0; // where its frame starts on screen, in px
let fallHeight = 0; // px it falls over the whole scroll
let scrollLength = 1;
let lastScrollY = scrollY;

function measure() {
  if (parked.matches) return update();

  const perchTop = Math.round(perch.getBoundingClientRect().top);

  // The biggest whole-pixel cell that fits the column (spilling a little into
  // the gap beside it) and, at the end of the page, the avocado on the
  // computer between the icons and the footer.
  const room = innerHeight - footer.offsetHeight - perchTop;
  const fitsWidth = Math.floor((intro.offsetWidth + 48) / FRAME_WIDTH);
  const fitsHeight = Math.floor(room / (FRAME_HEIGHT - HEADROOM + COMPUTER_HEIGHT));
  cell = Math.max(2, Math.min(fitsWidth, fitsHeight));

  // Centre it under the row of icons, which reads as the column's middle
  // better than the column itself since everything above is left-aligned.
  const iconsWidth =
    icons.lastElementChild!.getBoundingClientRect().right - intro.getBoundingClientRect().left;

  root.style.setProperty("--avo-cell", `${cell}px`);
  root.style.setProperty("--avo-centre", `${iconsWidth / 2}px`);
  root.style.setProperty("--avo-perch", `${perchTop}px`);
  const floor = footer.getBoundingClientRect().top - split.getBoundingClientRect().bottom;
  root.style.setProperty("--avo-floor", `${floor}px`);

  // The fall runs over the page's scroll length as measured here, not the
  // live one, so opening an accordion doesn't move the avocado. If the page
  // grows, it waits at the bottom of its fall until the footer arrives.
  scrollLength = Math.max(1, root.scrollHeight - innerHeight);

  // It ends lying on the computer with the footer at the bottom of the
  // screen. The extra 80px lands it a little before the end of the page.
  startTop = perchTop - HEADROOM * cell;
  const landingTop =
    innerHeight - footer.offsetHeight - (COMPUTER_HEIGHT + FRAME_HEIGHT) * cell;
  fallHeight = landingTop - startTop + 80;
  update();
}

// Write only on a change, since the fall runs on every scroll frame. The drop
// goes on the avocado because a property set on the root restyles the page.
let shownDrop: number | null = null;
function setDrop(px: number) {
  if (px === shownDrop) return;
  shownDrop = px;
  avocado.style.setProperty("--avo-drop", `${px}px`);
}
function setPose(pose: Pose) {
  if (root.dataset.avo !== pose) root.dataset.avo = pose;
}

function update() {
  if (parked.matches) {
    setPose("wave");
    setDrop(0);
    return;
  }

  // Fall in two-cell jumps, so it moves like pixel art.
  const progress = Math.min(1, scrollY / scrollLength);
  const step = 2 * cell;
  const drop = Math.round((progress * fallHeight) / step) * step;

  // It lands when its falling spot reaches the computer. Once landed it only
  // takes off again on a scroll up, so a page that grows under it (an
  // accordion opening) doesn't knock it off. The rail is read before anything
  // is written, so the read doesn't force a layout.
  const bottom = startTop + drop + FRAME_HEIGHT * cell;
  const reachesComputer = bottom >= rail.getBoundingClientRect().bottom - 1;
  const scrollingUp = scrollY < lastScrollY;
  lastScrollY = scrollY;
  const staysDown = root.dataset.avo === "flat" && !scrollingUp;

  setDrop(drop);
  if (reachesComputer || staysDown) setPose("flat");
  else setPose(scrollY < 40 ? "wave" : "fall");
}

let queued = false;
addEventListener(
  "scroll",
  () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      update();
    });
  },
  { passive: true },
);
addEventListener("resize", measure);
parked.addEventListener("change", measure);
measure();
