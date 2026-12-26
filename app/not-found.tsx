import { StatusPage } from "@/components/ui/status-page";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <StatusPage
      title="We couldn’t find that page"
      description="The link may be out of date, or the page may have moved."
    />
  );
}
