# Moment

## Mobile v2 rebuild (read first)
The mobile app is being rebuilt to the v2 design. Always follow `docs/MOMENT_MOBILE_PLAN.md` and work one screen at a time.
- One screen (or component) per prompt; run Expo after each so Nabeel can check it on his phone; commit after each approved screen
- Product decisions in the plan (section 2) are fixed: ask before changing them. Open decisions (section 8) are Nabeel's to make, never guess
- Where this file and the plan disagree about the mobile app, the plan wins. The git, staging and business-portal rules below still apply

Moment is a booking app for local businesses. Two kinds of sellers: **shops** (registered businesses such as spas, salons, services) and **solo pros** (independent people without a registered business: tutors, makeup artists, trainers, guides). Tour companies and solo guides also run hosted **Group Trips**. The old "experiences / hosts" model is gone: hosts are now solo pros. The app's final name is undecided (it keeps "Moment").

## Surfaces
1. **Consumer mobile app** (iOS + Android): the main product for consumers. Being rebuilt to v2 (see `docs/MOMENT_MOBILE_PLAN.md`).
2. **Consumer web**: lighter web login for consumers (secondary).
3. **Business portal** (web): businesses manage their listings, services, staff, availability, bookings, memberships and reviews.
4. **Super admin** (web): the Moment team controls all businesses, consumers, listings and platform settings.
5. **POS integration** (later): businesses will link a POS (built separately for Convexa) to manage things from mobile. Design the data model and API so the POS can become another client without a rebuild.

## Launch market
Pakistan first: Islamabad, Lahore, Karachi. Default currency PKR (stored in minor units), timezone Asia/Karachi, phone numbers +92.

## Stack
- Monorepo with pnpm workspaces
- `apps/mobile`: Expo (React Native), TypeScript, Expo Router
- `apps/web`: Next.js (App Router), TypeScript. Hosts consumer web, business portal and super admin, separated by role and route groups
- `packages/shared`: shared types, validation schemas, API client, design tokens
- `supabase/`: Postgres schema, migrations, Row Level Security policies, edge functions, seed data
- Auth: Supabase Auth. For now email + password only. Phone OTP comes later: the code screens are built but stay behind a feature flag until an SMS provider is chosen. Guests can browse without an account; login is a skippable bottom sheet shown when they try to book, save or join
- Payments: provider-agnostic and mocked in the UI (launch market is Pakistan, where Stripe is unavailable). Store provider name plus provider transaction/account refs; payout model (direct vs Moment collects) is undecided. Do not integrate a real provider. See `docs/DATABASE.md`
- Maps: none for now. The Explore map is removed from the mobile app; a map may come later
- Realtime chat: Supabase Realtime

## Roles and access
- `consumer`, business `owner` / `manager` / `staff` (per business, in `business_members`), `super_admin`
- Managers edit listings, prices and schedules, but not payouts, business settings or team membership
- Every table holding business data is scoped by `business_id` and protected with RLS. A business only ever sees its own data. Super admin access goes through explicit policies, never by disabling RLS.

## Design system (from Figma)
Mobile Figma file: https://www.figma.com/design/YO49DEbUlD2NhVAKYFQ5vi/Moment-Costumer-App. Build only from the **App Design 2** page (node `1952:2707`); ignore the section "Loose parts (review)". The old "App Design" page is out of date
- v2 palette and patterns: see plan section 3.1 (grey `bg` #F1F3F4, white cards, `dark` #131617, `lime` #CFFF58, `orange` #FE8A29 and their tints)
- Font: Manrope only (Regular, Medium, SemiBold, Bold). Use the Figma text styles Mobile H1 to H4 and Body 16 / 15 / 14 / 12; read exact sizes from Figma
- Icons: Huge Icons (stroke / solid / duotone)
- Mobile frames are 428 x 926, but build for any phone width: never hardcode 428
- Define tokens once in `packages/shared` and use them in both apps. No hardcoded colors or font sizes.
- No em dashes in UI copy

## Consumer app features (v2)
Full screen inventory with node IDs is in plan section 3.3. In short: onboarding, email login and sign up (OTP behind a flag), Face ID, permission sheets, guest mode with Login to book sheet. Bottom nav: **Home, Bookings, Groups, Menu** (no Explore, no Inbox tab). Home lists shops, solo pros and group trips (Popular near you, Top pros, Group Trips, Just for you). Search and filters, Business details (tabs), Solo pro profile, Membership, Reviews, Booking flow with sheets (day, time, guests, notes, payment, coupon), Bookings, Cart, Chat with provider, Bucket List, Groups (My Groups and Group Trips; inside a group: For you, Suggestions, Plans, Chat, Members), Group Trips (tour detail, book seats), Adventure Quiz v2 (about 40 questions, 4 spectrums, 16 types, profile badge), Recommend a place, Menu (profile, wallet, payment methods, offers, invite, support, legal).
Offer and reward amounts are placeholders read from config, never hardcoded.

## Conventions
- TypeScript strict mode everywhere
- Database changes only through migrations in `supabase/migrations`
- Never commit secrets. Use `.env.local` files and keep `.env.example` up to date
- Small, focused commits with clear messages
- Keep `docs/ROADMAP.md` updated: mark features done and note what's next, so any session can pick up where the last stopped
- Never push to `main` (live). Work on feature branches, merge them into `staging` and push `staging`
- Current phase: the mobile v2 rebuild in `apps/mobile` (see the plan's build order, section 6). The business portal in `apps/web` is built; do not touch it or admin during mobile work unless asked. Consumer web (`/`) and super admin (`/admin`) come later
- Mobile v2 is mostly a restyle and restructure of the existing app: reuse working data hooks, Supabase queries and navigation. Leave a note where removed code (Explore, Experiences, Inbox) is left behind
- Mobile Figma: match it exactly (test on the iPhone 18 Pro Max simulator and the Android phone). Fetch "App Design 2" frame by frame using the node IDs in the plan, never the whole page. Small queries that list only names and IDs are fine; then `get_design_context` frame by frame. If the Figma MCP is not connected, ask Nabeel for screenshots
- Business portal Figma: https://www.figma.com/design/hvSITt4VVdCeFArVVFUgl1/Moment-Business-App. The "Business Web App Design" page (node 2:30) is huge: never fetch it whole, go frame by frame. Web-specific tokens live in `packages/shared` too: no hardcoded colours or sizes in `apps/web`

## UI-first rule (current phase)
- Build the UI (now the mobile v2 app, one screen at a time) before further backend work. Database additions only as new migrations after reading the current schema; never edit old migrations
- Every screen matches its Figma frame exactly, with working navigation, loading / empty / error states, and realistic Pakistan data (PKR, km, +92)
- Use existing `api.*` calls where they work. Where the backend does not exist yet (payments, chat realtime, maps provider, groups logic, wallet, notifications feed, ...), use typed mock data in one place per feature (`features/<name>/mock.ts`) behind the same function signatures the real API will have, so swapping is a one-line change. List each mock in `docs/ROADMAP.md` under "To wire after UI"
- No new payment, SMS, social or maps providers now
- Keep the dev auth bypass working

## Dev workflow
- Mobile: `pnpm --filter mobile start`, then scan the QR code with Expo Go (Android phone) or use the iOS Simulator
- Web: `pnpm --filter web dev` (portal at http://localhost:3000/business; test at 1440px and ~390px)
- Supabase: local development with the Supabase CLI