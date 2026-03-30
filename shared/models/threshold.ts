import { sql, relations } from "drizzle-orm";
import { pgTable, serial, text, varchar, integer, boolean, timestamp, real, pgEnum, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { users } from "./auth";

export const eventStatusEnum = pgEnum("event_status", ["draft", "open", "threshold_met", "confirmed", "completed", "cancelled"]);
export const moodEnum = pgEnum("mood", ["immersion", "serendipity", "liberation", "contemplation", "solitude"]);
export const ticketTierEnum = pgEnum("ticket_tier", ["standard", "premium", "vip"]);
export const bookingStatusEnum = pgEnum("booking_status", ["pending", "confirmed", "cancelled", "refunded"]);
export const wishStatusEnum = pgEnum("wish_status", ["pending", "approved", "rejected", "realized"]);
export const wishCategoryEnum = pgEnum("wish_category", ["film", "music", "art", "food", "reading", "experience"]);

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
  stripePaymentIntentId: varchar("stripe_payment_intent_id"),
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
}).extend({
  date: z.coerce.date(),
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

export const wishes = pgTable("wishes", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  category: wishCategoryEnum("category").notNull(),
  mood: moodEnum("mood"),
  themeName: text("theme_name"),
  userId: varchar("user_id").notNull().references(() => users.id),
  status: wishStatusEnum("status").notNull().default("pending"),
  voteCount: integer("vote_count").notNull().default(1),
  realizedEventId: integer("realized_event_id").references(() => events.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const wishVotes = pgTable("wish_votes", {
  id: serial("id").primaryKey(),
  wishId: integer("wish_id").notNull().references(() => wishes.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (table) => [
  uniqueIndex("wish_votes_user_wish_idx").on(table.userId, table.wishId),
]);

export const wishesRelations = relations(wishes, ({ one, many }) => ({
  user: one(users, { fields: [wishes.userId], references: [users.id] }),
  realizedEvent: one(events, { fields: [wishes.realizedEventId], references: [events.id] }),
  votes: many(wishVotes),
}));

export const wishVotesRelations = relations(wishVotes, ({ one }) => ({
  wish: one(wishes, { fields: [wishVotes.wishId], references: [wishes.id] }),
  user: one(users, { fields: [wishVotes.userId], references: [users.id] }),
}));

export const insertWishSchema = createInsertSchema(wishes).omit({
  id: true,
  voteCount: true,
  realizedEventId: true,
  createdAt: true,
});

export const insertWishVoteSchema = createInsertSchema(wishVotes).omit({
  id: true,
  createdAt: true,
});

export type Event = typeof events.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type EventStatus = "draft" | "open" | "threshold_met" | "confirmed" | "completed" | "cancelled";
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
export type Wish = typeof wishes.$inferSelect;
export type InsertWish = z.infer<typeof insertWishSchema>;
export type WishVote = typeof wishVotes.$inferSelect;
export type InsertWishVote = z.infer<typeof insertWishVoteSchema>;

export const venueApplications = pgTable("venue_applications", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  businessName: text("business_name").notNull(),
  description: text("description"),
  address: text("address"),
  area: text("area"),
  status: varchar("status").notNull().default("pending"),
  adminNote: text("admin_note"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const venueApplicationsRelations = relations(venueApplications, ({ one }) => ({
  user: one(users, { fields: [venueApplications.userId], references: [users.id] }),
}));

export const insertVenueApplicationSchema = createInsertSchema(venueApplications).omit({
  id: true,
  status: true,
  adminNote: true,
  createdAt: true,
  updatedAt: true,
});

export type VenueApplication = typeof venueApplications.$inferSelect;
export type InsertVenueApplication = z.infer<typeof insertVenueApplicationSchema>;
