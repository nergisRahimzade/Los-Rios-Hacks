import type { Canvas } from "@/lib/river/shapes";
import { onGrid, PIXEL } from "./pixels";

/** Every frame of a mascot has the same size. They lie in rows in public/images/meadow/mascots.webp. */
type Sheet = {
  top: number;
  width: number;
  height: number;
  columns: number;
  /** The pixel that stands on its spot */
  anchor: [x: number, y: number];
  /** The side it looks to in the picture */
  looks: 1 | -1;
  frames: string[];
};

const sheets = {
  hawk: {
    top: 0, width: 148, height: 140, columns: 10, anchor: [62, 102], looks: -1,
    frames: [
      "up", "mid", "down", "glide", "up-climb", "mid-climb", "down-climb", "glide-climb", "glide-sink", "stand", "stand-shut",
      "roll0", "roll1", "roll2", "roll3", "roll4", "roll5", "roll6", "roll7",
    ],
  },
  falcon: {
    top: 280, width: 140, height: 140, columns: 10, anchor: [72, 104], looks: 1,
    frames: ["up", "mid", "down", "up-climb", "mid-climb", "down-climb", "dive", "stand", "stand-shut"],
  },
  cougar: {
    top: 420, width: 118, height: 92, columns: 13, anchor: [56, 86], looks: -1,
    frames: [
      "stand", "stand-shut", "stand-sway", "walk0", "walk1", "walk2", "walk3", "sit", "sit-shut", "sit-sway", "lie", "lie-shut", "leap",
    ],
  },
  beaver: {
    top: 512, width: 132, height: 96, columns: 11, anchor: [52, 64], looks: -1,
    frames: [
      "munch2", "munch2-shut", "munch1-shut", "munch1o-shut", "munch0-shut", "munch0o-shut", "swim0", "swim1",
      "float0", "float1", "float0-shut", "float1-shut", "dive0", "dive1",
    ],
  },
} satisfies Record<string, Sheet>;

export type MascotName = keyof typeof sheets;

/** Draws a frame of a mascot that stands on x, y. Pixels below `waterline` are under water, and stay hidden. */
export type DrawFrame = (c: Canvas, name: MascotName, frame: string, x: number, y: number, facing: 1 | -1, waterline?: number) => void;

export async function loadMascots(): Promise<DrawFrame> {
  const picture = new Image();
  picture.src = "/images/meadow/mascots.webp";
  await picture.decode();

  return (c, name, frame, x, y, facing, waterline) => {
    const { top, width, height, columns, anchor, looks, frames }: Sheet = sheets[name];
    const place = frames.indexOf(frame);
    const shown = waterline ?? height;
    c.save();
    c.translate(onGrid(x), onGrid(y));
    c.scale(facing * looks * PIXEL, PIXEL);
    c.imageSmoothingEnabled = false;
    c.drawImage(
      picture,
      (place % columns) * width, top + Math.floor(place / columns) * height, width, shown,
      -anchor[0], -(waterline ?? anchor[1]), width, shown,
    );
    c.restore();
  };
}
