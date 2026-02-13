import { motion } from "framer-motion";
import { Eye, Sparkles, Wind, Brain, Moon } from "lucide-react";
import { MOODS } from "@/lib/constants";

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  eye: Eye,
  sparkles: Sparkles,
  wind: Wind,
  brain: Brain,
  moon: Moon,
};

interface MoodSelectorProps {
  selected?: string;
  onSelect: (mood: string) => void;
}

export function MoodSelector({ selected, onSelect }: MoodSelectorProps) {
  return (
    <div className="space-y-4">
      <h2 className="font-display text-xl tracking-wide text-center text-foreground">
        今夜のあなたに近いものは？
      </h2>
      <div className="grid gap-3">
        {MOODS.map((mood, index) => {
          const Icon = iconMap[mood.icon];
          const isSelected = selected === mood.id;
          return (
            <motion.button
              key={mood.id}
              data-testid={`button-mood-${mood.id}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08, duration: 0.4 }}
              onClick={() => onSelect(mood.id)}
              className={`relative flex items-center gap-4 p-4 rounded-md text-left transition-colors duration-200 ${
                isSelected
                  ? "bg-primary/10 border border-primary/30"
                  : "bg-card border border-transparent hover-elevate active-elevate-2"
              }`}
            >
              <div className={`flex-shrink-0 ${isSelected ? "text-primary" : "text-muted-foreground"}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="font-display text-sm font-semibold tracking-wide text-foreground">
                    {mood.label}
                  </span>
                  <span className="text-xs text-muted-foreground font-body">
                    {mood.sublabel}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground font-body mt-0.5">
                  {mood.description}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
