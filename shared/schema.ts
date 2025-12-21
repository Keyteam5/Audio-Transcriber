import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const transcripts = pgTable("transcripts", {
  id: serial("id").primaryKey(),
  fileName: text("file_name").notNull(),
  creationTime: timestamp("creation_time").defaultNow().notNull(),
  transcription: text("transcription"),
  status: text("status").notNull().default("processing"), // "processing" | "completed" | "error"
  errorMessage: text("error_message"),
});

export const updateTranscriptTranscriptionSchema = z.object({
  transcription: z.string(),
});

export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(), // e.g., 'transcription_config'
  systemPrompt: text("system_prompt").notNull(),
});

export const insertTranscriptSchema = createInsertSchema(transcripts).omit({ 
  id: true, 
  creationTime: true,
  status: true,
  errorMessage: true 
});

export const insertSettingsSchema = createInsertSchema(settings).omit({ id: true });

export type Transcript = typeof transcripts.$inferSelect;
export type InsertTranscript = z.infer<typeof insertTranscriptSchema>;
export type Setting = typeof settings.$inferSelect;
export type InsertSetting = z.infer<typeof insertSettingsSchema>;
