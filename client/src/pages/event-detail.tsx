import { useEffect, useState, type ReactNode } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { motion } from "framer-motion";
import { Calendar, MapPin, Clock, Users, Heart, Share2, ArrowLeft, Wine, UtensilsCrossed, CreditCard, Lock, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ThresholdProgress } from "@/components/threshold-progress";
import { MOOD_LABELS } from "@/lib/constants";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Event } from "@shared/models/threshold";
import { Elements, CardElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { getStripePromise } from "@/lib/stripe";
import type { Stripe } from "@stripe/stripe-js";

// Inner component that uses Stripe hooks (must be inside Elements provider)
function PaymentForm({
  clientSecret,
  eventTitle,
  tier,
  price,
  eventId,
  onSuccess,
  onCancel,
}: {
  clientSecret: string;
  eventTitle: string;
  tier: string;
  price: number;
  eventId: number;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [isPaying, setIsPaying] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setIsPaying(true);
    const cardElement = elements.getElement(CardElement);
    if (!cardElement) {
      setIsPaying(false);
      return;
    }

    const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
      payment_method: { card: cardElement },
    });

    if (error) {
      toast({
        title: "決済エラー",
        description: error.message || "カード情報を確認してください",
        variant: "destructive",
      });
      setIsPaying(false);
      return;
    }

    if (paymentIntent && (paymentIntent.status === "requires_capture" || paymentIntent.status === "succeeded")) {
      try {
        await apiRequest("POST", "/api/bookings", {
          eventId,
          tier,
          quantity: 1,
          totalPrice: price,
          stripePaymentIntentId: paymentIntent.id,
        });
        onSuccess();
      } catch (bookingError: any) {
        toast({
          title: "予約エラー",
          description: bookingError.message || "予約の記録に失敗しました",
          variant: "destructive",
        });
      }
    }

    setIsPaying(false);
  };

  const tierLabel = tier === "vip" ? "VIP" : tier === "premium" ? "PREMIUM" : "STANDARD";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="bg-muted/50 rounded-lg p-4">
        <div className="flex justify-between items-center mb-1">
          <span className="font-body text-sm text-muted-foreground">プラン</span>
          <span className="font-display text-sm font-semibold">{tierLabel}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="font-body text-sm text-muted-foreground">金額</span>
          <span className="font-display text-lg font-bold text-primary">¥{price.toLocaleString()}</span>
        </div>
        <p className="font-body text-xs text-muted-foreground mt-2">
          ※ 今すぐカードを仮押さえします。イベント成立後に初めて引き落としが行われます。
        </p>
      </div>

      <div>
        <label className="font-body text-sm text-foreground mb-2 block">
          <CreditCard className="w-4 h-4 inline mr-1 mb-0.5" />
          カード情報
        </label>
        <div className="border border-border rounded-md p-3 bg-background">
          <CardElement
            options={{
              style: {
                base: {
                  fontSize: "15px",
                  color: "#fff",
                  "::placeholder": { color: "#666" },
                },
              },
            }}
          />
        </div>
      </div>

      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Lock className="w-3 h-3" />
        <span>SSL暗号化で安全に処理されます (Stripe)</span>
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="outline" className="flex-1" onClick={onCancel} disabled={isPaying}>
          キャンセル
        </Button>
        <Button type="submit" className="flex-1" disabled={!stripe || isPaying} data-testid="button-pay-submit">
          {isPaying ? "処理中..." : "仮予約する"}
        </Button>
      </div>
    </form>
  );
}

// Guard component: awaits stripePromise and shows error state if Stripe is unavailable
function StripeKeyGuard({ stripePromise, onUnavailable, children }: {
  stripePromise: Promise<Stripe | null>;
  onUnavailable: () => void;
  children: ReactNode;
}) {
  const [stripeAvailable, setStripeAvailable] = useState<boolean | null>(null);
  useEffect(() => {
    stripePromise.then((s) => setStripeAvailable(s !== null));
  }, [stripePromise]);

  if (stripeAvailable === null) return (
    <div className="py-4 text-sm text-muted-foreground font-body">決済システムを接続中...</div>
  );
  if (!stripeAvailable) return (
    <div className="space-y-3 py-4">
      <p className="font-body text-sm text-destructive">決済システムに接続できませんでした。</p>
      <Button variant="outline" size="sm" onClick={onUnavailable}>閉じる</Button>
    </div>
  );
  return <>{children}</>;
}

