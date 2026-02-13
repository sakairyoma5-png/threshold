import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MoodSelector } from "@/components/mood-selector";
import { EventCard } from "@/components/event-card";
import { apiRequest } from "@/lib/queryClient";
import type { Event } from "@shared/models/threshold";

interface AiSuggestion {
  message: string;
  events: Event[];
}

export default function Discover() {
  const [, navigate] = useLocation();
  const [selectedMood, setSelectedMood] = useState<string | undefined>();
  const [suggestion, setSuggestion] = useState<AiSuggestion | null>(null);

  useEffect(() => { document.title = "おすすめ - THRESHOLD"; }, []);

  const suggestMutation = useMutation({
    mutationFn: async (mood: string) => {
      const res = await apiRequest("POST", "/api/ai/suggest", { mood });
      return res.json() as Promise<AiSuggestion>;
    },
    onSuccess: (data) => {
      setSuggestion(data);
    },
  });

  const handleMoodSelect = (mood: string) => {
    setSelectedMood(mood);
    setSuggestion(null);
  };

  const handleDiscover = () => {
    if (selectedMood) {
      suggestMutation.mutate(selectedMood);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10"
        >
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-6 h-6 text-primary" />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-wider text-foreground mb-2">
            おすすめ
          </h1>
          <p className="font-body text-muted-foreground">
            今の気分を選ぶだけで、あなたに合ったイベントをAIが提案します。
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <MoodSelector selected={selectedMood} onSelect={handleMoodSelect} />
        </motion.div>

        {selectedMood && !suggestion && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="mt-8 text-center"
          >
            <Button
              size="lg"
              data-testid="button-discover"
              onClick={handleDiscover}
              disabled={suggestMutation.isPending}
              className="min-w-[200px]"
            >
              {suggestMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  探しています...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  おすすめを見る
                </>
              )}
            </Button>
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          {suggestion && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.5 }}
              className="mt-10 space-y-8"
            >
              <Card className="p-6">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Sparkles className="w-4 h-4 text-primary" />
                  </div>
                  <p className="font-body text-sm text-foreground leading-relaxed" data-testid="text-ai-message">
                    {suggestion.message}
                  </p>
                </div>
              </Card>

              {suggestion.events.length > 0 ? (
                <div className="space-y-4">
                  <h3 className="font-display text-lg font-semibold tracking-wide text-foreground">
                    おすすめのイベント
                  </h3>
                  <div className="grid gap-6">
                    {suggestion.events.map((event, index) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        index={index}
                        onClick={() => navigate(`/events/${event.id}`)}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="font-body text-sm text-muted-foreground mb-4">
                    この気分に合うイベントは見つかりませんでした。
                  </p>
                  <Button variant="outline" onClick={() => navigate("/events")}>
                    すべてのイベントを見る
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              )}

              <div className="text-center">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelectedMood(undefined);
                    setSuggestion(null);
                  }}
                  data-testid="button-retry"
                >
                  もう一度選ぶ
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
