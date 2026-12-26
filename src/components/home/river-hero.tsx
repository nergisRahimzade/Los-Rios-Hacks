"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ApplyLink } from "@/components/auth/apply-link";
import { MenuPanel } from "@/components/layout/menu-panel";
import { menuLinks } from "@/components/layout/nav-links";
import { BIG_MENU_ID } from "@/components/layout/site-header";
import { useFollowLink } from "@/components/layout/use-follow-link";
import { useMenu } from "@/components/layout/use-menu";
import { InlineScript } from "@/components/ui/inline-script";
import { cx } from "@/lib/cx";
import type { DropletText } from "@/lib/river/droplets";
import { HeroStage, type Box, type Frame } from "@/lib/river/hero-stage";
import { LinkStates } from "@/lib/river/link-states";
import { lessMotion, useHeldStill } from "@/lib/river/stillness";
import { dateLabel, daysBetween } from "@/lib/sacramento-time";
import { useToday } from "@/lib/use-today";
import { event } from "../../../content/event";
import { HawkStats } from "./hawk-stats";
import { HoldStill } from "./hold-still";

const labels = menuLinks.map(({ label }) => label);

/** The opening plays once per visit. */
const OPENED = "river-opened";

function hasOpened() {
  try {
    return sessionStorage.getItem(OPENED) !== null;
  } catch {
    return false;
  }
}

function rememberOpened() {
  try {
    sessionStorage.setItem(OPENED, "yes");
  } catch {
    // Without storage it plays again on the next visit to this page.
  }
}

/** Shows the full rivers from the first paint to anyone who won't see the opening. */
const skipDryBeds = `try{if(location.hash||sessionStorage.getItem("${OPENED}"))document.getElementById("river-stage").dataset.river="full"}catch{}`;

const deadline = event.applicationsClose ? dateLabel(event.applicationsClose) : "Date coming soon";

/** What the countdown droplet shows, and what a screen reader says. */
function countdown(today: string | null): { face: DropletText["countdown"]; label: string } {
  // The server doesn't know when the page will be read, so the number appears in the browser.
  if (today === null) return { face: { number: "0", unit: "" }, label: "Countdown" };
  const days = daysBetween(today, event.startDate);
  if (daysBetween(today, event.endDate) < 0) return { face: { lines: ["That’s", "a wrap"] }, label: "That’s a wrap" };
  if (days <= 0) return { face: { lines: ["Happening", "now"] }, label: "Happening now" };
  const unit = `${days === 1 ? "day" : "days"} to go`;
  return { face: { number: String(days), unit }, label: `${days} ${unit}` };
}

/** Once the page has scrolled this part of the scene, the words and droplets start to leave. */
const LINKS_LEAVE = 0.035;
/** From this part on, the trees of the next section rise over the bottom of the picture. */
const TREES_RISE = 0.98;

