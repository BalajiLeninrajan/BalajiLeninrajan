/**
 * Calls `enter` when the mouse or keyboard focus arrives on an element and
 * `leave` once both have gone. Touch and pen never trigger either.
 */
export function onHoverOrFocus(el: HTMLElement, enter: () => void, leave: () => void) {
  const hasKeyFocus = () => el.matches(":has(:focus-visible)");

  el.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse") enter();
  });
  el.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "mouse" && !hasKeyFocus()) leave();
  });
  el.addEventListener("focusin", () => {
    if (hasKeyFocus()) enter();
  });
  el.addEventListener("focusout", (e) => {
    const stillInside = el.contains(e.relatedTarget as Node | null);
    if (!stillInside && !el.matches(":hover")) leave();
  });
}
