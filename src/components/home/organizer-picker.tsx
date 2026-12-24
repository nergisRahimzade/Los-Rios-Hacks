"use client";

import Image from "next/image";
import { useState } from "react";
import type { Organizer } from "../../../content/organizers";
import { ExternalLink } from "@/components/ui/external-link";
import { cx } from "@/lib/cx";
import { Sparkle } from "./sparkle";

const corners = [
  "-top-5 -left-5",
  "-top-5 -right-5",
  "-bottom-5 -left-5",
  "-right-5 -bottom-5",
];

/** Two-tone sunrise treatment, so photos from different cameras match. */
function Portrait({ organizer }: { organizer: Organizer }) {
  return (
    <div className="relative isolate mx-auto aspect-square w-full max-w-72 overflow-hidden rounded-t-[5rem] rounded-b-2xl border-4 border-night bg-butter">
      {organizer.photo ? (
        <>
          <Image
            src={organizer.photo}
            alt={organizer.name}
            fill
            sizes="18rem"
            className="object-cover mix-blend-multiply brightness-140 grayscale"
          />
          <div className="absolute inset-0 bg-dusk mix-blend-lighten" />
          <div className="absolute inset-0 bg-coral mix-blend-soft-light" />
        </>
      ) : (
        <svg aria-hidden="true" viewBox="0 0 200 200" className="size-full">
          <circle className="fill-orange" cx="100" cy="104" r="84" />
          <circle className="fill-coral" cx="100" cy="104" r="62" />
          <path className="fill-dusk" d="M22 200C24 146 62 132 100 132C138 132 176 146 178 200Z" />
          <circle className="fill-dusk" cx="100" cy="88" r="36" />
        </svg>
      )}
      <div className="halftone absolute inset-0 text-night" />
    </div>
  );
}

export function OrganizerPicker({ organizers }: { organizers: Organizer[] }) {
  const [selected, setSelected] = useState(0);
  const organizer = organizers[selected];

  return (
    <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
      <ul className="max-lg:order-2">
        {organizers.map(({ name, role }, i) => (
          <li key={name} className="border-b-2 border-night/40">
            <button
              type="button"
              aria-pressed={i === selected}
              aria-controls="organizer-details"
              onClick={() => setSelected(i)}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") setSelected(i);
              }}
              className={cx(
                "flex min-h-14 w-full flex-wrap items-baseline justify-between gap-x-4 rounded-xl px-4 py-2 text-left transition-colors",
                i === selected ? "bg-night text-butter" : "hover:bg-butter",
              )}
            >
              <span className="font-display text-2xl font-black">{name}</span>
              <span>{role}</span>
            </button>
          </li>
        ))}
      </ul>

      <div
        id="organizer-details"
        aria-live="polite"
        className="relative mx-auto w-full max-w-sm border-4 border-night bg-mist px-6 py-8 text-center"
      >
        {corners.map((corner) => (
          <Sparkle
            key={corner}
            className={cx("absolute w-10 fill-coral stroke-night stroke-2", corner)}
          />
        ))}
        <ul className="mb-5 flex min-h-11 flex-wrap justify-center gap-3">
          {organizer.links.map(({ label, url }) => (
            <li key={label}>
              <ExternalLink
                href={url}
                className="inline-flex min-h-11 items-center rounded-full border-2 border-night px-4 font-semibold transition-colors hover:bg-butter"
              >
                {label}
              </ExternalLink>
            </li>
          ))}
        </ul>
        <Portrait organizer={organizer} />
        <h3 className="mt-5 font-display text-3xl font-black">{organizer.name}</h3>
        <p className="text-xl">{organizer.role}</p>
      </div>
    </div>
  );
}
