import { faqGroups } from "../../../content/faq";
import { CutOutLetters } from "./cut-out-letters";
import { SunriseBoard } from "./sunrise-board";

/** How far down each board stands, in units of the picture */
const places = [220, 560, 1000];

/** Opening a question drops a leaf into the river beside it. See BeaverStage. */
export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-heading" className="bank-section">
      <h2 id="faq-heading" aria-label="FAQ" className="cut-out-title font-river">
        <CutOutLetters text="FAQ" />
      </h2>
      {faqGroups.length === 0 && <p>Coming soon.</p>}
      {faqGroups.map((group, i) => (
        <SunriseBoard key={group.name} name={group.name} down={places[Math.min(i, places.length - 1)]}>
          <ul>
            {group.questions.map(({ question, answer }) => (
              <li key={question}>
                {/* The shared name closes the last question when the next one opens. */}
                <details name="faq" className="question">
                  <summary className="sunlit">
                    <svg aria-hidden="true" viewBox="0 0 15 20">
                      <path d="M0 0L15 10L0 20Z" />
                    </svg>
                    {question}
                  </summary>
                  <p>{answer}</p>
                </details>
              </li>
            ))}
          </ul>
        </SunriseBoard>
      ))}
    </section>
  );
}
