import { event } from "../../../content/event";

type Letter = [char: string, x: number, y: number, turn: number];

/** First letters are cut out of paper. The others stand on the sign itself. */
const cutOuts: { letter: Letter; width: number; paper: string }[] = [
  { letter: ["L", 1228.5, 232, -3.2], width: 64.5, paper: "fill-cream" },
  { letter: ["R", 1317.8, 331, 2.9], width: 79.2, paper: "fill-sun" },
  { letter: ["H", 1319.1, 431, -2], width: 81.8, paper: "fill-cream" },
];

const letters: Letter[] = [
  ["o", 1308.8, 230, -2],
  ["s", 1365.8, 234, 1.4],
  ["i", 1392.9, 333, 1.4],
  ["o", 1443.8, 329.6, -1.7],
  ["s", 1500.9, 332.4, 2],
  ["a", 1406.2, 429.6, -1.7],
  ["c", 1464, 432.4, 1.4],
  ["k", 1530.3, 429, 1.7],
  ["s", 1594.1, 433, -2],
  ["2", 1373.3, 530.9, -2],
  ["0", 1437.8, 535.1, 1.4],
  ["2", 1502.2, 531.5, -1.7],
  ["7", 1566.7, 534.5, 2],
];

const BOARD = "M1152 140L1462 124L1466 238L1722 228L1712 562L1226 552L1232 352L1160 358Z";

const STAR = "M0-1L.27-.37L.95-.31L.44.14L.59.81L0 .46L-.59.81L-.44.14L-.95-.31L-.27-.37Z";

const place = ([, x, y, turn]: Letter) => `translate(${x} ${y}) rotate(${turn})`;

/** The scrap behind a first letter, slightly crooked. */
function scrap(width: number) {
  const half = width / 2 + 10.2;
  return `M${-half - 2} -80L${half - 2} -86.3L${half + 4} 11.2L${2 - half} 15.3Z`;
}

/** The name on its navy board, and the date on the paper below it. */
export function HeroSign() {
  return (
    <>
      <h1 aria-label={event.name} className="river-sign">
        <svg aria-hidden="true" viewBox="1110 96 640 494" className="block w-full overflow-visible">
          <g strokeWidth={32} strokeMiterlimit={7}>
            <path className="fill-shade stroke-shade" transform="translate(18 20)" d={BOARD} />
            <path className="fill-sun stroke-sun" d={BOARD} />
          </g>
          <path className="fill-navy" d={BOARD} />
          <g className="fill-letter" fontSize={102} textAnchor="middle">
            {letters.map((letter) => (
              <text key={letter.join()} transform={place(letter)}>
                {letter[0]}
              </text>
            ))}
            {cutOuts.map(({ letter, width, paper }) => (
              <g key={letter[0]} transform={place(letter)}>
                <path className="fill-shade" transform="translate(5 6)" d={scrap(width)} />
                <path className={paper} d={scrap(width)} />
                <text className="fill-navy">{letter[0]}</text>
              </g>
            ))}
          </g>
          <path className="fill-cream" transform="translate(1690 262) rotate(11) scale(17)" d={STAR} />
          <path className="fill-sun" transform="translate(1664 524) rotate(-14) scale(26)" d={STAR} />
          <path className="fill-cream" transform="translate(1628 546) rotate(17) scale(11)" d={STAR} />
          <path className="fill-cream" transform="translate(1138 128) rotate(-11) scale(24)" d={STAR} />
        </svg>
      </h1>
      <p className="river-date">
        <span className="block font-bold">{event.dateLabel}</span>
        <span className="river-school block">{event.school}</span>
      </p>
    </>
  );
}
