import { useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Users, Eye, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Landing() {
  useEffect(() => { document.title = "THRESHOLD - 欲望が成立する夜"; }, []);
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
            欲望が成立する夜
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="font-body text-sm text-muted-foreground max-w-lg mx-auto mb-12 leading-relaxed"
          >
            潜在的に存在する「体験したい」という欲望が一定数集まった瞬間、
            その時間と空間をこの都市に誕生させる。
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
              夜を探す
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
              孤立した欲望が、夜になる
            </h2>
            <p className="font-body text-muted-foreground max-w-lg mx-auto">
              需要が見えないことが問題でした。THRESHOLDはそれを可視化します。
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: Eye,
                title: "欲望を可視化する",
                description: "「体験したい」という声が集まる。一人の想いが、数字になる。",
              },
              {
                icon: Users,
                title: "閾値を超える",
                description: "一定数に達した瞬間、体験が成立する。心理的安心が参加を加速させる。",
              },
              {
                icon: Sparkles,
                title: "夜が誕生する",
                description: "この都市に、意味のある時間が生まれる。記憶に残る夜。",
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
        <div className="max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wider text-foreground">
              人はイベントにお金を払うのではない。
            </h2>
            <p className="font-display text-xl sm:text-2xl text-primary tracking-wide">
              「人生の密度が上がる時間」に払う。
            </p>
            <p className="font-body text-muted-foreground">
              あなたは時間の編集者です。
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
