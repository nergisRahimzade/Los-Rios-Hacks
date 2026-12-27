/** Keys that scroll the page a little */
export const SCROLL_KEYS = ["ArrowDown", "ArrowUp", "PageDown", "PageUp", " "];

/** A scroll has ended once nothing has come from it for this long, in milliseconds. */
const LULL = 150;
/** Someone who never stops scrolling doesn't wait longer than this, in milliseconds. */
const LONGEST_WAIT = 2000;

/** Keeps the page from being scrolled while something plays over it. */
export class PageHold {
  private held: AbortController | null = null;
  /** When someone last tried to scroll */
  private tried = -Infinity;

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
    const block = (event: Event) => {
      this.tried = performance.now();
      if (event.cancelable) event.preventDefault();
    };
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
  /** Lets go once a scroll that is still under way has ended, so that only a new one moves the page. */
  letGo() {
    const { held } = this;
    const asked = performance.now();
    const look = () => {
      if (!held || this.held !== held) return;
      const now = performance.now();
      if (now - this.tried > LULL || now - asked > LONGEST_WAIT) this.set(false);
      else setTimeout(look, LULL / 3);
    };
    look();
  }
}
