type PlacedProps = { x: number; y: number; scale?: number };

const place = ({ x, y, scale = 1 }: PlacedProps) =>
  `translate(${x} ${y}) scale(${scale})`;

/** Origin is the foot of the trunk. */
export function Tree(props: PlacedProps) {
  return (
    <g transform={place(props)}>
      <path
        className="fill-bark"
        d="M-9 0C-4-40-6-70-3-100H5C5-70 6-40 13 0Z"
      />
      <path
        className="fill-reed"
        d="M-62-84C-74-122-44-140-34-146C-28-186 26-190 36-152C70-146 78-106 58-86C30-66-34-64-62-84Z"
      />
      <path
        className="fill-glint opacity-45"
        d="M-34-146C-28-186 26-190 36-152C16-168-12-166-34-146Z"
      />
    </g>
  );
}

/** A clump of reeds and brush. Origin is the middle of the base. */
export function Brush(props: PlacedProps) {
  return (
    <g transform={place(props)}>
      <path
        className="fill-reed"
        d="M-60 0C-66-26-48-40-34-34C-32-58-6-62 2-46C14-62 40-54 38-34C56-38 68-20 60 0Z"
      />
      <path
        className="fill-none stroke-deep stroke-5"
        strokeLinecap="round"
        d="M-20 0C-22-30-28-54-38-74M0 0C0-34 2-64 8-92M20 0C24-26 32-46 44-62"
      />
    </g>
  );
}

/** Origin is the middle of the base. */
export function Rocks(props: PlacedProps) {
  return (
    <g transform={place(props)}>
      <path className="fill-lilac" d="M-70 0C-76-30-50-48-26-42C-6-36 0-16-2 0Z" />
      <path className="fill-stone" d="M-16 0C-18-38 12-62 42-50C66-40 72-16 66 0Z" />
      <path className="fill-mist opacity-50" d="M0-28C8-46 28-52 42-46C28-40 14-34 0-28Z" />
      <path className="fill-stone" d="M56 0C54-20 70-32 86-26C98-20 100-8 98 0Z" />
    </g>
  );
}
