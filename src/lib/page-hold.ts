/** Keys that scroll the page a little */
export const SCROLL_KEYS = ["ArrowDown", "ArrowUp", "PageDown", "PageUp", " "];

/** Keeps the page from being scrolled while something plays over it. */
export class PageHold {
  private held: AbortController | null = null;

  get on() {
    return this.held !== null;
  }

  set(hold: boolean) {
    if (this.on === hold) return;
    this.held?.abort();
    this.held = hold ? new AbortController() : null;
    // This also stops a page that glides on after a flick. Where hiding the scrollbar would shift the page, it stays.
    const root = document.documentElement;
    root.toggleAttribute("data-flying", hold && innerWidth === root.clientWidth);
    if (!this.held) return;
    const block = (event: Event) => event.cancelable && event.preventDefault();
    const options = { signal: this.held.signal, passive: false };
    window.addEventListener("wheel", block, options);
    window.addEventListener("touchmove", block, options);
    window.addEventListener(
      "keydown",
      (event) => {
        const onControl = event.target instanceof Element && event.target.closest("a, button, input");
        if (SCROLL_KEYS.includes(event.key) && !onControl) block(event);
      },
      options,
    );
  }
}
