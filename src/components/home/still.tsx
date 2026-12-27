type StillProps = {
  folder: string;
  name: string;
  /** For what shows when the page opens. Other pictures load as the visitor comes near. */
  first?: boolean;
};

/** A still picture with one file for each arrangement */
export function Still({ folder, name, first }: StillProps) {
  return (
    <picture>
      <source media="(max-aspect-ratio: 1/1)" srcSet={`/images/${folder}/tall-${name}.webp`} />
      <img
        src={`/images/${folder}/wide-${name}.webp`}
        alt=""
        loading={first ? "eager" : "lazy"}
        decoding="async"
      />
    </picture>
  );
}
