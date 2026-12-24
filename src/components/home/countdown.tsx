"use client";

import { event } from "../../../content/event";
import { daysBetween } from "@/lib/sacramento-time";
import { useToday } from "@/lib/use-today";

export function Countdown() {
  // The server doesn't know when the page will be read, so the number appears in the browser.
  const today = useToday();
  const start = today === null ? null : daysBetween(today, event.startDate);
  const end = today === null ? null : daysBetween(today, event.endDate);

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
