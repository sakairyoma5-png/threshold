export const MOODS = [
  { id: "immersion", label: "じっくり没入", sublabel: "Immersion", description: "集中して、作品の世界に浸りたい。", icon: "eye" },
  { id: "serendipity", label: "新しい発見", sublabel: "Serendipity", description: "思いがけない出会いを楽しみたい。", icon: "sparkles" },
  { id: "liberation", label: "気分転換", sublabel: "Liberation", description: "日常から離れて、リフレッシュしたい。", icon: "wind" },
  { id: "contemplation", label: "じっくり考える", sublabel: "Contemplation", description: "ゆっくり考えごとをしながら過ごしたい。", icon: "brain" },
  { id: "solitude", label: "ひとりの時間", sublabel: "Solitude", description: "静かに、自分だけの時間を過ごしたい。", icon: "moon" },
] as const;

export const CATEGORIES = [
  { id: "night-screening", label: "ナイト上映", icon: "film" },
  { id: "night-art", label: "貸切美術鑑賞", icon: "palette" },
  { id: "intimate-live", label: "少人数ライブ", icon: "music" },
  { id: "night-reading", label: "朗読会", icon: "book-open" },
  { id: "night-tasting", label: "テイスティング", icon: "wine" },
] as const;

export const TIER_LABELS = {
  standard: "STANDARD",
  premium: "PREMIUM",
  vip: "VIP",
} as const;

export const STATUS_LABELS = {
  draft: "下書き",
  open: "募集中",
  threshold_met: "開催決定",
  confirmed: "確定",
  completed: "終了",
  cancelled: "中止",
} as const;

export const MOOD_LABELS: Record<string, string> = {
  immersion: "没入",
  serendipity: "発見",
  liberation: "気分転換",
  contemplation: "思索",
  solitude: "ひとり",
};

export const WISH_CATEGORIES = [
  { id: "film", label: "映画", icon: "film" },
  { id: "music", label: "音楽", icon: "music" },
  { id: "art", label: "アート", icon: "palette" },
  { id: "food", label: "食", icon: "utensils-crossed" },
  { id: "reading", label: "読書", icon: "book-open" },
  { id: "experience", label: "体験", icon: "sparkles" },
] as const;

export const WISH_CATEGORY_LABELS: Record<string, string> = {
  film: "映画",
  music: "音楽",
  art: "アート",
  food: "食",
  reading: "読書",
  experience: "体験",
};

export const WISH_STATUS_LABELS: Record<string, string> = {
  pending: "審査中",
  approved: "承認済み",
  rejected: "見送り",
  realized: "イベント化済み",
};
