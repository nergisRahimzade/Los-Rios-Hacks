import { blend } from "@/lib/falcon/ink";

/** The Cosumnes River College hawk in the flat colors of the valley */
export const plumage = {
  dark: "#232a5e",
  navy: "#2f3b7c",
  slate: "#3b4c93",
  blue: "#4c66ad",
  sky: "#6480c2",
  orange: "#e58a55",
  light: "#f2ab76",
  clay: "#d17445",
  rust: "#b8623f",
  cream: "#fff3e0",
  lavender: "#d9cfe2",
  lilac: "#b9acd0",
  gold: "#edc573",
  goldShade: "#c99550",
};

const shades = new Map<string, string>();

/** A color with less light on it, in a few steps, so each part of the bird stays one flat tone */
export function tone(color: string, light: number) {
  const step = Math.round(Math.max(0, Math.min(1, 0.6 - light)) * 6);
  if (step === 0) return color;
  const key = `${color} ${step}`;
  let shade = shades.get(key);
  if (!shade) shades.set(key, (shade = blend(color, "#2b2560", step * 0.055)));
  return shade;
}
