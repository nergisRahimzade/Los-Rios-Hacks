import { event } from "./event";

export type ScheduleEvent = {
  /** 24-hour Sacramento time, such as "09:00". */
  start: string;
  /** Leave out for a single moment, such as a deadline. */
  end?: string;
  title: string;
  location: string;
};

export type ScheduleDay = {
  /** Such as "2027-04-24". */
  date: string;
  events: ScheduleEvent[];
};

/** Sample schedule. The organizers haven't set the real times or rooms yet. */
export const schedule: ScheduleDay[] = [
  {
    date: event.startDate,
    events: [
      { start: "08:00", end: "09:30", title: "Check-in and breakfast", location: "Main entrance" },
      { start: "09:30", end: "10:15", title: "Opening ceremony", location: "Main hall" },
      { start: "10:15", end: "11:00", title: "Find a team", location: "Main hall" },
      { start: "11:00", title: "Hacking starts", location: "Hacking area" },
      { start: "12:30", end: "13:30", title: "Lunch", location: "Dining area" },
      { start: "14:00", end: "15:00", title: "Beginner workshop", location: "Workshop room" },
      { start: "18:00", end: "19:00", title: "Dinner", location: "Dining area" },
      { start: "20:00", end: "21:00", title: "Games and snacks", location: "Main hall" },
    ],
  },
  {
    date: event.endDate,
    events: [
      { start: "08:00", end: "09:00", title: "Breakfast", location: "Dining area" },
      { start: "11:00", title: "Projects due", location: "Online" },
      { start: "11:30", end: "13:30", title: "Judging and lunch", location: "Hacking area" },
      { start: "14:00", end: "15:00", title: "Closing ceremony and prizes", location: "Main hall" },
    ],
  },
];
