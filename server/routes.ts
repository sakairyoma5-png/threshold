import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { insertEventSchema, insertBookingSchema } from "@shared/schema";
import { z } from "zod";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const bookingRequestSchema = z.object({
  eventId: z.number(),
  tier: z.enum(["standard", "premium", "vip"]).default("standard"),
  quantity: z.number().min(1).default(1),
  totalPrice: z.number().min(0),
});

const favoriteRequestSchema = z.object({
  eventId: z.number(),
});

const moodSuggestSchema = z.object({
  mood: z.enum(["immersion", "serendipity", "liberation", "contemplation", "solitude"]),
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);

  app.get("/api/events", async (req, res) => {
    try {
      const events = await storage.getEvents();
      res.json(events);
    } catch (error) {
      console.error("Error fetching events:", error);
      res.status(500).json({ error: "Failed to fetch events" });
    }
  });

  app.get("/api/events/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid event ID" });
      const event = await storage.getEvent(id);
      if (!event) return res.status(404).json({ error: "Event not found" });
      res.json(event);
    } catch (error) {
      console.error("Error fetching event:", error);
      res.status(500).json({ error: "Failed to fetch event" });
    }
  });

  app.post("/api/events", isAuthenticated, async (req, res) => {
    try {
      const parsed = insertEventSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid event data", details: parsed.error.flatten() });
      }
      const event = await storage.createEvent(parsed.data);
      res.status(201).json(event);
    } catch (error) {
      console.error("Error creating event:", error);
      res.status(500).json({ error: "Failed to create event" });
    }
  });

  app.patch("/api/events/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid event ID" });
      const partial = insertEventSchema.partial().safeParse(req.body);
      if (!partial.success) {
        return res.status(400).json({ error: "Invalid event data", details: partial.error.flatten() });
      }
      const event = await storage.updateEvent(id, partial.data);
      if (!event) return res.status(404).json({ error: "Event not found" });
      res.json(event);
    } catch (error) {
      console.error("Error updating event:", error);
      res.status(500).json({ error: "Failed to update event" });
    }
  });

  app.post("/api/bookings", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "Unauthorized" });

      const parsed = bookingRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid booking data", details: parsed.error.flatten() });
      }

      const { eventId, tier, quantity, totalPrice } = parsed.data;
      const event = await storage.getEvent(eventId);
      if (!event) return res.status(404).json({ error: "Event not found" });

      if (event.status === "completed" || event.status === "cancelled") {
        return res.status(400).json({ error: "Event is no longer available" });
      }

      if (event.currentAttendees + quantity > event.maxAttendees) {
        return res.status(400).json({ error: "Not enough seats available" });
      }

      const booking = await storage.createBooking({
        userId,
        eventId,
        tier,
        status: "pending",
        quantity,
        totalPrice,
      });

      const updatedEvent = await storage.updateEventAttendees(eventId, quantity);

      if (updatedEvent && updatedEvent.status === "threshold_met") {
        await storage.createNotification({
          userId,
          eventId,
          title: "今夜が、この都市に生まれました。",
          message: `「${updatedEvent.title}」が成立しました。あなたの参加で、夜が誕生しました。`,
          isRead: false,
        });
      }

      res.status(201).json(booking);
    } catch (error) {
      console.error("Error creating booking:", error);
      res.status(500).json({ error: "Failed to create booking" });
    }
  });

  app.get("/api/bookings", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "Unauthorized" });
      const bookings = await storage.getBookings(userId);
      res.json(bookings);
    } catch (error) {
      console.error("Error fetching bookings:", error);
      res.status(500).json({ error: "Failed to fetch bookings" });
    }
  });

  app.get("/api/admin/bookings", isAuthenticated, async (req, res) => {
    try {
      const bookings = await storage.getAllBookings();
      res.json(bookings);
    } catch (error) {
      console.error("Error fetching all bookings:", error);
      res.status(500).json({ error: "Failed to fetch bookings" });
    }
  });

  app.post("/api/favorites", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "Unauthorized" });

      const parsed = favoriteRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid favorite data" });
      }

      const fav = await storage.createFavorite({ userId, eventId: parsed.data.eventId });
      res.status(201).json(fav);
    } catch (error) {
      console.error("Error creating favorite:", error);
      res.status(500).json({ error: "Failed to add favorite" });
    }
  });

  app.delete("/api/favorites/:eventId", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "Unauthorized" });
      const eventId = parseInt(req.params.eventId);
      if (isNaN(eventId)) return res.status(400).json({ error: "Invalid event ID" });
      await storage.deleteFavorite(userId, eventId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting favorite:", error);
      res.status(500).json({ error: "Failed to remove favorite" });
    }
  });

  app.get("/api/notifications", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "Unauthorized" });
      const notifs = await storage.getNotifications(userId);
      res.json(notifs);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  });

  app.patch("/api/notifications/:id/read", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid notification ID" });
      await storage.markNotificationRead(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking notification read:", error);
      res.status(500).json({ error: "Failed to mark notification read" });
    }
  });

  app.post("/api/ai/suggest", async (req, res) => {
    try {
      const parsed = moodSuggestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid mood" });
      }
      const { mood } = parsed.data;

      const moodLabels: Record<string, string> = {
        immersion: "没入",
        serendipity: "偶然",
        liberation: "解放",
        contemplation: "思索",
        solitude: "孤独",
      };

      const matchingEvents = await storage.getEventsByMood(mood);
      const allEvents = await storage.getEvents();
      const eventsToSuggest = matchingEvents.length > 0 ? matchingEvents : allEvents.slice(0, 3);

      const eventSummary = eventsToSuggest.map((e) =>
        `「${e.title}」- ${e.venue} / ${new Date(e.date).toLocaleDateString("ja-JP")} / ¥${e.standardPrice} / 成立率${Math.round((e.currentAttendees / e.minAttendees) * 100)}%`
      ).join("\n");

      const completion = await openai.chat.completions.create({
        model: "gpt-5.2",
        messages: [
          {
            role: "system",
            content: `あなたはTHRESHOLDという需要成立型カルチャープラットフォームのAIコンシェルジュです。
ユーザーの気分に合わせて、今夜の体験を提案してください。
詩的で、少し神秘的な口調で、2-3文で提案してください。
演出装置として振る舞い、世界観を壊さないでください。
「あなた」を主語に使ってください。`,
          },
          {
            role: "user",
            content: `ユーザーの気分: ${moodLabels[mood] || mood}

利用可能なイベント:
${eventSummary || "現在利用可能なイベントはありません。"}

この気分に合った体験を提案してください。`,
          },
        ],
        max_completion_tokens: 256,
      });

      const message = completion.choices[0]?.message?.content || "今夜、あなたに合う体験を探しています...";

      res.json({
        message,
        events: eventsToSuggest,
      });
    } catch (error) {
      console.error("Error AI suggest:", error);
      const fallbackEvents = await storage.getEventsByMood(req.body.mood || "immersion");
      res.json({
        message: "あなたは今、内側に潜る夜を求めています。静寂の中で、自分と向き合う時間がここにあります。",
        events: fallbackEvents.slice(0, 3),
      });
    }
  });

  return httpServer;
}
