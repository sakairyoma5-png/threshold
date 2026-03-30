import {
  events, bookings, favorites, notifications, foodVendors, eventFoodMappings,
  wishes, wishVotes, venueApplications,
  type Event, type InsertEvent, type EventStatus,
  type Booking, type InsertBooking,
  type Favorite, type InsertFavorite,
  type Notification, type InsertNotification,
  type FoodVendor, type InsertFoodVendor,
  type EventFoodMapping, type InsertEventFoodMapping,
  type Wish, type InsertWish,
  type WishVote, type InsertWishVote,
  type VenueApplication, type InsertVenueApplication,
} from "@shared/schema";
import { users } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, ne, sql } from "drizzle-orm";

export interface IStorage {
  getEvents(): Promise<Event[]>;
  getEvent(id: number): Promise<Event | undefined>;
  getEventsByMood(mood: string): Promise<Event[]>;
  createEvent(event: InsertEvent): Promise<Event>;
  updateEvent(id: number, data: Partial<InsertEvent>): Promise<Event | undefined>;
  updateEventStatus(id: number, status: EventStatus): Promise<Event | undefined>;
  updateEventAttendees(id: number, delta: number): Promise<Event | undefined>;

  getBookings(userId: string): Promise<(Booking & { event?: Event })[]>;
  getAllBookings(): Promise<Booking[]>;
  getBooking(id: number): Promise<Booking | undefined>;
  createBooking(booking: InsertBooking): Promise<Booking>;
  updateBookingStatus(id: number, status: string): Promise<Booking | undefined>;

  getFavorites(userId: string): Promise<Favorite[]>;
  createFavorite(fav: InsertFavorite): Promise<Favorite>;
  deleteFavorite(userId: string, eventId: number): Promise<void>;

  getNotifications(userId: string): Promise<Notification[]>;
  createNotification(notif: InsertNotification): Promise<Notification>;
  markNotificationRead(id: number): Promise<void>;

  getFoodVendors(): Promise<FoodVendor[]>;
  createFoodVendor(vendor: InsertFoodVendor): Promise<FoodVendor>;

  getEventFoodMappings(eventId: number): Promise<EventFoodMapping[]>;
  createEventFoodMapping(mapping: InsertEventFoodMapping): Promise<EventFoodMapping>;

  getWishes(status?: string): Promise<Wish[]>;
  getWish(id: number): Promise<Wish | undefined>;
  getApprovedWishes(): Promise<Wish[]>;
  createWish(wish: InsertWish): Promise<Wish>;
  updateWishStatus(id: number, status: string): Promise<Wish | undefined>;
  realizeWish(wishId: number, eventId: number): Promise<Wish | undefined>;

  getWishVotes(wishId: number): Promise<WishVote[]>;
  getUserWishVotes(userId: string): Promise<WishVote[]>;
  createWishVote(vote: InsertWishVote): Promise<WishVote>;
  deleteWishVote(userId: string, wishId: number): Promise<void>;
  hasUserVoted(userId: string, wishId: number): Promise<boolean>;

  getUserByRole(role: string): Promise<any[]>;
  getAllUsers(): Promise<any[]>;
  getUser(id: string): Promise<any | undefined>;
  updateUserRole(userId: string, role: string): Promise<void>;
  updateVenueProfile(userId: string, data: { venueName?: string; venueDescription?: string; venueAddress?: string; venueArea?: string; venueImageUrl?: string }): Promise<any>;
  getVenueOwners(): Promise<any[]>;
  updateUserStripeCustomerId(userId: string, stripeCustomerId: string): Promise<void>;
  getPendingBookingsByEvent(eventId: number): Promise<Booking[]>;
  getAllActiveBookingsByEvent(eventId: number): Promise<Booking[]>;
  getExistingBooking(userId: string, eventId: number): Promise<Booking | undefined>;
  updateBookingPaymentIntent(bookingId: number, stripePaymentIntentId: string): Promise<void>;

  createVenueApplication(app: InsertVenueApplication): Promise<VenueApplication>;
  getVenueApplications(): Promise<VenueApplication[]>;
  getVenueApplicationByUser(userId: string): Promise<VenueApplication | undefined>;
  updateVenueApplicationStatus(id: number, status: string, adminNote?: string): Promise<VenueApplication | undefined>;
}

export class DatabaseStorage implements IStorage {
  async getEvents(): Promise<Event[]> {
    return db.select().from(events).orderBy(desc(events.date));
  }

  async getEvent(id: number): Promise<Event | undefined> {
    const [event] = await db.select().from(events).where(eq(events.id, id));
    return event || undefined;
  }

  async getEventsByMood(mood: string): Promise<Event[]> {
    return db.select().from(events).where(eq(events.mood, mood as any)).orderBy(desc(events.date));
  }

