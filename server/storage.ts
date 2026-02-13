import {
  events, bookings, favorites, notifications, foodVendors, eventFoodMappings,
  type Event, type InsertEvent,
  type Booking, type InsertBooking,
  type Favorite, type InsertFavorite,
  type Notification, type InsertNotification,
  type FoodVendor, type InsertFoodVendor,
  type EventFoodMapping, type InsertEventFoodMapping,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql } from "drizzle-orm";

export interface IStorage {
  getEvents(): Promise<Event[]>;
  getEvent(id: number): Promise<Event | undefined>;
  getEventsByMood(mood: string): Promise<Event[]>;
  createEvent(event: InsertEvent): Promise<Event>;
  updateEvent(id: number, data: Partial<InsertEvent>): Promise<Event | undefined>;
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
}

export const storage = new DatabaseStorage();
