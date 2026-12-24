/** Counts an emoji as one character, the way people and Postgres do. */
export const countCharacters = (text: string) => Array.from(text).length;
