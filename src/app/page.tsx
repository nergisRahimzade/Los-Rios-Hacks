import { About } from "@/components/home/about";
import { Hero } from "@/components/home/hero";

/** Section ids are the navbar's scroll targets. Colors follow the light down the river. */
const sections = [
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
      <Hero />
      <About />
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
