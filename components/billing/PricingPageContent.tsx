"use client";

import { ProRenewalStatus } from "@/components/billing/ProRenewalStatus";
import { UpgradeToProButton } from "@/components/billing/UpgradeToProButton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useIsProSubscriber } from "@/hooks/useIsProSubscriber";
import type { ProRenewal } from "@/services/billing/proSubscription";
import type { UserPlan } from "@/services/billing/userPlanAccess";
import { useEffect, useState } from "react";

type Catalog = {
  products: Array<{
    productId: string;
    plan: string;
    currency: string;
    amountPaise: number;
    displayAmountInr: number;
    label: string;
    description: string;
    accessDays: number;
    billingMode: string;
  }>;
};

type PricingPageContentProps = {
  initialPlan: UserPlan | null;
  renewal: ProRenewal | null;
};

export function PricingPageContent({ initialPlan, renewal }: PricingPageContentProps) {
  const { isPro, plan } = useIsProSubscriber({ initialPlan });
  const [catalog, setCatalog] = useState<Catalog | null>(null);

  useEffect(() => {
    void fetch("/api/billing/catalog")
      .then((res) => res.json())
      .then((data: Catalog) => setCatalog(data))
      .catch(() => setCatalog(null));
  }, []);

  const proProduct = catalog?.products.find((p) => p.productId === "PRO_MONTHLY");
  const renewsMonthly = proProduct?.billingMode === "subscription";

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card className="shadow-editorial">
        <CardHeader>
          <CardTitle className="font-display text-2xl">Free</CardTitle>
          <CardDescription>For browsing, chat, and daily briefings.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="font-display text-3xl">₹0</p>
          <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
            <li>Generate news briefings</li>
            <li>Research in chat</li>
            <li>Read community stories</li>
          </ul>
          {plan === "FREE" ? (
            <Badge variant="secondary">Current plan</Badge>
          ) : null}
        </CardContent>
      </Card>

      <Card className="border-accent/40 shadow-editorial">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-2xl">
            Pro
            <Badge>Recommended</Badge>
          </CardTitle>
          <CardDescription>
            {proProduct?.description ??
              "Deeper research workflows and Pro access across Newsly."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="font-display text-3xl">
            {proProduct ? `₹${proProduct.displayAmountInr}` : "—"}
            <span className="text-base font-sans text-muted-foreground">
              {" "}
              / {renewsMonthly ? "month" : `${proProduct?.accessDays ?? 30} days`}
            </span>
          </p>
          <p className="text-xs text-muted-foreground">
            {renewsMonthly
              ? "Renews every month through Razorpay until you cancel. Cancel here at any time and keep Pro for the month you paid for."
              : "One payment through Razorpay by UPI, card or netbanking. It does not renew."}
          </p>
          {isPro ? (
            <>
              <Badge variant="secondary">You&apos;re on Pro</Badge>
              {renewal ? (
                <ProRenewalStatus key={`${renewal.endsAt}${renewal.renews}`} initial={renewal} />
              ) : null}
            </>
          ) : (
            <UpgradeToProButton className="w-full sm:w-auto" />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
