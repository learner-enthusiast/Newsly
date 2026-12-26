"use client";

import { useEffect } from "react";

/** Replaces the root layout when it fails, so global styles are not available here. */
export default function GlobalError({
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
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "20vh 16px", textAlign: "center" }}>
        <title>Something went wrong — Newsly</title>
        <h1>Something went wrong</h1>
        <p>
          Newsly failed to load.
          {error.digest ? ` Reference: ${error.digest}` : null}
        </p>
        <button type="button" onClick={() => retry()}>
          Try again
        </button>
      </body>
    </html>
  );
}
