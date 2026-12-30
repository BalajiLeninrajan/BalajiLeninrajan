// Runs inside every scene page. A scene is one short animation that starts on
// its card's still. The card plays it forward while the pointer is over it
// and back when the pointer leaves, so a quick pass turns around wherever it
// got to. The page asks with postMessage ("play" or "rewind"), and the scene
// says "ready" once its fonts are in and it holds its first frame.

declare global {
  interface Window {
    /** Set with the "ready" message, for scripts/art_stills.py. */
    sceneReady?: boolean;
  }
}

const REWIND_SPEED = 1.5; // the way back is quicker than the way in

// Every scene is drawn on a 320x200 stage. Zoom the page so the stage covers
// whatever frame embeds it, the way the card's still does with object-fit:
// cover (scene.css centers the stage), so the two line up to the pixel.
const fit = () => {
  const zoom = Math.max(innerWidth / 320, innerHeight / 200);
  document.documentElement.style.zoom = String(zoom);
};
fit();
addEventListener("resize", fit);

// Tells a scene that draws itself (epicycle) that its animation moved.
const announceMove = () => dispatchEvent(new Event("scene:move"));

// Looping animations (a live dot) stay paused: they would never come back to
// rest.
const finiteAnimations = () =>
  document
    .getAnimations()
    .filter((a) => a.effect!.getComputedTiming().iterations !== Infinity);

let playing = false;
function move(forward: boolean) {
  if (forward === playing) return;
  playing = forward;
  for (const animation of finiteAnimations()) {
    const time = Number(animation.currentTime);
    const end = Number(animation.effect!.getComputedTiming().endTime);
    animation.playbackRate = forward ? 1 : -REWIND_SPEED;
    // Already at that end: play() would jump to the other one and replay.
    const alreadyThere = forward ? time >= end : time <= 0;
    if (!alreadyThere) animation.play();
  }
  announceMove();
}

addEventListener("message", (e) => {
  if (e.source !== parent) return;
  if (e.data === "play") move(true);
  if (e.data === "rewind") move(false);
});

addEventListener("load", async () => {
  await document.fonts.ready;
  for (const animation of document.getAnimations()) {
    animation.pause();
    animation.currentTime = 0;
  }
  announceMove();
  // Two frames, so whatever the scene draws for its first frame is on screen.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      window.sceneReady = true;
      if (parent !== window) parent.postMessage("ready", "*");
    }),
  );
});
