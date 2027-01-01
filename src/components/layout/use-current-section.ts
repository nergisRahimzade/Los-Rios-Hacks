import { useEffect, useState } from "react";

/**
 * Returns the id of the section that sits just above the middle of the screen, if any.
 * When two sit side by side, the one in the address bar wins.
 */
export function useCurrentSection(ids: string[], active: boolean) {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    if (!active) return;
    let frame = 0;

    function update() {
      frame = 0;
      const line = window.innerHeight * 0.4;
      const atBottom =
        window.scrollY > 0 &&
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const visible = ids.filter((id) => {
        const section = document.getElementById(id);
        // The flight through the forest leaves Tracks behind while it still lies over the next section.
        if (!section || section.hasAttribute("data-gone")) return false;
        const box = section.getBoundingClientRect();
        return box.top <= line && box.bottom > line;
      });
      const linked = visible.find((id) => `#${id}` === window.location.hash);
      setCurrent((atBottom ? ids.at(-1) : (linked ?? visible[0])) ?? null);
    }

    function schedule() {
      frame ||= requestAnimationFrame(update);
    }

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Following a link to a section beside this one changes the address without scrolling.
    const { navigation } = window as { navigation?: EventTarget };
    navigation?.addEventListener("currententrychange", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      navigation?.removeEventListener("currententrychange", schedule);
    };
  }, [ids, active]);

  return active ? current : null;
}