  async createEvent(event: InsertEvent): Promise<Event> {
    const [created] = await db.insert(events).values(event).returning();
    return created;
  }

  async updateEvent(id: number, data: Partial<InsertEvent>): Promise<Event | undefined> {
    const [updated] = await db.update(events).set(data).where(eq(events.id, id)).returning();
    return updated || undefined;
  }

  async updateEventStatus(id: number, status: EventStatus): Promise<Event | undefined> {
    const [updated] = await db.update(events)
      .set({ status: status as Event["status"] })
      .where(eq(events.id, id))
      .returning();
    return updated || undefined;
  }

  async updateEventAttendees(id: number, delta: number): Promise<Event | undefined> {
    const [updated] = await db.update(events)
      .set({ currentAttendees: sql`${events.currentAttendees} + ${delta}` })
      .where(eq(events.id, id))
      .returning();

    if (updated && updated.currentAttendees >= updated.minAttendees && updated.status === "open") {
      const [thresholdMet] = await db.update(events)
        .set({ status: "threshold_met" })
        .where(eq(events.id, id))
        .returning();
      return thresholdMet;
    }
    return updated || undefined;
  }

  async getBookings(userId: string): Promise<(Booking & { event?: Event })[]> {
    const result = await db.select().from(bookings).where(eq(bookings.userId, userId)).orderBy(desc(bookings.createdAt));
    const withEvents = await Promise.all(
      result.map(async (b) => {
        const event = await this.getEvent(b.eventId);
        return { ...b, event };
      })
    );
    return withEvents;
  }

  async getAllBookings(): Promise<Booking[]> {
    return db.select().from(bookings).orderBy(desc(bookings.createdAt));
  }

  async getBooking(id: number): Promise<Booking | undefined> {
    const [booking] = await db.select().from(bookings).where(eq(bookings.id, id));
    return booking || undefined;
  }

  async createBooking(booking: InsertBooking): Promise<Booking> {
    const [created] = await db.insert(bookings).values(booking).returning();
    return created;
  }

  async updateBookingStatus(id: number, status: string): Promise<Booking | undefined> {
    const [updated] = await db.update(bookings).set({ status: status as any }).where(eq(bookings.id, id)).returning();
    return updated || undefined;
  }

  async getFavorites(userId: string): Promise<Favorite[]> {
    return db.select().from(favorites).where(eq(favorites.userId, userId));
  }

  async createFavorite(fav: InsertFavorite): Promise<Favorite> {
    const [created] = await db.insert(favorites).values(fav).returning();
    return created;
  }

  async deleteFavorite(userId: string, eventId: number): Promise<void> {
    await db.delete(favorites).where(
      and(eq(favorites.userId, userId), eq(favorites.eventId, eventId))
    );
  }

