import { useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Users, Eye, Sparkles, Store, Search, Ticket, CheckCircle, ClipboardList, UserCheck, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Landing() {
  useEffect(() => { document.title = "THRESHOLD - あなたの「行きたい」が、夜をつくる"; }, []);
  return (
    <div className="min-h-screen bg-background">
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-primary/5" />
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)`,
          backgroundSize: "40px 40px",
        }} />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="space-y-2 mb-6"
          >
            <span className="text-xs font-body tracking-[0.3em] text-muted-foreground uppercase">
              Demand-Driven Culture Platform
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="font-display text-5xl sm:text-7xl md:text-8xl font-bold tracking-[0.12em] text-foreground mb-4"
          >
            THRESHOLD
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="font-display text-lg sm:text-xl text-muted-foreground tracking-wider mb-2"
          >
            あなたの「行きたい」が、夜をつくる
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="font-body text-sm text-muted-foreground max-w-lg mx-auto mb-12 leading-relaxed"
          >
            「観たい」「聴きたい」「体験したい」。
            そんな声が一定数集まったとき、はじめてイベントが開催されます。
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.0 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Button
              size="lg"
              data-testid="button-get-started"
              onClick={() => { window.location.href = "/api/login"; }}
              className="min-w-[200px]"
            >
              はじめる
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              data-testid="button-learn-more"
              onClick={() => {
                document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="min-w-[200px]"
            >
              仕組みを知る
            </Button>
          </motion.div>
        </div>
      </section>

      <section id="how-it-works" className="py-24 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-wider text-foreground mb-4">
              みんなの「行きたい」が集まると、イベントになる
            </h2>
            <p className="font-body text-muted-foreground max-w-lg mx-auto">
              「やりたいのに人が集まらない」を解決する、新しい仕組みです。
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: Eye,
                title: "リクエストする",
                description: "「これ観たい」「こんな体験したい」。あなたの声を投稿するだけ。",
              },
              {
                icon: Users,
                title: "人数が集まる",
                description: "同じ想いの人が集まって、最少催行人数に達したらイベント成立。",
              },
              {
                icon: Sparkles,
                title: "イベント開催",
                description: "お店やスペースがイベントを企画。みんなで楽しめる特別な夜に。",
              },
            ].map((item, index) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.15 }}
                className="text-center space-y-4"
              >
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                  <item.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-display text-lg font-semibold tracking-wide text-foreground">
                  {item.title}
                </h3>
                <p className="font-body text-sm text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 px-4 sm:px-6 bg-card/50">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-wider text-foreground mb-4">
              使い方
            </h2>
            <p className="font-body text-muted-foreground max-w-lg mx-auto">
              アカウント作成から参加まで、かんたん4ステップ。
            </p>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: UserCheck,
                step: "01",
                title: "アカウント作成",
                description: "「はじめる」ボタンからログインするだけ。面倒な登録は不要です。",
              },
              {
                icon: Search,
                step: "02",
                title: "イベントを探す",
                description: "気分やカテゴリからイベントを検索。AIがあなたに合った体験を提案します。",
              },
              {
                icon: Ticket,
                step: "03",
                title: "予約する",
                description: "気になるイベントを見つけたら予約。まだ成立前でも予約できます。",
              },
              {
                icon: CheckCircle,
                step: "04",
                title: "開催決定",
                description: "最少催行人数に達したらイベント成立。通知でお知らせします。",
              },
            ].map((item, index) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="relative text-center space-y-3 p-6 rounded-lg border border-border/50 bg-background"
              >
                <span className="font-display text-3xl font-bold text-primary/20">{item.step}</span>
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                  <item.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-display text-base font-semibold tracking-wide text-foreground">
                  {item.title}
                </h3>
                <p className="font-body text-xs text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="for-venues" className="py-24 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
              <Store className="w-8 h-8 text-primary" />
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-wider text-foreground mb-4">
              店舗オーナーの方へ
            </h2>
            <p className="font-body text-muted-foreground max-w-xl mx-auto">
              THRESHOLDに店舗を登録して、需要のあるイベントを開催しませんか？
              ユーザーのリクエストに応えるかたちでイベントを企画できます。
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8 mb-12">
            {[
              {
                icon: ClipboardList,
                step: "ステップ 1",
                title: "申請する",
                description: "マイページの「店舗オーナー申請」フォームから、店舗名・説明・エリアなどを入力して申請します。",
              },
              {
                icon: CheckCircle,
                step: "ステップ 2",
                title: "審査・承認",
                description: "運営チームが内容を確認し、承認されると店舗オーナーとしての機能が使えるようになります。",
              },
              {
                icon: LayoutDashboard,
                step: "ステップ 3",
                title: "イベントを企画",
                description: "店舗ダッシュボードから、ユーザーのリクエストを参考にイベントを作成・管理できます。",
              },
            ].map((item, index) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.15 }}
                className="text-center space-y-3 p-6 rounded-lg border border-primary/20 bg-primary/5"
              >
                <span className="font-body text-xs text-primary tracking-wider">{item.step}</span>
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                  <item.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-display text-base font-semibold tracking-wide text-foreground">
                  {item.title}
                </h3>
                <p className="font-body text-xs text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="text-center"
          >
            <Button
              size="lg"
              data-testid="button-venue-signup"
              onClick={() => { window.location.href = "/api/login"; }}
              className="min-w-[240px]"
            >
              店舗オーナーとして登録する
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <p className="font-body text-xs text-muted-foreground mt-3">
              ログイン後、マイページから申請できます
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-24 px-4 sm:px-6 bg-card/50">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wider text-foreground">
              「行きたかったのに、なかった」を、なくす。
            </h2>
            <p className="font-display text-xl sm:text-2xl text-primary tracking-wide">
              あなたのリクエストが、次のイベントをつくります。
            </p>
            <p className="font-body text-muted-foreground">
              まずは気になるイベントを覗いてみてください。
            </p>
          </motion.div>
        </div>
      </section>

      <footer className="py-12 px-4 sm:px-6 border-t border-border/50">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="font-display text-sm tracking-[0.15em] text-muted-foreground">
            THRESHOLD
          </span>
          <p className="text-xs text-muted-foreground font-body">
            &copy; {new Date().getFullYear()} THRESHOLD. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
