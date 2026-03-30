# THRESHOLD - 需要成立型カルチャープラットフォーム

## Overview
Japanese-language demand-driven cultural experience platform where events are created only when threshold attendance is met. Users browse events, receive AI-powered mood-based suggestions, book tickets, track threshold progress in real-time, and receive notifications when events become viable. Includes a bidirectional WISH system where users can vote on desired experiences, admins curate them, and venue owners create events from approved high-demand wishes.

## Current State
- Full-stack implementation with React frontend + Express backend
- PostgreSQL database with Drizzle ORM
- OpenAI integration for AI mood-based event suggestions + chat-based recommendations
- Replit Auth for user authentication
- Dark theme with gold accents, Playfair Display typography
- WISH system: user voting, admin curation, venue event creation from wishes
- AI Chat: conversational event recommendations via streaming SSE
- Stripe 仮予約＋成立後課金 (Option C): PaymentIntent with capture_method:'manual' via Replit Stripe integration

## Project Architecture

### Frontend (client/src/)
- **Pages**: landing, home (dashboard), events, event-detail, discover (AI), wishes, venue, mypage, admin, notifications
- **Components**: navbar, footer, mobile-bottom-nav, event-card, mood-selector, threshold-progress
- **Routing**: wouter with top-level navbar for authenticated users
- **State**: TanStack Query for server state, react-hook-form for forms
- **Styling**: Tailwind CSS with dark/light mode, custom gold accent theme

### Backend (server/)
- **routes.ts**: All API endpoints with Zod validation
- **storage.ts**: Database CRUD operations via Drizzle ORM
- **Auth**: Replit Auth integration (server/replit_integrations/auth/)
- **Chat**: AI chat integration (server/replit_integrations/chat/) - streaming SSE with event context
- **stripeClient.ts**: Stripe client via Replit connector API (getUncachableStripeClient, getStripePublishableKey, getStripeSync)
- **webhookHandlers.ts**: Stripe webhook processing via StripeSync

### Shared (shared/)
- **models/threshold.ts**: Events, bookings, favorites, notifications, food vendors, wishes, wish_votes, venue_applications
- **models/chat.ts**: Conversations and messages (AI chat)
- **models/auth.ts**: Users and sessions (Replit Auth) with role enum (user/venue/admin)

### Key Design Decisions
- Dark theme default with gold primary color (hsl 40 50% 55%)
- Playfair Display for headings, Inter for body text
- Japanese-first UI language
- Mood system: immersion, serendipity, liberation, contemplation, solitude
- AI suggestions via OpenAI gpt-5.2 with poetic Japanese prompts
- Threshold concept: events only happen when min attendees reached
- WISH system: demand-first, supply-second (需要が先、供給が後)
- WISH categories: film, music, art, food, reading, experience
- WISH statuses: pending → approved/rejected → realized
- Unique index on wish_votes (userId, wishId) for vote integrity

### Venue Application API Routes
- POST /api/venue-applications - Submit venue owner application (auth required, role=user only)
- GET /api/venue-applications/mine - Get own application status (auth required)
- GET /api/admin/venue-applications - All applications (admin only)
- PATCH /api/admin/venue-applications/:id/status - Approve/reject (admin only, auto-sets role to venue on approval)

### WISH API Routes
- GET /api/wishes - All wishes
- GET /api/wishes/approved - Approved wishes only
- GET /api/wishes/user/votes - Current user's voted wish IDs
- POST /api/wishes - Create new wish (auth required)
- POST /api/wishes/:id/vote - Vote for a wish (auth required)
- DELETE /api/wishes/:id/vote - Remove vote (auth required)
- PATCH /api/admin/wishes/:id/status - Admin approve/reject (auth required)
- POST /api/venue/wishes/:id/create-event - Venue creates event from wish (auth required)

## User Preferences
- User requested "完璧な状態" (perfect state) - comprehensive implementation
- Luxury dark aesthetic
- Japanese language throughout
- No Stripe/payment integration yet (deferred)

## Recent Changes
- 2026-02-26: Auto-seed on startup & venue owner application system
  - server/seed.ts: Idempotent seed (6 events, 8 wishes, admin role) runs on server startup
  - Fixes production data sync issue (deployed DB was empty, admin role was "user")
  - venue_applications table: id, userId, businessName, description, address, area, status, adminNote
  - Mypage: venue owner application form (role=user only), status display (pending/approved/rejected)
  - Admin: "店舗申請" tab with approve/reject, auto role change + venue profile copy on approval
  - Landing page: added "使い方" (4-step guide) and "店舗オーナーの方へ" (3-step venue signup guide) sections
