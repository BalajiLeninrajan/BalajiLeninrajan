// The accordion inputs are radios sharing a name per stack, so a tap closes
// whichever row was open. This adds what radios can't do alone: closing the
// open row with a second tap, and opening on hover with a mouse.
import { onHoverOrFocus } from "./hover-focus";

const RADIO = ".accordion input[type=radio]";
const LABEL = ".accordion > label";

// A radio can't uncheck itself. The closable listener from the
// catppuccin-neu SPEC remembers a radio that was already checked on the
// press, and unchecks it on the click that follows.
let pressedOpen: HTMLInputElement | null = null;

const rememberIfOpen = (e: Event) => {
  const label = (e.target as Element).closest?.(LABEL);
  const radio = label?.querySelector<HTMLInputElement>("input[type=radio]");
  pressedOpen = radio?.checked ? radio : null;
};
document.addEventListener("pointerdown", rememberIfOpen, true);
document.addEventListener("keydown", rememberIfOpen, true);

document.addEventListener("click", (e) => {
  const target = e.target as HTMLInputElement;
  if (!target.matches(RADIO)) return;
  if (target === pressedOpen) target.checked = false;
  pressedOpen = null;
});

// Radios ignore Enter.
document.addEventListener("keydown", (e) => {
  const target = e.target as HTMLElement;
  if (e.key === "Enter" && target.matches(RADIO)) target.click();
});

// With a mouse, rows open on hover through the recipe's data-open. Mouse
// clicks on the labels are cancelled so they can't latch a radio open. Clicks
// made by the keyboard have a detail of 0 and go through.
let lastPointer = "mouse";
document.addEventListener("pointerdown", (e) => (lastPointer = e.pointerType), true);
document.addEventListener(
  "click",
  (e) => {
    const byMouse = lastPointer === "mouse" && e.detail > 0;
    if (byMouse && (e.target as Element).closest(LABEL)) e.preventDefault();
  },
  true,
);

for (const row of document.querySelectorAll<HTMLElement>(".accordion")) {
  onHoverOrFocus(
    row,
    () => row.setAttribute("data-open", ""),
    () => row.removeAttribute("data-open"),
  );
}
