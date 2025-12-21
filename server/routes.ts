import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import multer from "multer";
import { GoogleGenAI } from "@google/genai";
import fs from "fs";
import path from "path";
import { spawn } from "child_process";

// Helper function to convert markdown to HTML using Python's markdown library
async function convertMarkdownToHtml(mdText: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const pythonProcess = spawn("python3", ["scripts/md_to_html.py"]);
    
    let output = "";
    let errorOutput = "";
    
    pythonProcess.stdout.on("data", (data) => {
      output += data.toString();
    });
    
    pythonProcess.stderr.on("data", (data) => {
      errorOutput += data.toString();
    });
    
    pythonProcess.on("close", (code) => {
      if (code === 0) {
        resolve(output);
      } else {
        console.error("Python markdown conversion error:", errorOutput);
        // Fall back to raw text if conversion fails
        resolve(mdText);
      }
    });
    
    pythonProcess.on("error", (err) => {
      console.error("Failed to start Python process:", err);
      // Fall back to raw text if Python is unavailable
      resolve(mdText);
    });
    
    // Send markdown to Python script via stdin
    pythonProcess.stdin.write(mdText);
    pythonProcess.stdin.end();
  });
}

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

  // OCR endpoint for screenshot text extraction
  app.post("/api/ocr", async (req, res) => {
    try {
      console.log("OCR request body keys:", Object.keys(req.body || {}));
      console.log("OCR request body length:", JSON.stringify(req.body || {}).length);
      
      const { imageData, mimeType } = req.body;
      
      if (!imageData || !mimeType) {
        console.log("Missing data - imageData exists:", !!imageData, "mimeType exists:", !!mimeType);
        return res.status(400).json({ message: "Image data and mimeType are required" });
      }
      
      // Use Gemini vision to extract text from the image
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            role: "user",
            parts: [
              { text: "Extract all text from this screenshot. Return only the raw text content, preserving the original formatting and structure as much as possible. Do not add any commentary or explanations." },
              {
                inlineData: {
                  data: imageData,
                  mimeType: mimeType,
                },
              },
            ],
          },
        ],
      });
      
      const extractedText = response.text || "";
      res.json({ text: extractedText });
    } catch (error: any) {
      console.error("OCR error:", error);
      res.status(500).json({ message: error.message || "OCR processing failed" });
    }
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
        
        // Convert markdown to clean HTML using Python's markdown library
        const cleanHtml = await convertMarkdownToHtml(rawText);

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
