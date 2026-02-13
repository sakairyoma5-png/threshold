import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { motion } from "framer-motion";
import { MapPin, ArrowLeft, Calendar } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { MOOD_LABELS, STATUS_LABELS } from "@/lib/constants";
import type { Event } from "@shared/models/threshold";

interface VenueData {
  id: string;
  venueName: string;
  venueDescription: string | null;
  venueAddress: string | null;
  venueArea: string | null;
  venueImageUrl: string | null;
}

export default function VenueProfile() {
  const [, params] = useRoute("/venues/:id");
  const venueId = params?.id;

  const { data: venue, isLoading } = useQuery<VenueData>({
    queryKey: ["/api/venues", venueId],
    enabled: !!venueId,
  });

  const { data: allEvents } = useQuery<Event[]>({
    queryKey: ["/api/events"],
  });

  const venueEvents = allEvents?.filter((e) =>
    venue?.venueName && e.venue?.toLowerCase().includes(venue.venueName.toLowerCase())
  ) || [];

  useEffect(() => {
    document.title = venue ? `${venue.venueName} - THRESHOLD` : "店舗情報 - THRESHOLD";
  }, [venue]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
          <Skeleton className="h-8 w-48 mb-4" />
          <Skeleton className="h-48 rounded-md mb-6" />
          <Skeleton className="h-20 mb-4" />
        </div>
      </div>
    );
  }

  if (!venue) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="font-display text-2xl font-bold tracking-wider text-foreground" data-testid="text-venue-not-found">
            店舗が見つかりません
          </h1>
          <Link href="/events">
            <Button data-testid="button-back-events">
              <ArrowLeft className="w-4 h-4 mr-2" />
              イベント一覧に戻る
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <Link href="/events">
          <Button variant="ghost" size="sm" className="mb-4" data-testid="button-back">
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
            戻る
          </Button>
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {venue.venueImageUrl && (
            <div className="relative w-full h-48 sm:h-64 rounded-md overflow-hidden mb-6">
              <img
                src={venue.venueImageUrl}
                alt={venue.venueName}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <div className="absolute bottom-4 left-4">
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wider text-white" data-testid="text-venue-name">
                  {venue.venueName}
                </h1>
              </div>
            </div>
          )}

          {!venue.venueImageUrl && (
            <h1 className="font-display text-3xl font-bold tracking-wider text-foreground mb-4" data-testid="text-venue-name">
              {venue.venueName}
            </h1>
          )}

          <div className="space-y-4 mb-8">
            {(venue.venueArea || venue.venueAddress) && (
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <div>
                  {venue.venueArea && (
                    <Badge variant="secondary" className="text-xs mr-2" data-testid="badge-venue-area">
                      {venue.venueArea}
                    </Badge>
                  )}
                  {venue.venueAddress && (
                    <span className="font-body text-sm text-muted-foreground" data-testid="text-venue-address">
                      {venue.venueAddress}
                    </span>
                  )}
                </div>
              </div>
            )}

            {venue.venueDescription && (
              <p className="font-body text-sm text-foreground leading-relaxed" data-testid="text-venue-description">
                {venue.venueDescription}
              </p>
            )}
          </div>

          {venueEvents.length > 0 && (
            <>
              <div className="flex items-center gap-2 mb-4">
                <Calendar className="w-4 h-4 text-primary" />
                <h2 className="font-display text-xl font-semibold tracking-wide text-foreground" data-testid="text-venue-events-heading">
                  この店舗のイベント
                </h2>
              </div>
              <div className="space-y-3">
                {venueEvents.map((event) => (
                  <Link key={event.id} href={`/events/${event.id}`}>
                    <Card className="p-4 hover-elevate cursor-pointer" data-testid={`venue-event-${event.id}`}>
                      <div className="flex items-center justify-between gap-4 flex-wrap">
                        <div className="min-w-0">
                          <h3 className="font-display text-sm font-semibold tracking-wide text-foreground" data-testid={`text-event-title-${event.id}`}>
                            {event.title}
                          </h3>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <Badge variant="secondary" className="text-xs">
                              {MOOD_LABELS[event.mood]}
                            </Badge>
                            <Badge variant={event.status === "open" ? "default" : "secondary"} className="text-xs">
                              {STATUS_LABELS[event.status as keyof typeof STATUS_LABELS] || event.status}
                            </Badge>
                            <span className="font-body text-xs text-muted-foreground">
                              {new Date(event.date).toLocaleDateString("ja-JP")}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-body text-xs text-muted-foreground">参加者</p>
                          <p className="font-display text-sm font-bold text-foreground">
                            {event.currentAttendees}/{event.minAttendees}
                          </p>
                        </div>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            </>
          )}

          {venueEvents.length === 0 && (
            <div className="text-center py-12" data-testid="text-no-venue-events">
              <Calendar className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="font-body text-sm text-muted-foreground">この店舗のイベントはまだありません</p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
