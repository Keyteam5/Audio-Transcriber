import { cn } from "@/lib/utils";
import { CheckCircle2, Clock, AlertCircle } from "lucide-react";

interface StatusBadgeProps {
  status: "processing" | "completed" | "error" | string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const styles = {
    processing: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
    completed: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
    error: "bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800",
    default: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
  };

  const currentStyle = styles[status as keyof typeof styles] || styles.default;

  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border shadow-sm transition-all",
      currentStyle
    )}>
      {status === 'processing' && <Clock className="w-3.5 h-3.5 animate-pulse" />}
      {status === 'completed' && <CheckCircle2 className="w-3.5 h-3.5" />}
      {status === 'error' && <AlertCircle className="w-3.5 h-3.5" />}
      <span className="uppercase tracking-wide">{status}</span>
    </span>
  );
}
