"use client";

import ShareButton from "./components/ShareButton";
import TaglineReveal from "./components/TaglineReveal";
import TrialFinder from "./components/TrialFinder";
import { LanguageToggle, useLanguage } from "./lib/i18n";

// TrialCover landing page. Copy describes only what the product does:
// deadline + work direction in, verified free-trial options out, with
// card and auto-renewal risks flagged. No invented stats or testimonials.
// All copy lives in app/lib/i18n.tsx (English / Simplified Chinese);
// prerender is English, the saved/browser language applies after
// hydration.

export default function Home() {
  const { lang, t } = useLanguage();

  return (
    <div className="flex min-h-full flex-col bg-ink text-white">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <a href="#" className="title-2 text-white">
            TrialCover
          </a>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ShareButton label={t.share} />
            <a
              href="#find"
              className="button-md rounded-lg bg-accent px-3 py-2 text-ink transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]"
            >
              {t.findMyTrial}
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-[680px] px-4 pt-24 pb-16 text-center">
          <h1 className="heading-1 bg-gradient-to-r from-white to-[#9b9b9b] bg-clip-text text-transparent">
            {t.heroTitle}
          </h1>
          <p className="body-2 mx-auto mt-6 max-w-[680px] text-muted">
            {t.heroBody}
          </p>
          <div className="mt-8">
            <a
              href="#find"
              className="button-md inline-block rounded-lg bg-accent px-3 py-2 text-ink transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]"
            >
              {t.heroCta}
            </a>
          </div>
          <p className="caption-2 mt-6 text-muted">{t.heroCaption}</p>
        </section>

        <section id="find" className="mx-auto max-w-3xl scroll-mt-8 px-4 py-8">
          <h2 className="heading-3">{t.findHeading}</h2>
          <p className="body-3 mt-3 text-muted">{t.findSub}</p>
          <div className="mt-6">
            <TrialFinder />
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-16">
          <TaglineReveal key={lang} lines={t.tagline} />
        </section>

        <section id="why" className="mx-auto max-w-3xl px-4 py-16">
          <h2 className="heading-3">{t.whyHeading}</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {t.benefits.map((b) => (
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
          <h2 className="heading-3">{t.howHeading}</h2>
          <ol className="mt-8 space-y-6">
            {t.steps.map((s) => (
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
          <h2 className="heading-3">{t.faqHeading}</h2>
          <div className="mt-8 space-y-6">
            {t.faqs.map((f) => (
              <div key={f.q}>
                <h3 className="title-2">{f.q}</h3>
                <p className="body-3 mt-1 text-muted">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h2 className="heading-3">{t.finalHeading}</h2>
          <div className="mt-8">
            <a
              href="#find"
              className="button-md inline-block rounded-lg bg-accent px-3 py-2 text-ink transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]"
            >
              {t.heroCta}
            </a>
          </div>
          <p className="caption-2 mt-6 text-muted">{t.finalCaption}</p>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-6">
          <p className="caption-4 text-muted">{t.footer}</p>
          <a href="#" className="caption-4 text-muted hover:text-white">
            {t.backToTop}
          </a>
        </div>
      </footer>
    </div>
  );
}
