import { ApiDocsIntro } from "@/components/docs/ApiDocsIntro";
import { ApiReference } from "@/components/docs/ApiReference";
import { pageMetadata } from "@/lib/seo/metadata";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata({
  title: "API reference",
  description:
    "Newsly REST API (Pro): news briefings, stock research, instrument search and newsletters.",
  path: "/docs/api",
});

export default function ApiDocsPage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <ApiDocsIntro />
      <ApiReference specUrl="/api/v1/openapi.json" />
    </div>
  );
}
