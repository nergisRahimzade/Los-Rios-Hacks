import { schedule, type ScheduleEvent } from "../../../content/schedule";
import { CutOutLetters } from "./cut-out-letters";
import { SunriseBoard } from "./sunrise-board";

/** How far down each board stands, in units of the picture */
const places = [220, 900];

const weekday = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" });
const monthDay = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

const half = (time: string) => (Number(time.split(":")[0]) < 12 ? "AM" : "PM");

/** Turns "14:30" into "2:30". */
function clock(time: string) {
  const [hours, minutes] = time.split(":");
  return `${Number(hours) % 12 || 12}:${minutes}`;
}

/** Such as "8:00 – 9:30 AM" */
function EventTime({ event: { start, end } }: { event: ScheduleEvent }) {
  const sameHalf = end && half(start) === half(end);

  return (
    <p className="event-time">
      <time dateTime={start}>{sameHalf ? clock(start) : `${clock(start)} ${half(start)}`}</time>
      {end && (
        <>
          {" – "}
          <time dateTime={end}>{`${clock(end)} ${half(end)}`}</time>
        </>
      )}
    </p>
  );
}

export function Schedule() {
  return (
    <section id="schedule" aria-labelledby="schedule-heading" className="bank-section">
      <h2 id="schedule-heading" aria-label="Schedule" className="cut-out-title font-river">
        <CutOutLetters text="Schedule" />
      </h2>
      {schedule.length === 0 && <p>Coming soon.</p>}
      {schedule.map((day, i) => {
        const date = new Date(`${day.date}T00:00Z`);
        const [name, note] = [weekday.format(date), monthDay.format(date)];
        return (
          <SunriseBoard key={day.date} name={name} label={`${name}, ${note}`} note={note} down={places[Math.min(i, places.length - 1)]}>
            <ol>
              {day.events.map((event) => (
                <li key={`${event.start} ${event.title}`} className="event">
                  <EventTime event={event} />
                  <div>
                    <h4>{event.title}</h4>
                    <p>{event.location}</p>
                  </div>
                </li>
              ))}
            </ol>
          </SunriseBoard>
        );
      })}
    </section>
  );
}
