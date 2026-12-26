import type { CSSProperties, ReactNode } from "react";
import { cx } from "@/lib/cx";
import { UPRIGHT } from "@/lib/river/clearing-rivers";

/** Where a layer lies in the picture: its left, top, width and height */
type Box = [x: number, y: number, width: number, height: number];

/** Size of each arrangement's picture. All boxes use its units. */
const pictures = {
  wide: { width: 1920, height: 1440 },
  upright: { width: 780, height: 1860 },
};

type LayerPlan = {
  /** Its file is /images/about/wide-{name}.webp, or upright-{name}.webp. */
  name: string;
  /** Leave one out where the layer has no place. */
  wide: Box;
  upright?: Box;
  /**
   * The side it keeps its distance to when the window has more room than the picture. A "spread" layer
   * moves along with the ledge, and one that spans the whole width stretches.
   */
  side?: "left" | "right" | "spread";
  /** The stone grows when its text needs more room. Layers at the "bottom" move down, and those that hold on to "both" ends stretch. */
  end?: "top" | "bottom" | "both";
};

export const layers = {
  ledge: { name: "ledge", wide: [0, 50, 1920, 580], upright: [0, 30, 780, 542] },
  moss: { name: "moss", wide: [0, 0, 1920, 574], upright: [0, 0, 780, 464] },
  treetops: { name: "treetops", wide: [0, -160, 1920, 486], upright: [0, -122, 780, 328] },
  riverTop: { name: "river-top", wide: [0, 0, 1920, 570], upright: [0, 0, 780, 470] },
  left: { name: "left", wide: [0, 396, 646, 760], upright: [0, 462, 390, 1104], side: "left", end: "both" },
  right: { name: "right", wide: [1350, 332, 570, 820], upright: [390, 414, 390, 1152], side: "right", end: "both" },
  foot: { name: "foot", wide: [430, 1100, 1012, 74], upright: [0, 1444, 780, 226], end: "bottom" },
  riverBottom: { name: "river-bottom", wide: [0, 1090, 1920, 350], upright: [0, 1530, 780, 330], end: "bottom" },
  cornerLeft: { name: "corner-left", wide: [0, 864, 200, 576], upright: [0, 1746, 102, 114], side: "left", end: "bottom" },
  cornerRight: { name: "corner-right", wide: [1706, 852, 214, 588], upright: [658, 1736, 122, 124], side: "right", end: "bottom" },
} satisfies Record<string, LayerPlan>;

/** From back to front */
export const vines: LayerPlan[] = [
  { name: "vine1", wide: [456, 380, 50, 194], upright: [460, 316, 40, 206], side: "spread" },
  { name: "vine2", wide: [1308, 284, 42, 230], upright: [370, 338, 40, 168], side: "spread" },
  { name: "vine3", wide: [1156, 296, 44, 180], upright: [230, 376, 68, 274], side: "spread" },
  { name: "vine4", wide: [372, 404, 78, 256], upright: [292, 352, 78, 420], side: "spread" },
  { name: "vine5", wide: [536, 348, 72, 300], upright: [520, 292, 72, 362], side: "spread" },
  { name: "vine6", wide: [1426, 282, 84, 336], upright: [592, 284, 66, 248], side: "spread" },
  { name: "vine7", wide: [1492, 278, 70, 274], side: "spread" },
];

const units = (count: number) => `calc(${count} * var(--unit))`;

/** The layer's place, as CSS that follows the size of the window */
function place([x, y, width, height]: Box, picture: { width: number; height: number }, { side, end = "top" }: LayerPlan) {
  const whole = width === picture.width;
  const left =
    side === "right" ? "auto"
    : side === "left" ? units(x)
    : whole ? "0"
    : side === "spread" ? `${(x / picture.width) * 100}%`
    : `calc(50% + ${x - picture.width / 2} * var(--unit))`;
  return {
    inset: [
      end === "bottom" ? "auto" : units(y),
      side === "right" ? units(picture.width - x - width) : "auto",
      end === "top" ? "auto" : units(picture.height - y - height),
      left,
    ].join(" "),
    width: whole ? "100%" : units(width),
    height: end === "both" ? "auto" : units(height),
  };
}

/** A still picture with one file for each arrangement. It loads as the visitor comes near. */
export function Still({ name, wideOnly }: { name: string; wideOnly?: boolean }) {
  return (
    <picture>
      {!wideOnly && <source media={UPRIGHT} srcSet={`/images/about/upright-${name}.webp`} />}
      <img src={`/images/about/wide-${name}.webp`} alt="" loading="lazy" decoding="async" className="size-full" />
    </picture>
  );
}

/** One layer of the clearing, or what `children` puts in its place */
export function Layer({ plan, className, children }: { plan: LayerPlan; className?: string; children?: ReactNode }) {
  const { name, wide, upright } = plan;
  const onWide = place(wide, pictures.wide, plan);
  const onUpright = upright && place(upright, pictures.upright, plan);
  const style = {
    "--wide-inset": onWide.inset,
    "--wide-width": onWide.width,
    "--wide-height": onWide.height,
    "--upright-inset": onUpright?.inset,
    "--upright-width": onUpright?.width,
    "--upright-height": onUpright?.height,
  } as CSSProperties;

  return (
    <div aria-hidden="true" className={cx("clearing-layer", !upright && "upright:hidden", className)} style={style}>
      {children ?? <Still name={name} wideOnly={!upright} />}
    </div>
  );
}
