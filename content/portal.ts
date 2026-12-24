import type { HackerStatus } from "@/lib/application/types";
import { event } from "./event";

type Message = { title: string; text: string };

/** What hackers read in the portal for each status. Draft copy, waiting for organizer approval. */
export const statusMessages: Record<Exclude<HackerStatus, "draft">, Message> = {
  received: {
    title: "We have your application",
    text: "Thanks for applying! There’s nothing you need to do now. Your status changes here when the organizers start reading it.",
  },
  in_review: {
    title: "We’re reading your application",
    text: "There’s nothing you need to do now. Everyone’s decision comes out at the same time, here and by email.",
  },
  accepted: {
    title: "You’re in!",
    text: `Save the date: ${event.dateLabel}. We’ll email you what to bring and how to check in.`,
  },
  waitlisted: {
    title: "You’re on the waitlist",
    text: "The event is full right now. If a spot opens up, we’ll email you and update your status here.",
  },
  not_accepted: {
    title: "We can’t offer you a spot this time",
    text: "We had more applications than spots. Thank you for the time you put into yours, and we hope you’ll apply again.",
  },
};
