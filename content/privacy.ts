/**
 * The privacy notice hackers read before they apply (DA-10), shown at /privacy. Draft, waiting
 * for organizer approval: docs/privacy-notice.md has the open questions.
 */
export const privacy = {
  /** Everything an applicant gave us is deleted by then: accounts, answers, resumes and copies. */
  deleteBy: "2027-10-31",
  deleteByLabel: "October 31, 2027",
  updated: "December 2026",
  sections: [
    {
      title: "What we collect",
      body: [
        "Your account: your email address, and your name and photo if you sign in with Google.",
        "Your application: contact details, school and study, eligibility, experience, your short answers, your resume and links if you add them, and your shirt size.",
        "To keep you safe and fed at the event: dietary and accessibility needs, and an emergency contact.",
        "Optional demographic questions. You can always choose “Prefer not to say”.",
      ],
    },
    {
      title: "Why we use it",
      body: [
        "To review applications and decide who can attend.",
        "To email you about your account, your application and the event.",
        "To plan food, shirts, accessibility and safety at the event.",
        "To report totals, like how many students came from each college, to our host college and sponsors. These reports never include names or anything that identifies you.",
      ],
    },
    {
      title: "Who can see it",
      body: [
        "Only Los Rios Hacks organizers who review applications or run the event. While they score applications, reviewers can’t see your demographics, dietary or accessibility needs, or emergency contact.",
        "We don’t sell your information or share it with sponsors. Demographics are only ever used as totals.",
        "We use a few services to run the site, which store the data for us: Supabase (accounts, database and resumes), Vercel (hosting) and Resend (email). Google sees that you signed in if you choose “Continue with Google”.",
      ],
    },
    {
      title: "How long we keep it",
      body: [
        "We delete every account, application, resume and copy of them by October 31, 2027.",
        "Totals that identify no one, like the number of applicants, may be kept to plan future events.",
      ],
    },
    {
      title: "Your choices",
      body: [
        "You can change your answers until you submit. To change something after that, or to have your account and application deleted at any time, email us.",
        "The site only uses the cookies that keep you signed in. There are no ads or tracking.",
        "Our hosting keeps short-lived server logs, which can include your IP address. To stop spam, we also keep a scrambled (hashed) form of it for up to a day.",
      ],
    },
  ],
};
