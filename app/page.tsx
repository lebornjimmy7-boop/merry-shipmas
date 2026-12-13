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
      <header className="sticky top-0 z-40 border-b border-line bg-ink/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <a href="#" className="title-2 flex items-center gap-2 text-white">
            <span
              aria-hidden="true"
              className="h-2 w-2 animate-pulse rounded-full bg-accent shadow-[0_0_10px_rgba(125,211,252,0.9)]"
            />
            TrialCover
          </a>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ShareButton label={t.share} />
            <a
              href="#find"
              className="button-md btn-shine rounded-lg bg-accent px-3 py-2 text-ink shadow-[0_0_20px_rgba(125,211,252,0.25)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white hover:shadow-[0_0_28px_rgba(125,211,252,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]"
            >
              {t.findMyTrial}
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden px-4 pt-24 pb-16 text-center">
          <div aria-hidden="true" className="hero-grid absolute inset-0" />
          <div
            aria-hidden="true"
            className="aurora aurora-a -top-32 left-[8%] h-80 w-80"
          />
          <div
            aria-hidden="true"
            className="aurora aurora-b -right-10 -bottom-40 h-96 w-96"
          />
          <div className="relative mx-auto max-w-[680px]">
            <h1 className="heading-1 hero-title rise-in">{t.heroTitle}</h1>
            <p
              className="body-2 rise-in mx-auto mt-6 max-w-[680px] text-muted"
              style={{ animationDelay: "120ms" }}
            >
              {t.heroBody}
            </p>
            <div className="rise-in mt-8" style={{ animationDelay: "240ms" }}>
              <a
                href="#find"
                className="button-md btn-shine inline-block rounded-lg bg-accent px-5 py-3 text-ink shadow-[0_0_28px_rgba(125,211,252,0.35)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_0_40px_rgba(125,211,252,0.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]"
              >
                {t.heroCta}
              </a>
            </div>
            <p
              className="caption-2 rise-in mt-6 text-muted"
              style={{ animationDelay: "360ms" }}
            >
              {t.heroCaption}
            </p>
          </div>
        </section>

        <section id="find" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-8">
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
                className="benefit-card rounded-2xl border border-line bg-surface p-4"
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
                <span className="title-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-accent/40 text-accent shadow-[0_0_16px_rgba(125,211,252,0.18)]">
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
              <div
                key={f.q}
                className="border-l-2 border-line pl-4 transition-colors duration-300 hover:border-accent/60"
              >
                <h3 className="title-2">{f.q}</h3>
                <p className="body-3 mt-1 text-muted">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="final-glow mx-auto max-w-3xl px-4 py-16 text-center">
          <h2 className="heading-3">{t.finalHeading}</h2>
          <div className="mt-8">
            <a
              href="#find"
              className="button-md btn-shine inline-block rounded-lg bg-accent px-5 py-3 text-ink shadow-[0_0_28px_rgba(125,211,252,0.35)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_0_40px_rgba(125,211,252,0.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]"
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
          <a
            href="#"
            className="caption-4 text-muted transition-colors duration-300 hover:text-white"
          >
            {t.backToTop}
          </a>
        </div>
      </footer>
    </div>
  );
}
