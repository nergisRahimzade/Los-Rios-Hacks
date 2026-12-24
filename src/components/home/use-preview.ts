import { useState, type MouseEvent, type PointerEvent } from "react";

/** Scrolls to the details when they sit above or below the option, where they may be off screen. */
function revealDetails(option: HTMLElement, detailsId: string) {
  const details = document.getElementById(detailsId);
  if (!details) return;
  const from = option.getBoundingClientRect();
  const to = details.getBoundingClientRect();
  const sideBySide = to.left >= from.right || to.right <= from.left;
  if (!sideBySide) details.scrollIntoView({ block: "nearest" });
}

/**
 * For a list of buttons that fill one details box. Clicking chooses an option. Hovering only
 * previews one, so the choice comes back when the mouse leaves, such as on its way to the details.
 */
export function usePreview(detailsId: string) {
  const [shown, setShown] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);

  function choose(index: number) {
    setChosen(index);
    setShown(index);
  }

  const optionProps = (index: number) => ({
    type: "button" as const,
    "aria-pressed": index === shown,
    "aria-controls": detailsId,
    onClick: (event: MouseEvent<HTMLButtonElement>) => {
      choose(index);
      revealDetails(event.currentTarget, detailsId);
    },
    onPointerEnter: (event: PointerEvent) => {
      if (event.pointerType === "mouse") setShown(index);
    },
    onPointerLeave: () => {
      if (chosen !== null) setShown(chosen);
    },
  });

  return { shown, choose, optionProps };
}
