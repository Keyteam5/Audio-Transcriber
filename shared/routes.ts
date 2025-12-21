import { z } from "zod";
import { insertSettingsSchema, transcripts, settings } from "./schema";

export const api = {
  transcripts: {
    list: {
      method: "GET" as const,
      path: "/api/transcripts",
      responses: {
        200: z.array(z.custom<typeof transcripts.$inferSelect>()),
      },
    },
    upload: {
      method: "POST" as const,
      path: "/api/upload",
      // input is FormData, not strictly typed here for Zod
      responses: {
        200: z.object({ message: z.string(), count: z.number() }),
        400: z.object({ message: z.string() }),
      },
    },
    get: {
      method: "GET" as const,
      path: "/api/transcripts/:id",
      responses: {
        200: z.custom<typeof transcripts.$inferSelect>(),
        404: z.object({ message: z.string() }),
      },
    },
  },
  settings: {
    get: {
      method: "GET" as const,
      path: "/api/settings",
      responses: {
        200: z.custom<typeof settings.$inferSelect>(),
      },
    },
    update: {
      method: "POST" as const,
      path: "/api/settings",
      input: z.object({ systemPrompt: z.string() }),
      responses: {
        200: z.custom<typeof settings.$inferSelect>(),
      },
    },
  },
};
