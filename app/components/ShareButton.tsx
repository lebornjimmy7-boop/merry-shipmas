"use client";

import { useState } from "react";
import { useLanguage } from "../lib/i18n";

const SHARE_URL = "https://merry-shipmas-ochre.vercel.app";

// Share TrialCover: native share sheet where available, otherwise
// copy the link with inline "Link copied" feedback.
export default function ShareButton({ label }: { label?: string }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  async function share() {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({
          title: t.shareTitle,
          text: t.shareText,
          url: SHARE_URL,
        });
        return;
      } catch {
        // User dismissed the sheet, or share failed: fall through to copy.
      }
    }
    try {
      await navigator.clipboard.writeText(SHARE_URL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable; nothing else sensible to do silently.
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className="button-md rounded-lg border border-line px-3 py-2 text-white transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-px hover:border-accent hover:shadow-[0_0_18px_rgba(125,211,252,0.18)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]"
    >
      {copied ? t.linkCopied : (label ?? t.share)}
    </button>
  );
}
