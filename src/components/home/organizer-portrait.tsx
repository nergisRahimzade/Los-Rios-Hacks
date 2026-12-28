"use client";

import Image from "next/image";
import { useCallback, useState } from "react";
import type { Organizer } from "../../../content/organizers";
import { drawFlatPhoto } from "@/lib/organizers/flat-photo";

const DRAWINGS = 6;

/** A photo in the page's own flat tones */
function FlatPhoto({ photo }: { photo: NonNullable<Organizer["photo"]> }) {
  const [clear, setClear] = useState<boolean>();

  // The photo may have loaded before the page came to life, and then it has no load event.
  const paint = useCallback((image: HTMLImageElement | null) => {
    if (!image) return;
    const draw = () => {
      const canvas = image.parentElement?.querySelector("canvas");
      if (canvas && image.naturalWidth) setClear(drawFlatPhoto(image, canvas));
    };
    if (image.complete) draw();
    else image.addEventListener("load", draw, { once: true });
  }, []);

  return (
    <span className="portrait-photo" data-clear={clear || undefined}>
      <Image ref={paint} src={photo} alt="" sizes="20rem" className={clear === undefined ? undefined : "invisible"} />
      <canvas hidden={clear === undefined} />
    </span>
  );
}

/** Somebody as a pixel art trainer or on a photo, or a drawing until there is either. `index` is their place in the list. */
export function OrganizerPortrait({ sprite, photo, index }: Pick<Organizer, "sprite" | "photo"> & { index: number }) {
  if (sprite) {
    return (
      <span className="portrait-sprite">
        {/* Compressing it again would blur the pixels. */}
        <Image src={sprite} alt="" unoptimized />
      </span>
    );
  }
  if (photo) return <FlatPhoto photo={photo} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/images/organizers/drawing-${(index % DRAWINGS) + 1}.svg`} alt="" loading="lazy" decoding="async" className="portrait-drawing" />
  );
}
