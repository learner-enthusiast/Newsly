import { Resend } from "resend";
import { appBaseUrl } from "@/lib/api/v1/baseUrl";

let client: Resend | null = null;

export function getResendClient(): Resend {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey?.trim()) {
    throw new Error("RESEND_API_KEY is not configured");
  }
  client ??= new Resend(apiKey);
  return client;
}

export function getEmailFromAddress(): string {
  const from = process.env.EMAIL_FROM?.trim();
  if (!from) {
    throw new Error("EMAIL_FROM is not configured");
  }
  return from;
}

export function getAppUrl(): string {
  if (!process.env.APP_URL?.trim() && !process.env.NEXT_PUBLIC_APP_URL?.trim()) {
    throw new Error("APP_URL is not configured");
  }
  // Adds the scheme when missing: "example.com/…" is a broken link in an email.
  return appBaseUrl();
}
