import { motion } from "framer-motion";

interface ThresholdProgressProps {
  current: number;
  target: number;
  compact?: boolean;
}

export function ThresholdProgress({ current, target, compact = false }: ThresholdProgressProps) {
  const percentage = Math.min((current / target) * 100, 100);
  const remaining = Math.max(target - current, 0);
  const isMet = current >= target;

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 rounded-full bg-muted overflow-visible relative">
          <motion.div
            className="h-full rounded-full"
            style={{ backgroundColor: isMet ? "hsl(142 70% 45%)" : "hsl(var(--primary))" }}
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </div>
        <span className="text-xs font-body text-muted-foreground whitespace-nowrap">
          {isMet ? "成立" : `あと${remaining}人`}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-body text-muted-foreground">
          {isMet ? (
            <span className="text-green-500 dark:text-green-400">成立</span>
          ) : (
            <>成立まであと<span className="text-foreground font-medium">{remaining}人</span></>
          )}
        </span>
        <span className="text-sm font-body text-muted-foreground">
          {current}/{target}
        </span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-visible relative">
        <motion.div
          className="h-full rounded-full relative"
          style={{ backgroundColor: isMet ? "hsl(142 70% 45%)" : "hsl(var(--primary))" }}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />
      </div>
      <div className="text-center">
        <span className="text-2xl font-display font-bold tracking-wide">
          {Math.round(percentage)}%
        </span>
      </div>
    </div>
  );
}
