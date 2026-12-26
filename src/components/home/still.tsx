/** A still picture with one file for each arrangement. It loads as the visitor comes near. */
export function Still({ folder, name }: { folder: string; name: string }) {
  return (
    <picture>
      <source media="(max-aspect-ratio: 1/1)" srcSet={`/images/${folder}/tall-${name}.webp`} />
      <img src={`/images/${folder}/wide-${name}.webp`} alt="" loading="lazy" decoding="async" />
    </picture>
  );
}
