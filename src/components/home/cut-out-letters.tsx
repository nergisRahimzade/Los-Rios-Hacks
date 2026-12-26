/** The letters of a .cut-out-title. The heading around them needs the whole text as its label. */
export function CutOutLetters({ text }: { text: string }) {
  return [...text].map((letter, i) => (
    <span key={i} aria-hidden="true">
      {letter}
    </span>
  ));
}
