import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Plus, Film, Music, Palette, UtensilsCrossed, BookOpen, Sparkles, Loader2, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { WISH_CATEGORIES, WISH_CATEGORY_LABELS, WISH_STATUS_LABELS, MOOD_LABELS } from "@/lib/constants";
import type { Wish, WishVote } from "@shared/models/threshold";

const categoryIcons: Record<string, any> = {
  film: Film,
  music: Music,
  art: Palette,
  food: UtensilsCrossed,
  reading: BookOpen,
  experience: Sparkles,
};

const createWishSchema = z.object({
  title: z.string().min(1, "タイトルは必須です"),
  description: z.string().optional(),
  category: z.enum(["film", "music", "art", "food", "reading", "experience"]),
  mood: z.enum(["immersion", "serendipity", "liberation", "contemplation", "solitude"]).optional(),
  themeName: z.string().optional(),
});

type CreateWishForm = z.infer<typeof createWishSchema>;

export default function Wishes() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => { document.title = "リクエスト - THRESHOLD"; }, []);

  const form = useForm<CreateWishForm>({
    resolver: zodResolver(createWishSchema),
    defaultValues: {
      title: "",
      description: "",
      category: "film",
      themeName: "",
    },
  });

  const { data: wishes, isLoading } = useQuery<Wish[]>({
    queryKey: ["/api/wishes"],
  });

  const { data: userVotes } = useQuery<WishVote[]>({
    queryKey: ["/api/wishes/user/votes"],
    enabled: isAuthenticated,
  });

  const votedWishIds = new Set(userVotes?.map((v) => v.wishId) || []);

  const createMutation = useMutation({
    mutationFn: async (values: CreateWishForm) => {
      return apiRequest("POST", "/api/wishes", {
        ...values,
        description: values.description || undefined,
        mood: values.mood || undefined,
        themeName: values.themeName || undefined,
      });
    },
    onSuccess: () => {
      toast({ title: "リクエストを投稿しました" });
      queryClient.invalidateQueries({ queryKey: ["/api/wishes"] });
      setDialogOpen(false);
      form.reset();
    },
    onError: () => {
      toast({ title: "エラー", description: "登録できませんでした。", variant: "destructive" });
    },
  });

  const voteMutation = useMutation({
    mutationFn: async (wishId: number) => {
      if (votedWishIds.has(wishId)) {
        return apiRequest("DELETE", `/api/wishes/${wishId}/vote`);
      }
      return apiRequest("POST", `/api/wishes/${wishId}/vote`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wishes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/wishes/approved"] });
      queryClient.invalidateQueries({ queryKey: ["/api/wishes/user/votes"] });
    },
    onError: () => {
      toast({ title: "投票できませんでした", variant: "destructive" });
    },
  });

  const filteredWishes = wishes?.filter((w) => {
    if (selectedCategory !== "all" && w.category !== selectedCategory) return false;
    return true;
  }) || [];

  const approvedWishes = filteredWishes.filter((w) => w.status === "approved");
  const pendingWishes = filteredWishes.filter((w) => w.status === "pending");

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between gap-4 mb-2 flex-wrap">
            <div>
              <h1 className="font-display text-3xl font-bold tracking-wider text-foreground" data-testid="text-wishes-title">
                リクエスト
              </h1>
              <p className="font-body text-sm text-muted-foreground mt-1" data-testid="text-wishes-subtitle">
                「こんな体験がしたい」を投稿して、みんなで実現しましょう。
                気になるリクエストには投票を。投票が多いほどイベント化されやすくなります。
              </p>
            </div>

            {isAuthenticated && (
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-create-wish">
                    <Plus className="w-4 h-4 mr-2" />
                    リクエストする
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg">
                  <DialogHeader>
                    <DialogTitle className="font-display tracking-wider" data-testid="text-wish-dialog-title">
                      どんな体験がしたいですか？
                    </DialogTitle>
                  </DialogHeader>
                  <Form {...form}>
                    <form
                      onSubmit={form.handleSubmit((values) => createMutation.mutate(values))}
                      className="space-y-4"
                    >
                      <FormField control={form.control} name="title" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="font-body text-sm">何を体験したいですか？ *</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="例: ウォン・カーウァイの映画を観たい" className="font-body" data-testid="input-wish-title" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />

                      <FormField control={form.control} name="themeName" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="font-body text-sm">テーマ名（任意）</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="例: 報われなかった愛の夜" className="font-body" data-testid="input-wish-theme" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />

                      <FormField control={form.control} name="description" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="font-body text-sm">想い（任意）</FormLabel>
                          <FormControl>
                            <Textarea {...field} rows={3} placeholder="この体験への想いを自由に" className="font-body" data-testid="input-wish-description" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />

                      <div className="grid grid-cols-2 gap-4">
                        <FormField control={form.control} name="category" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="font-body text-sm">カテゴリ *</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-wish-category"><SelectValue /></SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {WISH_CATEGORIES.map((c) => (
                                  <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />

                        <FormField control={form.control} name="mood" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="font-body text-sm">気分（任意）</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || ""}>
                              <FormControl>
                                <SelectTrigger data-testid="select-wish-mood"><SelectValue placeholder="選択" /></SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="immersion">没入</SelectItem>
                                <SelectItem value="serendipity">偶然</SelectItem>
                                <SelectItem value="liberation">解放</SelectItem>
                                <SelectItem value="contemplation">思索</SelectItem>
                                <SelectItem value="solitude">孤独</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />
                      </div>

                      <div className="flex justify-end gap-2 pt-2">
                        <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} data-testid="button-wish-cancel">
                          キャンセル
                        </Button>
                        <Button type="submit" disabled={createMutation.isPending} data-testid="button-wish-submit">
                          {createMutation.isPending ? "送信中..." : "リクエストを送る"}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </motion.div>

        <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2">
          <Button
            variant={selectedCategory === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory("all")}
            data-testid="button-category-all"
          >
            すべて
          </Button>
          {WISH_CATEGORIES.map((cat) => {
            const Icon = categoryIcons[cat.id];
            return (
              <Button
                key={cat.id}
                variant={selectedCategory === cat.id ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(cat.id)}
                data-testid={`button-category-${cat.id}`}
              >
                {Icon && <Icon className="w-3.5 h-3.5 mr-1.5" />}
                {cat.label}
              </Button>
            );
          })}
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-md" />
            ))}
          </div>
        ) : (
          <>
            {approvedWishes.length > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mb-8"
              >
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  <h2 className="font-display text-lg font-semibold tracking-wide text-foreground" data-testid="text-approved-heading">
                    注目のリクエスト — 開催に向けて準備中
                  </h2>
                </div>
                <div className="space-y-3">
                  {approvedWishes.map((wish, i) => (
                    <WishCard
                      key={wish.id}
                      wish={wish}
                      index={i}
                      isVoted={votedWishIds.has(wish.id)}
                      isAuthenticated={isAuthenticated}
                      onVote={() => voteMutation.mutate(wish.id)}
                      votePending={voteMutation.isPending}
                    />
                  ))}
                </div>
              </motion.div>
            )}

            {pendingWishes.length > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <h2 className="font-display text-lg font-semibold tracking-wide text-foreground mb-4" data-testid="text-pending-heading">
                  みんなのリクエスト
                </h2>
                <div className="space-y-3">
                  {pendingWishes.map((wish, i) => (
                    <WishCard
                      key={wish.id}
                      wish={wish}
                      index={i}
                      isVoted={votedWishIds.has(wish.id)}
                      isAuthenticated={isAuthenticated}
                      onVote={() => voteMutation.mutate(wish.id)}
                      votePending={voteMutation.isPending}
                    />
                  ))}
                </div>
              </motion.div>
            )}

            {filteredWishes.length === 0 && (
              <div className="text-center py-16" data-testid="text-no-wishes">
                <Sparkles className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="font-body text-sm text-muted-foreground">まだリクエストがありません。</p>
                <p className="font-body text-xs text-muted-foreground mt-1">最初のリクエストを投稿してみませんか？</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function WishCard({
  wish,
  index,
  isVoted,
  isAuthenticated,
  onVote,
  votePending,
}: {
  wish: Wish;
  index: number;
  isVoted: boolean;
  isAuthenticated: boolean;
  onVote: () => void;
  votePending: boolean;
}) {
  const Icon = categoryIcons[wish.category] || Sparkles;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.3 }}
    >
      <Card className="p-4 hover-elevate" data-testid={`wish-card-${wish.id}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-md bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
              <Icon className="w-4 h-4 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-display text-sm font-semibold tracking-wide text-foreground" data-testid={`text-wish-title-${wish.id}`}>
                  {wish.title}
                </h3>
                <Badge variant="secondary" className="text-xs" data-testid={`badge-wish-category-${wish.id}`}>
                  {WISH_CATEGORY_LABELS[wish.category]}
                </Badge>
                {wish.status === "approved" && (
                  <Badge className="text-xs bg-primary/20 text-primary border-primary/30" data-testid={`badge-wish-approved-${wish.id}`}>
                    注目
                  </Badge>
                )}
              </div>
              {wish.themeName && (
                <p className="font-body text-xs text-primary/80 mt-0.5 italic" data-testid={`text-wish-theme-${wish.id}`}>
                  {wish.themeName}
                </p>
              )}
              {wish.description && (
                <p className="font-body text-xs text-muted-foreground mt-1 line-clamp-2" data-testid={`text-wish-desc-${wish.id}`}>
                  {wish.description}
                </p>
              )}
              {wish.mood && (
                <span className="font-body text-xs text-muted-foreground mt-1 inline-block">
                  {MOOD_LABELS[wish.mood]}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col items-center gap-1 shrink-0">
            <Button
              size="icon"
              variant={isVoted ? "default" : "outline"}
              onClick={onVote}
              disabled={!isAuthenticated || votePending}
              data-testid={`button-vote-${wish.id}`}
            >
              <Heart className={`w-4 h-4 ${isVoted ? "fill-current" : ""}`} />
            </Button>
            <span className="font-display text-sm font-bold text-foreground" data-testid={`text-vote-count-${wish.id}`}>
              {wish.voteCount}
            </span>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
