import { schedule, type ScheduleEvent } from "../../../content/schedule";

const dayName = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

/** Turns "14:30" into "2:30 PM". */
function formatTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
}

function EventTime({ date, event }: { date: string; event: ScheduleEvent }) {
  return (
    <p className="font-semibold text-gold">
      <time dateTime={`${date}T${event.start}`}>{formatTime(event.start)}</time>
      {event.end && (
        <>
          {" – "}
          <time dateTime={`${date}T${event.end}`}>{formatTime(event.end)}</time>
        </>
      )}
    </p>
  );
}

export function Schedule() {
  return (
    <section id="schedule" aria-labelledby="schedule-heading">
      <h2 id="schedule-heading" className="font-display text-5xl font-black">
        Schedule
      </h2>
      {schedule.map((day) => (
        <div key={day.date} className="mt-8">
          <h3 className="border-b-2 border-dusk pb-2 font-display text-2xl font-black">
            {dayName.format(new Date(`${day.date}T00:00Z`))}
          </h3>
          <ol className="text-lg leading-snug text-mist">
            {day.events.map((event) => (
              <li
                key={`${event.start} ${event.title}`}
                className="grid gap-x-5 border-b border-dusk/60 py-3 last:border-b-0 sm:grid-cols-[11.5rem_1fr] lg:max-xl:grid-cols-1"
              >
                <EventTime date={day.date} event={event} />
                <div>
                  <h4 className="text-xl font-semibold">{event.title}</h4>
                  <p className="text-glint">{event.location}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  );
}
