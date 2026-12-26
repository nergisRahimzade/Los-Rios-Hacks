import { ellipse, rounded } from "@/lib/panther/pen";
import { smooth, type Canvas, type Point } from "@/lib/river/shapes";
import { bothHalves, brush, cut, fill, fur, inside, leafy, onBothSides, rim } from "./pen";

/*
 * The beaver of American River College, seen from the front, up to its chest in the water. x is 0 in its
 * middle, y is 0 in the middle of its head, and it's about 640 wide. The water stands at WATERLINE.
 */
export const WATERLINE = 262;

/** How deep the paws go under */
const PAWS_UNDER = 100;

export type BeaverPose = {
  /** How far it has sunk. 0 is up to its chest, and at 220 only its eyes and ears are out. */
  sink: number;
  /** 0 is closed, 1 is open */
  eyes: number;
  /** Where the eyes look: right and down, -1 to 1 each */
  gaze: Point;
  tilt: number;
  /** How far the teeth have bitten down, 0 to 1 */
  bite: number;
  /** How much of the leaf is gone, 0 to 1 */
  eaten: number;
};

const body = bothHalves([[0, -322], [88, -306], [176, -258], [250, -176], [296, -70], [308, 40], [292, 150], [250, 250], [130, 290], [0, 296]]);
const bodyShade = cut([[-320, -340], [-96, -330], [-176, -220], [-214, -80], [-206, 80], [-170, 290], [-330, 290]]);
const bodyLight = cut([[60, -326], [178, -262], [262, -150], [300, -20], [312, -20], [320, -340], [60, -340]]);
/** White between the strokes of its coat, as in the logo */
const stripes = [
  cut([[84, -292, 1], [160, -220], [222, -120], [250, 0], [240, 130, 1], [276, 40], [284, -70], [246, -180], [176, -258]]),
  cut([[52, -268, 1], [112, -214], [160, -150], [150, -176], [108, -236]]),
];
/** Wet hairs: x, y, direction, length, width, color */
const hairs: [number, number, number, number, number, string][] = [
  [-40, -286, 2, 60, 13, fur.light], [30, -276, 1, 64, 13, fur.light], [-20, -232, 1.9, 44, 12, fur.shade],
  [92, -214, 1, 60, 13, fur.light], [176, -120, 1.2, 80, 14, fur.light], [206, 20, 1.45, 70, 13, fur.light],
];
const chest = bothHalves([[0, 120], [130, 130], [214, 190], [230, 300], [0, 320]]);
const chestShade = cut([
  [-240, 320], [-240, 170], [-150, 186], [0, 200], [150, 180], [220, 170], [120, 214], [0, 232], [-120, 236], [-200, 320],
]);

const ear = cut([[136, -112], [128, -150], [144, -178], [174, -184], [200, -166], [204, -132], [186, -100], [160, -90]]);
const insideEar = [
  { shape: cut([[146, -110], [142, -146], [156, -168], [178, -168], [192, -146], [184, -108]]), color: fur.redShade },
  { shape: cut([[152, -106], [152, -140], [164, -156], [180, -154], [188, -136], [178, -100]]), color: fur.red },
];
const crest = cut([
  [-72, -140], [-60, -176], [-20, -204], [34, -222, 1], [18, -196], [52, -200], [92, -206, 1], [66, -180], [96, -160], [104, -140], [0, -120],
]);
const crestShade = cut([[-90, -120], [-70, -190], [-26, -178], [-30, -120]]);
const crestLight = cut([[24, -150], [40, -176], [110, -214], [110, -140]]);

