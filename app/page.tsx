import TaglineReveal from "./components/TaglineReveal";

// Landing page shell for the Shipmas base. Direction is undecided, so
// every section below is a placeholder to replace once the product
// direction is chosen. Copy describes the base itself, nothing invented.

const benefits = [
  {
    title: "Ready backend",
    body: "Convex is wired in. No server to run, no database to configure.",
  },
  {
    title: "Deploy in minutes",
    body: "Import the repo into Vercel and it is live.",
  },
  {
    title: "Landing page included",
    body: "Hero, benefits, steps, and FAQ shell are already here.",
  },
];

const steps = [
  {
    n: "1",
    title: "Pick a direction",
    body: "Choose what to build. The meme generator proposal is one option.",
  },
  {
    n: "2",
    title: "Build on the base",
    body: "Replace the placeholder sections and add the real features.",
  },
  {
    n: "3",
    title: "Deploy and share",
    body: "Push to Vercel, send the link to real users, watch what happens.",
  },
];

const faqs = [
  {
    q: "What is this?",
    a: "A starter base for the Merry Shipmas hackathon: Next.js, Convex, and a landing page shell.",
  },
  {
    q: "What stack does it use?",
    a: "Next.js App Router with TypeScript and Tailwind, Convex for the backend, Vercel for hosting.",
  },
  {
    q: "How do I run it locally?",
    a: "Copy .env.local.example to .env.local, run npx convex dev, then npm run dev.",
  },
  {
    q: "What do I build next?",
    a: "Pick a direction, replace the placeholder sections, and ship it.",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-full flex-col bg-ink text-white">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <a href="#" className="title-2 text-white">
            Shipmas
          </a>
          <a
            href="#how-it-works"
            className="button-md rounded-lg bg-accent px-3 py-2 text-ink transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]"
          >
            Start building
          </a>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-[680px] px-4 pt-24 pb-16 text-center">
          <h1 className="heading-1 bg-gradient-to-r from-white to-[#9b9b9b] bg-clip-text text-transparent">
            A small app, shipped in a week.
          </h1>
          <p className="body-2 mx-auto mt-6 max-w-[680px] text-muted">
            Shipmas base: Next.js and Convex wired up, with a landing page
            ready for whatever you build next.
          </p>
          <div className="mt-8">
            <a
              href="#how-it-works"
              className="button-md inline-block rounded-lg bg-accent px-3 py-2 text-ink transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]"
            >
              Start building
            </a>
          </div>
          <p className="caption-2 mt-6 text-muted">
            Built during Merry Shipmas · Dec 13–20, 2026
          </p>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-16">
          <TaglineReveal
            lines={["Ship something real.", "Share it with everyone."]}
          />
        </section>

        <section id="why" className="mx-auto max-w-3xl px-4 py-16">
          <h2 className="heading-3">Why start here</h2>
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
          <h2 className="heading-3">Ready when you are.</h2>
          <div className="mt-8">
            <a
              href="#how-it-works"
              className="button-md inline-block rounded-lg bg-accent px-3 py-2 text-ink transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]"
            >
              Start building
            </a>
          </div>
          <p className="caption-2 mt-6 text-muted">
            Free tiers only, no card required.
          </p>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-6">
          <p className="caption-4 text-muted">Shipmas base · Built Dec 2026</p>
          <a href="#" className="caption-4 text-muted hover:text-white">
            Back to top
          </a>
        </div>
      </footer>
    </div>
  );
}
