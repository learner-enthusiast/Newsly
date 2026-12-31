"use client";

import { PageBanner } from "@/components/mascots/PageBanner";
import {
  NewsletterForm,
  toCreatePayload,
  type NewsletterFormValues,
} from "@/components/newsletter/NewsletterForm";
import { useUser } from "@clerk/nextjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

function defaultValues(): NewsletterFormValues {
  return {
    name: "My morning briefing",
    scope: "local",
    location: "Hyderabad, Telangana, India",
    coords: null,
    categories: [],
    customQuery: "",
    storyCount: 5,
    frequency: "WEEKDAYS",
    sendTimeLocal: "08:00",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    dayOfWeek: 1,
    dayOfMonth: 1,
  };
}

export default function NewNewsletterPage() {
  const router = useRouter();
  const { user } = useUser();
  const email = user?.primaryEmailAddress?.emailAddress ?? "";
  const [initialValues] = useState(defaultValues);

  async function create(values: NewsletterFormValues) {
    const response = await fetch("/api/newsletters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toCreatePayload(values, email)),
    });
    const payload = (await response.json()) as {
      newsletter?: { id: string };
      error?: string;
    };
    if (!response.ok) {
      throw new Error(payload.error ?? "Could not create newsletter");
    }
    toast.success("Newsletter created");
    router.push("/newsletters");
  }

  return (
    <div className="mx-auto w-full min-h-0 max-w-6xl px-4 pt-4 pb-28 max-sm:pb-14 md:px-6 lg:pb-10">
      <PageBanner
        who="megha"
        title="Create newsletter"
        lead="A research-backed briefing, flown to your inbox on your schedule."
        above={
          <>
              <Link href="/newsletters" className="underline-offset-4 hover:underline">
                Newsletters
              </Link>{" "}
              / New
            </>
        }
      />

      <NewsletterForm
        formId="new-newsletter-form"
        initialValues={initialValues}
        email={email}
        emailBadge="From your account"
        submitLabel="Create newsletter"
        submittingLabel="Creating…"
        nextSendLabel="First email"
        onSubmit={create}
      />
    </div>
  );
}
