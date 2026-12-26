/** The four tones of every portrait, from dark to light. The drawings in public/images/organizers have them too. */
const TONES = [[58, 52, 115], [125, 81, 136], [217, 131, 111], [246, 207, 166]];
/** The parts of the photo that are darker than the second, third, and fourth tone */
const SPLITS = [0.24, 0.5, 0.74];

const WIDTH = 640;
/** The photo is shrunk to this width first, which drops the small details. */
const SMALL = 190;

const brightness = (pixels: Uint8ClampedArray, i: number) => Math.round(pixels[i] * 0.3 + pixels[i + 1] * 0.59 + pixels[i + 2] * 0.11);

/**
 * Draws a photo in four flat tones, so that it looks painted like the rest of the page. The tones split where this
 * photo's own light and dark are, so dark and bright photos both keep a face.
 * Returns whether the photo has a clear background, such as a PNG that is cut out.
 */
export function drawFlatPhoto(photo: HTMLImageElement, canvas: HTMLCanvasElement) {
  const shape = photo.naturalHeight / photo.naturalWidth;
  const small = document.createElement("canvas");
  small.width = SMALL;
  small.height = Math.round(SMALL * shape);
  const s = small.getContext("2d")!;
  s.imageSmoothingQuality = "high";
  s.drawImage(photo, 0, 0, small.width, small.height);

  canvas.width = WIDTH;
  canvas.height = Math.round(WIDTH * shape);
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  c.imageSmoothingQuality = "high";
  c.drawImage(small, 0, 0, canvas.width, canvas.height);
  const picture = c.getImageData(0, 0, canvas.width, canvas.height);
  const { data: pixels } = picture;

  const counts = new Uint32Array(256);
  let solid = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    counts[brightness(pixels, i)]++;
    solid++;
  }
  const limits = SPLITS.map((part) => {
    let sum = 0;
    return counts.findIndex((count) => (sum += count) >= solid * part);
  });

  for (let i = 0; i < pixels.length; i += 4) {
    const light = brightness(pixels, i);
    pixels.set(TONES[limits.filter((limit) => light > limit).length], i);
    pixels[i + 3] = pixels[i + 3] < 128 ? 0 : 255;
  }
  c.putImageData(picture, 0, 0);
  return solid < canvas.width * canvas.height * 0.92;
}