export default function EventDetail() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();

  const [stripePromise, setStripePromise] = useState<Promise<Stripe | null> | null>(null);
  const [bookingDialog, setBookingDialog] = useState<{
    open: boolean;
    tier: string;
    price: number;
    clientSecret: string;
    paymentIntentId: string;
  } | null>(null);

  const [bookingSuccess, setBookingSuccess] = useState(false);

  useEffect(() => {
    setStripePromise(getStripePromise());
  }, []);

  const { data: event, isLoading } = useQuery<Event>({
    queryKey: ["/api/events", params.id],
  });

  const { data: existingBookings = [] } = useQuery<any[]>({
    queryKey: ["/api/bookings"],
    enabled: isAuthenticated,
  });

  const existingBooking = existingBookings.find(
    (b: any) => b.eventId === Number(params.id) && b.status !== "cancelled"
  );

  const paymentIntentMutation = useMutation({
    mutationFn: async ({ tier, price }: { tier: string; price: number }) => {
      if (!isAuthenticated) {
        window.location.href = "/api/login";
        throw new Error("Not authenticated");
      }
      const res = await apiRequest("POST", "/api/bookings/payment-intent", {
        eventId: event!.id,
        tier,
        quantity: 1,
      });
      const data = await res.json();
      return { clientSecret: data.clientSecret as string, paymentIntentId: data.paymentIntentId as string, amount: data.amount as number, tier, price };
    },
    onSuccess: (data) => {
      setBookingDialog({
        open: true,
        tier: data.tier,
        price: data.amount ?? data.price,
        clientSecret: data.clientSecret,
        paymentIntentId: data.paymentIntentId,
      });
    },
    onError: (error: any) => {
      toast({
        title: "エラー",
        description: error.message || "予約の準備に失敗しました",
        variant: "destructive",
      });
    },
  });

  const favMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/favorites", { eventId: event!.id }),
    onSuccess: () => {
      toast({ title: "お気に入りに追加しました" });
    },
  });

  const handleBookingSuccess = () => {
    setBookingDialog(null);
    setBookingSuccess(true);
    queryClient.invalidateQueries({ queryKey: ["/api/events", params.id] });
    queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
    toast({
      title: "仮予約完了",
      description: "カードを仮押さえしました。イベント成立後に引き落とされます。",
    });
  };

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
          <h2 className="font-display text-2xl font-bold text-foreground mb-2">イベントが見つかりません</h2>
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
    { key: "standard", label: "STANDARD", price: event.standardPrice, seats: event.standardSeats, desc: "一般席" },
    ...(event.premiumPrice ? [{ key: "premium", label: "PREMIUM", price: event.premiumPrice, seats: event.premiumSeats || 0, desc: "良い席で、より快適に" }] : []),
    ...(event.vipPrice ? [{ key: "vip", label: "VIP", price: event.vipPrice, seats: event.vipSeats || 0, desc: "特別席・限定特典つき" }] : []),
  ];

  const isEventClosed = event.status === "completed" || event.status === "cancelled";
  const isAlreadyBooked = !!existingBooking || bookingSuccess;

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
                  イベントについて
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
                    {isMet ? "開催決定！" : "開催まであと少し"}
                  </h3>
                  <ThresholdProgress current={event.currentAttendees} target={event.minAttendees} />
                </div>

                <Separator />

                {isAlreadyBooked ? (
                  <div className="text-center space-y-3">
                    <div className="flex items-center justify-center gap-2 text-green-500">
                      <CheckCircle className="w-5 h-5" />
                      <span className="font-body text-sm font-medium">予約済み</span>
                    </div>
                    <p className="font-body text-xs text-muted-foreground">
                      イベント成立後にカードが引き落とされます
                    </p>
                    <Badge variant="outline" className="text-xs" data-testid="badge-booked">
                      仮予約完了
                    </Badge>
                  </div>
                ) : (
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
                          disabled={paymentIntentMutation.isPending || isEventClosed}
                          onClick={() => paymentIntentMutation.mutate({ tier: tier.key, price: tier.price! })}
                        >
                          <CreditCard className="w-4 h-4 mr-2" />
                          {paymentIntentMutation.isPending ? "準備中..." : "予約する"}
                        </Button>
                      </div>
                    ))}
                    <p className="font-body text-xs text-muted-foreground text-center">
                      カード仮押さえ。成立後に課金されます。
                    </p>
                  </div>
                )}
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

      {/* Payment Dialog */}
      <Dialog
        open={bookingDialog?.open || false}
        onOpenChange={(open) => {
          if (!open) setBookingDialog(null);
        }}
      >
        <DialogContent className="sm:max-w-md" data-testid="dialog-payment">
          <DialogHeader>
            <DialogTitle className="font-display">お支払い情報</DialogTitle>
            <DialogDescription className="font-body text-sm">
              「{event.title}」の仮予約。イベント成立後のみ引き落とされます。
            </DialogDescription>
          </DialogHeader>

          {bookingDialog && stripePromise ? (
            <StripeKeyGuard stripePromise={stripePromise} onUnavailable={() => setBookingDialog(null)}>
              <Elements stripe={stripePromise} options={{ clientSecret: bookingDialog.clientSecret }}>
                <PaymentForm
                  clientSecret={bookingDialog.clientSecret}
                  eventTitle={event.title}
                  tier={bookingDialog.tier}
                  price={bookingDialog.price}
                  eventId={event.id}
                  onSuccess={handleBookingSuccess}
                  onCancel={() => setBookingDialog(null)}
                />
              </Elements>
            </StripeKeyGuard>
          ) : bookingDialog ? (
            <div className="space-y-4">
              <p className="font-body text-sm text-muted-foreground">
                決済システムを準備中です。しばらくお待ちください。
              </p>
              <Button variant="outline" onClick={() => setBookingDialog(null)}>閉じる</Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
