"use client";

import { Button } from "@/components/ui/button";
import { StatusPage } from "@/components/ui/status-page";
import { useEffect } from "react";

export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage
      title="Something went wrong"
      description={
        error.digest
          ? `This page failed to load. Reference: ${error.digest}`
          : "This page failed to load."
      }
      action={
        <Button type="button" size="sm" onClick={() => retry()}>
          Try again
        </Button>
      }
    />
  );
}
