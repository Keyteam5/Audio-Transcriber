import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { UploadCloud, Music, FileAudio, X } from "lucide-react";
import { useUploadFiles } from "@/hooks/use-transcripts";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

export function UploadArea() {
  const { mutate: uploadFiles, isPending } = useUploadFiles();
  const { toast } = useToast();
  const [files, setFiles] = useState<File[]>([]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    // Only accept audio files, specifically wav if strictly required, but usually accept audio/*
    const newFiles = acceptedFiles.filter(f => f.type.startsWith('audio/') || f.name.endsWith('.wav'));
    
    if (newFiles.length !== acceptedFiles.length) {
      toast({
        title: "Invalid files skipped",
        description: "Only audio files are allowed.",
        variant: "destructive"
      });
    }
    
    setFiles(prev => [...prev, ...newFiles]);
  }, [toast]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop });

  const handleUpload = () => {
    if (files.length === 0) return;

    const formData = new FormData();
    files.forEach(file => {
      formData.append('files', file);
    });

    uploadFiles(formData, {
      onSuccess: (data) => {
        toast({
          title: "Upload Successful",
          description: `Queued ${data.count} files for transcription.`,
        });
        setFiles([]);
      },
      onError: (error) => {
        toast({
          title: "Upload Failed",
          description: error.message,
          variant: "destructive"
        });
      }
    });
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="w-full space-y-4">
      <div
        {...getRootProps()}
        className={cn(
          "relative group cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed transition-all duration-300 ease-out",
          isDragActive 
            ? "border-primary bg-primary/5 scale-[1.01] shadow-xl" 
            : "border-border hover:border-primary/50 hover:bg-muted/30 bg-card"
        )}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
          <div className={cn(
            "p-4 rounded-full mb-4 transition-colors duration-300",
            isDragActive ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground group-hover:text-primary group-hover:bg-primary/5"
          )}>
            <UploadCloud className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold font-display text-foreground">
            {isDragActive ? "Drop audio files here" : "Upload Audio Files"}
          </h3>
          <p className="mt-2 text-sm text-muted-foreground max-w-xs mx-auto">
            Drag and drop .wav files here, or click to select files for batch processing.
          </p>
        </div>
      </div>

      <AnimatePresence>
        {files.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-card rounded-xl border shadow-sm overflow-hidden"
          >
            <div className="p-4 bg-muted/30 border-b flex justify-between items-center">
              <span className="text-sm font-semibold text-foreground">
                Ready to Upload ({files.length})
              </span>
              <button 
                onClick={handleUpload}
                disabled={isPending}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-primary/20 hover:shadow-primary/30"
              >
                {isPending ? "Uploading..." : "Start Batch Transcription"}
              </button>
            </div>
            <div className="max-h-60 overflow-y-auto p-2 space-y-1">
              {files.map((file, idx) => (
                <motion.div
                  key={`${file.name}-${idx}`}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="flex items-center justify-between p-3 rounded-lg bg-background border group hover:border-primary/30 transition-colors"
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="p-2 rounded-md bg-secondary text-secondary-foreground">
                      <FileAudio className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-medium truncate">{file.name}</span>
                      <span className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                    </div>
                  </div>
                  <button 
                    onClick={(e) => { e.stopPropagation(); removeFile(idx); }}
                    className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
