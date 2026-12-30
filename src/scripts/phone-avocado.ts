// The avocados below 1000px; see styles/avocado-phone.css.

// A tap knocks the waving one over for a moment.
const KNOCKED_OVER_MS = 1600;
const hero = document.querySelector(".avo-hero")!;
let standUp: ReturnType<typeof setTimeout>;
hero.addEventListener("click", () => {
  hero.classList.add("is-down");
  clearTimeout(standUp);
  standUp = setTimeout(() => hero.classList.remove("is-down"), KNOCKED_OVER_MS);
});

// The one above the footer drops onto its computer once the stage is on
// screen, and resets when the stage has left it.
const stage = document.querySelector(".avo-stage")!;
new IntersectionObserver(
  (entries) => {
    const visible = entries.at(-1)!.intersectionRatio;
    if (visible >= 0.9) stage.classList.add("is-landed");
    else if (visible === 0) stage.classList.remove("is-landed");
  },
  { threshold: [0, 0.9] },
).observe(stage);
