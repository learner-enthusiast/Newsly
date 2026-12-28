import { Inngest, type ClientOptions, type InngestFunction } from "inngest";
import { serve as serveInngest } from "inngest/next";
import { z } from "zod";
import { NeatlogsInngestMiddleware } from "@/lib/observability/inngestMiddleware";

const inngestClientOptionsSchema = z.object({
  id: z.string().min(1).optional(),
  eventKey: z.string().min(1).optional(),
  isDev: z.boolean().optional(),
});

export type InngestClientOptions = z.input<typeof inngestClientOptionsSchema> &
  Omit<ClientOptions, "id" | "eventKey" | "isDev">;

export function createInngestClient(options: InngestClientOptions = {}) {
  const parsed = inngestClientOptionsSchema.parse({
    // `||`: a key left blank in the env file counts as unset.
    id: options.id ?? (process.env.INNGEST_APP_ID?.trim() || undefined),
    eventKey: options.eventKey ?? (process.env.INNGEST_EVENT_KEY?.trim() || undefined),
    isDev: options.isDev,
  });

  const client = new Inngest({
    middleware: [NeatlogsInngestMiddleware],
    ...options,
    id: parsed.id ?? "my-app",
    eventKey: parsed.eventKey,
    isDev: parsed.isDev,
  });

  return {
    client,
    createFunction: client.createFunction.bind(client),
    send: client.send.bind(client),
    serve(functions: InngestFunction.Like[] = []) {
      // Steps can run for minutes. Streaming sends a heartbeat meanwhile, so a proxy
      // with a response timeout (Heroku: 30 s) does not cut the request off.
      return serveInngest({ client, functions, streaming: true });
    },
  };
}

export const inngestClient = createInngestClient();
export const inngest = inngestClient.client;
