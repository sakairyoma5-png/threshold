import { motion } from "framer-motion";
import { Calendar, MapPin, Users, Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThresholdProgress } from "@/components/threshold-progress";
import { MOOD_LABELS, STATUS_LABELS } from "@/lib/constants";
import type { Event } from "@shared/models/threshold";

interface EventCardProps {
  event: Event;
  index?: number;
  onClick?: () => void;
}

export function EventCard({ event, index = 0, onClick }: EventCardProps) {
  const isMet = event.currentAttendees >= event.minAttendees;
  const dateStr = new Date(event.date).toLocaleDateString("ja-JP", {
    month: "long",
    day: "numeric",
    weekday: "short",
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.5 }}
    >
      <Card
        data-testid={`card-event-${event.id}`}
        className="overflow-visible cursor-pointer group hover-elevate active-elevate-2"
        onClick={onClick}
      >
        <div className="relative aspect-[16/9] overflow-hidden rounded-t-md">
          {event.imageUrl ? (
            <img
              src={event.imageUrl}
              alt={event.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-primary/20 via-card to-muted" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          <div className="absolute top-3 left-3 flex items-center gap-2 flex-wrap">
            <Badge variant="secondary" className="bg-black/50 text-white/90 backdrop-blur-sm border-0 text-xs">
              {MOOD_LABELS[event.mood] || event.mood}
            </Badge>
            {isMet && (
              <Badge className="bg-green-600/80 text-white backdrop-blur-sm border-0 text-xs">
                成立
              </Badge>
            )}
          </div>
          <div className="absolute bottom-3 left-3 right-3">
            {event.copyLine && (
              <p className="text-white/80 text-xs font-body mb-1 line-clamp-1">
                {event.copyLine}
              </p>
            )}
            <h3 className="font-display text-lg font-bold text-white leading-tight line-clamp-2">
              {event.title}
            </h3>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <div className="flex items-center gap-4 text-xs text-muted-foreground font-body flex-wrap">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {dateStr}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {event.startTime}
            </span>
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              <span className="truncate max-w-[120px]">{event.venue}</span>
            </span>
          </div>

          <ThresholdProgress
            current={event.currentAttendees}
            target={event.minAttendees}
            compact
          />

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-baseline gap-1">
              <span className="font-display text-lg font-bold text-foreground">
                ¥{event.standardPrice.toLocaleString()}
              </span>
              <span className="text-xs text-muted-foreground font-body">〜</span>
            </div>
            <span className="flex items-center gap-1 text-xs text-muted-foreground font-body">
              <Users className="w-3.5 h-3.5" />
              {event.currentAttendees}/{event.maxAttendees}
            </span>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
