"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { buttonClass } from "@/components/ui/button-style";
import { PacketStage } from "@/lib/packet/stage";
import { lessMotion } from "@/lib/river/stillness";
import { packetPages, packetPath } from "../../../content/sponsorship";

type PacketPreviewProps = {
  sign: ReactNode;
  /** Stands beside the buttons, or between them and the sign */
  form: ReactNode;
  /** The buttons before the download */
  children: ReactNode;
};

/**
 * The sign and the button for the sponsorship packet. While the pointer or the keyboard is on the button, a whirlwind of
 * flowers turns the sign into the packet's pages. Touch screens have no pointer to rest there, so a tap on the sign does it.
 */
export function PacketPreview({ sign, form, children }: PacketPreviewProps) {
  const box = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const pages = useRef<HTMLDivElement>(null);
  const behind = useRef<HTMLCanvasElement>(null);
  const ahead = useRef<HTMLCanvasElement>(null);
  const stage = useRef<PacketStage>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const made = new PacketStage({
      box: box.current!,
      sign: face.current!,
      pages: pages.current!,
      behind: behind.current!,
      ahead: ahead.current!,
    });
    stage.current = made;
    const motion = lessMotion();
    const update = () => made.setStill(motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => {
      motion.removeEventListener("change", update);
      made.destroy();
    };
  }, []);

  useEffect(() => stage.current?.show(open), [open]);

  return (
    <>
      <div ref={box} className="packet-sign">
        <canvas ref={behind} aria-hidden="true" className="packet-flowers" />
        <div ref={face}>{sign}</div>
        <div ref={pages} aria-hidden="true" className="packet-pages">
          {packetPages.toReversed().map((page) => (
            <picture key={page}>
              <img src={page} alt="" loading="lazy" decoding="sync" />
            </picture>
          ))}
        </div>
        <canvas ref={ahead} aria-hidden="true" className="packet-flowers packet-flowers-ahead" />
        <button
          type="button"
          aria-label="Show the sponsorship packet"
          aria-pressed={open}
          className="packet-tap"
          onClick={() => setOpen(!open)}
        />
      </div>
      {form}
      <div className="button-row">
        {children}
        <a
          href={packetPath}
          download
          className={buttonClass("secondary")}
          onPointerEnter={(event) => event.pointerType !== "touch" && setOpen(true)}
          onPointerLeave={(event) =>
            event.pointerType !== "touch" && setOpen(event.currentTarget.matches(":focus-visible"))
          }
          onFocus={(event) => event.currentTarget.matches(":focus-visible") && setOpen(true)}
          onBlur={(event) => event.currentTarget.matches(":hover") || setOpen(false)}
        >
          Download the sponsorship packet (PDF)
        </a>
      </div>
    </>
  );
}
