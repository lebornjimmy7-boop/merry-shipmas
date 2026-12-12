import TaglineReveal from "./components/TaglineReveal";
import TrialFinder from "./components/TrialFinder";

// TrialCover landing page. Copy describes only what the product does:
// deadline + work direction in, verified free-trial options out, with
// card and auto-renewal risks flagged. No invented stats or testimonials.

const benefits = [
  {
    title: "Coverage checked against your deadline",
    body: "Every trial is measured against the date you enter. If it runs out early, we show exactly how many days short it falls.",
  },
  {
    title: "Renewal traps flagged up front",
    body: "Card required? Auto-renews? Verified against official pricing pages, and anything unverified is labelled unknown, never hidden.",
  },
  {
    title: "Free tiers count too",
    body: "Plenty of tools need no trial at all. Permanent free tiers are ranked alongside trials, so you never start a clock you do not need.",
  },
];

const steps = [
  {
    n: "1",
    title: "Give a deadline and a direction",
    body: "Pick the date your work is due and say what you are making: a video, an essay, a poster, an app, a study plan.",
  },
  {
    n: "2",
    title: "Get a ranked shortlist",
    body: "Tools whose trial covers you through the deadline come first, then no-card and no-auto-renewal options, then lower prices.",
  },
  {
    n: "3",
    title: "Sign up, set the reminder",
    body: "Jump straight to the official signup page, then save your renewal date so the trial never quietly turns into a charge.",
  },
];

const faqs = [
  {
    q: "What is TrialCover?",
    a: "A free-trial finder for deadline work. You enter a deadline and what you are working on; it returns tools whose free trial or free tier covers you through that date, ranked by coverage, card requirements, auto-renewal risk, and price.",
  },
  {
    q: "Where does the tool data come from?",
    a: "A hand-verified library of 37 tools across video editing, writing, design, development, and learning. Trial terms were checked against official pricing pages on Dec 10, 2026. Each card links its source, and terms can change, so confirm on the signup page.",
  },
  {
    q: "What does “unknown” mean on a card?",
    a: "It means the card requirement or auto-renewal behaviour could not be verified from official sources. We show it instead of guessing, so you know to check before you sign up.",
  },
  {
    q: "Does TrialCover sign me up or take my card?",
    a: "No. Signup happens on the tool's own site, through the link on each card. TrialCover never sees your payment details.",
  },
  {
    q: "How do renewal reminders work?",
    a: "Tell us the day you start a trial and we store the renewal date. Email reminders are launching soon; until then, the saved date is shown back to you so you can set your own calendar alert.",
  },
  {
    q: "What if my kind of work is not listed?",
    a: "Pick the closest category, or describe the work in your own words and the category is detected for you. The library covers common tools first; rarer ones are being added.",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-full flex-col bg-ink text-white">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <a href="#" className="title-2 text-white">
            TrialCover
          </a>
          <a
            href="#find"
            className="button-md rounded-lg bg-accent px-3 py-2 text-ink transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]"
          >
            Find my trial
          </a>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-[680px] px-4 pt-24 pb-16 text-center">
          <h1 className="heading-1 bg-gradient-to-r from-white to-[#9b9b9b] bg-clip-text text-transparent">
            A free trial that actually covers your deadline.
          </h1>
          <p className="body-2 mx-auto mt-6 max-w-[680px] text-muted">
            Tell TrialCover when your work is due and what you are making. It
            finds free trials and free tiers that last through that date,
            with card and auto-renewal traps flagged before you sign up.
          </p>
          <div className="mt-8">
            <a
              href="#find"
              className="button-md inline-block rounded-lg bg-accent px-3 py-2 text-ink transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]"
            >
              Find trials that cover my deadline
            </a>
          </div>
          <p className="caption-2 mt-6 text-muted">
            37 tools verified against official pricing pages · Dec 10, 2026
          </p>
        </section>

        <section id="find" className="mx-auto max-w-3xl scroll-mt-8 px-4 py-8">
          <h2 className="heading-3">When is it due?</h2>
          <p className="body-3 mt-3 text-muted">
            One deadline, one direction. That is all it takes.
          </p>
          <div className="mt-6">
            <TrialFinder />
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-16">
          <TaglineReveal
            lines={[
              "Start the trial today.",
              "Finish before it charges you.",
            ]}
          />
        </section>

        <section id="why" className="mx-auto max-w-3xl px-4 py-16">
          <h2 className="heading-3">Why TrialCover</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {benefits.map((b) => (
              <div
                key={b.title}
                className="rounded-2xl border border-line bg-surface p-4"
              >
                <h3 className="title-2">{b.title}</h3>
                <p className="body-3 mt-2 text-muted">{b.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-3xl px-4 py-16">
          <h2 className="heading-3">How it works</h2>
          <ol className="mt-8 space-y-6">
            {steps.map((s) => (
              <li key={s.n} className="flex gap-4">
                <span className="title-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line text-accent">
                  {s.n}
                </span>
                <div>
                  <h3 className="title-2">{s.title}</h3>
                  <p className="body-3 mt-1 text-muted">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="faq" className="mx-auto max-w-3xl px-4 py-16">
          <h2 className="heading-3">Questions</h2>
          <div className="mt-8 space-y-6">
            {faqs.map((f) => (
              <div key={f.q}>
                <h3 className="title-2">{f.q}</h3>
                <p className="body-3 mt-1 text-muted">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h2 className="heading-3">Your deadline is closer than the trial is long.</h2>
          <div className="mt-8">
            <a
              href="#find"
              className="button-md inline-block rounded-lg bg-accent px-3 py-2 text-ink transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]"
            >
              Find trials that cover my deadline
            </a>
          </div>
          <p className="caption-2 mt-6 text-muted">
            No account needed — card requirements flagged up front. Signup
            happens on each tool&apos;s own site.
          </p>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-6">
          <p className="caption-4 text-muted">
            TrialCover · Built for Merry Shipmas, Dec 2026
          </p>
          <a href="#" className="caption-4 text-muted hover:text-white">
            Back to top
          </a>
        </div>
      </footer>
    </div>
  );
}
