/**
 * The tracks' pictures, drawn around 0, 0 and about 44 wide. `fill` and `stroke` take the picture's color.
 * `cut` is drawn over them in the color behind the picture, and `top` over that in the picture's color again.
 */
type Icon = { fill?: string; stroke?: string; cut?: string; top?: string };

const wave = (y: number) => `M-20 ${y}C-14 ${y - 11} -8 ${y - 11} -1 ${y - 3}C6 ${y + 5} 12 ${y + 5} 20 ${y - 5}`;

export const ICON_STROKE = 6;

export const icons = {
  river: { stroke: wave(-9) + wave(3) + wave(15) },
  campus: { fill: "M-22 -5L0 -20L22 -5ZM-15 -1h7v14h-7ZM-4 -1h7v14h-7ZM7 -1h7v14h-7ZM-21 15h42v6h-42Z" },
  heart: { fill: "M0 20C-34 -4 -18 -27 0 -10C18 -27 34 -4 0 20Z" },
  book: {
    fill: "M-2 -12C-8 -18 -16 -18 -23 -15L-23 13C-16 10 -8 10 -2 17ZM2 -12C8 -18 16 -18 23 -15L23 13C16 10 8 10 2 17Z",
  },
  game: {
    fill: "M-12 -13L12 -13C24 -13 27 14 20 16C14 17 12 7 8 7L-8 7C-12 7 -14 17 -20 16C-27 14 -24 -13 -12 -13Z",
    cut: "M-15 -5h10v3.6h-10ZM-11.8 -8.2h3.6v10h-3.6ZM9.5 -6a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0ZM5.5 -.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0Z",
  },
  plane: {
    fill: "M-22 -1L22 -18L9 18L-2 6Z",
    cut: "M22 -18L-7 4.6L-5 17L0 8Z",
    top: "M-9 5L-7 18L1 9Z",
  },
} satisfies Record<string, Icon>;

export type IconName = keyof typeof icons;

export const iconOf = (name: IconName): Icon => icons[name];
