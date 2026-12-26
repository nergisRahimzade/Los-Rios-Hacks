import { brush, clamp01, fill, fillEllipse, inside, smooth, spline, type Canvas, type Point } from "@/lib/river/shapes";
import { mixed, SHOULDER, View } from "./view";
import { drawFarWing, drawWing, nearPlace, shape, type WingPose } from "./wing";

/** Two tones each: the side facing the sun, and the side away from it. */
const rust = { lit: "#df9468", dim: "#b56853" };
const blue = { lit: "#4d62aa", dim: "#2f3a78" };
const white = { lit: "#fff4e4", dim: "#cdc4de" };
const gold = { lit: "#efc67c", dim: "#c98f50" };
const ink = "#262c66";

/** The hawk is traced in the pixels of the sketch, then enlarged around the shoulder. */
export const fromSketch = (c: Canvas) => {
  c.scale(1.48, 1.48);
  c.translate(-430, -250);
};

const body = shape(
  [[132, 206], [200, 200], [290, 206], [365, 224], [480, 254], [620, 286], [724, 300]],
  [[724, 300], [728, 334]],
  [[728, 334], [650, 353], [580, 359], [450, 351], [370, 361], [290, 359], [234, 342], [180, 292], [134, 242]],
);

/** The tail bursts out like flames: three long points, with short spikes standing up between them. */
const tail: { points: Point[]; band: Point[]; lit: string }[] = [
  {
    points: shape([[700, 296], [800, 292], [884, 284]], [[884, 284], [926, 344], [988, 404]], [[988, 404], [900, 380], [810, 344], [700, 330]]),
    band: shape([[894, 270], [880, 310], [886, 344], [902, 390]], [[902, 390], [1010, 430], [960, 270]]),
    lit: "#c97a58",
  },
  {
    points: shape([[700, 300], [800, 316], [836, 296]], [[836, 296], [838, 332], [898, 368]], [[898, 368], [820, 368], [700, 334]]),
    band: shape([[850, 280], [824, 320], [834, 346], [840, 380]], [[840, 380], [920, 390], [900, 290]]),
    lit: rust.lit,
  },
  {
    points: shape([[690, 298], [738, 306], [774, 300]], [[774, 300], [784, 336], [838, 378]], [[838, 378], [770, 360], [690, 338]]),
    band: shape([[784, 290], [768, 326], [774, 346], [780, 372]], [[780, 372], [850, 400], [850, 300]]),
    lit: "#c97a58",
  },
];

/** The tail fans out to both sides from the front, and both halves line up from the side. */
function drawTail(c: Canvas, view: View, spread: number) {
  const roll = mixed(32, 90, smooth(clamp01(view.turn / 0.45))) * (Math.PI / 180);
  for (const side of [-1, 1]) {
    if (side < 0 && view.turn > 0.45) continue;
    tail.forEach(({ points, band, lit }, i) => {
      if (i === 0 && view.turn < 0.24) return;
      const angle = (spread - 1) * (0.5 - i * 0.25);
      const place = ([x, y]: Point): Point => {
        const [dx, dy] = [x - 715, y - 316];
        const [back, down] = [dx * Math.cos(angle) - dy * Math.sin(angle), dx * Math.sin(angle) + dy * Math.cos(angle)];
        const across = side * down * Math.cos(roll) * 0.9;
        // The longest point would be a stray line from the front, so it grows as the tail comes round.
        const length = mixed(i === 0 ? 0.3 : 0.8, 1, smooth(clamp01(view.turn / 0.45)));
        return view.project(-350 - back * length, -54 - down * Math.sin(roll), across);
      };
      const outline = points.map(place);
      fill(c, outline, lit);
      inside(c, outline, () => {
        fill(c, band.map(([x, y]) => place([x - 7, y])), white.lit);
        fill(c, band.map(place), blue.dim);
      });
    });
  }
}

