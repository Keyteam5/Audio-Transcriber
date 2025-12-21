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
    update: {
      method: "PATCH" as const,
      path: "/api/transcripts/:id",
      input: z.object({ transcription: z.string() }),
      responses: {
        200: z.custom<typeof transcripts.$inferSelect>(),
        404: z.object({ message: z.string() }),
      },
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/transcripts/:id",
      responses: {
        200: z.object({ success: z.boolean() }),
        404: z.object({ message: z.string() }),
      },
    },
    deleteAll: {
      method: "DELETE" as const,
      path: "/api/transcripts",
      responses: {
        200: z.object({ success: z.boolean() }),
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
  ai: {
    chat: {
      method: "POST" as const,
      path: "/api/ai/chat",
      input: z.object({
        transcriptContent: z.string(),
        userMessage: z.string(),
      }),
      responses: {
        200: z.object({ response: z.string() }),
        500: z.object({ error: z.string() }),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
