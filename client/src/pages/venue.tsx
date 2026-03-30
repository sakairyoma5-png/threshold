import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { TrendingUp, Plus, Calendar, Users, ArrowRight, Film, Music, Palette, UtensilsCrossed, BookOpen, Sparkles, Store, MapPin, Save } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { WISH_CATEGORY_LABELS, MOOD_LABELS } from "@/lib/constants";
import type { Wish, Event } from "@shared/models/threshold";

const categoryIcons: Record<string, any> = {
  film: Film,
  music: Music,
  art: Palette,
  food: UtensilsCrossed,
  reading: BookOpen,
  experience: Sparkles,
};

const venueProfileSchema = z.object({
  venueName: z.string().min(1, "店舗名は必須です"),
  venueDescription: z.string().optional(),
  venueAddress: z.string().optional(),
  venueArea: z.string().optional(),
  venueImageUrl: z.string().optional(),
});

type VenueProfileForm = z.infer<typeof venueProfileSchema>;

const eventFromWishSchema = z.object({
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
  copyLine: z.string().optional(),
  themeFood: z.string().optional(),
  themeDrink: z.string().optional(),
});

type EventFromWishForm = z.infer<typeof eventFromWishSchema>;

export default function Venue() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [selectedWish, setSelectedWish] = useState<Wish | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"requests" | "profile">("requests");

  useEffect(() => { document.title = "店舗ダッシュボード - THRESHOLD"; }, []);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      window.location.href = "/api/login";
    }
  }, [isAuthenticated, authLoading]);

  const profileForm = useForm<VenueProfileForm>({
    resolver: zodResolver(venueProfileSchema),
    defaultValues: {
      venueName: "",
      venueDescription: "",
      venueAddress: "",
      venueArea: "",
      venueImageUrl: "",
    },
  });

  const { data: venueProfile, isLoading: profileLoading } = useQuery<VenueProfileForm>({
    queryKey: ["/api/venue/profile"],
    enabled: isAuthenticated && (user?.role === "venue" || user?.role === "admin"),
  });

  useEffect(() => {
    if (venueProfile) {
      profileForm.reset({
        venueName: venueProfile.venueName || "",
        venueDescription: venueProfile.venueDescription || "",
        venueAddress: venueProfile.venueAddress || "",
        venueArea: venueProfile.venueArea || "",
        venueImageUrl: venueProfile.venueImageUrl || "",
      });
    }
  }, [venueProfile]);

  const profileMutation = useMutation({
    mutationFn: async (values: VenueProfileForm) => {
      return apiRequest("PATCH", "/api/venue/profile", values);
    },
    onSuccess: () => {
      toast({ title: "店舗情報を保存しました" });
      queryClient.invalidateQueries({ queryKey: ["/api/venue/profile"] });
    },
    onError: () => {
      toast({ title: "エラー", description: "保存に失敗しました。", variant: "destructive" });
    },
  });

  const form = useForm<EventFromWishForm>({
    resolver: zodResolver(eventFromWishSchema),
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
    },
  });

  const { data: approvedWishes, isLoading } = useQuery<Wish[]>({
    queryKey: ["/api/wishes/approved"],
    enabled: isAuthenticated,
  });

  const { data: allWishes } = useQuery<Wish[]>({
    queryKey: ["/api/wishes"],
    enabled: isAuthenticated,
  });

  const createEventMutation = useMutation({
    mutationFn: async (values: EventFromWishForm) => {
      if (!selectedWish) return;
      const data = {
        wishId: selectedWish.id,
        ...values,
        date: new Date(values.date).toISOString(),
        status: "open",
        premiumPrice: values.premiumPrice || undefined,
        vipPrice: values.vipPrice || undefined,
        subtitle: values.subtitle || undefined,
        venueAddress: values.venueAddress || undefined,
        endTime: values.endTime || undefined,
        doorOpenTime: values.doorOpenTime || undefined,
        copyLine: values.copyLine || undefined,
        themeFood: values.themeFood || undefined,
        themeDrink: values.themeDrink || undefined,
      };
      return apiRequest("POST", "/api/venue/events-from-wish", data);
    },
    onSuccess: () => {
      toast({ title: "イベントを作成しました。投票者に通知が送信されました。" });
      queryClient.invalidateQueries({ queryKey: ["/api/wishes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/wishes/approved"] });
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      setDialogOpen(false);
      setSelectedWish(null);
      form.reset();
    },
    onError: () => {
      toast({ title: "エラー", description: "イベントを作成できませんでした。", variant: "destructive" });
    },
  });

  const handleSelectWish = (wish: Wish) => {
    setSelectedWish(wish);
    form.reset({
      title: wish.themeName || wish.title,
      description: wish.description || "",
      mood: (wish.mood as any) || "immersion",
      category: wish.category === "film" ? "night-screening" :
                wish.category === "music" ? "intimate-live" :
                wish.category === "art" ? "night-art" :
                wish.category === "food" ? "night-tasting" :
                wish.category === "reading" ? "night-reading" : "night-screening",
      venue: "",
      date: "",
      startTime: "",
      minAttendees: 10,
      maxAttendees: 30,
      standardPrice: 4500,
      standardSeats: 20,
      copyLine: wish.themeName || "",
    });
    setDialogOpen(true);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background p-8">
        <Skeleton className="h-8 w-48 mb-8" />
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      </div>
    );
  }

  if (user && user.role !== "venue" && user.role !== "admin") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4 max-w-md px-4">
          <Store className="w-12 h-12 text-muted-foreground mx-auto" />
          <h1 className="font-display text-2xl font-bold tracking-wider text-foreground" data-testid="text-venue-access-denied">
            アクセス権限がありません
          </h1>
          <p className="font-body text-sm text-muted-foreground" data-testid="text-venue-access-denied-message">
            この画面は店舗オーナーまたは管理者のみ利用できます。
          </p>
          <Button onClick={() => window.location.href = "/"} data-testid="button-venue-back-home">
            ホームに戻る
          </Button>
        </div>
      </div>
    );
  }

  const categoryStats = allWishes?.reduce((acc, w) => {
    acc[w.category] = (acc[w.category] || 0) + w.voteCount;
    return acc;
  }, {} as Record<string, number>) || {};

  const topCategories = Object.entries(categoryStats)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 4);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground" data-testid="text-venue-title">
            店舗ダッシュボード
          </h1>
          <p className="font-body text-sm text-muted-foreground mt-1" data-testid="text-venue-subtitle">
            人気のリクエストをもとに、イベントを企画・開催できます。
          </p>
        </motion.div>

        <div className="flex items-center gap-2 mb-6">
          <Button
            variant={activeTab === "requests" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("requests")}
            data-testid="tab-requests"
          >
            <TrendingUp className="w-3.5 h-3.5 mr-1.5" />
            リクエスト
          </Button>
          <Button
            variant={activeTab === "profile" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("profile")}
            data-testid="tab-profile"
          >
            <Store className="w-3.5 h-3.5 mr-1.5" />
            店舗情報
          </Button>
        </div>

        {activeTab === "profile" && (
          <div className="mb-8">
            {profileLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-md" />)}
              </div>
            ) : (
              <Card className="p-6">
                <Form {...profileForm}>
                  <form
                    onSubmit={profileForm.handleSubmit((values) => profileMutation.mutate(values))}
                    className="space-y-4"
                  >
                    <FormField control={profileForm.control} name="venueName" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">店舗名 *</FormLabel>
                        <FormControl><Input {...field} placeholder="例: Bar THRESHOLD" className="font-body" data-testid="input-venue-name" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <FormField control={profileForm.control} name="venueDescription" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">紹介文</FormLabel>
                        <FormControl><Textarea {...field} rows={3} placeholder="店舗の雰囲気やコンセプトなど" className="font-body" data-testid="input-venue-description" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <div className="grid sm:grid-cols-2 gap-4">
                      <FormField control={profileForm.control} name="venueAddress" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="font-body text-sm">住所</FormLabel>
                          <FormControl><Input {...field} placeholder="例: 東京都渋谷区..." className="font-body" data-testid="input-venue-address" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={profileForm.control} name="venueArea" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="font-body text-sm">エリア</FormLabel>
                          <FormControl><Input {...field} placeholder="例: 渋谷・原宿" className="font-body" data-testid="input-venue-area" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>

                    <FormField control={profileForm.control} name="venueImageUrl" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-body text-sm">写真URL</FormLabel>
                        <FormControl><Input {...field} placeholder="https://..." className="font-body" data-testid="input-venue-image" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <div className="pt-2">
                      <Button type="submit" disabled={profileMutation.isPending} data-testid="button-save-profile">
                        <Save className="w-4 h-4 mr-2" />
                        {profileMutation.isPending ? "保存中..." : "保存する"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </Card>
            )}
          </div>
        )}

        {activeTab === "requests" && topCategories.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
            {topCategories.map(([cat, count]) => {
              const Icon = categoryIcons[cat] || Sparkles;
              return (
                <Card key={cat} className="p-4" data-testid={`stat-category-${cat}`}>
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-primary" />
                    <span className="font-body text-xs text-muted-foreground">{WISH_CATEGORY_LABELS[cat]}</span>
                  </div>
                  <p className="font-display text-2xl font-bold text-foreground mt-1" data-testid={`text-stat-${cat}`}>
                    {count}
                  </p>
                  <p className="font-body text-xs text-muted-foreground">総投票数</p>
                </Card>
              );
            })}
          </div>
        )}

        {activeTab === "requests" && (
        <>
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4 text-primary" />
          <h2 className="font-display text-xl font-semibold tracking-wide text-foreground" data-testid="text-demand-heading">
            リクエストランキング
          </h2>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-md" />)}
          </div>
        ) : approvedWishes && approvedWishes.length > 0 ? (
          <div className="space-y-3">
            {approvedWishes.map((wish, i) => {
              const Icon = categoryIcons[wish.category] || Sparkles;
              return (
                <motion.div
                  key={wish.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Card className="p-4 hover-elevate" data-testid={`venue-wish-${wish.id}`}>
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="font-display text-lg font-bold text-primary" data-testid={`text-rank-${wish.id}`}>
                            #{i + 1}
                          </span>
                        </div>
                        <div className="w-9 h-9 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display text-sm font-semibold tracking-wide text-foreground" data-testid={`text-wish-title-${wish.id}`}>
                            {wish.title}
                          </h3>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <Badge variant="secondary" className="text-xs">
                              {WISH_CATEGORY_LABELS[wish.category]}
                            </Badge>
                            {wish.mood && (
                              <span className="font-body text-xs text-muted-foreground">
                                {MOOD_LABELS[wish.mood]}
                              </span>
                            )}
                          </div>
                          {wish.themeName && (
                            <p className="font-body text-xs text-primary/80 mt-0.5 italic">
                              {wish.themeName}
                            </p>
                          )}
                          {wish.description && (
                            <p className="font-body text-xs text-muted-foreground mt-1 line-clamp-1">
                              {wish.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-center">
                          <p className="font-display text-xl font-bold text-foreground" data-testid={`text-votes-${wish.id}`}>
                            {wish.voteCount}
                          </p>
                          <p className="font-body text-xs text-muted-foreground">投票</p>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => handleSelectWish(wish)}
                          data-testid={`button-recruit-${wish.id}`}
                        >
                          募集開始
                          <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12" data-testid="text-no-approved">
            <Calendar className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-body text-sm text-muted-foreground">まだ承認済みのリクエストがありません。</p>
            <p className="font-body text-xs text-muted-foreground mt-1">運営の承認をお待ちください。</p>
          </div>
        )}

        </>
        )}

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display tracking-wider" data-testid="text-recruit-dialog-title">
                {selectedWish ? `「${selectedWish.title}」からイベントを作成` : "イベントを作成"}
              </DialogTitle>
            </DialogHeader>

            {selectedWish && (
              <Card className="p-3 bg-primary/5 border-primary/20 mb-2">
                <p className="font-body text-xs text-muted-foreground">元のリクエスト</p>
                <p className="font-display text-sm font-semibold text-foreground">{selectedWish.title}</p>
                <p className="font-body text-xs text-primary mt-0.5">
                  {selectedWish.voteCount}人が投票 / {WISH_CATEGORY_LABELS[selectedWish.category]}
                </p>
              </Card>
            )}

            <Form {...form}>
              <form
                onSubmit={form.handleSubmit((values) => createEventMutation.mutate(values))}
                className="space-y-4"
              >
                <div className="grid sm:grid-cols-2 gap-4">
                  <FormField control={form.control} name="title" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-body text-sm">イベントタイトル *</FormLabel>
                      <FormControl><Input {...field} className="font-body" data-testid="input-event-title" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="copyLine" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-body text-sm">コピーライン</FormLabel>
                      <FormControl><Input {...field} className="font-body" data-testid="input-event-copyline" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                <FormField control={form.control} name="description" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-body text-sm">説明 *</FormLabel>
                    <FormControl><Textarea {...field} rows={3} className="font-body" data-testid="input-event-description" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <div className="grid sm:grid-cols-2 gap-4">
                  <FormField control={form.control} name="mood" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-body text-sm">気分 *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-event-mood"><SelectValue /></SelectTrigger>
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
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-event-category"><SelectValue placeholder="選択" /></SelectTrigger>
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
                      <FormControl><Input {...field} className="font-body" data-testid="input-event-venue" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="venueAddress" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-body text-sm">住所</FormLabel>
                      <FormControl><Input {...field} className="font-body" data-testid="input-event-address" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <FormField control={form.control} name="date" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-body text-sm">日程 *</FormLabel>
                      <FormControl><Input {...field} type="date" className="font-body" data-testid="input-event-date" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="startTime" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-body text-sm">開始 *</FormLabel>
                      <FormControl><Input {...field} type="time" className="font-body" data-testid="input-event-start" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="endTime" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-body text-sm">終了</FormLabel>
                      <FormControl><Input {...field} type="time" className="font-body" data-testid="input-event-end" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                <Separator />

                <div className="grid sm:grid-cols-3 gap-4">
                  <FormField control={form.control} name="minAttendees" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-body text-sm">最少催行 *</FormLabel>
                      <FormControl><Input {...field} type="number" className="font-body" data-testid="input-event-min" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="maxAttendees" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-body text-sm">定員 *</FormLabel>
                      <FormControl><Input {...field} type="number" className="font-body" data-testid="input-event-max" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="standardPrice" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-body text-sm">価格 (円) *</FormLabel>
                      <FormControl><Input {...field} type="number" className="font-body" data-testid="input-event-price" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="themeFood" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-body text-sm">テーマフード</FormLabel>
                      <FormControl><Input {...field} placeholder="例：無花果とゴルゴンゾーラのタルト" className="font-body" data-testid="input-event-food" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="themeDrink" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-body text-sm">テーマドリンク</FormLabel>
                      <FormControl><Input {...field} placeholder="例：ロシアンティー × ウォッカ" className="font-body" data-testid="input-event-drink" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => { setDialogOpen(false); setSelectedWish(null); }} data-testid="button-event-cancel">
                    キャンセル
                  </Button>
                  <Button type="submit" disabled={createEventMutation.isPending} data-testid="button-event-submit">
                    {createEventMutation.isPending ? "作成中..." : "募集を開始する"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
