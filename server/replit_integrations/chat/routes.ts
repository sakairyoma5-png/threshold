import type { Express, Request, Response } from "express";
import OpenAI from "openai";
import { z } from "zod";
import { chatStorage } from "./storage";
import { storage } from "../../storage";

const createConversationSchema = z.object({
  title: z.string().max(200).optional(),
});

const sendMessageSchema = z.object({
  content: z.string().min(1).max(2000),
});

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const SYSTEM_PROMPT = `あなたはTHRESHOLDというカルチャーイベントプラットフォームのAIアシスタントです。
ユーザーと自然な会話をしながら、ぴったりのイベントを提案してください。

あなたの役割：
- ユーザーの話（最近気になった映画、音楽、悩み、気分など）を聞いて共感する
- 会話の内容から、合いそうなイベントを提案する
- 親しみやすく、カジュアルな敬語で話す（ですます調）
- 回答は簡潔に（3-5文程度）
- イベントを提案するときは、なぜそのイベントが合いそうかも一言添える

重要なルール：
- 提案するイベントは、下記の「利用可能なイベント一覧」に含まれるものだけ
- イベントを提案するとき、タイトルは「」で囲んで正確に書く
- 利用可能なイベントがない場合は、正直に伝えつつ、リクエスト機能を案内する
- ユーザーが具体的な話をしていなければ、まず好みや気分を聞いてみる`;

export function registerChatRoutes(app: Express): void {
  app.get("/api/conversations", async (req: Request, res: Response) => {
    try {
      const conversations = await chatStorage.getAllConversations();
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  app.get("/api/conversations/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const conversation = await chatStorage.getConversation(id);
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }
      const messages = await chatStorage.getMessagesByConversation(id);
      res.json({ ...conversation, messages });
    } catch (error) {
      console.error("Error fetching conversation:", error);
      res.status(500).json({ error: "Failed to fetch conversation" });
    }
  });

  app.post("/api/conversations", async (req: Request, res: Response) => {
    try {
      const parsed = createConversationSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request" });
      }
      const conversation = await chatStorage.createConversation(parsed.data.title || "新しい相談");
      res.status(201).json(conversation);
    } catch (error) {
      console.error("Error creating conversation:", error);
      res.status(500).json({ error: "Failed to create conversation" });
    }
  });

  app.delete("/api/conversations/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await chatStorage.deleteConversation(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting conversation:", error);
      res.status(500).json({ error: "Failed to delete conversation" });
    }
  });

  app.post("/api/conversations/:id/messages", async (req: Request, res: Response) => {
    try {
      const conversationId = parseInt(req.params.id);
      const parsed = sendMessageSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "メッセージを入力してください" });
      }
      const { content } = parsed.data;

      await chatStorage.createMessage(conversationId, "user", content);

      const allMessages = await chatStorage.getMessagesByConversation(conversationId);
      const allEvents = await storage.getEvents();

      const eventSummary = allEvents.map((e) => {
        const progress = Math.round((e.currentAttendees / e.minAttendees) * 100);
        return `- 「${e.title}」: ${e.venue} / ${new Date(e.date).toLocaleDateString("ja-JP")} / ¥${e.standardPrice}〜 / 達成率${progress}% / ジャンル: ${e.mood}`;
      }).join("\n");

      const systemMessage = `${SYSTEM_PROMPT}\n\n【利用可能なイベント一覧】\n${eventSummary || "現在利用可能なイベントはありません。リクエスト機能で「こんな体験がしたい」を投稿できることをユーザーに伝えてください。"}`;

      const chatMessages: Array<{role: "system" | "user" | "assistant", content: string}> = [
        { role: "system", content: systemMessage },
        ...allMessages.map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
      ];

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const stream = await openai.chat.completions.create({
        model: "gpt-5.2",
        messages: chatMessages,
        stream: true,
        max_completion_tokens: 512,
      });

      let fullResponse = "";

      for await (const chunk of stream) {
        const text = chunk.choices[0]?.delta?.content || "";
        if (text) {
          fullResponse += text;
          res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
        }
      }

      await chatStorage.createMessage(conversationId, "assistant", fullResponse);

      const suggestedEvents = allEvents.filter((e) =>
        fullResponse.includes(e.title)
      );

      res.write(`data: ${JSON.stringify({ done: true, suggestedEvents })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Error sending message:", error);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: "メッセージの送信に失敗しました" })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: "Failed to send message" });
      }
    }
  });
}
