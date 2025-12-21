import { useState } from "react";
import { useTranscripts } from "@/hooks/use-transcripts";
import { UploadArea } from "@/components/UploadArea";
import { SettingsDialog } from "@/components/SettingsDialog";
import { StatusBadge } from "@/components/StatusBadge";
import { TranscriptDetail } from "@/components/TranscriptDetail";
import { type Transcript } from "@shared/schema";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { 
  FileText, 
  Search, 
  ArrowUpRight, 
  Loader2, 
  LayoutGrid,
  List as ListIcon 
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Dashboard() {
  const { data: transcripts, isLoading, isError } = useTranscripts();
  const [search, setSearch] = useState("");
  const [selectedTranscript, setSelectedTranscript] = useState<Transcript | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const filteredTranscripts = transcripts?.filter(t => 
    t.fileName.toLowerCase().includes(search.toLowerCase()) || 
    (t.transcription && t.transcription.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-black/20">
      {/* Header Section */}
      <header className="sticky top-0 z-30 w-full bg-background/80 backdrop-blur-md border-b border-border/40">
        <div className="container max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white shadow-lg shadow-primary/25">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl leading-none tracking-tight">Vocalize</h1>
              <p className="text-xs text-muted-foreground font-medium">Batch AI Transcription</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <SettingsDialog />
          </div>
        </div>
      </header>

      <main className="container max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        
        {/* Upload Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-display font-bold">New Transcription</h2>
          </div>
          <div className="p-1 rounded-2xl bg-gradient-to-r from-primary/10 via-accent/10 to-primary/5 p-[1px]">
            <div className="bg-card rounded-2xl p-6 shadow-sm">
              <UploadArea />
            </div>
          </div>
        </section>

        {/* Transcripts List Section */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <h2 className="text-2xl font-display font-bold flex items-center gap-2">
              Recent Transcripts
              {transcripts && (
                <span className="text-sm font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                  {transcripts.length}
                </span>
              )}
            </h2>
            
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input 
                  placeholder="Search transcripts..." 
                  className="pl-9 bg-white dark:bg-secondary/50"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="flex bg-muted p-1 rounded-lg">
                <Button
                  variant="ghost" 
                  size="icon" 
                  className={cn("h-8 w-8 rounded-md", viewMode === 'grid' && "bg-background shadow-sm")}
                  onClick={() => setViewMode('grid')}
                >
                  <LayoutGrid className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost" 
                  size="icon" 
                  className={cn("h-8 w-8 rounded-md", viewMode === 'list' && "bg-background shadow-sm")}
                  onClick={() => setViewMode('list')}
                >
                  <ListIcon className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
              <Loader2 className="w-10 h-10 animate-spin mb-4 text-primary" />
              <p>Loading your transcripts...</p>
            </div>
          ) : isError ? (
            <div className="p-8 rounded-2xl border border-destructive/20 bg-destructive/5 text-center">
              <p className="text-destructive font-semibold">Failed to load transcripts</p>
            </div>
          ) : filteredTranscripts?.length === 0 ? (
            <div className="text-center py-20 rounded-3xl border-2 border-dashed border-muted bg-muted/5">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
                <FileText className="w-8 h-8 text-muted-foreground/50" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">No transcripts yet</h3>
              <p className="text-muted-foreground">Upload some audio files to get started.</p>
            </div>
          ) : (
            <div className={cn(
              "grid gap-4",
              viewMode === 'grid' ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"
            )}>
              {filteredTranscripts?.map((item) => (
                <motion.div
                  key={item.id}
                  layoutId={`card-${item.id}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -2 }}
                  onClick={() => setSelectedTranscript(item)}
                  className={cn(
                    "group relative bg-card border rounded-2xl overflow-hidden cursor-pointer transition-all duration-200 hover:shadow-xl hover:border-primary/30",
                    viewMode === 'list' ? "flex items-center p-4 gap-6" : "p-5 flex flex-col h-full"
                  )}
                >
                  {/* Status Indicator Bar */}
                  <div className={cn(
                    "absolute left-0 top-0 bottom-0 w-1 transition-colors",
                    item.status === 'completed' ? "bg-emerald-500" :
                    item.status === 'error' ? "bg-rose-500" :
                    "bg-amber-400"
                  )} />

                  <div className={cn("flex justify-between items-start mb-3", viewMode === 'list' && "mb-0 flex-1")}>
                    <div className="space-y-1">
                      <h3 className="font-semibold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                        {item.fileName}
                      </h3>
                      <p className="text-xs text-muted-foreground font-mono">
                        {format(new Date(item.creationTime), "MMM d, h:mm a")}
                      </p>
                    </div>
                    {viewMode === 'grid' && <StatusBadge status={item.status} />}
                  </div>

                  {viewMode === 'list' && <div className="hidden md:block"><StatusBadge status={item.status} /></div>}

                  <div className={cn(
                    "bg-muted/30 rounded-lg p-3 text-sm text-muted-foreground border border-transparent group-hover:bg-background group-hover:border-border transition-all",
                    viewMode === 'grid' ? "flex-1 mb-4" : "flex-1 mx-6 line-clamp-1 bg-transparent border-0 p-0"
                  )}>
                    {item.status === 'processing' ? (
                      <span className="flex items-center gap-2 text-amber-600/80">
                        <Loader2 className="w-3 h-3 animate-spin" /> Processing audio...
                      </span>
                    ) : item.status === 'error' ? (
                      <span className="text-destructive/80 italic">Error processing file</span>
                    ) : (
                      <p className={cn(viewMode === 'grid' ? "line-clamp-3" : "line-clamp-1")}>
                        {item.transcription || "No preview available"}
                      </p>
                    )}
                  </div>

                  <div className={cn(
                    "flex items-center justify-between mt-auto pt-2 border-t border-border/50",
                    viewMode === 'list' && "border-0 mt-0 pt-0 w-auto"
                  )}>
                    <span className="text-xs text-muted-foreground/60">ID: {item.id}</span>
                    <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 hover:bg-primary/10 hover:text-primary">
                      View Details <ArrowUpRight className="w-3 h-3" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </section>
      </main>

      <TranscriptDetail 
        transcript={selectedTranscript} 
        open={!!selectedTranscript} 
        onOpenChange={(open) => !open && setSelectedTranscript(null)} 
      />
    </div>
  );
}
