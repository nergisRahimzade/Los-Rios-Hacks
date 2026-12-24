import { useEffect, useState } from "react";

/** Returns the id of the section that sits just above the middle of the screen, if any. */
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
      const visible = ids.find((id) => {
        const box = document.getElementById(id)?.getBoundingClientRect();
        return box && box.top <= line && box.bottom > line;
      });
      setCurrent((atBottom ? ids.at(-1) : visible) ?? null);
    }

    function schedule() {
      frame ||= requestAnimationFrame(update);
    }

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [ids, active]);

  return active ? current : null;
}