/** The front foot, held small and tight against the breast. */
function drawFrontFoot(c: Canvas, turn: number) {
  c.save();
  c.translate(244, 338);
  c.rotate(turn);
  c.translate(-244, -338);
  brush(c, [[250, 334], [232, 350], [230, 366]], 20, gold.dim, 0, 0);
  const toe = (points: Point[], claw: Point[]) => {
    fill(c, shape(claw.slice(0, 3), claw.slice(2)), ink);
    brush(c, points, 13, "#dba862", 0, 0.1);
  };
  toe([[230, 358], [248, 362], [264, 372]], [[260, 364], [276, 370], [284, 388], [268, 382], [258, 376]]);
  toe([[228, 362], [240, 374], [254, 386]], [[250, 378], [264, 386], [270, 404], [255, 396], [246, 388]]);
  toe([[226, 362], [226, 376], [234, 390]], [[230, 382], [242, 392], [244, 410], [232, 400], [226, 390]]);
  c.restore();
}

/** The near leg: a big thigh that sweeps back into a foot trailing flat behind it. */
function drawNearLeg(c: Canvas, turn: number, side: number, far = false) {
  // From the side, the thigh runs smoothly into the belly.
  const run = 40 * smooth(clamp01((side - 0.5) / 0.4));
  // The top of the other thigh stays within the belly, where its corner would stick out.
  const inset = far ? 62 : 0;
  c.save();
  c.translate(410, 350);
  c.rotate(turn);
  c.translate(-410, -350);
  const claw = (points: Point[]) => fill(c, shape(points.slice(0, 3), points.slice(2)), ink);
  // Upper toe, long middle toe, lower toe
  claw([[566, 402], [588, 390], [598, 364], [578, 382], [558, 394]]);
  claw([[588, 407], [616, 408], [644, 418], [612, 424], [588, 424]]);
  claw([[566, 428], [588, 436], [612, 454], [582, 450], [560, 440]]);
  brush(c, [[528, 412], [552, 408], [572, 394]], 17, gold.lit, 0, 0.1);
  brush(c, [[528, 420], [552, 428], [574, 438]], 17, gold.dim, 0, 0.1);
  brush(c, [[520, 416], [560, 415], [600, 415]], 20, gold.lit, 0, 0.1);
  // The ankle, with the bands from the sketch
  brush(c, [[462, 404], [500, 416], [542, 416]], 25, gold.lit, 0, 0);
  for (const x of [502, 515, 528]) brush(c, [[x, 405], [x + 2, 416], [x, 428]], 3.4, gold.dim, 0, 0);
  const thigh = shape(
    [[352 - run, 330 - run * 0.45], [372 - run * 0.3, 366 - run * 0.4], [411, 400], [460, 426], [490, 432]],
    [[490, 432], [486, 420], [492, 412]],
    [[492, 412], [486, 402], [494, 392]],
    [[494, 392], [474 - inset * 0.55, 368 - inset * 0.2], [472 - inset, 322]],
  );
  fill(c, thigh, rust.dim);
  inside(c, thigh, () => fill(c, shape([[352 - run, 336 - run * 0.7], [376 - run * 0.25, 354 - run * 0.3], [409, 374], [450, 396], [500, 404]], [[500, 404], [520, 300], [312, 290]]), rust.lit));
  c.restore();
}

/** Stretches of an outline, measured from the middle of the head. */
type Lines = Point[][];
const local = (...lines: Lines): Lines => lines.map((line) => line.map(([x, y]): Point => [x - 130, y - 210]));

