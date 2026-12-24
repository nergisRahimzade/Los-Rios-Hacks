"use client";

import { useSyncExternalStore } from "react";
import { event } from "../../../content/event";

const DAY = 24 * 60 * 60 * 1000;

const pacificDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Los_Angeles",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Whole days from today to a date, both counted in Sacramento time. */
function daysUntil(date: string) {
  return Math.round((Date.parse(date) - Date.parse(pacificDate.format(new Date()))) / DAY);
}

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 60_000);
  return () => clearInterval(timer);
}

export function Countdown() {
  // The server doesn't know when the page will be read, so the number appears in the browser.
  const start = useSyncExternalStore(subscribe, () => daysUntil(event.startDate), () => null);
  const end = useSyncExternalStore(subscribe, () => daysUntil(event.endDate), () => null);

  const started = start !== null && start <= 0;
  const over = end !== null && end < 0;

  return (
    <div className="relative grid aspect-square w-36 place-items-center max-[359px]:w-28 rounded-full border-4 border-night bg-orange sm:w-44">
      <div className="absolute inset-1.5 rounded-full bg-lilac" />
      <div className="halftone absolute inset-3.5 rounded-full bg-mist text-orange" />
      <p className="relative text-center font-display leading-none font-black text-night">
        {started ? (
          <span className="block px-5 text-2xl">{over ? "That’s a wrap" : "Happening now"}</span>
        ) : (
          <>
            <span className="block text-5xl sm:text-6xl">{start ?? "–"}</span>
            <span className="mt-1 block text-lg max-[359px]:text-sm">
              {start === 1 ? "day" : "days"} to go
            </span>
          </>
        )}
      </p>
    </div>
  );
}
