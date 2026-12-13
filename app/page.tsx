"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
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
//
// Gate experience (owner idea, hybrid): hero doors part on load,
// full-screen sections reveal on scroll like opening rooms — but the
// finder path stays one direct click, and scroll-snap is proximity
// only (finder/results excluded) so scrolling is never trapped.

function Reveal({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.18 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`reveal ${visible ? "is-visible" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

export default function Home() {
  const { lang, t } = useLanguage();
  const [flash, setFlash] = useState(false);

  // CTA: quick light-flash, then scroll to the finder. Fast and
  // never blocking; reduced-motion goes straight there.
  const goToFinder = (e: React.MouseEvent) => {
    const target = document.getElementById("find");
    if (!target) return;
    e.preventDefault();
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (!reduced) {
      setFlash(true);
      window.setTimeout(() => setFlash(false), 600);
    }
    target.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "start",
    });
    window.history.replaceState(null, "", "#find");
  };

  const ctaClass =
    "button-md btn-shine inline-block rounded-lg bg-accent px-5 py-3 text-ink shadow-[0_0_28px_rgba(125,211,252,0.35)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_0_40px_rgba(125,211,252,0.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]";

  return (
    <div className="flex min-h-full flex-col bg-ink text-white">
      {flash && <div aria-hidden="true" className="gate-flash" />}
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
              onClick={goToFinder}
              className="button-md btn-shine rounded-lg bg-accent px-3 py-2 text-ink shadow-[0_0_20px_rgba(125,211,252,0.25)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white hover:shadow-[0_0_28px_rgba(125,211,252,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]"
            >
              {t.findMyTrial}
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Gate hero: full viewport, doors part on load. */}
        <section className="gate-section relative flex min-h-svh items-center overflow-hidden px-4 py-16 text-center">
          <div aria-hidden="true" className="hero-grid absolute inset-0" />
          <div
            aria-hidden="true"
            className="aurora aurora-a -top-32 left-[8%] h-80 w-80"
          />
          <div
            aria-hidden="true"
            className="aurora aurora-b -right-10 -bottom-40 h-96 w-96"
          />
          <div className="portal-frame relative mx-auto w-full max-w-[760px] px-6 py-14 sm:px-12">
            <h1
              className="heading-1 hero-title rise-in"
              style={{ animationDelay: "550ms" }}
            >
              {t.heroTitle}
            </h1>
            <p
              className="body-2 rise-in mx-auto mt-6 max-w-[680px] text-muted"
              style={{ animationDelay: "700ms" }}
            >
              {t.heroBody}
            </p>
            <div className="rise-in mt-8" style={{ animationDelay: "850ms" }}>
              <a href="#find" onClick={goToFinder} className={ctaClass}>
                {t.heroCta}
              </a>
            </div>
            <p
              className="caption-2 rise-in mt-6 text-muted"
              style={{ animationDelay: "1000ms" }}
            >
              {t.heroCaption}
            </p>
          </div>
          <div aria-hidden="true" className="gate-door gate-door-left" />
          <div aria-hidden="true" className="gate-door gate-door-right" />
          <div aria-hidden="true" className="gate-seam" />
        </section>

        {/* Finder: the portal destination. No snap, logic untouched. */}
        <section id="find" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-8">
          <div className="portal-frame px-4 py-8 sm:px-8">
            <h2 className="heading-3">{t.findHeading}</h2>
            <p className="body-3 mt-3 text-muted">{t.findSub}</p>
            <div className="mt-6">
              <TrialFinder />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-16">
          <TaglineReveal key={lang} lines={t.tagline} />
        </section>

        <section
          id="why"
          className="gate-section section-glow-a flex min-h-svh items-center px-4 py-16"
        >
          <Reveal className="mx-auto w-full max-w-3xl">
            <h2 className="heading-3 reveal-item">{t.whyHeading}</h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {t.benefits.map((b, i) => (
                <div
                  key={b.title}
                  className="benefit-card reveal-item rounded-2xl border border-line bg-surface p-4"
                  style={{ "--d": `${120 + i * 140}ms` } as React.CSSProperties}
                >
                  <h3 className="title-2">{b.title}</h3>
                  <p className="body-3 mt-2 text-muted">{b.body}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </section>

        <section
          id="how-it-works"
          className="gate-section section-glow-b flex min-h-svh items-center px-4 py-16"
        >
          <Reveal className="mx-auto w-full max-w-3xl">
            <h2 className="heading-3 reveal-item">{t.howHeading}</h2>
            <ol className="mt-8 space-y-6">
              {t.steps.map((s, i) => (
                <li
                  key={s.n}
                  className="reveal-item flex gap-4"
                  style={{ "--d": `${120 + i * 140}ms` } as React.CSSProperties}
                >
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
          </Reveal>
        </section>

        <section
          id="faq"
          className="gate-section section-glow-c flex min-h-svh items-center px-4 py-16"
        >
          <Reveal className="mx-auto w-full max-w-3xl">
            <h2 className="heading-3 reveal-item">{t.faqHeading}</h2>
            <div className="mt-8 space-y-6">
              {t.faqs.map((f, i) => (
                <div
                  key={f.q}
                  className="reveal-item border-l-2 border-line pl-4 transition-colors duration-300 hover:border-accent/60"
                  style={{ "--d": `${120 + i * 120}ms` } as React.CSSProperties}
                >
                  <h3 className="title-2">{f.q}</h3>
                  <p className="body-3 mt-1 text-muted">{f.a}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </section>

        <section className="gate-section final-glow flex min-h-svh items-center px-4 py-16 text-center">
          <Reveal className="mx-auto w-full max-w-3xl">
            <h2 className="heading-3 reveal-item">{t.finalHeading}</h2>
            <div
              className="reveal-item mt-8"
              style={{ "--d": "160ms" } as React.CSSProperties}
            >
              <a href="#find" onClick={goToFinder} className={ctaClass}>
                {t.heroCta}
              </a>
            </div>
            <p
              className="caption-2 reveal-item mt-6 text-muted"
              style={{ "--d": "300ms" } as React.CSSProperties}
            >
              {t.finalCaption}
            </p>
          </Reveal>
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
