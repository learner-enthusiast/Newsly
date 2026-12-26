import { FeatureRequestPageContent } from "@/components/marketing/FeatureRequestPageContent";
import { pageMetadata } from "@/lib/seo/metadata";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata({
  title: "Feature requests",
  description: "Suggest features and improvements for Newsly on GitHub.",
  path: "/feature-request",
});

export default function FeatureRequestPage() {
  return <FeatureRequestPageContent />;
}
