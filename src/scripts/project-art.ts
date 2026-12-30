// Each project shows a still until it is first played. Then its scene
// (src/pages/art/<slug>.astro) loads in a frame over the still, holding the
// same first frame, and plays forward or back on request; scripts/scene.ts is
// the other end. Cards play under the mouse or keyboard focus. On a phone the
// cards are hidden, so each row gets a copy of its card's art, which plays
// while the row is open.
import { onHoverOrFocus } from "./hover-focus";

type Direction = "play" | "rewind";

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Returns a function that plays or rewinds the scene in `art`. */
function scenePlayer(art: HTMLElement) {
  let frame: HTMLIFrameElement | null = null;
  let ready = false;
  let wanted: Direction = "rewind";

  const send = () => {
    if (ready) frame?.contentWindow?.postMessage(wanted, "*");
  };

  const load = () => {
    frame = document.createElement("iframe");
    frame.src = `/art/${art.dataset.scene}`;
    frame.tabIndex = -1;
    frame.setAttribute("aria-hidden", "true");
    art.append(frame);

    addEventListener("message", (e) => {
      if (e.source !== frame?.contentWindow || e.data !== "ready") return;
      ready = true;
      frame?.classList.add("is-ready");
      send();
    });
  };

  return (direction: Direction) => {
    if (reducedMotion) return;
    wanted = direction;
    if (!frame && direction === "play") load();
    send();
  };
}

const artByProject = new Map<string, HTMLElement>();

for (const card of document.querySelectorAll<HTMLElement>(".project-card")) {
  const art = card.querySelector<HTMLElement>(".project-art")!;
  artByProject.set(card.dataset.project!, art);
  const play = scenePlayer(art);
  onHoverOrFocus(card, () => play("play"), () => play("rewind"));
}

/** Wires up a row's art and returns a function that matches it to the row. */
function rowArt(row: HTMLElement, cardArt: HTMLElement) {
  const radio = row.querySelector("input")!;
  let play: ReturnType<typeof scenePlayer> | null = null;
  let open = false;

  // The copy waits for the first open, so a phone only downloads the stills
  // of the rows it opens.
  const addArt = () => {
    const art = cardArt.cloneNode(true) as HTMLElement;
    art.querySelector("iframe")?.remove();
    row.querySelector(".fold > div")!.prepend(art);
    return scenePlayer(art);
  };

  const sync = () => {
    const nowOpen = radio.checked || row.hasAttribute("data-open");
    if (nowOpen === open) return;
    open = nowOpen;
    play ??= addArt();
    play(open ? "play" : "rewind");
  };
  new MutationObserver(sync).observe(row, { attributeFilter: ["data-open"] });
  return sync;
}

const syncs: (() => void)[] = [];
for (const row of document.querySelectorAll<HTMLElement>(".project-row")) {
  const cardArt = artByProject.get(row.dataset.project!);
  if (cardArt) syncs.push(rowArt(row, cardArt));
}

// Opening a row unchecks the last one without an event there, and a tap on an
// open row unchecks it by script, so every row looks after a click.
const syncAll = () => syncs.forEach((sync) => sync());
document.addEventListener("change", syncAll);
document.addEventListener("click", syncAll);
