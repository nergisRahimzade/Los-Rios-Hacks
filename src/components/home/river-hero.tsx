"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { ApplyLink } from "@/components/auth/apply-link";
import { MenuPanel } from "@/components/layout/menu-panel";
import { menuLinks } from "@/components/layout/nav-links";
import { BIG_MENU_ID } from "@/components/layout/site-header";
import { useFollowLink } from "@/components/layout/use-follow-link";
import { useMenu } from "@/components/layout/use-menu";
import { InlineScript } from "@/components/ui/inline-script";
import { cx } from "@/lib/cx";
import type { DropletText } from "@/lib/river/droplets";
import { HeroStage, TALL, type Box, type Frame } from "@/lib/river/hero-stage";
import { LinkStates } from "@/lib/river/link-states";
import { lessMotion } from "@/lib/river/stillness";
import { tallLayout } from "@/lib/river/tall-layout";
import { wideLayout } from "@/lib/river/wide-layout";
import { dateLabel, daysBetween } from "@/lib/sacramento-time";
import { useToday } from "@/lib/use-today";
import { event } from "../../../content/event";
import { applicationDates } from "@/lib/application/dates";
import { HawkStats } from "./hawk-stats";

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

const sources = ({ layers }: typeof tallLayout) => Object.values(layers).map(({ src }) => src);

/** Asks for the pictures while the page's scripts are still on their way. The stage picks them up once it starts. */
const requestPictures = `for(const src of matchMedia("${TALL}").matches?${JSON.stringify(sources(tallLayout))}:${JSON.stringify(sources(wideLayout))})document.head.append(Object.assign(document.createElement("link"),{rel:"preload",as:"image",href:src}))`;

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

/** Moves what lies over the picture along with it. This runs every frame, so it skips React. */
function moveOverlay(root: HTMLElement, { away, title, cards }: Frame) {
  root.toggleAttribute("data-away", away);
  const signs = root.querySelector<HTMLElement>("[data-signs]")!;
  signs.style.visibility = title ? "" : "hidden";
  if (title) signs.style.transform = `matrix(${title.join(",")})`;
  root.querySelectorAll<HTMLElement>("[data-stat]").forEach((stat, i) => {
    const { x, y, tilt, size, open } = cards[i];
    const shown = open > 0.02;
    // The browser paints them ahead of time when they are only almost invisible, so the burst doesn't stall.
    stat.style.opacity = shown ? "1" : "0.001";
    stat.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${tilt}deg) scale(${size}, ${shown ? size * open : size})`;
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
  const [landed, setLanded] = useState(false);
  const [failed, setFailed] = useState(false);
  const today = useToday();
  const followLink = useFollowLink();
  const menuButton = useRef<HTMLElement>(null);
  const menuList = useRef<HTMLDetailsElement>(null);
  const menu = useMenu(menuButton);
  const { label } = countdown(today);

  useEffect(() => {
    if (today === null) return;
    const text = { countdown: countdown(today).face, applyBy: deadline };
    if (stage.current) {
      stage.current.setText(text);
      return;
    }
    // Someone may have begun to scroll before this page could hold still.
    const atTop = window.scrollY < window.innerHeight / 2;
    const open = !hasOpened() && !location.hash && atTop && !lessMotion().matches;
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
        if (!open) setLanded(true);
      },
      onLanded: () => setLanded(true),
      onOpened: rememberOpened,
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
    const skip = ({ key }: KeyboardEvent) => (key === "Tab" || key === "Escape") && stage.current?.finish();
    window.addEventListener("keydown", skip, { signal });
    return () => {
      page.abort();
      stage.current?.destroy();
      stage.current = null;
    };
  }, [states]);

  useEffect(() => {
    const motion = lessMotion();
    const update = () => stage.current?.setStill(motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
    // The stage starts once today is known.
  }, [today]);

  // The list may have been opened before this page's scripts arrived, when nothing was listening.
  useEffect(() => {
    if (menuList.current!.open) menuList.current!.dispatchEvent(new Event("toggle"));
  }, []);

  /** A link to a section ends the opening, which would hold the page at the top. */
  const leaveFor = (href: string) => href.startsWith("/#") && stage.current?.finish();
  const follow = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    leaveFor(href);
    followLink(event, href);
  };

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
  const wordClass = cx("river-word", placed ? "absolute -translate-1/2 text-transparent" : "river-plain");
  const dropletClass = cx(
    "river-droplet absolute -translate-1/2 rounded-[50%] text-transparent",
    landed && placed ? "pointer-events-auto" : "pointer-events-none",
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
            <InlineScript html={skipDryBeds + requestPictures} />
            <canvas ref={canvas} aria-hidden="true" className="absolute inset-x-0 top-0 h-lvh w-full" />
            <div data-signs className="absolute inset-0 origin-top-left will-change-transform">
              {children}
            </div>
            <nav aria-label="Main" className="river-leaves">
              {/* Once placed, the words sit on the whole picture, so the list can't keep a box of its own. */}
              <ul className={placed ? "contents" : "river-links"}>
                {menuLinks.map(({ href, label }) => (
                  <li key={href} className="hidden long-river:contents">
                    <Link
                      href={href}
                      data-word={label}
                      onClick={(event) => follow(event, href)}
                      className={wordClass}
                      style={place(label)}
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
              {/* The browser opens this list by itself, so it works before the scripts arrive, and without them. */}
              <details
                ref={menuList}
                open={menu.open}
                suppressHydrationWarning
                onToggle={(event) => menu.setOpen(event.currentTarget.open)}
                className="long-river:hidden"
              >
                <summary ref={menuButton} data-word="Menu" className={cx(wordClass, "river-menu")} style={place("Menu")}>
                  Menu
                </summary>
                <MenuPanel
                  id="big-menu"
                  open
                  onFollow={(event, href) => {
                    leaveFor(href);
                    menu.follow(event, href);
                  }}
                  className="top-[calc(12cqh+1rem)] max-h-[84cqh]"
                />
              </details>
            </nav>
            <ul aria-label="Dates and application" className="river-leaves">
              <li className="contents">
                <Link
                  href="/#schedule"
                  data-word="countdown"
                  onClick={(event) => follow(event, "/#schedule")}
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
                <ApplyLink
                  data-word="apply"
                  className={placed ? dropletClass : "river-droplet river-plain river-apply"}
                  style={place("apply")}
                >
                  <span className={placed ? "sr-only" : "river-apply-word"}>Apply</span>
                </ApplyLink>
              </li>
            </ul>
            <HawkStats />
          </div>
        </div>
      </div>
    </div>
  );
}
