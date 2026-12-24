import { faqGroups } from "../../../content/faq";

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-heading">
      <h2 id="faq-heading" className="font-display text-5xl font-black">
        FAQ
      </h2>
      {faqGroups.length === 0 && <p className="mt-6 text-xl text-mist">Coming soon.</p>}
      {faqGroups.map((group) => (
        <div key={group.name} className="mt-8">
          <h3 className="border-b-2 border-dusk pb-2 font-display text-2xl font-black">
            {group.name}
          </h3>
          <ul className="mt-2 text-xl text-mist">
            {group.questions.map(({ question, answer }) => (
              <li key={question}>
                <details className="group">
                  <summary className="flex min-h-11 cursor-pointer list-none items-baseline gap-3 rounded-lg py-2 transition-colors hover:text-gold [&::-webkit-details-marker]:hidden">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 12 14"
                      className="w-3 shrink-0 fill-gold transition-transform group-open:rotate-90"
                    >
                      <path d="M0 0L12 7L0 14Z" />
                    </svg>
                    {question}
                  </summary>
                  <p className="pb-4 pl-6 text-lg leading-relaxed">{answer}</p>
                </details>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
