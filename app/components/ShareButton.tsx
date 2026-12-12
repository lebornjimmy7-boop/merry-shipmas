"use client";

import { useState } from "react";

const SHARE_TITLE = "TrialCover — free trials that cover your deadline";
const SHARE_TEXT =
  "Tell it your deadline, it finds free trials that cover you through that day and flags card/auto-renew traps";
const SHARE_URL = "https://merry-shipmas-ochre.vercel.app";

// Share TrialCover: native share sheet where available, otherwise
// copy the link with inline "Link copied" feedback.
export default function ShareButton({ label = "Share TrialCover" }: { label?: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({
          title: SHARE_TITLE,
          text: SHARE_TEXT,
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
      className="button-md rounded-lg border border-line px-3 py-2 text-white transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]"
    >
      {copied ? "Link copied" : label}
    </button>
  );
}
