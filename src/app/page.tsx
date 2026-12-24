/** Section ids are the navbar's scroll targets. Colors follow the light down the river. */
const sections = [
  { id: "about", title: "About", colors: "bg-mist text-night" },
  { id: "tracks", title: "Tracks", colors: "bg-glint text-night" },
  { id: "get-involved", title: "Get involved", colors: "bg-reed text-mist" },
  { id: "faq", title: "FAQ", colors: "bg-night text-butter" },
  { id: "schedule", title: "Schedule", colors: "bg-night text-butter" },
  { id: "sponsors", title: "Our sponsors", colors: "bg-deep text-mist" },
  { id: "organizers", title: "Meet the organizers", colors: "bg-gold text-night" },
];

export default function Home() {
  return (
    <>
      <section className="flex min-h-[60vh] flex-col items-center justify-center px-5 text-center">
        <h1 className="font-display text-6xl font-black text-butter sm:text-7xl">
          Los Rios Hacks 2027
        </h1>
        <p className="mt-4 text-2xl">April 24–25, 2027</p>
      </section>
      {sections.map((section) => (
        <section
          key={section.id}
          id={section.id}
          aria-labelledby={`${section.id}-heading`}
          className={`min-h-[50vh] px-5 py-20 ${section.colors}`}
        >
          <h2
            id={`${section.id}-heading`}
            className="mx-auto max-w-6xl font-display text-4xl font-black"
          >
            {section.title}
          </h2>
        </section>
      ))}
    </>
  );
}
