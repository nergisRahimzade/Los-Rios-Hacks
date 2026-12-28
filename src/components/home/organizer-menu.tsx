"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Organizer } from "../../../content/organizers";
import { ExternalLink } from "@/components/ui/external-link";
import { cx } from "@/lib/cx";
import { namesShown, placeName, placeOnBoard, REACH, Reel, wrap } from "@/lib/organizers/reel";
import { lessMotion } from "@/lib/river/stillness";
import { CutOutLetters } from "./cut-out-letters";
import { OrganizerPortrait } from "./organizer-portrait";
import { SiteLogo } from "./site-logo";

const SLOTS = 2 * REACH + 1;
const slots = Array.from({ length: SLOTS }, (_, slot) => slot);
/** How far each slot is from the middle at the start. Slots are used again when a name goes out of frame. */
const startOf = (slot: number) => (slot > REACH ? slot - SLOTS : slot);

const sized = (fit: number) => ({ "--fit": Math.max(0.4, fit).toFixed(3) }) as CSSProperties;

const arrows = [
  { by: -1, label: "Previous organizer", className: "reel-up", d: "M0 27 27 0 52 24 27 17Z" },
  { by: 1, label: "Next organizer", className: "reel-down", d: "M0 3 27 30 52 6 27 13Z" },
];

/** About how many letters fit on one line of the reel. The letters of a role are smaller than those of a name. */
const LINE = 21;
const ROLE_SIZE = 0.72;

/** A name and a role on one line. Long ones get two lines, and then smaller letters. */
function Name({ organizer: { name, role }, cut }: { organizer: Organizer; cut?: boolean }) {
  const oneLine = LINE / (name.length + role.length * ROLE_SIZE);
  const stacked = oneLine < 0.75;
  const fit = stacked ? Math.min(0.85, LINE / Math.max(name.length, role.length * ROLE_SIZE)) : Math.min(1, oneLine);

  return (
    <div data-stacked={stacked || undefined} style={sized(fit)}>
      <span className={cx("font-river", cut && "cut-out-title")}>{cut ? <CutOutLetters text={name} /> : name}</span>
      <span className="reel-role">{role}</span>
    </div>
  );
}

/** The person in the middle of the reel, who stands up from behind the name plate */
function Card({ organizers, shown, turns }: { organizers: Organizer[]; shown: number; turns: number }) {
  const { name, role, links } = organizers[shown];

  return (
    <div className="organizer-card">
      <div aria-hidden="true" className="card-paper">
        <svg viewBox="-280 -306 560 612" preserveAspectRatio="xMidYMid slice">
          <path className="card-rays" style={{ rotate: `${turns * 8}deg` }} d="M0 0L-37 -495H37ZM0 0L323 -377L377 -323ZM0 0L495 -37V37ZM0 0L377 323L323 377ZM0 0L37 495H-37ZM0 0L-323 377L-377 323ZM0 0L-495 37V-37ZM0 0L-377 -323L-323 -377Z" />
          <circle r="232" className="fill-[#f6cfa0]" cy="-30" />
          <circle r="190" className="fill-[#eda783]" cy="-30" />
        </svg>
      </div>
      <div aria-hidden="true" className="card-people">
        {organizers.map(({ name: person, sprite, photo }, i) => (
          <div key={person} data-shown={i === shown || undefined}>
            <OrganizerPortrait sprite={sprite} photo={photo} index={i} />
          </div>
        ))}
      </div>
      <div className="card-plate">
        <h3 aria-label={name} className="cut-out-title font-river" style={sized(Math.min(1, 16 / name.length))}>
          <CutOutLetters text={name} />
        </h3>
        <p style={sized(Math.min(1, 24 / role.length))}>{role}</p>
      </div>
      {links.length > 0 && (
        <ul aria-label={`Links of ${name}`} className="card-links">
          {links.map(({ site, url }) => (
            <li key={site}>
              <ExternalLink href={url} className="card-link">
                <SiteLogo site={site} />
                <span className="sr-only">{site}</span>
              </ExternalLink>
            </li>
          ))}
        </ul>
      )}
      {["-top-[2%] left-0", "-top-[2%] left-full", "top-full left-0", "top-full left-full"].map((place) => (
        <svg key={place} aria-hidden="true" viewBox="-24 -24 48 48" className={cx("card-star", place)}>
          <path d="M0-24L5.5-5.5L24 0L5.5 5.5L0 24L-5.5 5.5L-24 0L-5.5-5.5Z" />
        </svg>
      ))}
    </div>
  );
}

/** All the organizers on a reel of names that starts over at its end, and the one in the middle on a card */
export function OrganizerMenu({ organizers }: { organizers: Organizer[] }) {
  const box = useRef<HTMLDivElement>(null);
  const reel = useRef<Reel>(null);
  /** The name in the middle. It counts on past both ends of the list. */
  const [middle, setMiddle] = useState(0);
  const count = organizers.length;
  const shown = wrap(middle, count);
  const range = namesShown(count);

  useEffect(() => {
    const names = [...box.current!.querySelectorAll<HTMLElement>("[data-name]")];
    const onBoard = [...box.current!.querySelectorAll<HTMLElement>("[data-on-board]")];
    const started = new Reel({
      box: box.current!,
      onPlace: (position) => {
        const center = Math.round(position);
        for (let name = center - REACH; name <= center + REACH; name++) {
          const slot = wrap(name, SLOTS);
          Object.assign(names[slot].style, placeName(name - position, range));
          Object.assign(onBoard[slot].style, placeOnBoard(name - position));
        }
        setMiddle(center);
      },
    });
    reel.current = started;
    return () => started.destroy();
  }, [range]);

  useEffect(() => {
    const motion = lessMotion();
    const update = () => reel.current?.setStill(motion.matches || count < 2);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, [count, range]);

  /** The name that a slot holds now */
  const nameIn = (slot: number) => middle - REACH + wrap(slot - (middle - REACH), SLOTS);

  return (
    <div className="organizer-menu">
      <div className="reel-place">
        <div
          ref={box}
          className="reel"
          {...(count > 1 && {
            tabIndex: 0,
            role: "spinbutton",
            "aria-label": "Organizer",
            "aria-valuemin": 1,
            "aria-valuemax": count,
            "aria-valuenow": shown + 1,
            "aria-valuetext": `${organizers[shown].name}, ${organizers[shown].role}`,
          })}
        >
          <div aria-hidden="true" className="reel-window">
            {slots.map((slot) => {
              const organizer = organizers[wrap(nameIn(slot), count)];
              return (
                <div key={slot} data-name className="reel-name" style={placeName(startOf(slot), range)} onClick={() => reel.current?.turnTo(nameIn(slot))}>
                  <Name organizer={organizer} />
                </div>
              );
            })}
          </div>
          <div aria-hidden="true" className="reel-board">
            <div className="reel-board-face">
              {slots.map((slot) => {
                const organizer = organizers[wrap(nameIn(slot), count)];
                return (
                  <div key={slot} data-on-board className="reel-name" style={placeOnBoard(startOf(slot))}>
                    <Name organizer={organizer} cut />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        {count > 1 &&
          arrows.map(({ by, label, className, d }) => (
            <button key={label} type="button" aria-label={label} className={cx("reel-arrow", className)} onClick={() => reel.current?.turnBy(by)}>
              <svg aria-hidden="true" viewBox="0 0 52 30">
                <path d={d} />
              </svg>
            </button>
          ))}
      </div>
      <Card organizers={organizers} shown={shown} turns={middle} />
    </div>
  );
}
