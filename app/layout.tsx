import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ConvexClientProvider from "./ConvexClientProvider";
import { LanguageProvider } from "./lib/i18n";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://merry-shipmas-ochre.vercel.app"),
  title: "TrialCover — free trials that cover your deadline",
  description:
    "Enter a deadline and what you are working on. TrialCover finds free trials and free tiers that last through that date, with card and auto-renewal traps flagged.",
  openGraph: {
    title: "TrialCover — free trials that cover your deadline",
    description:
      "Tell it your deadline, it finds free trials that cover you through that day and flags card/auto-renew traps.",
    url: "https://merry-shipmas-ochre.vercel.app",
    siteName: "TrialCover",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "TrialCover — free trials that cover your deadline",
    description:
      "Tell it your deadline, it finds free trials that cover you through that day and flags card/auto-renew traps.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ConvexClientProvider>
          <LanguageProvider>{children}</LanguageProvider>
        </ConvexClientProvider>
      </body>
    </html>
  );
}
