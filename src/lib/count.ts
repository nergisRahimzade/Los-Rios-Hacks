/** A number with its noun, such as "1 draft" or "14 drafts". */
export const count = (number: number, noun: string) =>
  `${number} ${noun}${number === 1 ? "" : "s"}`;