/** Each part of the head from the front, and from the side as in the sketch. In between, one becomes the other. */
const face: Record<string, { front: Lines; side: Lines }> = {
  head: {
    front: [
      [[-70, 14], [-66, -34], [0, -64], [66, -34], [72, 14]],
      [[72, 14], [58, 18], [50, 24]],
      [[50, 24], [56, 34], [56, 46]],
      [[56, 46], [42, 42], [30, 44]],
      [[30, 44], [24, 54], [8, 58]],
      [[8, 58], [-20, 52], [-48, 44], [-70, 14]],
    ],
    side: local(
      [[70, 212], [104, 186], [152, 160], [196, 166], [236, 190]],
      [[236, 190], [214, 204], [196, 214]],
      [[196, 214], [206, 222], [212, 236]],
      [[212, 236], [190, 234], [176, 238]],
      [[176, 238], [180, 250], [178, 266]],
      [[178, 266], [152, 256], [134, 243], [110, 244]],
    ),
  },
  cheek: {
    front: [[[4, 70], [24, 40], [40, 14], [62, -20]], [[62, -20], [100, 20], [60, 90]]],
    side: local([[80, 236], [124, 226], [160, 228], [190, 246]], [[190, 246], [190, 280], [80, 280]]),
  },
  jaw: {
    front: [[[20, 24], [12, 44], [4, 58], [0, 66]], [[0, 66], [-6, 56], [-14, 42], [-20, 24]]],
    side: local([[142, 222], [102, 229], [78, 248], [68, 282]], [[68, 282], [82, 256], [108, 243], [140, 241]]),
  },
  beak: {
    front: [
      [[-9, -30], [-17, -12], [-25, 10], [-25, 36], [-15, 64], [1, 98]],
      [[1, 98], [15, 66], [25, 38], [26, 12], [18, -12], [10, -30]],
      [[10, -30], [1, -34], [-9, -30]],
    ],
    side: local(
      [[108, 183], [76, 205], [48, 236], [38, 264], [52, 294], [94, 318]],
      [[94, 318], [72, 292], [69, 272], [78, 248], [102, 229], [142, 221]],
      [[142, 221], [126, 200], [108, 183]],
    ),
  },
  ridge: {
    front: [[[5, -40], [5, -5], [5, 20], [3, 50], [0, 100]], [[0, 100], [-60, 100], [-60, -60], [5, -60]]],
    side: local([[150, 214], [104, 214], [74, 232], [58, 260], [60, 290]], [[60, 290], [0, 300], [0, 150], [150, 150]]),
  },
  hook: {
    front: [[[-50, 60], [-16, 46], [14, 46], [50, 60]], [[50, 60], [40, 130], [-40, 130]]],
    side: local([[20, 262], [44, 266], [60, 280], [74, 284]], [[74, 284], [110, 330], [20, 330]]),
  },
  cere: {
    front: [[[-42, 22], [-14, 14], [14, 14], [42, 22]], [[42, 22], [42, -60], [-42, -60]]],
    side: local([[88, 170], [82, 200], [90, 218], [104, 236]], [[104, 236], [170, 236], [150, 160]]),
  },
  nostril: {
    front: [[[8, 8], [9, 2], [13, 0], [17, 4]], [[17, 4], [8, 8]]],
    side: local([[50, 255], [48, 248], [56, 241], [68, 240]], [[68, 240], [50, 255]]),
  },
  cap: {
    front: [
      [[-68, 0], [-62, -46], [-26, -78]],
      [[-26, -78], [-18, -72], [-10, -72]],
      [[-10, -72], [-4, -86], [8, -100]],
      [[8, -100], [10, -82], [18, -74]],
      [[18, -74], [32, -80], [48, -86]],
      [[48, -86], [45, -70], [47, -62]],
      [[47, -62], [60, -54], [72, -40]],
      [[72, -40], [67, -36], [65, -28]],
      [[65, -28], [70, -12], [74, 8]],
      [[74, 8], [56, -14], [28, -30], [0, -16], [-28, -30], [-68, 0]],
    ],
    side: local(
      [[100, 188], [124, 172], [157, 152]],
      [[157, 152], [160, 162], [168, 164]],
      [[168, 164], [180, 158], [200, 150]],
      [[200, 150], [202, 163], [212, 168]],
      [[212, 168], [236, 172], [268, 188]],
      [[268, 188], [250, 189], [240, 193]],
      [[240, 193], [270, 198], [300, 212]],
      [[300, 212], [270, 210], [250, 213]],
      [[250, 213], [290, 218], [336, 234]],
      [[336, 234], [270, 236], [214, 222], [178, 202], [150, 190], [100, 188]],
    ),
  },
  capLit: {
    front: [[[-90, 10], [-44, -40], [-14, -52], [14, -62], [24, -110]], [[24, -110], [-20, -130], [-100, -110]]],
    side: local([[100, 184], [150, 177], [196, 184], [240, 202], [340, 232]], [[340, 232], [340, 100], [100, 100]]),
  },
};

