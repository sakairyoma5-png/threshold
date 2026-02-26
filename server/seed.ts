import { db } from "./db";
import { events, wishes } from "@shared/schema";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";

const ADMIN_USER_ID = "47471549";

const seedEvents = [
  {
    title: "真夜中のタルコフスキー",
    subtitle: "闇の中で映画と対峙する夜",
    description: "アンドレイ・タルコフスキーの「ノスタルジア」を、完全な暗闇の中で体験する。スクリーンの光だけが空間を支配する。終映後、静寂の中でワインを片手に感想を共有する。言葉にならない感覚を、言葉にしようとする夜。",
    mood: "immersion" as const,
    category: "night-screening",
    venue: "VOID CINEMA 渋谷",
    venueAddress: "東京都渋谷区神南1-2-3",
    date: new Date("2026-03-15"),
    doorOpenTime: "20:30",
    startTime: "21:00",
    endTime: "23:30",
    minAttendees: 12,
    maxAttendees: 25,
    currentAttendees: 8,
    status: "open" as const,
    standardPrice: 5500,
    premiumPrice: 8800,
    vipPrice: 15000,
    standardSeats: 18,
    premiumSeats: 5,
    vipSeats: 2,
    themeFood: "無花果とゴルゴンゾーラのタルト",
    themeDrink: "ロシアンティー × ウォッカ",
    copyLine: "闇の中で、映画があなたに語りかける。",
  },
  {
    title: "音が触れる距離",
    description: "6人のための即興演奏会。奏者の息遣いが聞こえる距離で、ピアノとチェロの対話を聴く。演奏者との境界が溶ける体験。終演後、演奏者を交えたワインセッション。",
    mood: "solitude" as const,
    category: "intimate-live",
    venue: "Studio Resonance 代官山",
    venueAddress: "東京都渋谷区猿楽町15-8",
    date: new Date("2026-03-22"),
    doorOpenTime: "19:30",
    startTime: "20:00",
    endTime: "22:00",
    minAttendees: 6,
    maxAttendees: 12,
    currentAttendees: 4,
    status: "open" as const,
    standardPrice: 12000,
    premiumPrice: 18000,
    standardSeats: 8,
    premiumSeats: 4,
    vipSeats: 0,
    themeFood: "フォアグラのブリュレ",
    themeDrink: "シャンパーニュ ブラン・ド・ブラン",
    copyLine: "奏者の心臓の音が聞こえる。",
  },
  {
    title: "言葉の迷宮",
    subtitle: "深夜の朗読とポエトリー",
    description: "誰かの言葉が、あなたの記憶の扉を開く。プロの朗読家が紡ぐ、太宰治から現代詩まで。暗がりの中で、言葉だけが浮かぶ空間。参加者も一篇だけ、自分の好きな文章を読むことができる。",
    mood: "contemplation" as const,
    category: "night-reading",
    venue: "Book Lab 神保町",
    venueAddress: "東京都千代田区神田神保町1-15",
    date: new Date("2026-04-05"),
    doorOpenTime: "22:00",
    startTime: "22:30",
    endTime: "01:00",
    minAttendees: 8,
    maxAttendees: 20,
    currentAttendees: 6,
    status: "open" as const,
    standardPrice: 4500,
    premiumPrice: 7000,
    standardSeats: 15,
    premiumSeats: 5,
    vipSeats: 0,
    themeFood: "ダークチョコレートのテリーヌ",
    themeDrink: "深煎りコーヒー × ブランデー",
    copyLine: "文字が、闇の中で呼吸する。",
  },
  {
    title: "盲目の晩餐",
    subtitle: "目を閉じて味わう夜",
    description: "完全な暗闇の中でのコース料理。視覚を奪われた時、味覚は覚醒する。素材の本質だけが口の中に広がる。シェフが一品ずつ、料理の物語を語る。",
    mood: "liberation" as const,
    category: "night-tasting",
    venue: "Dark Dining 六本木",
    venueAddress: "東京都港区六本木4-12-8",
    date: new Date("2026-03-28"),
    doorOpenTime: "19:00",
    startTime: "19:30",
    endTime: "22:30",
    minAttendees: 10,
    maxAttendees: 16,
    currentAttendees: 13,
    status: "threshold_met" as const,
    standardPrice: 18000,
    premiumPrice: 25000,
    vipPrice: 35000,
    standardSeats: 10,
    premiumSeats: 4,
    vipSeats: 2,
    themeFood: "季節のアミューズ・ブーシュ",
    themeDrink: "ブラインド・ペアリング5種",
    copyLine: "視覚を手放した時、世界は味になる。",
  },
  {
    title: "夜の美術館",
    subtitle: "閉館後の貸切鑑賞体験",
    description: "国立新美術館の特別展を、閉館後に貸切で鑑賞する。学芸員による解説付き。作品と1対1で向き合える贅沢な時間。館内のカフェで、アートについて語り合う夜。",
    mood: "serendipity" as const,
    category: "night-art",
    venue: "国立新美術館",
    venueAddress: "東京都港区六本木7-22-2",
    date: new Date("2026-04-12"),
    doorOpenTime: "20:00",
    startTime: "20:30",
    endTime: "23:00",
    minAttendees: 15,
    maxAttendees: 30,
    currentAttendees: 3,
    status: "open" as const,
    standardPrice: 8500,
    premiumPrice: 12000,
    vipPrice: 20000,
    standardSeats: 20,
    premiumSeats: 7,
    vipSeats: 3,
    themeFood: "アートインスパイアード・カナッペ",
    themeDrink: "シャンパーニュ × 日本酒",
    copyLine: "誰もいない美術館で、作品が息をする。",
  },
  {
    title: "都市の耳",
    subtitle: "東京の音を聴くフィールドレコーディング散歩",
    description: "深夜2時の東京。録音機材を手に、普段は聞こえない都市の音を拾い集める。集めた音で、その場で即興のサウンドスケープを作る。",
    mood: "serendipity" as const,
    category: "intimate-live",
    venue: "渋谷スクランブルスクエア前集合",
    venueAddress: "東京都渋谷区渋谷2-24-12",
    date: new Date("2026-04-19"),
    doorOpenTime: "01:30",
    startTime: "02:00",
    endTime: "05:00",
    minAttendees: 8,
    maxAttendees: 15,
    currentAttendees: 2,
    status: "open" as const,
    standardPrice: 6000,
    standardSeats: 15,
    premiumSeats: 0,
    vipSeats: 0,
    themeDrink: "夜明けのコーヒー",
    copyLine: "眠らない都市の、寝息を録る。",
  },
];