/** Moves what lies over the picture along with it. This runs every frame, so it skips React. */
function moveOverlay(root: HTMLElement, { part, signLift, cards }: Frame) {
  root.toggleAttribute("data-away", part > LINKS_LEAVE);
  root.toggleAttribute("data-landed", part > TREES_RISE);
  root.querySelector<HTMLElement>("[data-signs]")!.style.transform = `translateY(${signLift}px)`;
  root.querySelectorAll<HTMLElement>("[data-stat]").forEach((stat, i) => {
    const { x, y, tilt, size, open } = cards[i];
    stat.style.opacity = open > 0.02 ? "1" : "0";
    stat.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${tilt}deg) scale(${size}, ${size * Math.max(0.02, open)})`;
  });
}

/** The big rivers, and the hawk's flight over them. Everything that moves is drawn on a canvas, with the real links lying over it. */
export function RiverHero({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HeroStage>(null);
  const [states] = useState(() => new LinkStates());
  const [boxes, setBoxes] = useState<Record<string, Box> | null>(null);
  const [opened, setOpened] = useState(false);
  const [failed, setFailed] = useState(false);
  const held = useHeldStill();
  const today = useToday();
  const followLink = useFollowLink();
  const menuButton = useRef<HTMLButtonElement>(null);
  const menu = useMenu(menuButton);
  const { label } = countdown(today);

  useEffect(() => {
    if (today === null) return;
    const text = { countdown: countdown(today).face, applyBy: deadline };
    if (stage.current) {
      stage.current.setText(text);
      return;
    }
    const open = !hasOpened() && !location.hash && window.scrollY < 10 && !lessMotion().matches;
    stage.current = new HeroStage({
      track: root.current!,
      picture: picture.current!,
      screen: screen.current!,
      canvas: canvas.current!,
      links: labels,
      states,
      text,
      open,
      onLayout: (next) => {
        setBoxes(Object.fromEntries(next.map((box) => [box.name, box])));
        if (!open) setOpened(true);
      },
      onOpened: () => {
        rememberOpened();
        setOpened(true);
      },
      onFrame: (frame) => root.current && moveOverlay(root.current, frame),
      onError: () => setFailed(true),
    });
  }, [states, today]);

  // Leaving for another page hides this one, and coming back shows the full rivers.
  useEffect(() => {
    const page = new AbortController();
    const { signal } = page;
    states.listen(() => stage.current?.wake(), signal);
    for (const link of root.current!.querySelectorAll<HTMLElement>("[data-word]")) {
      states.watch(link.dataset.word!, link, signal);
    }
    const finish = () => stage.current?.finish();
    window.addEventListener("scroll", () => window.scrollY > 10 && finish(), { signal, passive: true });
    window.addEventListener("keydown", ({ key }) => (key === "Tab" || key === "Escape") && finish(), { signal });
    return () => {
      page.abort();
      stage.current?.destroy();
      stage.current = null;
    };
  }, [states]);

  useEffect(() => {
    const motion = lessMotion();
    const update = () => stage.current?.setStill({ held, calm: motion.matches });
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
    // The stage starts once today is known.
  }, [held, today]);

  const place = (name: string): CSSProperties | undefined => {
    const box = boxes?.[name];
    return (
      box && {
        left: `${box.left}%`,
        top: `${box.top}%`,
        width: `${box.width}%`,
        height: `max(2.75rem, ${box.height}%)`,
        rotate: `${box.angle}rad`,
      }
    );
  };
  const placed = boxes !== null;
  const wordClass = cx("river-word", placed ? "absolute -translate-1/2 text-transparent" : !failed && "text-transparent");
  const dropletClass = cx(
    "river-droplet absolute -translate-1/2 rounded-[50%] text-transparent",
    opened && placed ? "pointer-events-auto" : "pointer-events-none",
  );

  return (
    <div ref={root} className={cx("river-track", failed && "river-idle")}>
      {/* The page's own header comes down once this has scrolled away, as the words on the river fade. */}
      <div id={BIG_MENU_ID} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[36svh]" />
      <div className="river-view">
        <div ref={screen} className="relative h-svh">
          <div
            ref={picture}
            id="river-stage"
            data-river={failed ? "full" : undefined}
            suppressHydrationWarning
            className="river-stage font-river"
            {...menu.containerProps}
          >
            <InlineScript html={skipDryBeds} />
            <canvas ref={canvas} aria-hidden="true" className="absolute inset-x-0 top-0 h-lvh w-full" />
            <div data-signs className="absolute inset-0">
              {children}
            </div>
            <nav aria-label="Main" className="river-leaves">
              <ul className={cx("river-links", placed && "contents", failed && "bg-deep-water")}>
                {menuLinks.map(({ href, label }) => (
                  <li key={href} className="hidden long-river:contents">
                    <Link
                      href={href}
                      data-word={label}
                      onClick={(event) => followLink(event, href)}
                      className={wordClass}
                      style={place(label)}
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
              <button
                ref={menuButton}
                type="button"
                data-word="Menu"
                aria-expanded={menu.open}
                aria-controls="big-menu"
                onClick={menu.toggle}
                className={cx(wordClass, !placed && "absolute top-[6%] right-[8%]", "long-river:hidden")}
                style={place("Menu")}
              >
                Menu
              </button>
              <MenuPanel
                id="big-menu"
                open={menu.open}
                onFollow={menu.follow}
                className="top-[calc(12cqh+1rem)] max-h-[84cqh] long-river:hidden"
              />
            </nav>
            <ul aria-label="Dates and application" className="river-leaves">
              <li className="contents">
                <Link
                  href="/#schedule"
                  data-word="countdown"
                  onClick={(event) => followLink(event, "/#schedule")}
                  className={dropletClass}
                  style={place("countdown")}
                >
                  <span className="sr-only">{label}. See the schedule</span>
                </Link>
              </li>
              <li className="contents">
                <ApplyLink data-word="applyBy" className={dropletClass} style={place("applyBy")}>
                  <span className="sr-only">Apply by: {deadline}. Open the application</span>
                </ApplyLink>
              </li>
              <li className="contents">
                <ApplyLink data-word="apply" className={dropletClass} style={place("apply")}>
                  <span className="sr-only">Apply</span>
                </ApplyLink>
              </li>
            </ul>
            <HawkStats />
          </div>
          <HoldStill className="left-[54%] tall:left-3" />
        </div>
      </div>
    </div>
  );
}