/** The eye, in the pixels of the close-up sketch: a long almond with a sharp front corner under a flat, heavy brow. */
const lids = shape([[440, 381], [488, 344], [545, 318]], [[545, 318], [578, 342], [598, 378]], [[598, 378], [560, 398], [512, 404], [440, 381]]);
const sclera = shape([[458, 377], [500, 347], [545, 329]], [[545, 329], [568, 348], [585, 375]], [[585, 375], [554, 388], [516, 393], [458, 377]]);
const brow = shape(
  [[420, 376], [470, 330], [533, 288]],
  [[533, 288], [588, 286], [644, 291]],
  [[644, 291], [638, 318], [634, 346]],
  [[634, 346], [590, 332], [545, 326], [495, 336], [420, 376]],
);

function drawEye(c: Canvas, x: number, y: number, width: number, height: number, glance: number, slant: number) {
  c.save();
  c.translate(x, y);
  c.scale(0.3 * width, 0.3 * height);
  // From the front, both brows angle down toward the beak.
  c.rotate(slant);
  c.translate(-520, -360);
  fill(c, lids, ink);
  fill(c, sclera, white.lit);
  inside(c, sclera, () => {
    // From the side, the iris is tucked into the back of the eye, so the hawk glances at whoever is watching.
    c.translate(glance, 0);
    fillEllipse(c, 556, 368, 31, 33, gold.dim);
    fillEllipse(c, 558, 371, 28, 29, gold.lit);
    fillEllipse(c, 557, 366, 16, 19, ink);
    // The glint opens downward from the middle of the pupil.
    fill(c, [[553, 362], [578, 384], [562, 396]], white.lit);
  });
  fill(c, brow, ink);
  c.restore();
}

/** The outline of a part of the head at this angle. */
function feature(name: string, view: View): Lines {
  const { turn, slant } = view;
  const { front, side } = face[name];
  const lines = front.map((line, i) => line.map(([x, y], j): Point => [mixed(x, side[i][j][0], turn), mixed(y, side[i][j][1], turn)]));
  if (name !== "cap" && name !== "capLit") return lines;
  // The far wing comes up behind the crest, and would close off the notches between its feathers into holes.
  // So the feathers lie together during the turn, and part again for the pose in the sketch.
  if (name === "cap") {
    const closed = smooth(clamp01((turn - 0.3) / 0.12)) * (1 - smooth(clamp01((turn - 0.9) / 0.1)));
    for (const i of [5, 7]) {
      const [above, below] = [lines[i], lines[i + 1]];
      const [from, to] = [above[0], below[2]];
      const on = (point: Point, t: number): Point => [mixed(point[0], mixed(from[0], to[0], t), closed), mixed(point[1], mixed(from[1], to[1], t), closed)];
      [above[1], above[2], below[0], below[1]] = [on(above[1], 0.2), on(above[2], 0.4), on(below[0], 0.4), on(below[1], 0.7)];
    }
  }
  // What trails behind the skull bends down along the neck, however steeply the body slants.
  return lines.map((line) =>
    line.map(([x, y]): Point => {
      const angle = slant * 0.8 * smooth(clamp01((x - 20) / 110)) * smooth(clamp01(turn / 0.4));
      const [dx, dy] = [x - 20, y + 20];
      return [20 + dx * Math.cos(angle) - dy * Math.sin(angle), -20 + dx * Math.sin(angle) + dy * Math.cos(angle)];
    }),
  );
}
/** The head sits on the end of the neck. It is a little bigger than in the sketch, and bigger still from the front. */
const headAt = (view: View) => ({ at: view.project(247, 54.4, 0), size: mixed(1.36, 1.2, view.turn) });

