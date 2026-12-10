"use client";

import { ConvexReactClient, ConvexProvider } from "convex/react";
import type { ReactNode } from "react";

// NEXT_PUBLIC_CONVEX_URL comes from .env.local (see .env.local.example).
// Until `npx convex dev` is run against a real deployment, this is a
// placeholder URL and no data syncs; the page renders without queries.
const convex = new ConvexReactClient(
  process.env.NEXT_PUBLIC_CONVEX_URL as string
);

export default function ConvexClientProvider({
  children,
}: {
  children: ReactNode;
}) {
  return <ConvexProvider client={convex}>{children}</ConvexProvider>;
}
