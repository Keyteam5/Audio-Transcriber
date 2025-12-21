import { db } from "./db";
import {
  transcripts,
  settings,
  type Transcript,
  type InsertTranscript,
  type Setting,
  type InsertSetting,
} from "@shared/schema";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  getTranscripts(): Promise<Transcript[]>;
  getTranscript(id: number): Promise<Transcript | undefined>;
  createTranscript(transcript: InsertTranscript): Promise<Transcript>;
  updateTranscriptStatus(id: number, status: string, transcription?: string, errorMessage?: string): Promise<Transcript>;
  updateTranscriptTranscription(id: number, transcription: string): Promise<Transcript>;
  deleteTranscript(id: number): Promise<void>;
  deleteAllTranscripts(): Promise<void>;
  getSettings(): Promise<Setting | undefined>;
  updateSettings(systemPrompt: string): Promise<Setting>;
}

export class DatabaseStorage implements IStorage {
  async getTranscripts(): Promise<Transcript[]> {
    return await db.select().from(transcripts).orderBy(desc(transcripts.creationTime));
  }

  async getTranscript(id: number): Promise<Transcript | undefined> {
    const [transcript] = await db
      .select()
      .from(transcripts)
      .where(eq(transcripts.id, id));
    return transcript;
  }

  async createTranscript(insertTranscript: InsertTranscript): Promise<Transcript> {
    const [transcript] = await db
      .insert(transcripts)
      .values(insertTranscript)
      .returning();
    return transcript;
  }

  async updateTranscriptStatus(
    id: number,
    status: string,
    transcription?: string,
    errorMessage?: string
  ): Promise<Transcript> {
    const [updated] = await db
      .update(transcripts)
      .set({
        status,
        transcription,
        errorMessage,
      })
      .where(eq(transcripts.id, id))
      .returning();
    return updated;
  }

  async updateTranscriptTranscription(id: number, transcription: string): Promise<Transcript> {
    const [updated] = await db
      .update(transcripts)
      .set({ transcription })
      .where(eq(transcripts.id, id))
      .returning();
    return updated;
  }

  async deleteTranscript(id: number): Promise<void> {
    await db.delete(transcripts).where(eq(transcripts.id, id));
  }

  async deleteAllTranscripts(): Promise<void> {
    await db.delete(transcripts);
  }

  async getSettings(): Promise<Setting | undefined> {
    const [setting] = await db
      .select()
      .from(settings)
      .where(eq(settings.key, "transcription_config"));
    return setting;
  }

  async updateSettings(systemPrompt: string): Promise<Setting> {
    const existing = await this.getSettings();
    if (existing) {
      const [updated] = await db
        .update(settings)
        .set({ systemPrompt })
        .where(eq(settings.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(settings)
        .values({ key: "transcription_config", systemPrompt })
        .returning();
      return created;
    }
  }
}

export const storage = new DatabaseStorage();