const head = bothHalves([
  [0, -150], [90, -148], [156, -130], [196, -90], [214, -30], [228, 26], [238, 62], [262, 106, 1], [226, 108], [204, 132], [164, 156], [90, 172], [0, 176],
]);
const headShade = cut([[-250, 190], [-250, -20], [-206, 30], [-180, 90], [-110, 138], [0, 160], [120, 150], [210, 110], [250, 190]]);
/** From the crown down to the nose. The rest of the face is white, as in the logo. */
const cap = bothHalves([
  [0, -190], [150, -190], [300, -150], [300, -20, 1], [226, -52], [176, -84], [126, -92], [82, -80], [52, -52], [38, -18], [34, 14], [0, 34],
]);
const capShade = cut([[-300, -190], [-60, -190], [-96, -136], [-150, -110], [-190, -80], [-300, 0]]);
const capLight = cut([[60, -152], [140, -140], [196, -96], [230, -40], [206, -60], [170, -96], [120, -112]]);
/** The red of the logo, sweeping back in two points */
const cheek = cut([[122, 68, 1], [150, 38], [200, 18], [280, 20, 1], [280, 52], [226, 58, 1], [248, 82], [270, 116, 1], [214, 98], [164, 86]]);
const cheekShade = cut([[118, 74], [166, 62], [222, 60], [290, 74], [290, 130], [118, 130]]);
const nose = bothHalves([[0, 2], [36, 4], [54, 22], [44, 50], [18, 68], [0, 72]]);
const noseShine = ellipse(17, 19, 15, 7);
const teeth = cut([
  [-32, 112, 1], [-16, 110], [0, 98, 1], [16, 110], [32, 112, 1], [33, 146], [28, 168, 1], [4, 169, 1], [0, 160, 1], [-4, 169, 1], [-28, 168, 1], [-33, 146],
]);
const teethShade: Point[] = [[-40, 90], [40, 90], [40, 118], [0, 108], [-40, 120]];

/** The leaf in its paws, with the end that it has bitten off left out */
const LEAF_TOP = 164;
const LEAF_LENGTH = 196;
const leafShape = cut([[-34, 30, 1], [-66, 140], [-88, 214], [-86, 262], [-62, 318], [-26, 352], [16, 372, 1], [54, 328], [82, 276], [82, 214], [58, 140], [34, 30, 1]]);
const leafShade = cut([[0, 20], [4, 220], [16, 380], [-110, 380], [-110, 20]]);
const veins: [y: number, length: number][] = [[110, 40], [152, 50], [188, 58], [226, 64], [262, 64], [298, 50]];
const bites: Point[] = (cut([[-74, 26, 1], [-60, 4], [-40, 8, 1], [-28, -16], [-10, -10, 1], [2, -20], [16, -8, 1], [34, -14], [44, 6, 1], [60, 2], [74, 26, 1]]) as Point[]).filter(([, y]) => y < 27);

const arm = cut([[330, 120, 1], [276, 150], [214, 172], [160, 190], [112, 206], [98, 240], [118, 268], [180, 286], [330, 320, 1]]);
const armShade = cut([[340, 232], [240, 240], [160, 248], [90, 254], [90, 330], [340, 330]]);
const paw = rounded([[98, 196], [124, 180], [154, 188], [170, 220], [152, 258], [118, 268], [98, 248]], 8);
const pawShade = rounded([[112, 250], [150, 236], [190, 200], [190, 290], [100, 290]], 8);
/** From the paw to the tip */
const fingers = [[112, 198, 58, 185], [108, 215, 46, 212], [110, 234, 50, 239], [116, 250, 62, 263]];
const claw = cut([[-1, -6], [9, -4], [17, 0, 1], [9, 5], [-1, 6]]);

function drawBody(c: Canvas) {
  rim(c, body);
  fill(c, body, fur.navy);
  inside(c, body, () => {
    // The light comes from the upper right, as everywhere in the valley.
    fill(c, bodyShade, fur.shade);
    fill(c, bodyLight, fur.light);
    onBothSides(c, (side) => stripes.forEach((stripe) => fill(c, stripe, side > 0 ? fur.white : fur.whiteShade)));
    for (const [x, y, angle, length, width, color] of hairs) {
      const middle: Point = [x + (Math.cos(angle - 0.15) * length) / 2, y + (Math.sin(angle - 0.15) * length) / 2];
      brush(c, [[x, y], middle, [x + Math.cos(angle) * length, y + Math.sin(angle) * length]], width, color, 0.3, 0.75);
    }
    fill(c, chest, fur.white);
    fill(c, chestShade, fur.whiteShade);
  });
}

