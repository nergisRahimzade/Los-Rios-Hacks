import type { LinkState } from "./words";

type Tracked = LinkState & { over: boolean };

/** How long a tap shows the sunlit look. There is no hover on phones. */
const TAP = 420;

const idle = (): Tracked => ({
  hover: 0,
  rest: 0,
  pressed: false,
  focused: false,
  current: false,
  over: false,
});

/** Moves toward a target at a steady pace, and never past it. */
const approach = (value: number, target: number, step: number) =>
  value < target ? Math.min(target, value + step) : Math.max(target, value - step);

/** Follows the mouse, keyboard and touch on links whose look is drawn on a canvas. */
export class LinkStates {
  private readonly links = new Map<string, Tracked>();
  private onChange = () => {};

  /** Runs a function whenever something needs to be drawn again, until the signal aborts. */
  listen(onChange: () => void, signal: AbortSignal) {
    this.onChange = onChange;
    signal.addEventListener("abort", () => {
      if (this.onChange === onChange) this.onChange = () => {};
    });
  }

  get = (name: string) => {
    let state = this.links.get(name);
    if (!state) this.links.set(name, (state = idle()));
    return state;
  };

  setCurrent(name: string | undefined) {
    for (const [key, state] of this.links) state.current = key === name;
    if (name) this.get(name).current = true;
    this.onChange();
  }

  /** Watches a link until the signal aborts. */
  watch(name: string, element: HTMLElement, signal: AbortSignal) {
    const state = this.get(name);
    const set = (change: Partial<Tracked>) => {
      Object.assign(state, change);
      this.onChange();
    };
    const listen = <K extends keyof HTMLElementEventMap>(
      type: K,
      listener: (event: HTMLElementEventMap[K]) => void,
    ) => element.addEventListener(type, listener, { signal });

    listen("pointerenter", ({ pointerType }) => {
      if (pointerType !== "touch") set({ over: true });
    });
    listen("pointerleave", ({ pointerType }) => {
      if (pointerType !== "touch") set({ over: false, pressed: false });
    });
    listen("pointerdown", ({ pointerType }) => {
      set({ over: true, pressed: true });
      if (pointerType === "touch") setTimeout(() => set({ over: false, pressed: false }), TAP);
    });
    listen("pointerup", ({ pointerType }) => {
      if (pointerType !== "touch") set({ pressed: false });
    });
    // Dragging a link away ends without a pointerup.
    listen("dragstart", (event) => event.preventDefault());
    listen("focus", () => set({ focused: element.matches(":focus-visible") }));
    listen("blur", () => set({ focused: false }));
    signal.addEventListener("abort", () => Object.assign(state, idle(), { current: state.current }));
  }

  /** Moves every link toward the look it should have. Returns whether any is still on its way. */
  step(ms: number, instantly: boolean) {
    let moving = false;
    for (const state of this.links.values()) {
      const target = state.over || state.focused ? 1 : 0;
      state.hover = instantly ? target : approach(state.hover, target, ms / (target ? 230 : 150));
      // A word comes to rest quickly when reached for, and drifts off again slowly.
      state.rest = instantly ? target : approach(state.rest, target, ms / (target ? 260 : 1200));
      if (state.hover !== target || state.rest !== target) moving = true;
    }
    return moving;
  }
}
