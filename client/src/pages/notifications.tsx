import { useQuery, useMutation } from "@tanstack/react-query";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { Bell, Check } from "lucide-react";
import { Link } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Notification } from "@shared/models/threshold";

export default function Notifications() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  useEffect(() => { document.title = "通知 - THRESHOLD"; }, []);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      window.location.href = "/api/login";
    }
  }, [isAuthenticated, authLoading]);

  const { data: notifications, isLoading } = useQuery<Notification[]>({
    queryKey: ["/api/notifications"],
    enabled: isAuthenticated,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => apiRequest("PATCH", `/api/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    },
  });

  if (authLoading || !isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground mb-2">
            通知
          </h1>
          <p className="font-body text-sm text-muted-foreground mb-8">
            夜の成立通知やお知らせ
          </p>

          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-20 rounded-md" />
              ))}
            </div>
          ) : notifications && notifications.length > 0 ? (
            <div className="space-y-3">
              {notifications.map((notif, index) => (
                <motion.div
                  key={notif.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card
                    className={`p-4 border-l-2 ${notif.isRead ? "opacity-60 border-l-border" : "border-l-primary"}`}
                    data-testid={`notification-${notif.id}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <h4 className="font-display text-sm font-semibold text-foreground mb-1">
                          {notif.title}
                        </h4>
                        <p className="font-body text-xs text-muted-foreground leading-relaxed">
                          {notif.message}
                        </p>
                        <span className="font-body text-xs text-muted-foreground mt-2 block">
                          {new Date(notif.createdAt).toLocaleDateString("ja-JP", {
                            month: "long", day: "numeric", hour: "2-digit", minute: "2-digit",
                          })}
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
                          size="icon"
                          variant="ghost"
                          onClick={() => markReadMutation.mutate(notif.id)}
                          data-testid={`button-mark-read-${notif.id}`}
                        >
                          <Check className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <Bell className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                通知はありません
              </h3>
              <p className="font-body text-sm text-muted-foreground">
                夜が成立すると、ここにお知らせが届きます。
              </p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