function drawEye(c: Canvas, side: 1 | -1, open: number, [right, down]: Point) {
  const [x, y] = [98, -24];
  // Half-closed eyes look sly, so they go straight to a smile.
  if (open < 0.7) {
    brush(c, [[x - 38, y + 14], [x - 22, y - 9], [x, y - 17], [x + 22, y - 9], [x + 40, y + 16]], 15, fur.darkest, 0.3, 0.3);
    return;
  }
  // The cheeks push the lower lids up, which makes it look pleased.
  const lids = ([[-38, 9], [-32, -20], [-3, -34], [27, -24], [39, 4], [30, 21], [2, 27], [-27, 22]] as Point[]).map(
    ([dx, dy]): Point => [x + dx, y + dy * open],
  );
  const eye = rounded(lids, 8);
  rim(c, eye, 2.5, fur.darkest);
  fill(c, eye, fur.white);
  inside(c, eye, () => {
    const [px, py] = [x - 4 + side * right * 13, y - 5 + down * (down > 0 ? 17 : 9)];
    fill(c, ellipse(px, py, 27, 29), fur.darkest);
    fill(c, ellipse(px, py + 10, 18, 13), fur.iris);
    fill(c, ellipse(px + side * 9, py - 10, 8.5, 9.5), "#fff");
    fill(c, ellipse(px - side * 9, py + 7, 4, 4.5), "#cfe6f2");
  });
  brush(c, [[x - 41, y + 13 * open], [x - 33, y - 20 * open], [x - 3, y - 36 * open], [x + 29, y - 26 * open], [x + 47, y + 2]], 10, fur.darkest, 0.35, 0.35);
}

/** Two big teeth, hanging from the smile */
function drawTeeth(c: Canvas, bite: number) {
  c.save();
  c.translate(0, bite * 7);
  rim(c, teeth, 4.5, fur.darkest);
  fill(c, teeth, fur.white);
  inside(c, teeth, () => fill(c, teethShade, "#d9d2dc"));
  brush(c, [[0, 100], [0, 132], [0, 164]], 5, fur.darkest, 0, 0);
  c.restore();
  onBothSides(c, () => brush(c, [[0, 97], [24, 114 + bite * 4], [54, 114 + bite * 3], [82, 96], [96, 72]], 10, fur.darkest, 0.1, 0.45));
}

function drawHead(c: Canvas, { eyes, gaze, bite }: BeaverPose) {
  onBothSides(c, () => {
    rim(c, ear, 8);
    fill(c, ear, fur.navy);
    inside(c, ear, () => insideEar.forEach(({ shape, color }) => fill(c, shape, color)));
  });
  rim(c, crest, 8);
  rim(c, head);
  fill(c, head, fur.white);
  inside(c, head, () => {
    fill(c, headShade, fur.whiteShade);
    fill(c, cap, fur.navy);
    inside(c, cap, () => {
      fill(c, capShade, fur.shade);
      fill(c, capLight, fur.light);
    });
    brush(c, [[-14, -114], [-18, -80], [-10, -44]], 11, fur.shade, 0.3, 0.7);
    brush(c, [[12, -120], [20, -88], [16, -56]], 11, fur.light, 0.3, 0.7);
    onBothSides(c, () => {
      fill(c, cheek, fur.red);
      inside(c, cheek, () => fill(c, cheekShade, fur.redShade));
    });
  });
  fill(c, crest, fur.navy);
  inside(c, crest, () => {
    fill(c, crestShade, fur.shade);
    fill(c, crestLight, fur.light);
  });
  brush(c, [[0, 72], [0, 85], [0, 98]], 9, fur.darkest, 0.1, 0.1);
  drawTeeth(c, bite);
  fill(c, nose, fur.darkest);
  fill(c, noseShine, fur.shine);
  onBothSides(c, (side) => {
    for (const [x, y] of [[58, 76], [76, 68], [72, 88]]) fill(c, ellipse(x, y, 3.4, 3.4, 12), fur.whiskers);
    drawEye(c, side, eyes, gaze);
  });
}

