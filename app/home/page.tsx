import { NewslyDashboardPage } from "@/components/landing/NewslyDashboardPage";
import { auth } from "@clerk/nextjs/server";
import { requireAuthenticatedUser } from "@/lib/auth";
import { privatePageMetadata } from "@/lib/seo/metadata";
import type { Metadata } from "next";

export const metadata: Metadata = privatePageMetadata(
  "Your desk",
  "Pick up a story, or ask a question.",
);

/** Signed-in home (moved from `/`, which is now the public landing). */
export default async function HomePage() {
  await auth.protect();
  const user = await requireAuthenticatedUser();
  return <NewslyDashboardPage userId={user?.id ?? null} />;
}
