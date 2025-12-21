import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Copy, Download, FileText, X, Save, Loader2, Trash2, MessageSquare, Send, Sparkles, ChevronDown, ChevronUp } from "lucide-react";
import { type Transcript } from "@shared/schema";
import { format } from "date-fns";
import { StatusBadge } from "./StatusBadge";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect, useRef } from "react";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { cn } from "@/lib/utils";

interface TranscriptDetailProps {
  transcript: Transcript | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete?: () => void;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export function TranscriptDetail({ transcript, open, onOpenChange, onDelete }: TranscriptDetailProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editContent, setEditContent] = useState("");
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [userInput, setUserInput] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (transcript?.transcription) {
      setEditContent(transcript.transcription);
    }
  }, [transcript]);

  useEffect(() => {
    if (!open) {
      setChatMessages([]);
      setUserInput("");
      setShowAiPanel(false);
    }
  }, [open]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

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

  const aiChatMutation = useMutation({
    mutationFn: async (userMessage: string) => {
      const res = await apiRequest("POST", "/api/ai/chat", {
        transcriptContent: editContent,
        userMessage,
      });
      return res.json();
    },
    onSuccess: (data) => {
      setChatMessages(prev => [...prev, { role: "assistant", content: data.response }]);
    },
    onError: (error: Error) => {
      toast({ 
        title: "AI Error", 
        description: error.message,
        variant: "destructive" 
      });
      setChatMessages(prev => [...prev, { role: "assistant", content: "Sorry, I encountered an error processing your request." }]);
    }
  });

  if (!transcript) return null;

  const handleSendMessage = () => {
    if (!userInput.trim() || aiChatMutation.isPending) return;
    
    const message = userInput.trim();
    setChatMessages(prev => [...prev, { role: "user", content: message }]);
    setUserInput("");
    aiChatMutation.mutate(message);
  };

  const handleCopy = () => {
    if (editContent) {
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = editContent;
      const plainText = tempDiv.textContent || tempDiv.innerText || "";
      navigator.clipboard.writeText(plainText);
      toast({ title: "Copied to clipboard" });
    }
  };

  const handleDownloadHTML = () => {
    if (!editContent) return;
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
      <DialogContent className="max-w-5xl h-[90vh] flex flex-col p-0 gap-0 overflow-hidden bg-background/95 backdrop-blur-lg border-border/50">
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
            <div className="flex items-center gap-2">
              {transcript.status === 'completed' && (
                <Button
                  variant={showAiPanel ? "default" : "outline"}
                  size="sm"
                  onClick={() => setShowAiPanel(!showAiPanel)}
                  className="gap-2"
                  data-testid="button-toggle-ai"
                >
                  <Sparkles className="w-4 h-4" />
                  AI Assistant
                  {showAiPanel ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </Button>
              )}
              {onDelete && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-destructive hover:bg-destructive/10"
                  onClick={() => {
                    if (confirm("Are you sure you want to delete this transcript?")) {
                      onDelete();
                    }
                  }}
                  data-testid="button-delete-transcript"
                >
                  <Trash2 className="w-5 h-5" />
                </Button>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex">
          <div className={cn(
            "flex-1 flex flex-col transition-all duration-300",
            showAiPanel ? "w-3/5" : "w-full"
          )}>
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

          {showAiPanel && transcript.status === 'completed' && (
            <div className="w-2/5 border-l flex flex-col bg-muted/10">
              <div className="p-4 border-b bg-muted/20 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                <h3 className="font-semibold">AI Assistant</h3>
              </div>
              
              <ScrollArea className="flex-1 p-4">
                {chatMessages.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-30" />
                    <p className="text-sm">Ask questions about this transcript</p>
                    <p className="text-xs mt-2 opacity-70">e.g., "Summarize the main points" or "What topics were discussed?"</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {chatMessages.map((msg, index) => (
                      <div
                        key={index}
                        className={cn(
                          "p-3 rounded-lg text-sm",
                          msg.role === "user" 
                            ? "bg-primary text-primary-foreground ml-8" 
                            : "bg-muted mr-8"
                        )}
                      >
                        {msg.role === "assistant" ? (
                          <div 
                            className="prose prose-sm dark:prose-invert max-w-none"
                            dangerouslySetInnerHTML={{ __html: msg.content }} 
                          />
                        ) : (
                          msg.content
                        )}
                      </div>
                    ))}
                    {aiChatMutation.isPending && (
                      <div className="bg-muted p-3 rounded-lg mr-8 flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span className="text-sm text-muted-foreground">Thinking...</span>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>
                )}
              </ScrollArea>

              <div className="p-4 border-t">
                <form 
                  onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
                  className="flex gap-2"
                >
                  <Input
                    placeholder="Ask about this transcript..."
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    disabled={aiChatMutation.isPending}
                    className="flex-1"
                    data-testid="input-ai-message"
                  />
                  <Button 
                    type="submit" 
                    size="icon"
                    disabled={!userInput.trim() || aiChatMutation.isPending}
                    data-testid="button-send-ai"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t bg-muted/20 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex gap-2 flex-wrap">
            <Button 
              variant="outline" 
              onClick={handleCopy} 
              disabled={!editContent}
              className="gap-2"
              data-testid="button-copy"
            >
              <Copy className="w-4 h-4" /> Copy
            </Button>
            <Button 
              variant="outline" 
              onClick={handleDownloadHTML} 
              disabled={!editContent}
              className="gap-2"
              data-testid="button-download-html"
            >
              <Download className="w-4 h-4" /> .html
            </Button>
            <Button 
              variant="outline" 
              onClick={handleDownloadText} 
              disabled={!editContent}
              className="gap-2"
              data-testid="button-download-txt"
            >
              <Download className="w-4 h-4" /> .txt
            </Button>
            <Button 
              variant="outline" 
              onClick={handleDownloadMD} 
              disabled={!editContent}
              className="gap-2"
              data-testid="button-download-md"
            >
              <Download className="w-4 h-4" /> .md
            </Button>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)} data-testid="button-cancel">
              Cancel
            </Button>
            <Button 
              onClick={() => updateMutation.mutate(editContent)} 
              disabled={updateMutation.isPending || !transcript || transcript.status !== 'completed'}
              className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
              data-testid="button-save"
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