/** It goes up into the mouth as it's eaten. */
function drawLeaf(c: Canvas, eaten: number) {
  const up = eaten * LEAF_LENGTH;
  // It gets narrower toward the mouth.
  const edge = [[-104, 96], [-70, 40], ...bites.map(([x, y]) => [x * 0.68, y]), [70, 40], [104, 96]].map(
    ([x, y]): Point => [x, LEAF_TOP + y],
  );
  const left: Point[] = [...edge, [104, 460], [-104, 460]];
  const shape = leafShape.map(([x, y]): Point => [x, y - up]);
  inside(c, left, () => {
    c.save();
    c.translate(0, -up);
    rim(c, leafShape, 6, leafy.vein);
    fill(c, leafShape, leafy.light);
    inside(c, leafShape, () => {
      fill(c, leafShade, leafy.shade);
      brush(c, [[-2, 30], [2, 220], [16, 372]], 7, leafy.vein, 0, 0.4);
      onBothSides(c, (side) => {
        const lift = side > 0 ? 38 : 30;
        for (const [y, length] of veins) {
          brush(c, [[2, y + 52], [length * 0.6, y + 34], [length * 1.2, y + 52 - lift]], 5, leafy.vein, 0, 0.8);
        }
      });
    });
    c.restore();
  });
  c.save();
  c.beginPath();
  shape.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.clip();
  brush(c, edge, 9, leafy.vein, 0, 0);
  c.restore();
}

/** An arm out of the water, and four fingers around the edge of the leaf */
function drawArm(c: Canvas) {
  inside(c, body, () => {
    fill(c, arm, fur.navy);
    inside(c, arm, () => fill(c, armShade, fur.shade));
    brush(c, [[316, 116], [262, 152], [206, 175], [150, 194]], 10, fur.rim, 0.2, 0);
  });
  const drawFingers = (width: number, color: string) => {
    c.lineCap = "round";
    c.lineWidth = width;
    c.strokeStyle = color;
    for (const [x, y, tipX, tipY] of fingers) {
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo((x + tipX) / 2 + 4, (y + tipY) / 2 - 3, tipX, tipY);
      c.stroke();
    }
    c.lineCap = "butt";
  };
  drawFingers(36, fur.darkest);
  rim(c, paw, 7, fur.darkest);
  drawFingers(22, fur.white);
  fill(c, paw, fur.white);
  inside(c, paw, () => fill(c, pawShade, fur.whiteShade));
  for (const [x, y, tipX, tipY] of fingers) {
    c.save();
    c.translate(tipX, tipY);
    c.rotate(Math.atan2(tipY - y, tipX - x));
    fill(c, claw, fur.darkest);
    c.restore();
  }
}

/** Everything above the water, which bulges down in front. `below` moves that edge. */
function aboveWater(c: Canvas, below: number, draw: () => void) {
  c.save();
  c.beginPath();
  c.moveTo(-700, -900);
  c.lineTo(700, -900);
  c.lineTo(700, 215 + below);
  c.lineTo(345, 215 + below);
  c.quadraticCurveTo(300, WATERLINE + below, 0, WATERLINE + 4 + below);
  c.quadraticCurveTo(-300, WATERLINE + below, -345, 215 + below);
  c.lineTo(-700, 215 + below);
  c.closePath();
  c.clip();
  draw();
  c.restore();
}

export function drawBeaver(c: Canvas, pose: BeaverPose) {
  const { sink, tilt, bite, eaten } = pose;
  // At rest the water lies a little lower, around the arms.
  const below = 34 * (1 - smooth(Math.abs(sink) / 40));
  const turned = (draw: () => void) => {
    c.save();
    c.translate(0, bite * 8);
    c.rotate(tilt);
    draw();
    c.restore();
  };
  aboveWater(c, below, () => {
    c.translate(0, sink);
    drawBody(c);
    turned(() => drawHead(c, pose));
  });
  if (sink > PAWS_UNDER) return;
  // At rest its leaf hangs over the water in front of it.
  aboveWater(c, below + 84 * (1 - smooth(sink / 45)), () => {
    c.translate(0, sink);
    drawLeaf(c, eaten);
  });
  aboveWater(c, below, () => {
    c.translate(0, sink + 14 - bite * 3);
    onBothSides(c, () => drawArm(c));
    c.translate(0, bite * 3 - 14);
    turned(() => drawTeeth(c, bite));
  });
}
