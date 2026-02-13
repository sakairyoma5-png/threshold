import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { ArrowRight, CalendarDays, Sparkles, Star, TrendingUp, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EventCard } from "@/components/event-card";
import { ThresholdProgress } from "@/components/threshold-progress";
import { MOOD_LABELS } from "@/lib/constants";
import { useAuth } from "@/hooks/use-auth";
import type { Event } from "@shared/models/threshold";

export default function Home() {
  const [, navigate] = useLocation();
  const { user } = useAuth();

  useEffect(() => { document.title = "ホーム - THRESHOLD"; }, []);

  const { data: events, isLoading } = useQuery<Event[]>({
    queryKey: ["/api/events"],
  });

  const upcomingEvents = events
    ?.filter((e) => e.status === "open" || e.status === "threshold_met")
    ?.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    ?.slice(0, 3);

  const nearThreshold = events
    ?.filter((e) => e.status === "open" && e.minAttendees > 0)
    ?.sort((a, b) => (b.currentAttendees / b.minAttendees) - (a.currentAttendees / a.minAttendees))
    ?.slice(0, 3);

  const metEvents = events?.filter((e) => e.status === "threshold_met" || e.status === "confirmed");

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wider text-foreground" data-testid="text-home-greeting">
            おかえりなさい{user?.firstName ? `、${user.firstName}さん` : ""}
          </h1>
          <p className="font-body text-sm text-muted-foreground mt-1" data-testid="text-home-subtitle">
            気になるイベントをチェックしましょう
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-10"
        >
          {[
            { label: "イベント", icon: CalendarDays, href: "/events", count: events?.length, testId: "shortcut-events" },
            { label: "おすすめ", icon: Sparkles, href: "/discover", testId: "shortcut-discover" },
            { label: "リクエスト", icon: Star, href: "/wishes", testId: "shortcut-wishes" },
            { label: "開催決定", icon: TrendingUp, count: metEvents?.length, href: "/events", testId: "shortcut-confirmed" },
          ].map((item) => (
            <Card
              key={item.label}
              className="overflow-visible cursor-pointer hover-elevate active-elevate-2 p-4"
              onClick={() => navigate(item.href)}
              data-testid={item.testId}
            >
              <div className="flex flex-col gap-2">
                <item.icon className="w-5 h-5 text-muted-foreground" />
                <span className="font-body text-sm text-foreground">{item.label}</span>
                {item.count !== undefined && (
                  <span className="font-display text-xl font-bold text-foreground" data-testid={`count-${item.testId}`}>
                    {isLoading ? "..." : item.count || 0}
                  </span>
                )}
              </div>
            </Card>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mb-10"
        >
          <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-wider text-foreground" data-testid="heading-upcoming">
              もうすぐ開催
            </h2>
            <Button variant="ghost" size="sm" onClick={() => navigate("/events")} data-testid="button-view-all-events">
              すべて見る
              <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </div>

          {isLoading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="aspect-[16/9] rounded-md" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))}
            </div>
          ) : upcomingEvents && upcomingEvents.length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {upcomingEvents.map((event, index) => (
                <EventCard
                  key={event.id}
                  event={event}
                  index={index}
                  onClick={() => navigate(`/events/${event.id}`)}
                />
              ))}
            </div>
          ) : (
            <Card className="p-8 text-center">
              <p className="font-body text-sm text-muted-foreground" data-testid="text-no-upcoming">
                現在募集中のイベントはありません
              </p>
            </Card>
          )}
        </motion.div>

        {nearThreshold && nearThreshold.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
              <h2 className="font-display text-lg sm:text-xl font-bold tracking-wider text-foreground" data-testid="heading-near-threshold">
                あと少しで開催決定
              </h2>
            </div>

            <div className="space-y-3">
              {nearThreshold.map((event) => {
                const dateStr = new Date(event.date).toLocaleDateString("ja-JP", {
                  month: "long",
                  day: "numeric",
                  weekday: "short",
                });
                return (
                  <Card
                    key={event.id}
                    className="overflow-visible cursor-pointer hover-elevate active-elevate-2 p-4"
                    onClick={() => navigate(`/events/${event.id}`)}
                    data-testid={`near-threshold-event-${event.id}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <h3 className="font-display text-sm font-semibold text-foreground truncate">
                            {event.title}
                          </h3>
                          <Badge variant="secondary" className="text-xs shrink-0">
                            {MOOD_LABELS[event.mood] || event.mood}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground font-body flex-wrap">
                          <span className="flex items-center gap-1">
                            <CalendarDays className="w-3 h-3" />
                            {dateStr}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            {event.currentAttendees}/{event.minAttendees}人
                          </span>
                        </div>
                      </div>
                      <div className="w-full sm:w-40 shrink-0">
                        <ThresholdProgress
                          current={event.currentAttendees}
                          target={event.minAttendees}
                          compact
                        />
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
