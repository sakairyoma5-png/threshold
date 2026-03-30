import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, Link } from "wouter";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { Calendar, Ticket, Heart, Bell, User, Store, MapPin, Clock, CheckCircle, XCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { MOOD_LABELS, STATUS_LABELS, TIER_LABELS } from "@/lib/constants";
import type { Booking, Event, Notification } from "@shared/models/threshold";

interface BookingWithEvent extends Booking {
  event?: Event;
}

interface VenueApplication {
  id: number;
  userId: string;
  businessName: string;
  description: string | null;
  address: string | null;
  area: string | null;
  status: string;
  adminNote: string | null;
  createdAt: string;
}

const venueApplicationFormSchema = z.object({
  businessName: z.string().min(1, "店舗名は必須です").max(100),
  description: z.string().max(500).optional(),
  address: z.string().max(200).optional(),
  area: z.string().max(50).optional(),
});

type VenueApplicationFormValues = z.infer<typeof venueApplicationFormSchema>;

export default function MyPage() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const form = useForm<VenueApplicationFormValues>({
    resolver: zodResolver(venueApplicationFormSchema),
    defaultValues: {
      businessName: "",
      description: "",
      address: "",
      area: "",
    },
  });

  useEffect(() => { document.title = "マイページ - THRESHOLD"; }, []);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({ title: "ログインが必要です", variant: "destructive" });
      setTimeout(() => { window.location.href = "/api/login"; }, 500);
    }
  }, [isAuthenticated, authLoading]);

  const { data: bookings, isLoading: bookingsLoading } = useQuery<BookingWithEvent[]>({
    queryKey: ["/api/bookings"],
    enabled: isAuthenticated,
  });

  const { data: notifications } = useQuery<Notification[]>({
    queryKey: ["/api/notifications"],
    enabled: isAuthenticated,
  });

  const { data: venueApplication, isLoading: applicationLoading } = useQuery<VenueApplication | null>({
    queryKey: ["/api/venue-applications/mine"],
    enabled: isAuthenticated && user?.role === "user",
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => apiRequest("PATCH", `/api/notifications/${id}/read`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/notifications"] }),
  });

  const applyMutation = useMutation({
    mutationFn: async (values: VenueApplicationFormValues) => {
      return apiRequest("POST", "/api/venue-applications", {
        businessName: values.businessName,
        description: values.description || undefined,
        address: values.address || undefined,
        area: values.area || undefined,
      });
    },
    onSuccess: () => {
      toast({ title: "申請を送信しました", description: "審査結果は通知でお知らせします。" });
      queryClient.invalidateQueries({ queryKey: ["/api/venue-applications/mine"] });
      form.reset();
    },
    onError: () => {
      toast({ title: "申請に失敗しました", description: "もう一度お試しください。", variant: "destructive" });
    },
  });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Skeleton className="w-24 h-24 rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) return null;

  const APPLICATION_STATUS_MAP: Record<string, { label: string; variant: "default" | "secondary" | "destructive"; icon: typeof Clock }> = {
    pending: { label: "審査中", variant: "secondary", icon: Clock },
    approved: { label: "承認済み", variant: "default", icon: CheckCircle },
    rejected: { label: "見送り", variant: "destructive", icon: XCircle },
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center gap-4 mb-8"
        >
          <Avatar className="w-16 h-16">
            <AvatarImage src={user?.profileImageUrl || undefined} />
            <AvatarFallback className="font-display text-xl bg-primary text-primary-foreground">
              {user?.firstName?.[0] || user?.email?.[0]?.toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-wide text-foreground" data-testid="text-user-name">
              {user?.firstName ? `${user.firstName} ${user.lastName || ""}`.trim() : "ゲスト"}
            </h1>
            <p className="font-body text-sm text-muted-foreground" data-testid="text-user-email">
              {user?.email}
            </p>
          </div>
        </motion.div>

        <Tabs defaultValue="bookings" className="space-y-6">
          <TabsList className="font-body">
            <TabsTrigger value="bookings" data-testid="tab-bookings">
              <Ticket className="w-4 h-4 mr-2" />
              予約
            </TabsTrigger>
            <TabsTrigger value="notifications" data-testid="tab-notifications">
              <Bell className="w-4 h-4 mr-2" />
              通知
            </TabsTrigger>
          </TabsList>

          <TabsContent value="bookings" className="space-y-4">
            {bookingsLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-24 rounded-md" />
              ))
            ) : bookings && bookings.length > 0 ? (
              bookings.map((booking) => (
                <Card
                  key={booking.id}
                  className="p-4 hover-elevate cursor-pointer"
                  data-testid={`card-booking-${booking.id}`}
                  onClick={() => navigate(`/events/${booking.eventId}`)}
                >
                  <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div className="space-y-1">
                      <h3 className="font-display text-sm font-semibold tracking-wide text-foreground">
                        {booking.event?.title || `イベント #${booking.eventId}`}
                      </h3>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-xs">
                          {TIER_LABELS[booking.tier]}
                        </Badge>
                        <span className="text-xs font-body text-muted-foreground">
                          {new Date(booking.createdAt).toLocaleDateString("ja-JP")}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-display text-lg font-bold text-foreground">
                        ¥{booking.totalPrice.toLocaleString()}
                      </span>
                      <p className="text-xs font-body text-muted-foreground">
                        {booking.status === "confirmed" ? "確定" : booking.status === "pending" ? "成立待ち" : booking.status}
                      </p>
                    </div>
                  </div>
                </Card>
              ))
            ) : (
              <div className="text-center py-12">
                <Ticket className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="font-body text-sm text-muted-foreground mb-4" data-testid="text-no-bookings">まだ予約がありません</p>
                <Button variant="outline" size="sm" onClick={() => navigate("/events")} data-testid="button-find-events">
                  イベントを探す
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="notifications" className="space-y-3">
            {notifications && notifications.length > 0 ? (
              notifications.map((notif) => (
                <Card
                  key={notif.id}
                  className={`p-4 border-l-2 ${notif.isRead ? "opacity-60 border-l-border" : "border-l-primary"}`}
                  data-testid={`card-notification-${notif.id}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-display text-sm font-semibold text-foreground mb-1">
                        {notif.title}
                      </h4>
                      <p className="font-body text-xs text-muted-foreground">{notif.message}</p>
                      <span className="font-body text-xs text-muted-foreground mt-2 block">
                        {new Date(notif.createdAt).toLocaleDateString("ja-JP")}
                      </span>
                      {notif.eventId && (
                        <Link href={`/events/${notif.eventId}`}>
                          <span className="font-body text-xs text-primary mt-2 block hover:underline cursor-pointer" data-testid={`link-notification-event-${notif.id}`}>
                            イベントを見る →
                          </span>
                        </Link>
                      )}
                    </div>
                    {!notif.isRead && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-xs text-muted-foreground shrink-0"
                        onClick={() => markReadMutation.mutate(notif.id)}
                        data-testid={`button-mark-read-${notif.id}`}
                      >
                        既読
                      </Button>
                    )}
                  </div>
                </Card>
              ))
            ) : (
              <div className="text-center py-12">
                <Bell className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="font-body text-sm text-muted-foreground" data-testid="text-no-notifications">通知はありません</p>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {user?.role === "user" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-10"
          >
            <div className="flex items-center gap-2 mb-4">
              <Store className="w-5 h-5 text-primary" />
              <h2 className="font-display text-xl font-bold tracking-wide text-foreground" data-testid="text-venue-application-heading">
                店舗オーナー申請
              </h2>
            </div>
            <p className="font-body text-sm text-muted-foreground mb-6" data-testid="text-venue-application-description">
              お店やスペースをお持ちの方は、店舗オーナーとして登録できます。承認後、イベントの企画・管理ができるようになります。
            </p>

            {applicationLoading ? (
              <Skeleton className="h-32 rounded-md" />
            ) : venueApplication ? (
              <Card className="p-6" data-testid="card-venue-application-status">
                <div className="flex items-start gap-3">
                  {(() => {
                    const statusInfo = APPLICATION_STATUS_MAP[venueApplication.status] || APPLICATION_STATUS_MAP.pending;
                    const StatusIcon = statusInfo.icon;
                    return (
                      <>
                        <StatusIcon className={`w-5 h-5 mt-0.5 shrink-0 ${
                          venueApplication.status === "approved" ? "text-primary" :
                          venueApplication.status === "rejected" ? "text-destructive" :
                          "text-muted-foreground"
                        }`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-display text-sm font-semibold text-foreground" data-testid="text-application-business-name">
                              {venueApplication.businessName}
                            </h3>
                            <Badge variant={statusInfo.variant} className="text-xs" data-testid="badge-application-status">
                              {statusInfo.label}
                            </Badge>
                          </div>
                          <p className="font-body text-xs text-muted-foreground" data-testid="text-application-date">
                            申請日: {new Date(venueApplication.createdAt).toLocaleDateString("ja-JP")}
                          </p>
                          {venueApplication.adminNote && (
                            <p className="font-body text-xs text-muted-foreground mt-2 p-2 bg-muted/50 rounded" data-testid="text-admin-note">
                              {venueApplication.adminNote}
                            </p>
                          )}
                          {venueApplication.status === "rejected" && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="mt-3"
                              data-testid="button-reapply"
                              onClick={() => {
                                queryClient.setQueryData(["/api/venue-applications/mine"], null);
                              }}
                            >
                              再申請する
                            </Button>
                          )}
                        </div>
                      </>
                    );
                  })()}
                </div>
              </Card>
            ) : (
              <Card className="p-6" data-testid="card-venue-application-form">
                <Form {...form}>
                  <form onSubmit={form.handleSubmit((values) => applyMutation.mutate(values))} className="space-y-4">
                    <FormField control={form.control} name="businessName" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">店舗名 *</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="例: カフェ・ルミエール" className="font-body" data-testid="input-business-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="description" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">店舗の説明</FormLabel>
                        <FormControl>
                          <Textarea {...field} placeholder="どんなお店・スペースですか？" rows={3} className="font-body" data-testid="input-venue-description" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <div className="grid sm:grid-cols-2 gap-4">
                      <FormField control={form.control} name="address" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="font-body text-sm">住所</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="東京都渋谷区..." className="font-body" data-testid="input-venue-address" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="area" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="font-body text-sm">エリア</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="渋谷 / 新宿 / 六本木..." className="font-body" data-testid="input-venue-area" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>
                    <div className="flex justify-end pt-2">
                      <Button
                        type="submit"
                        disabled={applyMutation.isPending}
                        data-testid="button-submit-application"
                      >
                        {applyMutation.isPending ? "送信中..." : "申請する"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </Card>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
