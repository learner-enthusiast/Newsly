import { LandingStory } from "@/components/landing/story/LandingStory";
import { JsonLd } from "@/components/seo/JsonLd";
import { appBaseUrl } from "@/lib/api/v1/baseUrl";
import { pageMetadata, SITE_DESCRIPTION } from "@/lib/seo/metadata";
import { siteStructuredData } from "@/lib/seo/structuredData";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata({
  title: "Newsly — Know it first",
  absoluteTitle: true,
  description: SITE_DESCRIPTION,
  path: "/",
});

export default function LandingPage() {
  return (
    <>
      <JsonLd data={siteStructuredData(appBaseUrl())} />
      <LandingStory />
    </>
  );
}
