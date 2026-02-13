import { useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { motion } from "framer-motion";
import { Calendar, MapPin, Clock, Users, Heart, Share2, ArrowLeft, Wine, UtensilsCrossed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { ThresholdProgress } from "@/components/threshold-progress";
import { MOOD_LABELS, TIER_LABELS } from "@/lib/constants";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Event } from "@shared/models/threshold";

export default function EventDetail() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();

  const { data: event, isLoading } = useQuery<Event>({
    queryKey: ["/api/events", params.id],
  });

  const bookMutation = useMutation({
    mutationFn: async (tier: string) => {
      if (!isAuthenticated) {
        window.location.href = "/api/login";
        return;
      }
      const price = tier === "vip" ? event!.vipPrice :
                    tier === "premium" ? event!.premiumPrice :
                    event!.standardPrice;
      return apiRequest("POST", "/api/bookings", {
        eventId: event!.id,
        tier,
        quantity: 1,
        totalPrice: price,
      });
    },
    onSuccess: () => {
      toast({ title: "予約完了", description: "今夜が、あなたの夜になりました。" });
      queryClient.invalidateQueries({ queryKey: ["/api/events", params.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
    },
    onError: () => {
      toast({ title: "エラー", description: "予約できませんでした。", variant: "destructive" });
    },
  });

  const favMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/favorites", { eventId: event!.id }),
    onSuccess: () => {
      toast({ title: "お気に入りに追加しました" });
    },
  });

  useEffect(() => {
    document.title = event ? `${event.title} - THRESHOLD` : "THRESHOLD";
  }, [event]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="aspect-[21/9] rounded-md" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="font-display text-2xl font-bold text-foreground mb-2">夜が見つかりません</h2>
          <Button variant="outline" onClick={() => navigate("/events")}>戻る</Button>
        </div>
      </div>
    );
  }

  const isMet = event.currentAttendees >= event.minAttendees;
  const dateStr = new Date(event.date).toLocaleDateString("ja-JP", {
    year: "numeric", month: "long", day: "numeric", weekday: "long",
  });

  const tiers = [
    { key: "standard", label: "STANDARD", price: event.standardPrice, seats: event.standardSeats, desc: "少し良い夜" },
    ...(event.premiumPrice ? [{ key: "premium", label: "PREMIUM", price: event.premiumPrice, seats: event.premiumSeats || 0, desc: "静かで知的な空間" }] : []),
    ...(event.vipPrice ? [{ key: "vip", label: "VIP", price: event.vipPrice, seats: event.vipSeats || 0, desc: "最も濃密な体験" }] : []),
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <Button
          variant="ghost"
          size="sm"
          data-testid="button-back"
          onClick={() => navigate("/events")}
          className="mb-6 font-body"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          戻る
        </Button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="relative aspect-[21/9] rounded-md overflow-hidden mb-8">
            {event.imageUrl ? (
              <img src={event.imageUrl} alt={event.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-primary/20 via-card to-muted" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6">
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <Badge variant="secondary" className="bg-white/10 text-white/90 backdrop-blur-sm border-0">
                  {MOOD_LABELS[event.mood]}
                </Badge>
                <Badge variant="secondary" className="bg-white/10 text-white/90 backdrop-blur-sm border-0">
                  {event.category}
                </Badge>
                {isMet && (
                  <Badge className="bg-green-600/80 text-white border-0">成立</Badge>
                )}
              </div>
              {event.copyLine && (
                <p className="text-white/70 text-sm font-body mb-1">{event.copyLine}</p>
              )}
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-wide">
                {event.title}
              </h1>
              {event.subtitle && (
                <p className="font-body text-white/80 text-sm mt-1">{event.subtitle}</p>
              )}
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <Card className="p-6">
                <div className="grid sm:grid-cols-2 gap-4 font-body text-sm">
                  <div className="flex items-center gap-3">
                    <Calendar className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <span data-testid="text-event-date">{dateStr}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <span data-testid="text-event-time">
                      {event.doorOpenTime && `開場 ${event.doorOpenTime} / `}開始 {event.startTime}
                      {event.endTime && ` / 終了 ${event.endTime}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <MapPin className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <span data-testid="text-event-venue">{event.venue}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Users className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <span data-testid="text-event-capacity">
                      定員 {event.maxAttendees}名 / 最少催行 {event.minAttendees}名
                    </span>
                  </div>
                </div>
              </Card>

              <div>
                <h2 className="font-display text-xl font-semibold tracking-wide text-foreground mb-4">
                  この夜について
                </h2>
                <p className="font-body text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {event.description}
                </p>
              </div>

              {(event.themeFood || event.themeDrink) && (
                <div>
                  <h2 className="font-display text-xl font-semibold tracking-wide text-foreground mb-4">
                    テーマフード & ドリンク
                  </h2>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {event.themeFood && (
                      <Card className="p-4 flex items-start gap-3">
                        <UtensilsCrossed className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-body text-sm font-medium text-foreground">Food</p>
                          <p className="font-body text-sm text-muted-foreground">{event.themeFood}</p>
                        </div>
                      </Card>
                    )}
                    {event.themeDrink && (
                      <Card className="p-4 flex items-start gap-3">
                        <Wine className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-body text-sm font-medium text-foreground">Drink</p>
                          <p className="font-body text-sm text-muted-foreground">{event.themeDrink}</p>
                        </div>
                      </Card>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-6">
              <Card className="p-6 space-y-6">
                <div>
                  <h3 className="font-display text-lg font-semibold tracking-wide text-foreground mb-4">
                    {isMet ? "今夜が、この都市に生まれました。" : "成立まで"}
                  </h3>
                  <ThresholdProgress current={event.currentAttendees} target={event.minAttendees} />
                </div>

                <Separator />

                <div className="space-y-3">
                  {tiers.map((tier) => (
                    <div key={tier.key} className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-display text-sm font-semibold tracking-wider text-foreground">
                            {tier.label}
                          </p>
                          <p className="font-body text-xs text-muted-foreground">{tier.desc}</p>
                        </div>
                        <span className="font-display text-lg font-bold text-foreground">
                          ¥{tier.price?.toLocaleString()}
                        </span>
                      </div>
                      <Button
                        className="w-full"
                        data-testid={`button-book-${tier.key}`}
                        disabled={bookMutation.isPending || event.status === "completed" || event.status === "cancelled"}
                        onClick={() => bookMutation.mutate(tier.key)}
                      >
                        {bookMutation.isPending ? "処理中..." : "予約する"}
                      </Button>
                    </div>
                  ))}
                </div>
              </Card>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  data-testid="button-favorite"
                  onClick={() => favMutation.mutate()}
                >
                  <Heart className="w-4 h-4 mr-2" />
                  お気に入り
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  data-testid="button-share"
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.href);
                    toast({ title: "リンクをコピーしました" });
                  }}
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  共有
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