/** The hook makes up the whole front of the head, as in the sketch. */
function drawHead(c: Canvas, view: View) {
  const { turn } = view;
  const now = (name: string) => shape(...feature(name, view));
  const head = now("head");
  fill(c, head, white.lit);
  inside(c, head, () => fill(c, now("cheek"), white.dim));
  // The far eye slips out of sight behind the beak.
  const far = 1 - turn / 0.5;
  if (far > 0) inside(c, head, () => drawEye(c, mixed(-42, -58, turn), mixed(-6, -6, turn), -0.92 * far, 1, -20, mixed(-0.3, 0, turn)));
  fill(c, now("jaw"), "#a7a2c6");
  // The corner of the mouth, between the jaw and the hook
  fill(c, [...spline(feature("jaw", view)[0], 6), ...spline(feature("beak", view)[1], 6)] as Point[], "#a7a2c6");
  const beak = now("beak");
  fill(c, beak, "#bdb8d6");
  inside(c, beak, () => {
    fill(c, now("ridge"), white.lit);
    fill(c, now("hook"), ink);
    fill(c, now("cere"), gold.lit);
  });
  fill(c, now("nostril"), ink);
  if (turn > 0.35) {
    const mouth: Point[] = [[-54, 40], [-28, 20], [0, 13], [26, 2]];
    const shown = smooth(clamp01((turn - 0.35) / 0.4));
    brush(c, mouth.map(([x, y]): Point => [mixed(20, x, shown), mixed(18, y, shown)]), 5.5 * shown, ink, 0.3, 0.4);
  }
  // Cap: it follows the dashes from the crest and breaks into spikes at the nape.
  const cap = now("cap");
  fill(c, cap, blue.dim);
  inside(c, cap, () => fill(c, now("capLit"), blue.lit));
  drawEye(c, mixed(42, -10, turn), mixed(-6, -3, turn), mixed(0.92, 1, turn), 1, mixed(-20, 0, turn), mixed(-0.3, 0, turn));
}

export type HawkPose = {
  near: WingPose;
  far: WingPose;
  tail: number;
  legs: number;
  /** 0 flies straight at the viewer, and 1 is the side view of the sketch. */
  turn: number;
};

/**
 * The body as rings from the tail to the head. Up to the breast, each is measured on the sketch. The sketch's
 * outline then narrows to a tip under the head, so the last rings are a neck instead: as thick as the breast,
 * and running up into the middle of the skull. Head and body are joined from every angle.
 */
const NECK = 200;
const SKULL: Point = [122, 204];
const last = 39;
const measured = (x: number) => {
  const cuts: number[] = [];
  body.forEach(([ax, ay], j) => {
    const [bx, by] = body[(j + 1) % body.length];
    if (ax <= x !== bx <= x) cuts.push(ay + ((by - ay) * (x - ax)) / (bx - ax));
  });
  const [top, bottom] = [Math.min(...cuts), Math.max(...cuts)];
  return { x, middle: (top + bottom) / 2, radius: (bottom - top) / 2 };
};
const rings = Array.from({ length: last + 1 }, (_, i) => {
  const x = mixed(724, SKULL[0], i / last);
  if (x >= NECK) return measured(x);
  const breast = measured(NECK);
  const t = (NECK - x) / (NECK - SKULL[0]);
  return { x, middle: mixed(breast.middle, SKULL[1], t ** 0.9), radius: mixed(breast.radius, 45, t) };
});
const { PI } = Math;

/** Angles around a ring run from the belly, 0, past the near side to the back, half a circle. */
type Arc = [from: number, to: number];
function overlap([a, b]: Arc, middle: number, half: number): Arc | undefined {
  const center = middle + Math.round(((a + b) / 2 - middle) / (2 * PI)) * 2 * PI;
  const [from, to] = [Math.max(a, center - half), Math.min(b, center + half)];
  // A sliver would only show as a ragged edge.
  return to - from > 0.25 ? [from, to] : undefined;
}

