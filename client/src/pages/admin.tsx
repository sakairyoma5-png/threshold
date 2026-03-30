import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Plus, Calendar, Users, TrendingUp, Ticket, Heart, Check, X as XIcon, Shield, ShieldCheck, Store, CreditCard, Ban } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { MOOD_LABELS, STATUS_LABELS, WISH_CATEGORY_LABELS, WISH_STATUS_LABELS } from "@/lib/constants";
import type { Event, Booking, Wish } from "@shared/models/threshold";
import type { User } from "@shared/models/auth";

interface VenueApplicationItem {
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

const ROLE_LABELS: Record<string, string> = {
  user: "一般ユーザー",
  venue: "店舗オーナー",
  admin: "管理者",
};

const createEventSchema = z.object({
  title: z.string().min(1, "タイトルは必須です"),
  subtitle: z.string().optional(),
  description: z.string().min(1, "説明は必須です"),
  mood: z.enum(["immersion", "serendipity", "liberation", "contemplation", "solitude"]),
  category: z.string().min(1, "カテゴリは必須です"),
  venue: z.string().min(1, "会場は必須です"),
  venueAddress: z.string().optional(),
  date: z.string().min(1, "日程は必須です"),
  startTime: z.string().min(1, "開始時間は必須です"),
  endTime: z.string().optional(),
  doorOpenTime: z.string().optional(),
  minAttendees: z.coerce.number().min(1).default(10),
  maxAttendees: z.coerce.number().min(1).default(30),
  standardPrice: z.coerce.number().min(0).default(4500),
  premiumPrice: z.coerce.number().optional(),
  vipPrice: z.coerce.number().optional(),
  standardSeats: z.coerce.number().min(1).default(20),
  premiumSeats: z.coerce.number().optional(),
  vipSeats: z.coerce.number().optional(),
  copyLine: z.string().optional(),
  themeFood: z.string().optional(),
  themeDrink: z.string().optional(),
  imageUrl: z.string().url().optional().or(z.literal("")),
});

type CreateEventForm = z.infer<typeof createEventSchema>;

export default function Admin() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"events" | "wishes" | "users" | "applications">("events");

  useEffect(() => {
    document.title = "管理画面 - THRESHOLD";
    if (!authLoading && !isAuthenticated) {
      window.location.href = "/api/login";
    }
  }, [isAuthenticated, authLoading]);

