"use client";

import { useEffect, useRef, useState } from "react";

// Tagline reveal (landing-page-design B11): each word fades from
// ~30% opacity to full colour as it enters the viewport, one word
// at a time in reading order. Respects prefers-reduced-motion by
// rendering the final state immediately.
export default function TaglineReveal({ lines }: { lines: string[] }) {
  const words = lines.flatMap((line) => line.split(" "));
  const [visibleCount, setVisibleCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisibleCount(words.length);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          let i = 0;
          const timer = window.setInterval(() => {
            i += 1;
            setVisibleCount(i);
            if (i >= words.length) window.clearInterval(timer);
          }, 90);
          observer.disconnect();
        }
      },
      { threshold: 0.4 }
    );
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={ref} aria-label={lines.join(" ")}>
      {lines.map((line, lineIndex) => (
        <span key={lineIndex} className="heading-3 block text-wrap-balance">
          {line.split(" ").map((word, wordIndex) => {
            const index =
              lines.slice(0, lineIndex).join(" ").split(" ").filter(Boolean)
                .length + wordIndex;
            return (
              <span
                key={wordIndex}
                className="inline-block transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ opacity: index < visibleCount ? 1 : 0.3 }}
              >
                {word}
                {"\u00A0"}
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
}
