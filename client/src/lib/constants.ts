export const MOODS = [
  { id: "immersion", label: "静かな没入", sublabel: "Silent Immersion", description: "内側に潜る夜。五感が研ぎ澄まされる。", icon: "eye" },
  { id: "serendipity", label: "偶然に出会いたい", sublabel: "Serendipity", description: "予期しない邂逅が、夜を変える。", icon: "sparkles" },
  { id: "liberation", label: "解放の夜", sublabel: "Liberation", description: "日常の殻を脱ぎ捨てる。", icon: "wind" },
  { id: "contemplation", label: "知的に酔いたい", sublabel: "Contemplation", description: "思索の深淵に沈む夜。", icon: "brain" },
  { id: "solitude", label: "少し傷つきたい", sublabel: "Solitude", description: "孤独を味わう贅沢な時間。", icon: "moon" },
] as const;

export const CATEGORIES = [
  { id: "night-screening", label: "ナイト上映", icon: "film" },
  { id: "night-art", label: "夜の貸切美術鑑賞", icon: "palette" },
  { id: "intimate-live", label: "超近距離ライブ", icon: "music" },
  { id: "night-reading", label: "深夜朗読会", icon: "book-open" },
  { id: "night-tasting", label: "闇のテイスティング", icon: "wine" },
] as const;

export const TIER_LABELS = {
  standard: "STANDARD",
  premium: "PREMIUM",
  vip: "VIP",
} as const;

export const STATUS_LABELS = {
  draft: "下書き",
  open: "募集中",
  threshold_met: "成立",
  confirmed: "確定",
  completed: "終了",
  cancelled: "中止",
} as const;

export const MOOD_LABELS: Record<string, string> = {
  immersion: "没入の夜",
  serendipity: "偶然の夜",
  liberation: "解放の夜",
  contemplation: "思索の夜",
  solitude: "孤独の夜",
};
