import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Search, Filter, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EventCard } from "@/components/event-card";
import { MOOD_LABELS } from "@/lib/constants";
import type { Event } from "@shared/models/threshold";

const moodFilters = [
  { id: "all", label: "すべて" },
  { id: "immersion", label: "じっくり没入" },
  { id: "serendipity", label: "新しい発見" },
  { id: "liberation", label: "気分転換" },
  { id: "contemplation", label: "じっくり考える" },
  { id: "solitude", label: "ひとりの時間" },
];

export default function Events() {
  const [, navigate] = useLocation();
  const [selectedMood, setSelectedMood] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => { document.title = "イベント - THRESHOLD"; }, []);

  const { data: events, isLoading } = useQuery<Event[]>({
    queryKey: ["/api/events"],
  });

  const filteredEvents = events?.filter((event) => {
    const matchesMood = selectedMood === "all" || event.mood === selectedMood;
    const matchesSearch = !searchQuery ||
      event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.venue.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesMood && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-2 mb-8"
        >
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-wider text-foreground">
            イベント
          </h1>
          <p className="font-body text-muted-foreground">
            最少催行人数に達すると開催が決定します。気になるイベントがあれば、ぜひ参加してください。
          </p>
        </motion.div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-8">
          <div className="relative flex-1 max-w-md w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              data-testid="input-search"
              placeholder="タイトル、会場で検索..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 font-body"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2 scrollbar-none">
          {moodFilters.map((mood) => (
            <Badge
              key={mood.id}
              data-testid={`filter-mood-${mood.id}`}
              variant={selectedMood === mood.id ? "default" : "secondary"}
              className={`cursor-pointer whitespace-nowrap font-body text-xs toggle-elevate ${
                selectedMood === mood.id ? "toggle-elevated" : ""
              }`}
              onClick={() => setSelectedMood(mood.id)}
            >
              {mood.label}
            </Badge>
          ))}
        </div>

        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-[16/9] rounded-md" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            ))}
          </div>
        ) : filteredEvents && filteredEvents.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((event, index) => (
              <EventCard
                key={event.id}
                event={event}
                index={index}
                onClick={() => navigate(`/events/${event.id}`)}
              />
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20"
          >
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <Search className="w-7 h-7 text-muted-foreground" />
            </div>
            <h3 className="font-display text-lg font-semibold text-foreground mb-2">
              該当するイベントがありません
            </h3>
            <p className="font-body text-sm text-muted-foreground">
              条件を変えて探してみてください。
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