- 2026-02-13: Role-based access control (RBAC)
  - requireRole() middleware on server protects admin/venue API endpoints
  - Admin page: frontend access check (non-admin sees denied screen), user management tab (list all users, change roles)
  - Venue page: frontend access check (non-venue/admin sees denied screen)
  - Navbar: admin/venue links conditionally shown based on user.role
  - GET /api/admin/users endpoint for admin user list
  - First admin set via direct DB update (userId: 47471549)
- 2026-02-13: Mobile bottom navigation (Instagram-style)
  - Fixed bottom nav bar with 5 icon+label items (ホーム, イベント, おすすめ, リクエスト, マイページ)
  - Visible only on mobile (md:hidden), replaces hamburger menu
  - Active state highlights current page
  - Desktop footer hidden on mobile, main content has bottom padding to avoid overlap
- 2026-02-13: AI Chat recommendation feature
  - Added chat-based event recommendations to discover page
  - Tab UI: "気分で選ぶ" (mood) / "チャットで相談" (chat)
  - Streaming SSE responses with event context injection
  - Prompt suggestions for easy conversation starters
  - EventCard display inline with AI responses
  - Conversations stored in DB (conversations + messages tables)
  - System prompt includes all available events for accurate recommendations
- 2026-02-13: Japanese text revision (natural language)
  - Replaced all AI-sounding/poetic Japanese with natural everyday language
  - Page titles: 夜を探す→イベント, AIが夜を提案→おすすめ, この夜を生みたい→リクエスト
  - Mood labels: 静かな没入→じっくり没入, 偶然に出会いたい→新しい発見, etc.
  - Status labels: 成立→開催決定, 成立候補→承認済み
  - All toast messages, button labels, empty states updated
  - Added global Footer component with categorized links (体験を探す/リクエスト/アカウント/THRESHOLDとは)
  - Page subtitles now explain how each feature works
  - MoodSelector heading: 今夜のあなたに近いものは？→今の気分は？
- 2026-02-13: WISH system implementation
  - Added wishes and wish_votes tables with unique vote constraint
  - User role system (user/venue/admin) on users table
  - WISH CRUD API with voting, admin curation, venue event creation
  - Wishes page with voting UI and wish creation dialog
  - Venue dashboard with demand ranking and event creation from wishes
  - Admin WISH curation tab (approve/reject wishes)
  - Navbar updated with "リクエスト" link and venue dashboard in user menu
  - Notification flow: wish approved/realized → voters notified
  - Seed data: 8 wishes (3 approved, 5 pending)
- 2026-03-30: Stripe 仮予約＋成立後課金（Option C）実装
  - Stripe Replit integration connected (sandbox) via connector API
  - stripeClient.ts: credential fetch from Replit connectors API, getUncachableStripeClient / getStripePublishableKey / getStripeSync
  - webhookHandlers.ts: StripeSync.processWebhook for event sync
  - server/index.ts: Stripe schema migration (stripe-replit-sync), managed webhook setup, syncBackfill on startup; webhook route registered BEFORE express.json()
  - DB schema: users.stripeCustomerId, bookings.stripePaymentIntentId
  - POST /api/stripe/publishable-key: returns publishable key to frontend
  - POST /api/bookings/payment-intent: creates PaymentIntent (capture_method:'manual', JPY) with Stripe Customer
  - POST /api/bookings: accepts stripePaymentIntentId + duplicate booking check
  - POST /api/events/:id/capture-payments: admin captures all bookings → notifies users
  - POST /api/events/:id/cancel-payments: admin cancels all bookings → notifies users
  - event-detail.tsx: Stripe Elements (CardElement) payment dialog, booking dedup/booked badge
  - admin.tsx: "決済確定" / "キャンセル" buttons for threshold_met events
  - client/src/lib/stripe.ts: dynamic publishable key fetch via /api/stripe/publishable-key
- 2026-02-13: Initial full implementation
  - Database schema with events, bookings, favorites, notifications
  - All frontend pages with Framer Motion animations
  - Backend API with Zod validation
  - AI suggestion endpoint with OpenAI
  - Seed data with 6 curated Japanese cultural events
  - Admin dashboard with event creation form (useForm + zodResolver)
  - SEO meta tags and per-page document titles