const seedWishes = [
  {
    title: "花様年華を夜の映画館で観たい",
    description: "ウォン・カーウァイの最高傑作。深夜に、小さな映画館で。",
    category: "film" as const,
    mood: "contemplation" as const,
    themeName: "報われなかった愛の夜",
    userId: "seed-user",
    status: "approved" as const,
    voteCount: 14,
  },
  {
    title: "坂本龍一のピアノ曲だけのライブ",
    description: "async, BTTB, 1996あたりの曲を、静かな空間で。",
    category: "music" as const,
    mood: "solitude" as const,
    themeName: "最後のピアノ",
    userId: "seed-user",
    status: "approved" as const,
    voteCount: 11,
  },
  {
    title: "暗闇のワインテイスティング",
    description: "視覚を遮断して、味覚と嗅覚だけでワインを味わう体験。",
    category: "food" as const,
    mood: "liberation" as const,
    themeName: "五感の解放",
    userId: "seed-user",
    status: "approved" as const,
    voteCount: 9,
  },
  {
    title: "A24映画マラソン",
    description: "ミッドサマー、エブエブ、ムーンライト。A24の世界に浸る一晩。",
    category: "film" as const,
    mood: "immersion" as const,
    themeName: "A24の夜",
    userId: "seed-user",
    status: "pending" as const,
    voteCount: 7,
  },
  {
    title: "深夜の詩の朗読会",
    description: "現代詩を、深夜2時に、薄暗い空間で声に出して読む。",
    category: "reading" as const,
    mood: "contemplation" as const,
    themeName: "言葉が降る夜",
    userId: "seed-user",
    status: "pending" as const,
    voteCount: 5,
  },
  {
    title: "バスキアの展覧会を貸切で",
    description: "誰もいない美術館で、バスキアの作品と対峙する。",
    category: "art" as const,
    mood: "solitude" as const,
    themeName: "孤独と向き合う夜",
    userId: "seed-user",
    status: "pending" as const,
    voteCount: 4,
  },
  {
    title: "フィールドレコーディング散歩",
    description: "都市の音を録音しながら夜の街を歩く体験。",
    category: "experience" as const,
    mood: "serendipity" as const,
    userId: "seed-user",
    status: "pending" as const,
    voteCount: 3,
  },
  {
    title: "ブラインドダイニング Vol.2",
    description: "完全暗闘のコース料理。何を食べているか分からない恐怖と快楽。",
    category: "food" as const,
    mood: "liberation" as const,
    themeName: "暗闇の晩餐",
    userId: "seed-user",
    status: "pending" as const,
    voteCount: 2,
  },
];

export async function seedDatabase() {
  try {
    const existingEvents = await db.select().from(events);
    if (existingEvents.length === 0) {
      console.log("[seed] No events found. Seeding database...");
      for (const event of seedEvents) {
        await db.insert(events).values(event);
      }
      console.log(`[seed] Inserted ${seedEvents.length} events.`);
    } else {
      console.log(`[seed] ${existingEvents.length} events already exist. Skipping event seed.`);
    }

    const existingWishes = await db.select().from(wishes);
    if (existingWishes.length === 0) {
      console.log("[seed] No wishes found. Seeding wishes...");
      for (const wish of seedWishes) {
        await db.insert(wishes).values(wish);
      }
      console.log(`[seed] Inserted ${seedWishes.length} wishes.`);
    } else {
      console.log(`[seed] ${existingWishes.length} wishes already exist. Skipping wish seed.`);
    }

    const adminUser = await db.select().from(users).where(eq(users.id, ADMIN_USER_ID));
    if (adminUser.length > 0 && adminUser[0].role !== "admin") {
      await db.update(users).set({ role: "admin" }).where(eq(users.id, ADMIN_USER_ID));
      console.log(`[seed] Set user ${ADMIN_USER_ID} role to admin.`);
    }
  } catch (error) {
    console.error("[seed] Error seeding database:", error);
  }
}
