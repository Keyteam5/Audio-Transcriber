import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import multer from "multer";
import { GoogleGenAI } from "@google/genai";
import fs from "fs";
import path from "path";
import { marked } from "marked";

// Initialize Gemini using Replit AI Integrations
const genAI = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY || "dummy",
  httpOptions: {
    apiVersion: "", // Empty for Replit AI Integrations
    baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
  },
});

const upload = multer({ dest: "uploads/" });

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Ensure uploads directory exists
  if (!fs.existsSync("uploads")) {
    fs.mkdirSync("uploads");
  }

  app.get(api.transcripts.list.path, async (req, res) => {
    const transcripts = await storage.getTranscripts();
    res.json(transcripts);
  });

  app.get(api.settings.get.path, async (req, res) => {
    let settings = await storage.getSettings();
    if (!settings) {
      settings = await storage.updateSettings(
        "You are a helpful transcriber. Please provide a high-accuracy transcription of the following audio file. Identify speakers if possible."
      );
    }
    res.json(settings);
  });

  app.post(api.settings.update.path, async (req, res) => {
    const { systemPrompt } = req.body;
    const settings = await storage.updateSettings(systemPrompt);
    res.json(settings);
  });

  app.patch(api.transcripts.update.path, async (req, res) => {
    const id = parseInt(req.params.id);
    const { transcription } = req.body;
    const transcript = await storage.getTranscript(id);
    if (!transcript) {
      return res.status(404).json({ message: "Transcript not found" });
    }
    const updated = await storage.updateTranscriptTranscription(id, transcription);
    res.json(updated);
  });

  app.delete(api.transcripts.delete.path, async (req, res) => {
    const id = parseInt(req.params.id);
    const transcript = await storage.getTranscript(id);
    if (!transcript) {
      return res.status(404).json({ message: "Transcript not found" });
    }
    await storage.deleteTranscript(id);
    res.json({ success: true });
  });

  app.delete(api.transcripts.deleteAll.path, async (req, res) => {
    await storage.deleteAllTranscripts();
    res.json({ success: true });
  });

  app.post(api.transcripts.upload.path, upload.array("files"), async (req, res) => {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      return res.status(400).json({ message: "No files uploaded" });
    }

    // Process files asynchronously
    files.forEach(async (file) => {
      const transcriptRecord = await storage.createTranscript({
        fileName: file.originalname,
      });

      try {
        const settings = await storage.getSettings();
        const systemPrompt = settings?.systemPrompt || "Transcribe this audio.";

        const fileBuffer = fs.readFileSync(file.path);
        
        // Use gemini-2.5-flash which is standard for Replit AI Integrations
        const response = await genAI.models.generateContent({
          model: "gemini-2.5-flash",
          contents: [
            {
              role: "user",
              parts: [
                { text: systemPrompt },
                {
                  inlineData: {
                    data: fileBuffer.toString("base64"),
                    mimeType: file.mimetype,
                  },
                },
              ],
            },
          ],
        });

        // The text property is available on the response object in the SDK wrapper used by Replit
        const rawText = response.text || "";
        
        // Convert markdown to clean HTML
        const cleanHtml = await marked.parse(rawText);

        await storage.updateTranscriptStatus(transcriptRecord.id, "completed", cleanHtml);
      } catch (error: any) {
        console.error(`Error processing file ${file.originalname}:`, error);
        const errorMessage = error.message || "Unknown error during transcription";
        await storage.updateTranscriptStatus(transcriptRecord.id, "error", undefined, errorMessage);
      } finally {
        fs.unlink(file.path, (err) => {
          if (err) console.error("Error deleting temp file:", err);
        });
      }
    });

    res.json({ message: "Uploads started", count: files.length });
  });

  return httpServer;
}