/** Drawn from the tail forward, so what is closer to the viewer covers the rest. */
function drawBody(c: Canvas, view: View) {
  // The half of each ring that faces the viewer
  const toward = Math.atan2(view.facing(0, 0, 1), view.facing(0, -1, 0));
  const seen: Arc = [toward - PI / 2, toward + PI / 2];
  const { turn } = view;
  // The shade is on the side away from the sun: to the right from the front, and underneath from the side.
  const right = 1.35 * (1 - turn / 0.45);
  const under = mixed(0.2, 1.36, smooth(clamp01((turn - 0.25) / 0.75)));
  // The blue of the back reaches down to the shoulder until the body is seen from the side.
  const back = mixed(1.5, 0.95, smooth(clamp01((turn - 0.55) / 0.45)));
  const layers: [Arc | undefined, string][] = [
    [seen, rust.lit],
    [right > 0 ? overlap(seen, 1.9, right) : undefined, rust.dim],
    [turn > 0.25 ? overlap(seen, -0.45, under) : undefined, rust.dim],
    [overlap(seen, PI, back), blue.dim],
    [overlap(seen, PI, back - 0.27), blue.lit],
  ];
  const at = (i: number, angle: number) => {
    const low = Math.max(0, Math.min(last - 1, Math.floor(i)));
    const [a, b, t] = [rings[low], rings[low + 1], i - low];
    const radius = mixed(a.radius, b.radius, t);
    const up = SHOULDER[1] - mixed(a.middle, b.middle, t) - radius * Math.cos(angle);
    return view.project(SHOULDER[0] - mixed(a.x, b.x, t), up, radius * Math.sin(angle) * mixed(1.22, 1, turn));
  };
  // Nearly from the side, no ring hides another, so each color is one clean outline.
  if (turn > 0.5) {
    for (const [arc, color] of layers) {
      if (arc) fill(c, [...rings.map((_, i) => at(i, arc[0])), ...rings.map((_, i) => at(last - i, arc[1]))], color);
    }
    return;
  }
  for (let i = 0; i < last; i++) {
    for (const [arc, color] of layers) {
      if (!arc) continue;
      const row = (ring: number) => Array.from({ length: 13 }, (_, n) => at(ring, mixed(arc[0], arc[1], n / 12)));
      fill(c, [...row(Math.max(0, i - 0.7)), ...row(i + 1).reverse()], color);
    }
  }
}

/** The nape is stretched from the lower edge of the crest to the line of the back, so there is never a gap between them. */
function drawNape(c: Canvas, view: View) {
  const { at, size } = headAt(view);
  const crest = feature("cap", view).at(-1)!.map(([x, y]): Point => [at[0] + x * size, at[1] + y * size]);
  const back = Array.from({ length: 13 }, (_, i): Point => {
    const x = mixed(130, 330, i / 12);
    const ring = rings[Math.round(((724 - x) / (724 - SKULL[0])) * last)];
    // The highest point of the ring on screen
    let best: Point = [0, Infinity];
    for (let angle = 0; angle < 2 * PI; angle += PI / 16) {
      const point = view.project(SHOULDER[0] - ring.x, SHOULDER[1] - ring.middle - ring.radius * 0.9 * Math.cos(angle), ring.radius * 0.9 * Math.sin(angle));
      const side = (point[0] - at[0]) * Math.sin(view.slant) - (point[1] - at[1]) * Math.cos(view.slant);
      const top = (best[0] - at[0]) * Math.sin(view.slant) - (best[1] - at[1]) * Math.cos(view.slant);
      if (side > top) best = point;
    }
    return best;
  });
  // From the tip of the crest forward to the brow, then back along the body
  fill(c, [...spline(crest, 6), ...back] as Point[], blue.dim);
}

/** A spot on the near side of the body, from where it is in the sketch. */
function onFlank(view: View, [x, y]: Point): Point {
  const ring = rings[Math.max(0, Math.min(last, Math.round(((724 - x) / (724 - SKULL[0])) * last)))];
  const off = Math.max(-1, Math.min(1, (y - ring.middle) / ring.radius));
  return view.project(SHOULDER[0] - x, SHOULDER[1] - y, ring.radius * Math.sqrt(1 - off * off));
}

