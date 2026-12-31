import { deleteExpiredToolCalls } from "@/clients/callTool";
import { inngest } from "@/clients/inngestClient";
import { deleteExpiredIdempotencyKeys } from "@/lib/api/v1/idempotency";
import { deleteOldRateLimitWindows } from "@/lib/api/v1/rateLimit";
import { deleteBriefsBefore } from "@/repositories/brief";

/** With the other daily jobs, so the database wakes once for all of them. */
export const API_MAINTENANCE_CRON = "30 0 * * *";

const RATE_LIMIT_RETENTION_MS = 2 * 24 * 60 * 60 * 1000;
const BRIEF_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

/** Daily: drop old rate-limit windows, expired idempotency keys, expired cached pages and old briefs. */
export const apiMaintenanceFunction = inngest.createFunction(
  {
    id: "api-v1-maintenance",
    name: "Public API maintenance",
    triggers: [{ cron: API_MAINTENANCE_CRON }],
  },
  async ({ step }) => {
    const rateLimitWindows = await step.run("delete-old-rate-limit-windows", () =>
      deleteOldRateLimitWindows(new Date(Date.now() - RATE_LIMIT_RETENTION_MS)),
    );
    const idempotencyKeys = await step.run("delete-expired-idempotency-keys", () =>
      deleteExpiredIdempotencyKeys(),
    );
    const cachedToolCalls = await step.run("delete-expired-tool-calls", () =>
      deleteExpiredToolCalls(),
    );
    const dailyBriefs = await step.run("delete-old-briefs", () =>
      deleteBriefsBefore(new Date(Date.now() - BRIEF_RETENTION_MS)),
    );
    return { rateLimitWindows, idempotencyKeys, cachedToolCalls, dailyBriefs };
  },
);
