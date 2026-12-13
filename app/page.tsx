"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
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
// Paged "doors" experience (owner clarification 2026-12-13): no
// scrolling through sections — one full-screen page at a time, click
// to open the next door. Pages: hero gate, how it works, why,
// finder, FAQ + final CTA. The hero primary CTA (and header button)
// jumps straight to the finder page in one click, so the fast path
// is never gated. #find deep-links to the finder page. All pages
// stay mounted (finder state survives navigation); only the active
// page is visible, and long content scrolls inside its page.

const PAGE_COUNT = 5;
const FINDER_PAGE = 3;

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
  const [page, setPage] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [sweep, setSweep] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const goTo = useCallback((next: number) => {
    setPage((current) => {
      const target = Math.min(PAGE_COUNT - 1, Math.max(0, next));
      if (target === current) return current;
      setDirection(target > current ? 1 : -1);
      setSweep((s) => s + 1);
      window.history.replaceState(
        null,
        "",
        target === FINDER_PAGE
          ? "#find"
          : window.location.pathname + window.location.search,
      );
      return target;
    });
  }, []);

  // Deep link: #find opens the finder page directly.
  useEffect(() => {
    if (window.location.hash === "#find") setPage(FINDER_PAGE);
  }, []);

  // Keyboard ←/→ paging, ignored while typing in the finder.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.tagName === "SELECT" ||
          el.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowRight") goTo(page + 1);
      if (e.key === "ArrowLeft") goTo(page - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [page, goTo]);

  const goToFinder = (e: React.MouseEvent) => {
    e.preventDefault();
    goTo(FINDER_PAGE);
  };

  // Swipe paging: horizontal-dominant swipes only, never starting on
  // an interactive element (finder inputs/buttons stay untouched).
  const onTouchStart = (e: React.TouchEvent) => {
    const el = e.target as HTMLElement;
    if (el.closest("input, textarea, select, button, a, label")) {
      touchStart.current = null;
      return;
    }
    const touch = e.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      goTo(page + (dx < 0 ? 1 : -1));
    }
  };

  const ctaClass =
    "button-md btn-shine inline-block rounded-lg bg-accent px-5 py-3 text-ink shadow-[0_0_28px_rgba(125,211,252,0.35)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_0_40px_rgba(125,211,252,0.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]";
  const ghostClass =
    "button-md inline-block rounded-lg border border-line px-5 py-3 text-white transition-all duration-300 hover:border-accent/60 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]";

  const pageClass = (index: number) =>
    `absolute inset-0 overflow-y-auto overscroll-contain ${
      page === index
        ? direction === 1
          ? "page-enter-next"
          : "page-enter-prev"
        : "hidden"
    }`;

  const pageProps = (index: number) => ({
    "aria-hidden": page !== index,
    inert: page !== index ? true : undefined,
  });

  return (
    <div className="flex h-svh flex-col bg-ink text-white">
      {sweep > 0 && (
        <div
          key={sweep}
          aria-hidden="true"
          className={`door-sweep ${direction === 1 ? "" : "door-sweep-rev"}`}
        />
      )}
      <header className="z-40 shrink-0 border-b border-line bg-ink/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <button
            type="button"
            onClick={() => goTo(0)}
            className="title-2 flex min-h-11 items-center gap-2 text-white"
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 animate-pulse rounded-full bg-accent shadow-[0_0_10px_rgba(125,211,252,0.9)]"
            />
            TrialCover
          </button>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ShareButton label={t.share} />
            <a
              href="#find"
              onClick={goToFinder}
              className="button-md btn-shine flex min-h-11 items-center rounded-lg bg-accent px-3 py-2 text-ink shadow-[0_0_20px_rgba(125,211,252,0.25)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white hover:shadow-[0_0_28px_rgba(125,211,252,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]"
            >
              {t.findMyTrial}
            </a>
          </div>
        </div>
      </header>

      <main
        className="relative flex-1 overflow-hidden"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {/* Page 1: gate hero. Primary CTA straight to finder;
            secondary opens the next door (how it works). */}
        <section
          {...pageProps(0)}
          aria-label={t.pageNames[0]}
          className={pageClass(0)}
        >
          <div className="relative flex min-h-full items-center overflow-hidden px-4 py-10 text-center">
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
              <div
                className="rise-in mt-8 flex flex-wrap items-center justify-center gap-3"
                style={{ animationDelay: "850ms" }}
              >
                <a href="#find" onClick={goToFinder} className={ctaClass}>
                  {t.heroCta}
                </a>
                <button
                  type="button"
                  onClick={() => goTo(1)}
                  className={ghostClass}
                >
                  {t.heroNext} →
                </button>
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
          </div>
        </section>

        {/* Page 2: how it works. */}
        <section
          {...pageProps(1)}
          aria-label={t.pageNames[1]}
          className={pageClass(1)}
        >
          <div className="section-glow-b flex min-h-full items-center px-4 py-10">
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
              <div
                className="reveal-item mt-10"
                style={{ "--d": "560ms" } as React.CSSProperties}
              >
                <a href="#find" onClick={goToFinder} className={ctaClass}>
                  {t.heroCta}
                </a>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Page 3: why / benefits, with the tagline. */}
        <section
          {...pageProps(2)}
          aria-label={t.pageNames[2]}
          className={pageClass(2)}
        >
          <div className="section-glow-a flex min-h-full items-center px-4 py-10">
            <Reveal className="mx-auto w-full max-w-3xl">
              <div className="reveal-item">
                <TaglineReveal key={lang} lines={t.tagline} />
              </div>
              <h2
                className="heading-3 reveal-item mt-12"
                style={{ "--d": "140ms" } as React.CSSProperties}
              >
                {t.whyHeading}
              </h2>
              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                {t.benefits.map((b, i) => (
                  <div
                    key={b.title}
                    className="benefit-card reveal-item rounded-2xl border border-line bg-surface p-4"
                    style={{ "--d": `${260 + i * 140}ms` } as React.CSSProperties}
                  >
                    <h3 className="title-2">{b.title}</h3>
                    <p className="body-3 mt-2 text-muted">{b.body}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* Page 4: finder. The room scrolls internally when results
            are long; logic untouched. */}
        <section
          {...pageProps(3)}
          id="find"
          aria-label={t.pageNames[3]}
          className={pageClass(3)}
        >
          <div className="mx-auto max-w-3xl px-4 py-8">
            <div className="portal-frame px-4 py-8 sm:px-8">
              <h2 className="heading-3">{t.findHeading}</h2>
              <p className="body-3 mt-3 text-muted">{t.findSub}</p>
              <div className="mt-6">
                <TrialFinder />
              </div>
            </div>
          </div>
        </section>

        {/* Page 5: FAQ + final CTA + footer. */}
        <section
          {...pageProps(4)}
          aria-label={t.pageNames[4]}
          className={pageClass(4)}
        >
          <div className="section-glow-c flex min-h-full flex-col px-4 py-10">
            <Reveal className="mx-auto w-full max-w-3xl flex-1">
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
              <div className="final-glow mt-14 rounded-3xl px-4 py-10 text-center">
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
              </div>
            </Reveal>
            <footer className="mx-auto mt-10 flex w-full max-w-3xl items-center justify-between border-t border-line pt-6">
              <p className="caption-4 text-muted">{t.footer}</p>
              <button
                type="button"
                onClick={() => goTo(0)}
                className="caption-4 flex min-h-11 items-center text-muted transition-colors duration-300 hover:text-white"
              >
                {t.backToTop}
              </button>
            </footer>
          </div>
        </section>
      </main>

      {/* Pager bar: prev / dots + indicator / next. Thumb-reachable,
          every target at least 44px tall. */}
      <nav
        aria-label={t.pagerAria}
        className="z-40 shrink-0 border-t border-line bg-ink/90 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-3xl items-center justify-between px-2 py-1.5 sm:px-4">
          <button
            type="button"
            onClick={() => goTo(page - 1)}
            disabled={page === 0}
            className="button-md flex min-h-11 items-center gap-1 rounded-lg px-3 text-white transition-all duration-300 enabled:hover:text-accent disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            ← {t.navPrev}
          </button>
          <div className="flex items-center">
            {t.pageNames.map((name, i) => (
              <button
                key={name}
                type="button"
                onClick={() => goTo(i)}
                aria-label={t.goToPage(name)}
                aria-current={page === i ? "page" : undefined}
                className="flex h-11 w-8 items-center justify-center"
              >
                <span
                  aria-hidden="true"
                  className={`rounded-full transition-all duration-300 ${
                    page === i
                      ? "h-2 w-6 bg-accent shadow-[0_0_10px_rgba(125,211,252,0.8)]"
                      : "h-2 w-2 bg-line hover:bg-muted"
                  }`}
                />
              </button>
            ))}
            <span className="caption-2 ml-1 text-muted tabular-nums">
              {t.pageOf(page + 1, PAGE_COUNT)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => goTo(page + 1)}
            disabled={page === PAGE_COUNT - 1}
            className="button-md flex min-h-11 items-center gap-1 rounded-lg px-3 text-white transition-all duration-300 enabled:hover:text-accent disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {t.navNext} →
          </button>
        </div>
      </nav>
    </div>
  );
}