/** Draws a part that keeps its own shape, moved to a spot on the hawk. */
function attached(c: Canvas, to: Point, from: Point, angle: number, [w, h]: Point, draw: () => void) {
  c.save();
  c.translate(...to);
  c.rotate(angle);
  c.scale(w, h);
  c.translate(-from[0], -from[1]);
  draw();
  c.restore();
}

/** The hawk from any angle. */
export function drawHawk(c: Canvas, pose: HawkPose) {
  const { turn } = pose;
  const view = new View(turn);
  c.save();
  fromSketch(c);
  drawFarWing(c, view, pose.far);
  drawTail(c, view, pose.tail);
  // The other foot tucks up against the breast as the body turns.
  const tucked = smooth(clamp01((turn - 0.3) / 0.4));
  if (tucked > 0)
    attached(c, view.project(121, mixed(-40, -76, tucked), -30), [244, 338], 0.5 * (1 - turn), [tucked, tucked], () => drawFrontFoot(c, pose.legs));
  drawBody(c, view);
  if (turn > 0.2) drawNape(c, view);
  // The legs hang while it flies at the viewer, and stretch out behind it in the side view.
  const hang = 1 - smooth(turn);
  // It stays clear of the tail on the way.
  const droop = 0.42 * Math.sin(Math.PI * clamp01((turn - 0.25) / 0.75));
  const leg = (side: 1 | -1, size: number) =>
    attached(c, view.project(-45, -83 + 34 * hang, side > 0 ? mixed(50, 30, turn) : -26), [410, 345], (1.57 - (side > 0 ? 0.3 : -0.3)) * hang + droop, [size * mixed(1, 0.55, hang), size * mixed(1, 0.8, hang) * side], () => drawNearLeg(c, pose.legs * side, turn, side < 0));
  if (tucked < 1) leg(-1, 1 - tucked);
  leg(1, 1);
  // The long feathers along its side, up to the tail
  const side = shape(
    [[380, 304], [430, 291], [482, 296], [570, 321], [640, 329], [720, 314], [800, 322]],
    [[800, 322], [728, 340], [650, 352], [578, 359], [500, 346], [430, 325], [380, 304]],
  ).map((point) => onFlank(view, point));
  if (turn > 0.12) {
    fill(c, side, blue.dim);
    inside(c, side, () => fill(c, shape([[376, 302], [430, 306], [500, 322], [575, 340], [650, 339], [740, 318]], [[740, 270], [376, 270]]).map((point) => onFlank(view, point)), blue.lit));
  }

  // The head is a little bigger than in the sketch, for the cartoon, and bigger still from the front.
  const head = () => {
    const { at, size } = headAt(view);
    attached(c, at, [0, 0], 0, [size, size], () => drawHead(c, view));
  };
  const wing = () => {
    drawWing(c, view, pose.near);
    // Shoulder feathers cover the joint, once the shoulder has come round.
    if (turn < 0.28) return;
    const settled = nearPlace(view, { root: mixed(0.3, 1, turn), tip: mixed(0.3, 1, turn) });
    const shoulder = shape(
      [[318, 224], [352, 222], [392, 230], [430, 256]],
      [[430, 256], [410, 258], [396, 264]],
      [[396, 264], [406, 280], [424, 296]],
      [[424, 296], [396, 292], [376, 284]],
      [[376, 284], [380, 298], [392, 312]],
      [[392, 312], [352, 288], [328, 258], [318, 224]],
    ).map(settled);
    fill(c, shoulder, blue.dim);
    inside(c, shoulder, () => fill(c, shape([[310, 236], [350, 246], [390, 250], [440, 260]], [[440, 200], [310, 200]]).map(settled), blue.lit));
  };
  if (turn < 0.7) {
    wing();
    head();
  } else {
    head();
    wing();
  }
  c.restore();
}

/** The middle of the breast, in the hawk's own units. The flight path is where this goes. */
export function breast(turn: number): Point {
  const [x, y] = new View(turn).project(115, -8, 0);
  return [(x - 430) * 1.48, (y - 250) * 1.48];
}
