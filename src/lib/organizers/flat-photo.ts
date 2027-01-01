/** The five tones of every portrait, from dark to light. The drawings in public/images/organizers have the first four too. */
const TONES = [[58, 52, 115], [125, 81, 136], [217, 131, 111], [246, 207, 166], [253, 230, 158]];

const WIDTH = 640;
/** The photo is shrunk to this width first, which drops the smallest details but keeps eyes and glasses. */
const SMALL = 300;

const brightness = (pixels: Uint8ClampedArray, i: number) => Math.round(pixels[i] * 0.3 + pixels[i + 1] * 0.59 + pixels[i + 2] * 0.11);

/**
 * The tone for each brightness from 0 to 255. Each tone gathers around a brightness that the photo has a lot of
 * (k-means), so a big dark jacket takes one tone and leaves the others for the face.
 */
function tonesByBrightness(counts: Uint32Array) {
  const darkest = counts.findIndex((count) => count > 0);
  const lightest = counts.findLastIndex((count) => count > 0);
  const centers = TONES.map((_, tone) => darkest + ((lightest - darkest) * tone) / (TONES.length - 1));
  const nearest = (light: number) =>
    centers.reduce((best, center, tone) => (Math.abs(light - center) < Math.abs(light - centers[best]) ? tone : best), 0);

  for (let round = 0; round < 40; round++) {
    const sums = TONES.map(() => ({ light: 0, count: 0 }));
    counts.forEach((count, light) => {
      const sum = sums[nearest(light)];
      sum.light += light * count;
      sum.count += count;
    });
    sums.forEach(({ light, count }, tone) => {
      if (count) centers[tone] = light / count;
    });
  }
  return Array.from(counts, (_, light) => TONES[nearest(light)]);
}

/**
 * Draws a photo in five flat tones, so that it looks painted like the rest of the page. The tones split where this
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

  const tones = tonesByBrightness(counts);
  for (let i = 0; i < pixels.length; i += 4) {
    pixels.set(tones[brightness(pixels, i)], i);
    pixels[i + 3] = pixels[i + 3] < 128 ? 0 : 255;
  }
  c.putImageData(picture, 0, 0);
  return solid < canvas.width * canvas.height * 0.92;
}