  async getNotifications(userId: string): Promise<Notification[]> {
    return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt));
  }

  async createNotification(notif: InsertNotification): Promise<Notification> {
    const [created] = await db.insert(notifications).values(notif).returning();
    return created;
  }

  async markNotificationRead(id: number): Promise<void> {
    await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id));
  }

  async getFoodVendors(): Promise<FoodVendor[]> {
    return db.select().from(foodVendors);
  }

  async createFoodVendor(vendor: InsertFoodVendor): Promise<FoodVendor> {
    const [created] = await db.insert(foodVendors).values(vendor).returning();
    return created;
  }

  async getEventFoodMappings(eventId: number): Promise<EventFoodMapping[]> {
    return db.select().from(eventFoodMappings).where(eq(eventFoodMappings.eventId, eventId));
  }

  async createEventFoodMapping(mapping: InsertEventFoodMapping): Promise<EventFoodMapping> {
    const [created] = await db.insert(eventFoodMappings).values(mapping).returning();
    return created;
  }

  async getWishes(status?: string): Promise<Wish[]> {
    if (status) {
      return db.select().from(wishes).where(eq(wishes.status, status as any)).orderBy(desc(wishes.voteCount));
    }
    return db.select().from(wishes).orderBy(desc(wishes.voteCount));
  }

  async getWish(id: number): Promise<Wish | undefined> {
    const [wish] = await db.select().from(wishes).where(eq(wishes.id, id));
    return wish || undefined;
  }

  async getApprovedWishes(): Promise<Wish[]> {
    return db.select().from(wishes).where(eq(wishes.status, "approved")).orderBy(desc(wishes.voteCount));
  }

  async createWish(wish: InsertWish): Promise<Wish> {
    const [created] = await db.insert(wishes).values(wish).returning();
    return created;
  }

  async updateWishStatus(id: number, status: string): Promise<Wish | undefined> {
    const [updated] = await db.update(wishes).set({ status: status as any }).where(eq(wishes.id, id)).returning();
    return updated || undefined;
  }

  async realizeWish(wishId: number, eventId: number): Promise<Wish | undefined> {
    const [updated] = await db.update(wishes)
      .set({ status: "realized" as any, realizedEventId: eventId })
      .where(eq(wishes.id, wishId))
      .returning();
    return updated || undefined;
  }

  async getWishVotes(wishId: number): Promise<WishVote[]> {
    return db.select().from(wishVotes).where(eq(wishVotes.wishId, wishId));
  }

  async getUserWishVotes(userId: string): Promise<WishVote[]> {
    return db.select().from(wishVotes).where(eq(wishVotes.userId, userId));
  }

  async createWishVote(vote: InsertWishVote): Promise<WishVote> {
    const [created] = await db.insert(wishVotes).values(vote).returning();
    await db.update(wishes)
      .set({ voteCount: sql`${wishes.voteCount} + 1` })
      .where(eq(wishes.id, vote.wishId));
    return created;
  }

  async deleteWishVote(userId: string, wishId: number): Promise<void> {
    await db.delete(wishVotes).where(
      and(eq(wishVotes.userId, userId), eq(wishVotes.wishId, wishId))
    );
    await db.update(wishes)
      .set({ voteCount: sql`GREATEST(${wishes.voteCount} - 1, 0)` })
      .where(eq(wishes.id, wishId));
  }

  async hasUserVoted(userId: string, wishId: number): Promise<boolean> {
    const [vote] = await db.select().from(wishVotes).where(
      and(eq(wishVotes.userId, userId), eq(wishVotes.wishId, wishId))
    );
    return !!vote;
  }

  async getUserByRole(role: string): Promise<any[]> {
    return db.select().from(users).where(eq(users.role, role));
  }

  async getAllUsers(): Promise<any[]> {
    return db.select().from(users).orderBy(desc(users.createdAt));
  }

  async getUser(id: string): Promise<any | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async updateUserRole(userId: string, role: string): Promise<void> {
    await db.update(users).set({ role }).where(eq(users.id, userId));
  }

  async updateVenueProfile(userId: string, data: { venueName?: string; venueDescription?: string; venueAddress?: string; venueArea?: string; venueImageUrl?: string }): Promise<any> {
    const [updated] = await db.update(users).set(data).where(eq(users.id, userId)).returning();
    return updated;
  }

  async getVenueOwners(): Promise<any[]> {
    return db.select().from(users).where(eq(users.role, "venue"));
  }

  async updateUserStripeCustomerId(userId: string, stripeCustomerId: string): Promise<void> {
    await db.update(users).set({ stripeCustomerId: stripeCustomerId }).where(eq(users.id, userId));
  }

  async getPendingBookingsByEvent(eventId: number): Promise<Booking[]> {
    return db.select().from(bookings).where(
      and(eq(bookings.eventId, eventId), eq(bookings.status, "pending" as Booking["status"]))
    );
  }

  async getAllActiveBookingsByEvent(eventId: number): Promise<Booking[]> {
    return db.select().from(bookings).where(
      and(
        eq(bookings.eventId, eventId),
        ne(bookings.status, "cancelled"),
        ne(bookings.status, "refunded"),
      )
    );
  }

  async getExistingBooking(userId: string, eventId: number): Promise<Booking | undefined> {
    // Return the first active (non-cancelled, non-refunded) booking for this user/event
    const [booking] = await db.select().from(bookings).where(
      and(
        eq(bookings.userId, userId),
        eq(bookings.eventId, eventId),
        ne(bookings.status, "cancelled"),
        ne(bookings.status, "refunded"),
      )
    );
    return booking || undefined;
  }

  async updateBookingPaymentIntent(bookingId: number, stripePaymentIntentId: string): Promise<void> {
    await db.update(bookings).set({ stripePaymentIntentId } as any).where(eq(bookings.id, bookingId));
  }

  async createVenueApplication(app: InsertVenueApplication): Promise<VenueApplication> {
    const [created] = await db.insert(venueApplications).values(app).returning();
    return created;
  }

  async getVenueApplications(): Promise<VenueApplication[]> {
    return db.select().from(venueApplications).orderBy(desc(venueApplications.createdAt));
  }

  async getVenueApplicationByUser(userId: string): Promise<VenueApplication | undefined> {
    const [app] = await db.select().from(venueApplications).where(eq(venueApplications.userId, userId)).orderBy(desc(venueApplications.createdAt));
    return app || undefined;
  }

  async updateVenueApplicationStatus(id: number, status: string, adminNote?: string): Promise<VenueApplication | undefined> {
    const updateData: any = { status, updatedAt: new Date() };
    if (adminNote !== undefined) updateData.adminNote = adminNote;
    const [updated] = await db.update(venueApplications).set(updateData).where(eq(venueApplications.id, id)).returning();
    return updated || undefined;
  }
}

export const storage = new DatabaseStorage();
