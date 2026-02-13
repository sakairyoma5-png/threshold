import { sql, relations } from "drizzle-orm";
import { pgTable, serial, text, varchar, integer, boolean, timestamp, real, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { users } from "./auth";

export const eventStatusEnum = pgEnum("event_status", ["draft", "open", "threshold_met", "confirmed", "completed", "cancelled"]);
export const moodEnum = pgEnum("mood", ["immersion", "serendipity", "liberation", "contemplation", "solitude"]);
export const ticketTierEnum = pgEnum("ticket_tier", ["standard", "premium", "vip"]);
export const bookingStatusEnum = pgEnum("booking_status", ["pending", "confirmed", "cancelled", "refunded"]);

export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  description: text("description").notNull(),
  mood: moodEnum("mood").notNull(),
  category: text("category").notNull(),
  imageUrl: text("image_url"),
  venue: text("venue").notNull(),
  venueAddress: text("venue_address"),
  date: timestamp("date").notNull(),
  doorOpenTime: text("door_open_time"),
  startTime: text("start_time").notNull(),
  endTime: text("end_time"),
  minAttendees: integer("min_attendees").notNull().default(10),
  maxAttendees: integer("max_attendees").notNull().default(30),
  currentAttendees: integer("current_attendees").notNull().default(0),
  status: eventStatusEnum("status").notNull().default("open"),
  standardPrice: integer("standard_price").notNull(),
  premiumPrice: integer("premium_price"),
  vipPrice: integer("vip_price"),
  memberPrice: integer("member_price"),
  standardSeats: integer("standard_seats").notNull().default(20),
  premiumSeats: integer("premium_seats").default(0),
  vipSeats: integer("vip_seats").default(0),
  themeFood: text("theme_food"),
  themeDrink: text("theme_drink"),
  copyLine: text("copy_line"),
  isMembersOnly: boolean("is_members_only").default(false),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  eventId: integer("event_id").notNull().references(() => events.id),
  tier: ticketTierEnum("tier").notNull().default("standard"),
  status: bookingStatusEnum("status").notNull().default("pending"),
  quantity: integer("quantity").notNull().default(1),
  totalPrice: integer("total_price").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const favorites = pgTable("favorites", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  eventId: integer("event_id").notNull().references(() => events.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  eventId: integer("event_id").references(() => events.id),
  title: text("title").notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const foodVendors = pgTable("food_vendors", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  cuisine: text("cuisine"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const eventFoodMappings = pgTable("event_food_mappings", {
  id: serial("id").primaryKey(),
  eventId: integer("event_id").notNull().references(() => events.id),
  vendorId: integer("vendor_id").notNull().references(() => foodVendors.id),
  menuItem: text("menu_item"),
  menuDescription: text("menu_description"),
});

export const eventsRelations = relations(events, ({ many }) => ({
  bookings: many(bookings),
  favorites: many(favorites),
  foodMappings: many(eventFoodMappings),
  notifications: many(notifications),
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
  user: one(users, { fields: [bookings.userId], references: [users.id] }),
  event: one(events, { fields: [bookings.eventId], references: [events.id] }),
}));

export const favoritesRelations = relations(favorites, ({ one }) => ({
  user: one(users, { fields: [favorites.userId], references: [users.id] }),
  event: one(events, { fields: [favorites.eventId], references: [events.id] }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, { fields: [notifications.userId], references: [users.id] }),
  event: one(events, { fields: [notifications.eventId], references: [events.id] }),
}));

export const eventFoodMappingsRelations = relations(eventFoodMappings, ({ one }) => ({
  event: one(events, { fields: [eventFoodMappings.eventId], references: [events.id] }),
  vendor: one(foodVendors, { fields: [eventFoodMappings.vendorId], references: [foodVendors.id] }),
}));

export const foodVendorsRelations = relations(foodVendors, ({ many }) => ({
  eventMappings: many(eventFoodMappings),
}));

export const insertEventSchema = createInsertSchema(events).omit({
  id: true,
  currentAttendees: true,
  createdAt: true,
});

export const insertBookingSchema = createInsertSchema(bookings).omit({
  id: true,
  createdAt: true,
});

export const insertFavoriteSchema = createInsertSchema(favorites).omit({
  id: true,
  createdAt: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
});

export const insertFoodVendorSchema = createInsertSchema(foodVendors).omit({
  id: true,
  createdAt: true,
});

export const insertEventFoodMappingSchema = createInsertSchema(eventFoodMappings).omit({
  id: true,
});

export type Event = typeof events.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type Booking = typeof bookings.$inferSelect;
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type Favorite = typeof favorites.$inferSelect;
export type InsertFavorite = z.infer<typeof insertFavoriteSchema>;
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type FoodVendor = typeof foodVendors.$inferSelect;
export type InsertFoodVendor = z.infer<typeof insertFoodVendorSchema>;
export type EventFoodMapping = typeof eventFoodMappings.$inferSelect;
export type InsertEventFoodMapping = z.infer<typeof insertEventFoodMappingSchema>;