  const form = useForm<CreateEventForm>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      title: "",
      subtitle: "",
      description: "",
      mood: "immersion",
      category: "",
      venue: "",
      venueAddress: "",
      date: "",
      startTime: "",
      endTime: "",
      doorOpenTime: "",
      minAttendees: 10,
      maxAttendees: 30,
      standardPrice: 4500,
      standardSeats: 20,
      copyLine: "",
      themeFood: "",
      themeDrink: "",
      imageUrl: "",
    },
  });

  const { data: events, isLoading } = useQuery<Event[]>({
    queryKey: ["/api/events"],
    enabled: isAuthenticated,
  });

  const { data: allBookings } = useQuery<Booking[]>({
    queryKey: ["/api/admin/bookings"],
    enabled: isAuthenticated,
  });

  const { data: allWishes, isLoading: wishesLoading } = useQuery<Wish[]>({
    queryKey: ["/api/wishes"],
    enabled: isAuthenticated,
  });

  const wishStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      return apiRequest("PATCH", `/api/admin/wishes/${id}/status`, { status });
    },
    onSuccess: (_, { status }) => {
      toast({ title: status === "approved" ? "承認しました" : "見送りにしました" });
      queryClient.invalidateQueries({ queryKey: ["/api/wishes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/wishes/approved"] });
    },
    onError: () => {
      toast({ title: "エラー", variant: "destructive" });
    },
  });

  const createMutation = useMutation({
    mutationFn: async (values: CreateEventForm) => {
      const data = {
        ...values,
        date: new Date(values.date).toISOString(),
        status: "open" as const,
        premiumPrice: values.premiumPrice || undefined,
        vipPrice: values.vipPrice || undefined,
        premiumSeats: values.premiumSeats || undefined,
        vipSeats: values.vipSeats || undefined,
        imageUrl: values.imageUrl || undefined,
        subtitle: values.subtitle || undefined,
        venueAddress: values.venueAddress || undefined,
        endTime: values.endTime || undefined,
        doorOpenTime: values.doorOpenTime || undefined,
        copyLine: values.copyLine || undefined,
        themeFood: values.themeFood || undefined,
        themeDrink: values.themeDrink || undefined,
      };
      return apiRequest("POST", "/api/events", data);
    },
    onSuccess: () => {
      toast({ title: "イベントを作成しました" });
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      setDialogOpen(false);
      form.reset();
    },
    onError: () => {
      toast({ title: "エラー", description: "作成できませんでした。", variant: "destructive" });
    },
  });

  const { data: allUsers, isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
    enabled: isAuthenticated && user?.role === "admin",
  });

  const { data: venueApplications, isLoading: applicationsLoading } = useQuery<VenueApplicationItem[]>({
    queryKey: ["/api/admin/venue-applications"],
    enabled: isAuthenticated && user?.role === "admin",
  });

  const applicationMutation = useMutation({
    mutationFn: async ({ id, status, adminNote }: { id: number; status: string; adminNote?: string }) => {
      return apiRequest("PATCH", `/api/admin/venue-applications/${id}/status`, { status, adminNote });
    },
    onSuccess: (_, { status }) => {
      toast({ title: status === "approved" ? "承認しました" : "見送りにしました" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/venue-applications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
    },
    onError: () => {
      toast({ title: "エラー", variant: "destructive" });
    },
  });

  const roleMutation = useMutation({
    mutationFn: async ({ id, role }: { id: string; role: string }) => {
      return apiRequest("PATCH", `/api/admin/users/${id}/role`, { role });
    },
    onSuccess: () => {
      toast({ title: "ロールを更新しました" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
    onError: () => {
      toast({ title: "エラー", description: "ロールの更新に失敗しました。", variant: "destructive" });
    },
  });

  const capturePaymentsMutation = useMutation({
    mutationFn: async (eventId: number) => {
      const res = await apiRequest("POST", `/api/events/${eventId}/capture-payments`, {});
      return res.json() as Promise<{ captured: number; failed: number; eventConfirmed: boolean; message: string }>;
    },
    onSuccess: (data) => {
      if (data.failed > 0) {
        toast({
          title: "一部決済失敗",
          description: `${data.captured}件確定、${data.failed}件失敗。イベントは未確定のままです。`,
          variant: "destructive",
        });
      } else {
        toast({
          title: "決済確定完了",
          description: `${data.captured}件の決済を確定しました。`,
        });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/bookings"] });
    },
    onError: (error: any) => {
      toast({ title: "エラー", description: error.message || "決済の確定に失敗しました", variant: "destructive" });
    },
  });

  const cancelPaymentsMutation = useMutation({
    mutationFn: async (eventId: number) => {
      const res = await apiRequest("POST", `/api/events/${eventId}/cancel-payments`, {});
      return res.json() as Promise<{ cancelled: number; failed: number; eventCancelled: boolean; message: string }>;
    },
    onSuccess: (data) => {
      if (data.failed > 0) {
        toast({
          title: "一部キャンセル失敗",
          description: `${data.cancelled}件キャンセル、${data.failed}件失敗。イベントステータスは維持されます。`,
          variant: "destructive",
        });
      } else {
        toast({
          title: "キャンセル完了",
          description: `${data.cancelled}件の予約をキャンセルしました。`,
        });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/bookings"] });
    },
    onError: (error: any) => {
      toast({ title: "エラー", description: error.message || "キャンセルに失敗しました", variant: "destructive" });
    },
  });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background p-8">
        <Skeleton className="h-8 w-48 mb-8" />
        <div className="grid sm:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      </div>
    );
  }

  if (!authLoading && user?.role !== "admin") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4 max-w-md px-4">
          <Shield className="w-12 h-12 text-muted-foreground mx-auto" />
          <h1 className="font-display text-2xl font-bold tracking-wider text-foreground" data-testid="text-access-denied">
            アクセス権限がありません
          </h1>
          <p className="font-body text-sm text-muted-foreground" data-testid="text-access-denied-message">
            この画面は管理者のみ利用できます。
          </p>
          <Button onClick={() => window.location.href = "/"} data-testid="button-back-home">
            ホームに戻る
          </Button>
        </div>
      </div>
    );
  }

  const totalRevenue = allBookings?.reduce((sum, b) => sum + b.totalPrice, 0) || 0;
  const totalBookings = allBookings?.length || 0;
  const activeEvents = events?.filter((e) => e.status === "open" || e.status === "threshold_met").length || 0;
  const pendingWishCount = allWishes?.filter((w) => w.status === "pending").length || 0;
  const pendingAppCount = venueApplications?.filter((a) => a.status === "pending").length || 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-wider text-foreground" data-testid="text-admin-title">
              管理画面
            </h1>
            <p className="font-body text-sm text-muted-foreground" data-testid="text-admin-subtitle">イベントとリクエストの管理</p>
          </div>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-event">
                <Plus className="w-4 h-4 mr-2" />
                イベントを作成
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="font-display tracking-wider" data-testid="text-dialog-title">新しいイベントを作成</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit((values) => createMutation.mutate(values))}
                  className="space-y-4"
                >
                  <div className="grid sm:grid-cols-2 gap-4">
                    <FormField control={form.control} name="title" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">タイトル *</FormLabel>
                        <FormControl><Input {...field} className="font-body" data-testid="input-title" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="subtitle" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">サブタイトル</FormLabel>
                        <FormControl><Input {...field} className="font-body" data-testid="input-subtitle" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>

                  <FormField control={form.control} name="description" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-body text-sm">説明 *</FormLabel>
                      <FormControl><Textarea {...field} rows={4} className="font-body" data-testid="input-description" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name="copyLine" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-body text-sm">コピーライン</FormLabel>
                      <FormControl><Input {...field} placeholder="一行のキャッチコピー" className="font-body" data-testid="input-copyline" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <div className="grid sm:grid-cols-2 gap-4">
                    <FormField control={form.control} name="mood" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">気分 *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-mood"><SelectValue placeholder="選択" /></SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="immersion">じっくり没入</SelectItem>
                            <SelectItem value="serendipity">新しい発見</SelectItem>
                            <SelectItem value="liberation">気分転換</SelectItem>
                            <SelectItem value="contemplation">じっくり考える</SelectItem>
                            <SelectItem value="solitude">ひとりの時間</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="category" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">カテゴリ *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-category"><SelectValue placeholder="選択" /></SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="night-screening">ナイト上映</SelectItem>
                            <SelectItem value="night-art">夜の貸切美術鑑賞</SelectItem>
                            <SelectItem value="intimate-live">超近距離ライブ</SelectItem>
                            <SelectItem value="night-reading">深夜朗読会</SelectItem>
                            <SelectItem value="night-tasting">闇のテイスティング</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <FormField control={form.control} name="venue" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">会場 *</FormLabel>
                        <FormControl><Input {...field} className="font-body" data-testid="input-venue" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="venueAddress" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">住所</FormLabel>
                        <FormControl><Input {...field} className="font-body" data-testid="input-venue-address" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <FormField control={form.control} name="date" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">日程 *</FormLabel>
                        <FormControl><Input {...field} type="date" className="font-body" data-testid="input-date" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="startTime" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">開始時間 *</FormLabel>
                        <FormControl><Input {...field} type="time" className="font-body" data-testid="input-start-time" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="endTime" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">終了時間</FormLabel>
                        <FormControl><Input {...field} type="time" className="font-body" data-testid="input-end-time" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>

                  <Separator />

                  <div className="grid sm:grid-cols-2 gap-4">
                    <FormField control={form.control} name="minAttendees" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">最少催行人数 *</FormLabel>
                        <FormControl><Input {...field} type="number" className="font-body" data-testid="input-min" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="maxAttendees" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">定員 *</FormLabel>
                        <FormControl><Input {...field} type="number" className="font-body" data-testid="input-max" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <FormField control={form.control} name="standardPrice" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">STANDARD価格 (円) *</FormLabel>
                        <FormControl><Input {...field} type="number" className="font-body" data-testid="input-price-standard" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="premiumPrice" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">PREMIUM価格 (円)</FormLabel>
                        <FormControl><Input {...field} type="number" className="font-body" data-testid="input-price-premium" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="vipPrice" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">VIP価格 (円)</FormLabel>
                        <FormControl><Input {...field} type="number" className="font-body" data-testid="input-price-vip" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>

                  <Separator />

                  <div className="grid sm:grid-cols-2 gap-4">
                    <FormField control={form.control} name="themeFood" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">テーマフード</FormLabel>
                        <FormControl><Input {...field} placeholder="無花果のタルト" className="font-body" data-testid="input-theme-food" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="themeDrink" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">テーマドリンク</FormLabel>
                        <FormControl><Input {...field} placeholder="ビターな赤ワイン" className="font-body" data-testid="input-theme-drink" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>

                  <FormField control={form.control} name="imageUrl" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-body text-sm">画像URL</FormLabel>
                      <FormControl><Input {...field} type="url" className="font-body" data-testid="input-image-url" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <div className="flex justify-end gap-2 pt-4">
                    <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} data-testid="button-cancel">
                      キャンセル
                    </Button>
                    <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit-event">
                      {createMutation.isPending ? "作成中..." : "作成する"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid sm:grid-cols-4 gap-4 mb-8">
          {[
            { label: "アクティブなイベント", value: activeEvents, icon: Calendar, testId: "stat-active-events" },
            { label: "総予約数", value: totalBookings, icon: Ticket, testId: "stat-total-bookings" },
            { label: "総売上", value: `¥${totalRevenue.toLocaleString()}`, icon: TrendingUp, testId: "stat-total-revenue" },
            { label: "審査待ちリクエスト", value: pendingWishCount, icon: Heart, testId: "stat-pending-wishes" },
          ].map((stat) => (
            <Card key={stat.label} className="p-4" data-testid={stat.testId}>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-body text-xs text-muted-foreground">{stat.label}</p>
                  <p className="font-display text-2xl font-bold text-foreground mt-1" data-testid={`text-${stat.testId}`}>{stat.value}</p>
                </div>
                <stat.icon className="w-5 h-5 text-muted-foreground" />
              </div>
            </Card>
          ))}
        </div>

        <div className="flex items-center gap-2 mb-6">
          <Button
            variant={activeTab === "events" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("events")}
            data-testid="tab-events"
          >
            <Calendar className="w-3.5 h-3.5 mr-1.5" />
            イベント
          </Button>
          <Button
            variant={activeTab === "wishes" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("wishes")}
            data-testid="tab-wishes"
          >
            <Heart className="w-3.5 h-3.5 mr-1.5" />
            リクエスト審査
            {pendingWishCount > 0 && (
              <Badge variant="secondary" className="ml-1.5 text-xs">{pendingWishCount}</Badge>
            )}
          </Button>
          <Button
            variant={activeTab === "applications" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("applications")}
            data-testid="tab-applications"
          >
            <Store className="w-3.5 h-3.5 mr-1.5" />
            店舗申請
            {pendingAppCount > 0 && (
              <Badge variant="secondary" className="ml-1.5 text-xs">{pendingAppCount}</Badge>
            )}
          </Button>
          <Button
            variant={activeTab === "users" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("users")}
            data-testid="tab-users"
          >
            <Users className="w-3.5 h-3.5 mr-1.5" />
            ユーザー管理
          </Button>
        </div>

        {activeTab === "wishes" && (
          <div className="mb-8">
            {wishesLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-md" />)}
              </div>
            ) : allWishes && allWishes.length > 0 ? (
              <div className="space-y-3">
                {allWishes.map((wish) => (
                  <Card key={wish.id} className="p-4" data-testid={`admin-wish-${wish.id}`}>
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-display text-sm font-semibold tracking-wide text-foreground" data-testid={`text-admin-wish-title-${wish.id}`}>
                            {wish.title}
                          </h3>
                          <Badge variant="secondary" className="text-xs">
                            {WISH_CATEGORY_LABELS[wish.category]}
                          </Badge>
                          <Badge
                            variant={wish.status === "approved" ? "default" : wish.status === "rejected" ? "destructive" : "secondary"}
                            className="text-xs"
                            data-testid={`badge-admin-wish-status-${wish.id}`}
                          >
                            {WISH_STATUS_LABELS[wish.status]}
                          </Badge>
                        </div>
                        {wish.themeName && (
                          <p className="font-body text-xs text-primary/80 mt-0.5 italic">{wish.themeName}</p>
                        )}
                        {wish.description && (
                          <p className="font-body text-xs text-muted-foreground mt-1 line-clamp-2">{wish.description}</p>
                        )}
                        <p className="font-body text-xs text-muted-foreground mt-1">
                          {wish.voteCount}票 {wish.mood && `/ ${MOOD_LABELS[wish.mood]}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {wish.status === "pending" && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => wishStatusMutation.mutate({ id: wish.id, status: "approved" })}
                              disabled={wishStatusMutation.isPending}
                              data-testid={`button-approve-${wish.id}`}
                            >
                              <Check className="w-3.5 h-3.5 mr-1" />
                              承認
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => wishStatusMutation.mutate({ id: wish.id, status: "rejected" })}
                              disabled={wishStatusMutation.isPending}
                              data-testid={`button-reject-${wish.id}`}
                            >
                              <XIcon className="w-3.5 h-3.5 mr-1" />
                              見送り
                            </Button>
                          </>
                        )}
                        {wish.status === "approved" && (
                          <Badge className="text-xs bg-primary/20 text-primary border-primary/30">承認済み</Badge>
                        )}
                        {wish.status === "realized" && (
                          <Badge className="text-xs">実現済み</Badge>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12" data-testid="text-no-wishes-admin">
                <Heart className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="font-body text-sm text-muted-foreground">リクエストはまだありません</p>
              </div>
            )}
          </div>
        )}

        {activeTab === "applications" && (
          <div className="mb-8">
            {applicationsLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-md" />)}
              </div>
            ) : venueApplications && venueApplications.length > 0 ? (
              <div className="space-y-3">
                {venueApplications.map((app) => {
                  const applicant = allUsers?.find((u) => u.id === app.userId);
                  return (
                    <Card key={app.id} className="p-4" data-testid={`application-${app.id}`}>
                      <div className="flex items-center justify-between gap-4 flex-wrap">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <h3 className="font-display text-sm font-semibold tracking-wide text-foreground" data-testid={`text-app-business-${app.id}`}>
                              {app.businessName}
                            </h3>
                            <Badge
                              variant={app.status === "approved" ? "default" : app.status === "rejected" ? "destructive" : "secondary"}
                              className="text-xs"
                              data-testid={`badge-app-status-${app.id}`}
                            >
                              {app.status === "pending" ? "審査待ち" : app.status === "approved" ? "承認済み" : "見送り"}
                            </Badge>
                          </div>
                          <p className="font-body text-xs text-muted-foreground">
                            申請者: {applicant ? `${applicant.firstName || ""} ${applicant.lastName || ""}`.trim() || applicant.email : app.userId}
                          </p>
                          {app.area && (
                            <p className="font-body text-xs text-muted-foreground">エリア: {app.area}</p>
                          )}
                          {app.description && (
                            <p className="font-body text-xs text-muted-foreground mt-1 line-clamp-2">{app.description}</p>
                          )}
                          <p className="font-body text-xs text-muted-foreground mt-1">
                            {new Date(app.createdAt).toLocaleDateString("ja-JP")}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {app.status === "pending" && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => applicationMutation.mutate({ id: app.id, status: "approved" })}
                                disabled={applicationMutation.isPending}
                                data-testid={`button-approve-app-${app.id}`}
                              >
                                <Check className="w-3.5 h-3.5 mr-1" />
                                承認
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => applicationMutation.mutate({ id: app.id, status: "rejected" })}
                                disabled={applicationMutation.isPending}
                                data-testid={`button-reject-app-${app.id}`}
                              >
                                <XIcon className="w-3.5 h-3.5 mr-1" />
                                見送り
                              </Button>
                            </>
                          )}
                          {app.status === "approved" && (
                            <Badge className="text-xs bg-primary/20 text-primary border-primary/30">承認済み</Badge>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12" data-testid="text-no-applications">
                <Store className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="font-body text-sm text-muted-foreground">店舗申請はまだありません</p>
              </div>
            )}
          </div>
        )}

        {activeTab === "users" && (
          <div className="mb-8">
            {usersLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-md" />)}
              </div>
            ) : allUsers && allUsers.length > 0 ? (
              <div className="space-y-3">
                {allUsers.map((u) => (
                  <Card key={u.id} className="p-4" data-testid={`user-card-${u.id}`}>
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                      <div className="flex items-center gap-3 min-w-0">
                        {u.profileImageUrl && (
                          <img src={u.profileImageUrl} alt="" className="w-8 h-8 rounded-full object-cover" />
                        )}
                        <div className="min-w-0">
                          <p className="font-body text-sm font-medium text-foreground truncate" data-testid={`text-user-name-${u.id}`}>
                            {u.firstName} {u.lastName}
                          </p>
                          <p className="font-body text-xs text-muted-foreground truncate" data-testid={`text-user-email-${u.id}`}>
                            {u.email || u.id}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {(["user", "venue", "admin"] as const).map((r) => (
                          <Button
                            key={r}
                            size="sm"
                            variant={u.role === r ? "default" : "outline"}
                            onClick={() => {
                              if (u.role !== r) {
                                roleMutation.mutate({ id: u.id, role: r });
                              }
                            }}
                            disabled={roleMutation.isPending || u.id === user?.id}
                            data-testid={`button-role-${r}-${u.id}`}
                          >
                            {r === "admin" && <ShieldCheck className="w-3 h-3 mr-1" />}
                            {r === "venue" && <Store className="w-3 h-3 mr-1" />}
                            {ROLE_LABELS[r]}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12" data-testid="text-no-users">
                <Users className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="font-body text-sm text-muted-foreground">ユーザーがまだいません</p>
              </div>
            )}
          </div>
        )}

        {activeTab === "events" && (
        <>
        <h2 className="font-display text-xl font-semibold tracking-wide text-foreground mb-4" data-testid="text-events-heading">
          イベント一覧
        </h2>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-md" />)}
          </div>
        ) : events && events.length > 0 ? (
          <div className="space-y-3">
            {events.map((event) => (
              <Card key={event.id} className="p-4 hover-elevate" data-testid={`admin-event-${event.id}`}>
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-semibold tracking-wide text-foreground truncate" data-testid={`text-event-title-${event.id}`}>
                        {event.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <Badge variant="secondary" className="text-xs" data-testid={`badge-mood-${event.id}`}>
                          {MOOD_LABELS[event.mood]}
                        </Badge>
                        <Badge variant={event.status === "open" ? "default" : "secondary"} className="text-xs" data-testid={`badge-status-${event.id}`}>
                          {STATUS_LABELS[event.status as keyof typeof STATUS_LABELS] || event.status}
                        </Badge>
                        <span className="text-xs font-body text-muted-foreground" data-testid={`text-event-date-${event.id}`}>
                          {new Date(event.date).toLocaleDateString("ja-JP")}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-wrap justify-end">
                    <div className="text-right">
                      <p className="font-body text-xs text-muted-foreground">参加者</p>
                      <p className="font-display text-sm font-bold text-foreground" data-testid={`text-attendees-${event.id}`}>
                        {event.currentAttendees}/{event.minAttendees}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-body text-xs text-muted-foreground">成立率</p>
                      <p className="font-display text-sm font-bold text-foreground" data-testid={`text-threshold-${event.id}`}>
                        {Math.round((event.currentAttendees / event.minAttendees) * 100)}%
                      </p>
                    </div>
                    {event.status === "threshold_met" && (
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          className="h-8 text-xs"
                          data-testid={`button-capture-${event.id}`}
                          disabled={capturePaymentsMutation.isPending || cancelPaymentsMutation.isPending}
                          onClick={() => {
                            if (confirm(`「${event.title}」の全予約者の決済を確定しますか？`)) {
                              capturePaymentsMutation.mutate(event.id);
                            }
                          }}
                        >
                          <CreditCard className="w-3 h-3 mr-1" />
                          決済確定
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          className="h-8 text-xs"
                          data-testid={`button-cancel-${event.id}`}
                          disabled={capturePaymentsMutation.isPending || cancelPaymentsMutation.isPending}
                          onClick={() => {
                            if (confirm(`「${event.title}」をキャンセルして全予約を取り消しますか？`)) {
                              cancelPaymentsMutation.mutate(event.id);
                            }
                          }}
                        >
                          <Ban className="w-3 h-3 mr-1" />
                          キャンセル
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12" data-testid="text-no-events">
            <Calendar className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-body text-sm text-muted-foreground">イベントはまだありません</p>
          </div>
        )}
        </>
        )}
      </div>
    </div>
  );
}
