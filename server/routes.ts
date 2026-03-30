import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { insertEventSchema, insertBookingSchema, insertWishSchema, insertVenueApplicationSchema } from "@shared/schema";
import { z } from "zod";
import OpenAI from "openai";
import { registerChatRoutes } from "./replit_integrations/chat";
import { seedDatabase } from "./seed";
import { getUncachableStripeClient, getStripePublishableKey } from "./stripeClient";

function requireRole(...roles: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const userId = (req.user as any)?.claims?.sub;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const user = await storage.getUser(userId);
    if (!user || !roles.includes(user.role)) {
      return res.status(403).json({ error: "権限がありません" });
    }
    next();
  };
}

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const bookingRequestSchema = z.object({
  eventId: z.number(),
  tier: z.enum(["standard", "premium", "vip"]).default("standard"),
  quantity: z.number().min(1).default(1),
  totalPrice: z.number().min(0).optional(),
  stripePaymentIntentId: z.string().min(1),
});

const paymentIntentRequestSchema = z.object({
  eventId: z.number(),
  tier: z.enum(["standard", "premium", "vip"]).default("standard"),
  quantity: z.number().min(1).default(1),
  totalPrice: z.number().min(0).optional(),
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
  registerChatRoutes(app);
  await seedDatabase();

  // Stripe publishable key endpoint for frontend
  app.get("/api/stripe/publishable-key", async (req, res) => {
    try {
      const publishableKey = await getStripePublishableKey();
      res.json({ publishableKey });
    } catch (error) {
      res.json({ publishableKey: null });
    }
  });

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

  app.post("/api/events", isAuthenticated, requireRole("admin", "venue"), async (req, res) => {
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

  app.patch("/api/events/:id", isAuthenticated, requireRole("admin", "venue"), async (req, res) => {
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

  // Compute authoritative price from event + tier + quantity
  function computeAuthorativePrice(event: any, tier: string, quantity: number): number {
    const unitPrice = tier === "vip" ? (event.vipPrice || event.standardPrice) :
                      tier === "premium" ? (event.premiumPrice || event.standardPrice) :
                      event.standardPrice;
    return unitPrice * quantity;
  }

  // Create PaymentIntent for a booking (仮予約 - authorization hold only)
  app.post("/api/bookings/payment-intent", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "Unauthorized" });

      const parsed = paymentIntentRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request data", details: parsed.error.flatten() });
      }

      const { eventId, tier, quantity } = parsed.data;
      const event = await storage.getEvent(eventId);
      if (!event) return res.status(404).json({ error: "Event not found" });

      if (event.status === "completed" || event.status === "cancelled" || event.status === "confirmed") {
        return res.status(400).json({ error: "Event is no longer available for booking" });
      }

      if (event.currentAttendees + quantity > event.maxAttendees) {
        return res.status(400).json({ error: "Not enough seats available" });
      }

      // Check for existing active booking (storage layer filters out cancelled/refunded)
      const existingBooking = await storage.getExistingBooking(userId, eventId);
      if (existingBooking) {
        return res.status(400).json({ error: "既にこのイベントを予約済みです" });
      }

      // Compute authoritative price server-side (ignore client totalPrice)
      const authorativeAmount = computeAuthorativePrice(event, tier, quantity);

      const stripe = await getUncachableStripeClient();
      const user = await storage.getUser(userId);

      // Create or get Stripe customer
      let customerId = user?.stripeCustomerId;
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user?.email || undefined,
          metadata: { userId },
        });
        customerId = customer.id;
        await storage.updateUserStripeCustomerId(userId, customerId);
      }

      // Create PaymentIntent with manual capture (仮押さえ - no charge yet)
      const paymentIntent = await stripe.paymentIntents.create({
        amount: authorativeAmount,
        currency: 'jpy',
        capture_method: 'manual',
        customer: customerId,
        metadata: { userId, eventId: String(eventId), tier, quantity: String(quantity) },
      });

      res.json({ clientSecret: paymentIntent.client_secret, paymentIntentId: paymentIntent.id, amount: authorativeAmount });
    } catch (error: any) {
      console.error("Error creating payment intent:", error);
      res.status(500).json({ error: "決済の準備に失敗しました" });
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

      const { eventId, tier, quantity, stripePaymentIntentId } = parsed.data;

      // Dedup: check for existing active booking (storage layer filters out cancelled/refunded)
      const existingBooking = await storage.getExistingBooking(userId, eventId);
      if (existingBooking) {
        return res.status(400).json({ error: "既にこのイベントを予約済みです" });
      }

      const event = await storage.getEvent(eventId);
      if (!event) return res.status(404).json({ error: "Event not found" });

      if (event.status === "completed" || event.status === "cancelled" || event.status === "confirmed") {
        return res.status(400).json({ error: "Event is no longer available for booking" });
      }

      if (event.currentAttendees + quantity > event.maxAttendees) {
        return res.status(400).json({ error: "Not enough seats available" });
      }

      // Compute authoritative price server-side
      const authorativeAmount = computeAuthorativePrice(event, tier, quantity);

      // Verify PaymentIntent: must be authorized, belong to this user, correct amount
      const stripe = await getUncachableStripeClient();
      const pi = await stripe.paymentIntents.retrieve(stripePaymentIntentId);

      // Verify status is requires_capture (authorized but not yet captured)
      if (pi.status !== "requires_capture") {
        return res.status(400).json({ error: "PaymentIntentが有効なオーソリ状態ではありません" });
      }

      // Verify ownership: metadata.userId must match requesting user
      if (pi.metadata?.userId !== userId) {
        return res.status(403).json({ error: "この決済はあなたのものではありません" });
      }

      // Verify event and tier match
      if (pi.metadata?.eventId !== String(eventId) || pi.metadata?.tier !== tier) {
        return res.status(400).json({ error: "PaymentIntentの内容が予約内容と一致しません" });
      }

      // Verify amount and currency match authoritative server-computed price
      if (pi.amount !== authorativeAmount || pi.currency !== 'jpy') {
        return res.status(400).json({ error: "PaymentIntentの金額が一致しません" });
      }

      // Verify capture_method is manual
      if (pi.capture_method !== "manual") {
        return res.status(400).json({ error: "無効な決済方法です" });
      }

      const booking = await storage.createBooking({
        userId,
        eventId,
        tier,
        status: "pending",
        quantity,
        totalPrice: authorativeAmount,
        stripePaymentIntentId,
      });

      const updatedEvent = await storage.updateEventAttendees(eventId, quantity);

      if (updatedEvent && updatedEvent.status === "threshold_met") {
        // Notify the booking user that the event threshold was reached
        await storage.createNotification({
          userId,
          eventId,
          title: "今夜が、この都市に生まれました。",
          message: `「${updatedEvent.title}」が成立しました。あなたの参加で、夜が誕生しました。`,
          isRead: false,
        });

        // Auto-capture all authorized PaymentIntents now that threshold is met
        try {
          const stripe = await getUncachableStripeClient();
          const eventBookings = await storage.getPendingBookingsByEvent(eventId);
          let capturedCount = 0;
          let failedCount = 0;

          for (const b of eventBookings) {
            if (!b.stripePaymentIntentId) continue;
            try {
              await stripe.paymentIntents.capture(b.stripePaymentIntentId as string);
              await storage.updateBookingStatus(b.id, "confirmed");
              capturedCount++;
              await storage.createNotification({
                userId: b.userId,
                eventId,
                title: "決済が完了しました",
                message: `「${updatedEvent.title}」の決済が完了しました。イベントをお楽しみください！`,
                isRead: false,
              });
            } catch (captureErr: any) {
              console.error(`Auto-capture failed for booking ${b.id}:`, captureErr.message);
              failedCount++;
            }
          }

          // Confirm the event only when all captures succeed
          if (failedCount === 0 && capturedCount > 0) {
            await storage.updateEventStatus(eventId, "confirmed");
          }
        } catch (autoCapErr: any) {
          console.error("Auto-capture process error:", autoCapErr.message);
        }
      }

      res.status(201).json(booking);
    } catch (error) {
      console.error("Error creating booking:", error);
      res.status(500).json({ error: "Failed to create booking" });
    }
  });

  // Capture payments for all bookings of an event (成立後課金)
  app.post("/api/events/:id/capture-payments", isAuthenticated, requireRole("admin"), async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      if (isNaN(eventId)) return res.status(400).json({ error: "Invalid event ID" });

      const event = await storage.getEvent(eventId);
      if (!event) return res.status(404).json({ error: "Event not found" });

      // Only allow capture for threshold_met events
      if (event.status !== "threshold_met") {
        return res.status(400).json({ error: "決済確定は閾値達成済みイベントにのみ実行できます" });
      }

      const stripe = await getUncachableStripeClient();
      const eventBookings = await storage.getPendingBookingsByEvent(eventId);

      let captured = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const booking of eventBookings) {
        if (!booking.stripePaymentIntentId) {
          // Skip bookings without payment intent (edge case: free events or legacy data)
          continue;
        }
        try {
          await stripe.paymentIntents.capture(booking.stripePaymentIntentId as string);
          await storage.updateBookingStatus(booking.id, "confirmed");
          captured++;

          // Notify the user that payment was captured
          await storage.createNotification({
            userId: booking.userId,
            eventId,
            title: "決済が完了しました",
            message: `「${event.title}」の決済が完了しました。イベントをお楽しみください！`,
            isRead: false,
          });
        } catch (err: any) {
          console.error(`Failed to capture payment for booking ${booking.id}:`, err.message);
          errors.push(`Booking ${booking.id}: ${err.message}`);
          failed++;
        }
      }

      // Only confirm the event if all captures succeeded (no failures)
      if (failed === 0 && captured > 0) {
        await storage.updateEventStatus(eventId, "confirmed");
      }

      res.json({ captured, failed, errors, eventConfirmed: failed === 0 && captured > 0 });
    } catch (error: any) {
      console.error("Error capturing payments:", error);
      res.status(500).json({ error: "決済の確定に失敗しました" });
    }
  });

  // Cancel payments for all bookings of an event (未達成キャンセル)
  app.post("/api/events/:id/cancel-payments", isAuthenticated, requireRole("admin"), async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      if (isNaN(eventId)) return res.status(400).json({ error: "Invalid event ID" });

      const event = await storage.getEvent(eventId);
      if (!event) return res.status(404).json({ error: "Event not found" });

      // Only allow cancel for open or threshold_met events (not already confirmed/completed)
      if (event.status === "confirmed" || event.status === "completed") {
        return res.status(400).json({ error: "確定済みまたは完了済みのイベントはキャンセルできません" });
      }

      const stripe = await getUncachableStripeClient();
      const eventBookings = await storage.getAllActiveBookingsByEvent(eventId);

      // Refuse to cancel if any bookings are already confirmed (already charged)
      const alreadyCaptured = eventBookings.filter(b => b.status === "confirmed");
      if (alreadyCaptured.length > 0) {
        return res.status(400).json({
          error: "一部の予約は既に決済確定済みです。キャンセルする前に返金処理が必要です。",
          confirmedCount: alreadyCaptured.length,
        });
      }

      let cancelled = 0;
      let failed = 0;

      for (const booking of eventBookings) {
        if (!booking.stripePaymentIntentId) {
          await storage.updateBookingStatus(booking.id, "cancelled");
          cancelled++;
          continue;
        }
        try {
          await stripe.paymentIntents.cancel(booking.stripePaymentIntentId as string);
          await storage.updateBookingStatus(booking.id, "cancelled");
          cancelled++;

          await storage.createNotification({
            userId: booking.userId,
            eventId,
            title: "イベントがキャンセルされました",
            message: `「${event.title}」は成立しませんでした。カードへの請求はありません。`,
            isRead: false,
          });
        } catch (err: any) {
          console.error(`Failed to cancel payment for booking ${booking.id}:`, err.message);
          failed++;
        }
      }

      // Only cancel the event if all payment cancellations succeeded (no failures)
      if (failed === 0) {
        await storage.updateEventStatus(eventId, "cancelled");
      }

      res.json({ cancelled, failed, eventCancelled: failed === 0 });
    } catch (error: any) {
      console.error("Error cancelling payments:", error);
      res.status(500).json({ error: "決済のキャンセルに失敗しました" });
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

  app.get("/api/admin/bookings", isAuthenticated, requireRole("admin"), async (req, res) => {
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

  app.get("/api/wishes", async (req, res) => {
    try {
      const status = req.query.status as string | undefined;
      const wishes = await storage.getWishes(status);
      res.json(wishes);
    } catch (error) {
      console.error("Error fetching wishes:", error);
      res.status(500).json({ error: "Failed to fetch wishes" });
    }
  });

  app.get("/api/wishes/approved", async (req, res) => {
    try {
      const wishes = await storage.getApprovedWishes();
      res.json(wishes);
    } catch (error) {
      console.error("Error fetching approved wishes:", error);
      res.status(500).json({ error: "Failed to fetch approved wishes" });
    }
  });

  app.get("/api/wishes/user/votes", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "Unauthorized" });
      const votes = await storage.getUserWishVotes(userId);
      res.json(votes);
    } catch (error) {
      console.error("Error fetching user votes:", error);
      res.status(500).json({ error: "Failed to fetch votes" });
    }
  });

  app.get("/api/wishes/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid wish ID" });
      const wish = await storage.getWish(id);
      if (!wish) return res.status(404).json({ error: "Wish not found" });
      res.json(wish);
    } catch (error) {
      console.error("Error fetching wish:", error);
      res.status(500).json({ error: "Failed to fetch wish" });
    }
  });

  app.post("/api/wishes", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "Unauthorized" });

      const wishData = {
        ...req.body,
        userId,
        status: "pending",
      };
      const parsed = insertWishSchema.safeParse(wishData);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid wish data", details: parsed.error.flatten() });
      }
      const wish = await storage.createWish(parsed.data);
      res.status(201).json(wish);
    } catch (error) {
      console.error("Error creating wish:", error);
      res.status(500).json({ error: "Failed to create wish" });
    }
  });

  app.post("/api/wishes/:id/vote", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "Unauthorized" });
      const wishId = parseInt(req.params.id);
      if (isNaN(wishId)) return res.status(400).json({ error: "Invalid wish ID" });

      const alreadyVoted = await storage.hasUserVoted(userId, wishId);
      if (alreadyVoted) {
        return res.status(400).json({ error: "Already voted" });
      }

      const vote = await storage.createWishVote({ wishId, userId });
      res.status(201).json(vote);
    } catch (error) {
      console.error("Error voting wish:", error);
      res.status(500).json({ error: "Failed to vote" });
    }
  });

  app.delete("/api/wishes/:id/vote", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "Unauthorized" });
      const wishId = parseInt(req.params.id);
      if (isNaN(wishId)) return res.status(400).json({ error: "Invalid wish ID" });
      await storage.deleteWishVote(userId, wishId);
      res.status(204).send();
    } catch (error) {
      console.error("Error removing vote:", error);
      res.status(500).json({ error: "Failed to remove vote" });
    }
  });

  app.patch("/api/admin/wishes/:id/status", isAuthenticated, requireRole("admin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid wish ID" });
      const { status } = req.body;
      if (!["pending", "approved", "rejected", "realized"].includes(status)) {
        return res.status(400).json({ error: "Invalid status" });
      }
      const wish = await storage.updateWishStatus(id, status);
      if (!wish) return res.status(404).json({ error: "Wish not found" });

      if (status === "approved") {
        const voters = await storage.getWishVotes(id);
        for (const voter of voters) {
          await storage.createNotification({
            userId: voter.userId,
            title: "あなたの夜が承認されました",
            message: `「${wish.title}」が成立候補に選ばれました。店舗の募集を待ちましょう。`,
            isRead: false,
          });
        }
      }

      res.json(wish);
    } catch (error) {
      console.error("Error updating wish status:", error);
      res.status(500).json({ error: "Failed to update wish status" });
    }
  });

  app.post("/api/venue/events-from-wish", isAuthenticated, requireRole("venue", "admin"), async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "Unauthorized" });

      const { wishId, ...eventData } = req.body;
      if (!wishId) return res.status(400).json({ error: "wishId is required" });

      const wish = await storage.getWish(wishId);
      if (!wish) return res.status(404).json({ error: "Wish not found" });
      if (wish.status !== "approved") return res.status(400).json({ error: "Wish is not approved" });

      const parsed = insertEventSchema.safeParse(eventData);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid event data", details: parsed.error.flatten() });
      }

      const event = await storage.createEvent(parsed.data);
      await storage.realizeWish(wishId, event.id);

      const voters = await storage.getWishVotes(wishId);
      for (const voter of voters) {
        await storage.createNotification({
          userId: voter.userId,
          eventId: event.id,
          title: "あなたの願いが、夜になります",
          message: `「${wish.title}」から「${event.title}」が誕生しました。予約して参加しましょう。`,
          isRead: false,
        });
      }

      res.status(201).json(event);
    } catch (error) {
      console.error("Error creating event from wish:", error);
      res.status(500).json({ error: "Failed to create event from wish" });
    }
  });

  app.get("/api/venue/profile", isAuthenticated, requireRole("venue", "admin"), async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "Unauthorized" });
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ error: "User not found" });
      res.json({
        venueName: user.venueName || "",
        venueDescription: user.venueDescription || "",
        venueAddress: user.venueAddress || "",
        venueArea: user.venueArea || "",
        venueImageUrl: user.venueImageUrl || "",
      });
    } catch (error) {
      console.error("Error fetching venue profile:", error);
      res.status(500).json({ error: "Failed to fetch venue profile" });
    }
  });

  app.patch("/api/venue/profile", isAuthenticated, requireRole("venue", "admin"), async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "Unauthorized" });
      const { venueName, venueDescription, venueAddress, venueArea, venueImageUrl } = req.body;
      const updated = await storage.updateVenueProfile(userId, {
        venueName: venueName || undefined,
        venueDescription: venueDescription || undefined,
        venueAddress: venueAddress || undefined,
        venueArea: venueArea || undefined,
        venueImageUrl: venueImageUrl || undefined,
      });
      res.json(updated);
    } catch (error) {
      console.error("Error updating venue profile:", error);
      res.status(500).json({ error: "Failed to update venue profile" });
    }
  });

  app.get("/api/venues", async (req, res) => {
    try {
      const venueOwners = await storage.getVenueOwners();
      const venues = venueOwners
        .filter((v: any) => v.venueName)
        .map((v: any) => ({
          id: v.id,
          venueName: v.venueName,
          venueDescription: v.venueDescription,
          venueAddress: v.venueAddress,
          venueArea: v.venueArea,
          venueImageUrl: v.venueImageUrl,
        }));
      res.json(venues);
    } catch (error) {
      console.error("Error fetching venues:", error);
      res.status(500).json({ error: "Failed to fetch venues" });
    }
  });

  app.get("/api/venues/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user || user.role !== "venue" || !user.venueName) {
        return res.status(404).json({ error: "Venue not found" });
      }
      res.json({
        id: user.id,
        venueName: user.venueName,
        venueDescription: user.venueDescription,
        venueAddress: user.venueAddress,
        venueArea: user.venueArea,
        venueImageUrl: user.venueImageUrl,
      });
    } catch (error) {
      console.error("Error fetching venue:", error);
      res.status(500).json({ error: "Failed to fetch venue" });
    }
  });

  app.get("/api/admin/users", isAuthenticated, requireRole("admin"), async (req, res) => {
    try {
      const allUsers = await storage.getAllUsers();
      res.json(allUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.patch("/api/admin/users/:id/role", isAuthenticated, requireRole("admin"), async (req, res) => {
    try {
      const { role } = req.body;
      if (!["user", "venue", "admin"].includes(role)) {
        return res.status(400).json({ error: "Invalid role" });
      }
      await storage.updateUserRole(req.params.id, role);
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating user role:", error);
      res.status(500).json({ error: "Failed to update role" });
    }
  });

  app.post("/api/venue-applications", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "Unauthorized" });

      const user = await storage.getUser(userId);
      if (user?.role !== "user") {
        return res.status(400).json({ error: "既に店舗オーナーまたは管理者です" });
      }

      const existing = await storage.getVenueApplicationByUser(userId);
      if (existing && existing.status === "pending") {
        return res.status(400).json({ error: "既に申請中です" });
      }

      const parsed = insertVenueApplicationSchema.safeParse({ ...req.body, userId });
      if (!parsed.success) {
        return res.status(400).json({ error: "入力内容に不備があります", details: parsed.error.flatten() });
      }

      const application = await storage.createVenueApplication(parsed.data);
      res.status(201).json(application);
    } catch (error) {
      console.error("Error creating venue application:", error);
      res.status(500).json({ error: "申請の送信に失敗しました" });
    }
  });

  app.get("/api/venue-applications/mine", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "Unauthorized" });
      const application = await storage.getVenueApplicationByUser(userId);
      res.json(application || null);
    } catch (error) {
      console.error("Error fetching venue application:", error);
      res.status(500).json({ error: "申請状況の取得に失敗しました" });
    }
  });

  app.get("/api/admin/venue-applications", isAuthenticated, requireRole("admin"), async (req, res) => {
    try {
      const applications = await storage.getVenueApplications();
      res.json(applications);
    } catch (error) {
      console.error("Error fetching venue applications:", error);
      res.status(500).json({ error: "申請一覧の取得に失敗しました" });
    }
  });

  const venueApplicationStatusSchema = z.object({
    status: z.enum(["approved", "rejected"]),
    adminNote: z.string().max(500).optional(),
  });

  app.patch("/api/admin/venue-applications/:id/status", isAuthenticated, requireRole("admin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });

      const parsed = venueApplicationStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "入力内容に不備があります", details: parsed.error.flatten() });
      }
      const { status, adminNote } = parsed.data;

      const application = await storage.updateVenueApplicationStatus(id, status, adminNote);
      if (!application) return res.status(404).json({ error: "申請が見つかりません" });

      if (status === "approved") {
        await storage.updateUserRole(application.userId, "venue");
        await storage.updateVenueProfile(application.userId, {
          venueName: application.businessName,
          venueDescription: application.description || undefined,
          venueAddress: application.address || undefined,
          venueArea: application.area || undefined,
        });

        await storage.createNotification({
          userId: application.userId,
          title: "店舗オーナー申請が承認されました",
          message: `「${application.businessName}」の店舗オーナー申請が承認されました。店舗ダッシュボードから情報を管理できます。`,
          isRead: false,
        });
      } else {
        await storage.createNotification({
          userId: application.userId,
          title: "店舗オーナー申請について",
          message: `申請は現在見送りとなりました。${adminNote ? `理由: ${adminNote}` : "詳細はお問い合わせください。"}`,
          isRead: false,
        });
      }

      res.json(application);
    } catch (error) {
      console.error("Error updating venue application:", error);
      res.status(500).json({ error: "申請の更新に失敗しました" });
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
            content: `あなたはTHRESHOLDというカルチャーイベントプラットフォームのAIアシスタントです。
ユーザーの気分に合わせて、イベントを2-3文で提案してください。
親しみやすいですます調で、なぜその気分に合うかを簡潔に説明してください。`,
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

      const message = completion.choices[0]?.message?.content || "あなたに合ったイベントを探しています...";

      res.json({
        message,
        events: eventsToSuggest,
      });
    } catch (error) {
      console.error("Error AI suggest:", error);
      const fallbackEvents = await storage.getEventsByMood(req.body.mood || "immersion");
      res.json({
        message: "おすすめのイベントをピックアップしました。気になるものがあれば、ぜひチェックしてみてください。",
        events: fallbackEvents.slice(0, 3),
      });
    }
  });

  return httpServer;
}
