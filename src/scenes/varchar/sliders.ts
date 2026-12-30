// Hands each slider the boxes it moves between, in its own coordinates: the
// three matches in the dock, and their three records on the tape.

const dock = document.querySelector<HTMLElement>(".dock")!;
const tape = document.querySelector<HTMLElement>(".vc-track")!;

function place(container: HTMLElement, stops: NodeListOf<HTMLElement>) {
  stops.forEach((stop, i) => {
    let x = 0;
    let y = 0;
    for (
      let el: HTMLElement | null = stop;
      el && el !== container;
      el = el.offsetParent as HTMLElement | null
    ) {
      x += el.offsetLeft;
      y += el.offsetTop;
    }
    const set = (name: string, px: number) =>
      container.style.setProperty(`--${name}${i + 1}`, `${px}px`);
    set("x", x);
    set("y", y);
    set("w", stop.offsetWidth);
    set("h", stop.offsetHeight);
  });
}

function measure() {
  place(dock, dock.querySelectorAll("mark"));
  place(tape, tape.querySelectorAll(".vc-rec.is-lit"));
}

// Measure again whenever the text can move: a webfont landing late, or the
// frame resizing.
document.fonts.ready.then(measure);
document.fonts.addEventListener("loadingdone", measure);
const resizes = new ResizeObserver(measure);
resizes.observe(dock.querySelector("pre")!);
resizes.observe(tape);
