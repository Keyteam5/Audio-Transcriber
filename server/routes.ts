import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import multer from "multer";
import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from "fs";
import path from "path";

// Initialize Gemini
// Note: In Replit's Gemini integration, we might not need an API key if using the specific 'replit-ai' package,
// but the standard google-generative-ai SDK requires one.
// The integration blueprint usually sets GEMINI_API_KEY.
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
// Use the model requested, or a suitable available one
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" }); // Fallback to 1.5 Flash if 2.5 not avail in SDK yet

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
      // Default prompt if not set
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

  app.post(api.transcripts.upload.path, upload.array("files"), async (req, res) => {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      return res.status(400).json({ message: "No files uploaded" });
    }

    // Process files asynchronously
    files.forEach(async (file) => {
      // 1. Create DB record
      const transcriptRecord = await storage.createTranscript({
        fileName: file.originalname,
      });

      try {
        // 2. Get System Prompt
        const settings = await storage.getSettings();
        const systemPrompt = settings?.systemPrompt || "Transcribe this audio.";

        // 3. Read file and send to Gemini
        const fileBuffer = fs.readFileSync(file.path);
        const audioFile = {
          inlineData: {
            data: fileBuffer.toString("base64"),
            mimeType: file.mimetype,
          },
        };

        const result = await model.generateContent([systemPrompt, audioFile]);
        const response = await result.response;
        const text = response.text();

        // 4. Update DB with result
        await storage.updateTranscriptStatus(transcriptRecord.id, "completed", text);

      } catch (error: any) {
        console.error(`Error processing file ${file.originalname}:`, error);
        await storage.updateTranscriptStatus(transcriptRecord.id, "error", undefined, error.message);
      } finally {
        // Cleanup temp file
        fs.unlink(file.path, (err) => {
          if (err) console.error("Error deleting temp file:", err);
        });
      }
    });

    res.json({ message: "Uploads started", count: files.length });
  });

  return httpServer;
}
