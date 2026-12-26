import { NewsAppShell } from "@/components/news/NewsAppShell";
import { auth } from "@clerk/nextjs/server";
import { privateSectionMetadata } from "@/lib/seo/metadata";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = privateSectionMetadata("Newsletters");

export default async function NewslettersLayout({
  children,
}: {
  children: ReactNode;
}) {
  await auth.protect();
  return <NewsAppShell>{children}</NewsAppShell>;
}
