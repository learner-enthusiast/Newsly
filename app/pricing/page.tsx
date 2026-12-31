import { PricingPageContent } from "@/components/billing/PricingPageContent";
import { StaticMarketingPage } from "@/components/marketing/StaticMarketingPage";
import { getAuthenticatedUser } from "@/lib/auth";
import { pageMetadata } from "@/lib/seo/metadata";
import { getProRenewal } from "@/services/billing/proSubscription";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata({
  title: "Pricing",
  description:
    "Compare Newsly Free and Pro: source-backed news briefings and research chat for free, with stock, ETF and mutual fund reports and API access on Pro.",
  path: "/pricing",
});

export default async function PricingPage() {
  const user = await getAuthenticatedUser();
  const renewal = user ? await getProRenewal(user.id) : null;

  return (
    <StaticMarketingPage
      eyebrow="Plans"
      title="Free to start. Pro when you need more."
      lead="News generation takes research time — Pro unlocks extended workflows while you keep the same source-backed briefings and chat."
      className="max-w-4xl"
    >
      <PricingPageContent initialPlan={user?.plan ?? null} renewal={renewal} />
    </StaticMarketingPage>
  );
}
