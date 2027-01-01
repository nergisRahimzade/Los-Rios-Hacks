import type { Role } from "../../../content/roles";
import { cx } from "@/lib/cx";
import { CutOutLetters } from "./cut-out-letters";

const STAR = "M0-1L.27-.37L.95-.31L.44.14L.59.81L0 .46L-.59.81L-.44.14L-.95-.31L-.27-.37Z";

type Star = { color: string; className: string };

/**
 * Each board is cut a little differently, like the sign in the hero: a tab with the name, and a body that
 * stretches to the text. Both shapes are 100 by 100.
 */
const boards: { tab: string; tabClass: string; body: string; stars: Star[] }[] = [
  {
    tab: "M0 9L98.6 0L100 100H1Z",
    tabClass: "left-0 w-[72%]",
    body: "M.4 4L100 0L98 95L2 100Z",
    stars: [
      { color: "fill-cream", className: "-right-[3%] -bottom-[4%] rotate-[11deg]" },
      { color: "fill-sun", className: "top-[1.05em] right-[9%] rotate-[-14deg] scale-55" },
    ],
  },
  {
    tab: "M0 0L98.5 8L98.2 100H1.5Z",
    tabClass: "right-0 w-[65%]",
    body: "M2 0L98.8 4L98 100L0 95Z",
    stars: [
      { color: "fill-cream", className: "top-[0.6em] -left-[3%] rotate-[-12deg]" },
      { color: "fill-sun", className: "top-[1.05em] left-[9%] rotate-[17deg] scale-55" },
    ],
  },
  {
    tab: "M1.2 0L100 9L98.7 100H1Z",
    tabClass: "left-0 w-[79%]",
    body: "M.8 4L99 0L100 100L0 96Z",
    stars: [
      { color: "fill-cream", className: "top-[0.6em] -right-[3%] rotate-[14deg]" },
      { color: "fill-sun", className: "top-[1.35em] right-[6%] rotate-[-11deg] scale-55" },
    ],
  },
];

/** What a role is about, on a navy board with a gold edge */
export function RoleCard({ role, index }: { role: Role; index: number }) {
  const { tab, tabClass, body, stars } = boards[index % boards.length];

  return (
    <div className="role-card">
      {["role-board-shadow", "role-board-edge", "role-board-face"].map((layer) => (
        <div key={layer} aria-hidden="true" className={cx("role-board", layer)}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={cx("top-0 h-[1.9em]", tabClass)}>
            <path d={tab} />
          </svg>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="top-[0.8em] left-0 h-[calc(100%-0.8em)] w-full">
            <path d={body} />
          </svg>
        </div>
      ))}
      {stars.map(({ color, className }) => (
        <svg key={color} aria-hidden="true" viewBox="-1 -1 2 2" className={cx("role-star", color, className)}>
          <path d={STAR} />
        </svg>
      ))}
      <h3 aria-label={role.name} className="cut-out-title font-river">
        <CutOutLetters text={role.name} />
      </h3>
      <p>{role.description}</p>
    </div>
  );
}
