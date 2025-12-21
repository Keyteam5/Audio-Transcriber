import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Copy, Download, FileText, X } from "lucide-react";
import { type Transcript } from "@shared/schema";
import { format } from "date-fns";
import { StatusBadge } from "./StatusBadge";
import { useToast } from "@/hooks/use-toast";

interface TranscriptDetailProps {
  transcript: Transcript | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TranscriptDetail({ transcript, open, onOpenChange }: TranscriptDetailProps) {
  const { toast } = useToast();

  if (!transcript) return null;

  const handleCopy = () => {
    if (transcript.transcription) {
      navigator.clipboard.writeText(transcript.transcription);
      toast({ title: "Copied to clipboard" });
    }
  };

  const handleDownload = () => {
    if (!transcript.transcription) return;
    const blob = new Blob([transcript.transcription], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${transcript.fileName}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl h-[80vh] flex flex-col p-0 gap-0 overflow-hidden bg-background/95 backdrop-blur-lg border-border/50">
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
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 p-6">
          {transcript.status === 'processing' ? (
            <div className="flex flex-col items-center justify-center h-full py-12 text-center opacity-60">
              <div className="w-12 h-12 mb-4 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
              <p className="text-lg font-medium">Processing Audio...</p>
              <p className="text-sm text-muted-foreground">The AI is generating your transcript.</p>
            </div>
          ) : transcript.status === 'error' ? (
            <div className="p-6 rounded-xl bg-destructive/5 border border-destructive/20 text-destructive">
              <h4 className="font-semibold mb-2">Transcription Failed</h4>
              <p>{transcript.errorMessage || "An unknown error occurred during processing."}</p>
            </div>
          ) : (
            <div className="prose prose-sm md:prose-base dark:prose-invert max-w-none font-body">
              <div className="whitespace-pre-wrap leading-relaxed">
                {transcript.transcription || "No transcription content available."}
              </div>
            </div>
          )}
        </ScrollArea>

        <div className="p-4 border-t bg-muted/20 flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button 
            variant="outline" 
            onClick={handleCopy} 
            disabled={!transcript.transcription}
            className="gap-2"
          >
            <Copy className="w-4 h-4" /> Copy Text
          </Button>
          <Button 
            onClick={handleDownload} 
            disabled={!transcript.transcription}
            className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Download className="w-4 h-4" /> Download .txt
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
