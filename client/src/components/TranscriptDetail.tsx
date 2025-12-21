import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Copy, Download, FileText, X, Save, Loader2, Trash2, ScanText } from "lucide-react";
import { type Transcript } from "@shared/schema";
import { format } from "date-fns";
import { StatusBadge } from "./StatusBadge";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect, useCallback } from "react";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface TranscriptDetailProps {
  transcript: Transcript | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete?: () => void;
}

export function TranscriptDetail({ transcript, open, onOpenChange, onDelete }: TranscriptDetailProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editContent, setEditContent] = useState("");

  useEffect(() => {
    if (transcript?.transcription) {
      setEditContent(transcript.transcription);
    }
  }, [transcript]);

  const updateMutation = useMutation({
    mutationFn: async (content: string) => {
      const res = await apiRequest("PATCH", `/api/transcripts/${transcript?.id}`, { transcription: content });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transcripts"] });
      toast({ title: "Transcript saved successfully" });
    },
    onError: (error: Error) => {
      toast({ 
        title: "Failed to save", 
        description: error.message,
        variant: "destructive" 
      });
    }
  });

  const ocrMutation = useMutation({
    mutationFn: async (imageData: { data: string; mimeType: string }) => {
      const res = await apiRequest("POST", "/api/ocr", { 
        imageData: imageData.data, 
        mimeType: imageData.mimeType 
      });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.text) {
        // Prepend OCR text to the current content
        const ocrSection = `<p><strong>--- OCR Extract ---</strong></p><p>${data.text.replace(/\n/g, '</p><p>')}</p><p><strong>--- End OCR ---</strong></p><br/>`;
        setEditContent(ocrSection + editContent);
        toast({ title: "OCR text added to transcript" });
      }
    },
    onError: (error: Error) => {
      toast({ 
        title: "OCR failed", 
        description: error.message,
        variant: "destructive" 
      });
    }
  });

  // Handle paste events for OCR
  const handlePaste = useCallback((e: ClipboardEvent) => {
    console.log("Paste event detected");
    const items = e.clipboardData?.items;
    if (!items) {
      console.log("No clipboard items");
      return;
    }

    console.log("Clipboard items count:", items.length);
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      console.log("Item type:", item.type);
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const blob = item.getAsFile();
        if (blob) {
          console.log("Got blob, size:", blob.size);
          const reader = new FileReader();
          reader.onload = () => {
            const result = reader.result as string;
            console.log("FileReader result length:", result?.length);
            const base64 = result.split(',')[1];
            console.log("Base64 length:", base64?.length, "mimeType:", item.type);
            ocrMutation.mutate({ data: base64, mimeType: item.type });
          };
          reader.readAsDataURL(blob);
        }
        break;
      }
    }
  }, [ocrMutation, editContent]);

  useEffect(() => {
    if (open && transcript?.status === 'completed') {
      document.addEventListener('paste', handlePaste);
      return () => document.removeEventListener('paste', handlePaste);
    }
  }, [open, transcript?.status, handlePaste]);

  if (!transcript) return null;

  const handleCopy = () => {
    if (editContent) {
      // Strip HTML tags for plain text copy
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = editContent;
      const plainText = tempDiv.textContent || tempDiv.innerText || "";
      navigator.clipboard.writeText(plainText);
      toast({ title: "Copied to clipboard" });
    }
  };

  const handleDownloadHTML = () => {
    if (!editContent) return;
    // Add basic HTML template for "clean" HTML download
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${transcript.fileName} - Transcript</title>
<style>
  body { font-family: sans-serif; line-height: 1.6; max-width: 800px; margin: 40px auto; padding: 0 20px; color: #333; }
  h1, h2, h3 { color: #111; }
  .metadata { color: #666; font-size: 0.9em; margin-bottom: 30px; border-bottom: 1px solid #eee; padding-bottom: 10px; }
</style>
</head>
<body>
  <h1>${transcript.fileName}</h1>
  <div class="metadata">
    <p>Date: ${format(new Date(transcript.creationTime), "MMM d, yyyy 'at' h:mm a")}</p>
  </div>
  <div class="content">
    ${editContent}
  </div>
</body>
</html>`;
    const blob = new Blob([htmlContent], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${transcript.fileName}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadText = () => {
    if (!editContent) return;
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = editContent;
    const plainText = tempDiv.textContent || tempDiv.innerText || "";
    const blob = new Blob([plainText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${transcript.fileName}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadMD = () => {
    if (!editContent) return;
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = editContent;
    const plainText = tempDiv.textContent || tempDiv.innerText || "";
    const blob = new Blob([plainText], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${transcript.fileName}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const quillModules = {
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      ['clean']
    ],
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col p-0 gap-0 overflow-hidden bg-background/95 backdrop-blur-lg border-border/50">
        <DialogHeader className="p-6 pb-4 border-b bg-muted/20">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <DialogTitle className="text-2xl font-display font-bold text-foreground">
                {transcript.fileName}
              </DialogTitle>
              <DialogDescription className="flex items-center gap-3 text-sm">
                <span>{format(new Date(transcript.creationTime), "MMM d, yyyy 'at' h:mm a")}</span>
                <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
                <StatusBadge status={transcript.status} />
              </DialogDescription>
            </div>
            {onDelete && (
              <Button
                variant="ghost"
                size="icon"
                className="text-destructive hover:bg-destructive/10 -mt-2"
                onClick={() => {
                  if (confirm("Are you sure you want to delete this transcript?")) {
                    onDelete();
                  }
                }}
              >
                <Trash2 className="w-5 h-5" />
              </Button>
            )}
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col">
          {transcript.status === 'processing' ? (
            <div className="flex flex-col items-center justify-center h-full py-12 text-center opacity-60">
              <div className="w-12 h-12 mb-4 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
              <p className="text-lg font-medium">Processing Audio...</p>
              <p className="text-sm text-muted-foreground">The AI is generating your transcript.</p>
            </div>
          ) : transcript.status === 'error' ? (
            <div className="p-6 m-6 rounded-xl bg-destructive/5 border border-destructive/20 text-destructive">
              <h4 className="font-semibold mb-2">Transcription Failed</h4>
              <p>{transcript.errorMessage || "An unknown error occurred during processing."}</p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-slate-950">
              {ocrMutation.isPending && (
                <div className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary text-sm">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing screenshot OCR...</span>
                </div>
              )}
              <div className="flex items-center gap-2 px-4 py-1 bg-muted/50 text-muted-foreground text-xs border-b">
                <ScanText className="w-3 h-3" />
                <span>Paste a screenshot (Ctrl+V / Cmd+V) to OCR and add text to the beginning</span>
              </div>
              <ReactQuill 
                theme="snow"
                value={editContent}
                onChange={setEditContent}
                modules={quillModules}
                className="flex-1 flex flex-col h-full quill-editor-container"
              />
              <style>{`
                .quill-editor-container .ql-container {
                  flex: 1;
                  overflow-y: auto;
                  font-size: 1rem;
                  line-height: 1.6;
                }
                .quill-editor-container .ql-editor {
                  min-height: 100%;
                }
                .quill-editor-container .ql-toolbar {
                  border-top: none;
                  border-left: none;
                  border-right: none;
                  background: var(--muted);
                  position: sticky;
                  top: 0;
                  z-index: 10;
                }
              `}</style>
            </div>
          )}
        </div>

        <div className="p-4 border-t bg-muted/20 flex items-center justify-between">
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={handleCopy} 
              disabled={!editContent}
              className="gap-2"
            >
              <Copy className="w-4 h-4" /> Copy
            </Button>
            <Button 
              variant="outline" 
              onClick={handleDownloadHTML} 
              disabled={!editContent}
              className="gap-2"
            >
              <Download className="w-4 h-4" /> .html
            </Button>
            <Button 
              variant="outline" 
              onClick={handleDownloadText} 
              disabled={!editContent}
              className="gap-2"
            >
              <Download className="w-4 h-4" /> .txt
            </Button>
            <Button 
              variant="outline" 
              onClick={handleDownloadMD} 
              disabled={!editContent}
              className="gap-2"
            >
              <Download className="w-4 h-4" /> .md
            </Button>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => updateMutation.mutate(editContent)} 
              disabled={updateMutation.isPending || !transcript || transcript.status !== 'completed'}
              className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {updateMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save Changes
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
