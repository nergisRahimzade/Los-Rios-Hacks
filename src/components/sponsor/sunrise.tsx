import { Rocks, Tree } from "@/components/home/scenery";

const bands = [
  ["fill-dusk", 520],
  ["fill-lilac", 440],
  ["fill-rose", 365],
  ["fill-coral", 295],
  ["fill-orange", 230],
  ["fill-gold", 170],
  ["fill-mist", 112],
] as const;

/** The sun coming up behind a river that runs toward the reader. */
export function Sunrise() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 520"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-0 -z-10 size-full"
    >
      {bands.map(([color, radius]) => (
        <circle key={color} className={color} cx="1090" cy="400" r={radius} />
      ))}
      <path className="fill-deep" d="M0 404C220 350 420 392 660 384C900 376 1180 356 1440 392V520H0Z" />
      <path className="fill-reed" d="M0 440C260 398 520 432 800 418C1080 404 1260 412 1440 430V520H0Z" />
      <path className="fill-river" d="M1062 412C1050 450 900 470 700 520H1330C1220 470 1130 450 1116 411Z" />
      <path className="fill-glint" d="M1078 412C1072 450 1000 480 900 520H1130C1112 480 1102 450 1100 411Z" />
      <path className="river-current" pathLength={100} d="M1089 412C1086 450 1050 480 1010 520" />
      <Tree x={830} y={424} scale={0.7} />
      <Tree x={1340} y={424} scale={0.85} />
      <Tree x={1410} y={436} scale={0.6} />
      <Rocks x={1240} y={470} scale={0.7} />
    </svg>
  );
}
