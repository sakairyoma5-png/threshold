# THRESHOLD - 需要成立型カルチャープラットフォーム

## Overview
Japanese-language demand-driven cultural experience platform where events are created only when threshold attendance is met. Users browse events, receive AI-powered mood-based suggestions, book tickets, track threshold progress in real-time, and receive notifications when events become viable.

## Current State
- Full-stack implementation with React frontend + Express backend
- PostgreSQL database with Drizzle ORM
- OpenAI integration for AI mood-based event suggestions
- Replit Auth for user authentication
- Dark theme with gold accents, Playfair Display typography

## Project Architecture

### Frontend (client/src/)
- **Pages**: landing, events, event-detail, discover (AI), mypage, admin, notifications
- **Components**: navbar, event-card, mood-selector, threshold-progress
- **Routing**: wouter with top-level navbar for authenticated users
- **State**: TanStack Query for server state, react-hook-form for forms
- **Styling**: Tailwind CSS with dark/light mode, custom gold accent theme

### Backend (server/)
- **routes.ts**: All API endpoints with Zod validation
- **storage.ts**: Database CRUD operations via Drizzle ORM
- **Auth**: Replit Auth integration (server/replit_integrations/auth/)

### Shared (shared/)
- **models/threshold.ts**: Events, bookings, favorites, notifications, food vendors
- **models/auth.ts**: Users and sessions (Replit Auth)

### Key Design Decisions
- Dark theme default with gold primary color (hsl 40 50% 55%)
- Playfair Display for headings, Inter for body text
- Japanese-first UI language
- Mood system: immersion, serendipity, liberation, contemplation, solitude
- AI suggestions via OpenAI gpt-5.2 with poetic Japanese prompts
- Threshold concept: events only happen when min attendees reached

## User Preferences
- User requested "完璧な状態" (perfect state) - comprehensive implementation
- Luxury dark aesthetic
- Japanese language throughout
- No Stripe/payment integration yet (deferred)

## Recent Changes
- 2026-02-13: Initial full implementation
  - Database schema with events, bookings, favorites, notifications
  - All frontend pages with Framer Motion animations
  - Backend API with Zod validation
  - AI suggestion endpoint with OpenAI
  - Seed data with 6 curated Japanese cultural events
  - Admin dashboard with event creation form (useForm + zodResolver)
  - SEO meta tags and per-page document titles
