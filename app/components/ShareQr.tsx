"use client";

import { useState } from "react";
import { useLanguage } from "../lib/i18n";

// Share-by-QR card. The QR image is generated server-side by
// Shelled's QR MCP via /api/qr (see app/api/qr/route.ts).
export default function ShareQr() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);

  return (
    <span className="inline-flex flex-col items-start gap-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="button-md rounded-lg border border-line px-3 py-2 text-white transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-px hover:border-accent hover:shadow-[0_0_18px_rgba(125,211,252,0.18)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]"
      >
        {t.qrShow}
      </button>
      {open && (
        <span className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-white p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/api/qr"
            alt="QR code for TrialCover"
            width={180}
            height={180}
          />
          <span className="caption-2 text-neutral-600">{t.qrScan}</span>
          <a
            href="/api/qr"
            download="trialcover-qr.svg"
            className="caption-2 font-medium text-sky-700 underline underline-offset-2"
          >
            {t.qrDownload}
          </a>
        </span>
      )}
    </span>
  );
}
