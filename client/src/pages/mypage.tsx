import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { Calendar, Ticket, Heart, Bell, User } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { MOOD_LABELS, STATUS_LABELS, TIER_LABELS } from "@/lib/constants";
import type { Booking, Event, Notification } from "@shared/models/threshold";

interface BookingWithEvent extends Booking {
  event?: Event;
}

export default function MyPage() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();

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

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Skeleton className="w-24 h-24 rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) return null;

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
                <p className="font-body text-sm text-muted-foreground mb-4">まだ予約がありません</p>
                <Button variant="outline" size="sm" onClick={() => navigate("/events")}>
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
                  className={`p-4 ${notif.isRead ? "opacity-60" : ""}`}
                  data-testid={`card-notification-${notif.id}`}
                >
                  <h4 className="font-display text-sm font-semibold text-foreground mb-1">
                    {notif.title}
                  </h4>
                  <p className="font-body text-xs text-muted-foreground">{notif.message}</p>
                  <span className="font-body text-xs text-muted-foreground mt-2 block">
                    {new Date(notif.createdAt).toLocaleDateString("ja-JP")}
                  </span>
                </Card>
              ))
            ) : (
              <div className="text-center py-12">
                <Bell className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="font-body text-sm text-muted-foreground">通知はありません</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
