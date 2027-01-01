import type { Metadata } from "next";
import { contact } from "../../../content/contact";
import { event } from "../../../content/event";
import { privacy } from "../../../content/privacy";
import { Panel } from "@/components/auth/account-page";

export const metadata: Metadata = {
  title: "Privacy notice",
  description: `What ${event.name} collects when you apply, who sees it, and when it’s deleted.`,
};

/** The privacy notice (DA-10), linked from the application's privacy checkbox. */
export default function PrivacyPage() {
  return (
    <Panel title="Privacy notice" wide>
      <div className="flex flex-col gap-6">
        <p>
          This is what {event.name} does with the information you give us when you apply. In short: only
          organizers see it, it’s used to run the event, and it’s all deleted by{" "}
          <strong>{privacy.deleteByLabel}</strong>.
        </p>
        {privacy.sections.map((section) => (
          <section key={section.title}>
            <h2 className="font-display text-2xl font-black">{section.title}</h2>
            <ul className="mt-2 flex list-disc flex-col gap-2 pl-6">
              {section.body.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
        <p>
          Questions, or want your information deleted? Email{" "}
          <a href={`mailto:${contact.email}`} className="font-semibold underline">
            {contact.email}
          </a>
          .
        </p>
        <p className="text-base">Last updated {privacy.updated}.</p>
      </div>
    </Panel>
  );
}
