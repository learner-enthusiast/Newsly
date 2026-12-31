import { SearchView } from "@/components/search/SearchView";
import { privatePageMetadata } from "@/lib/seo/metadata";
import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";

export const metadata: Metadata = privatePageMetadata(
  "Search",
  "Search stories, chats and research reports.",
);

type SearchPageProps = {
  searchParams: Promise<{ q?: string | string[] }>;
};

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const [{ q }, { userId }] = await Promise.all([searchParams, auth()]);
  const query = (Array.isArray(q) ? q[0] : q)?.trim() ?? "";
  return (
    <main className="min-h-0 flex-1 overflow-y-auto bg-background">
      <SearchView key={query} query={query} signedIn={userId != null} />
    </main>
  );
}
