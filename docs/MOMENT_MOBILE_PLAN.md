# Moment mobile app: v2 redesign build plan

This plan is for Claude Code. It explains what Moment is, what was decided during the design phase, where the designs are, and the order to build things in. Put it in the repo at `docs/MOMENT_MOBILE_PLAN.md` and point to it from `CLAUDE.md`.

---

## 1. What Moment is

Moment is a booking app. It is launching in Pakistan first and will go worldwide later.

Three parts:
- **Consumer mobile app** (Expo / React Native, iOS and Android). This plan covers this part.
- **Business web portal** for shops, solo pros and tour companies (Next.js). Not part of this plan.
- **Super admin** for the Moment team (Next.js). Not part of this plan.

Later: a link to the Convexa POS.

Stack: Expo / React Native, TypeScript, Supabase (hosted, Singapore region), Cloudflare (staging). Repo: `github.com/nbl-builds/moment`. All work happens on the **staging** branch.

## 2. Product decisions (do not change these without asking)

- **Who sells on Moment:** shops (registered businesses) and **solo pros** (independent people without a registered business, such as tutors, makeup artists, trainers and guides). The old "experiences / hosts" idea is gone. Hosts are now solo pros.
- **No Explore map.** The raised Explore button and the map screen are removed. A map may come later.
- **Bottom nav:** Home, Bookings, Groups, Menu.
- **Home** lists everything: shops, solo pros and group trips.
- **Guests can browse** without an account. Login and sign up appear as a bottom sheet that can be skipped. It opens when a guest tries to book, save or join.
- **Auth for now:** email and password. SMS and OTP come later. The code screens are designed, but they stay behind a flag until an SMS provider is chosen.
- **Groups tab** has two parts:
  - **My Groups:** groups people create (friends, family, events).
  - **Group Trips:** hosted trips run by a tour company or a solo guide.
- **Inside a group:** a dark bottom bar with For you, Suggestions, Plans, Chat and Members.
  - Groups have a type and interests. These drive the "For you" feed.
  - Members can suggest a listing and vote on it.
  - **Plans** include a shortlist with voting, a checklist with assigned tasks and reminders, split payment, and group booking where each person pays their own share.
- **Group privacy:** private by default. Public groups can require join approval, verified members only, women only, and hidden phone numbers.
- **Adventure Quiz:**
  - About 40 questions, around 6 minutes.
  - 4 spectrums: Pace (Thrill or Chill), Setting (Nature or City), Company (Small circle or Big crowd), Style (Planner or Spontaneous). Together they give 16 types.
  - Questions must be universal, not Pakistan-specific.
  - After the result, a "Does this feel like you?" step lets the user adjust it.
  - The result is a badge on the profile. Stats change over time.
  - The 16 type names are placeholders that are not approved yet.
- **Payments are mocked.** The Pakistan payment provider and payout model are not decided. Keep payment UI working with mock data, and do not integrate a real provider.
- **Placeholder offers:** "up to 60% off first booking", "Rs 1,000 invite reward" and "Rs 500 off when a recommended place joins". Show them in the UI, but read the values from config, not hardcoded.

## 3. Design source of truth (Figma)

- **File:** Moment Customer App, file key `YO49DEbUlD2NhVAKYFQ5vi`
- **Page:** `App Design 2` (node `1952:2707`). This is the only page to build from. The old `App Design` page is out of date.
- **Ignore:** the section `Loose parts (review)`.
- **Screens:** 428 x 926 (iPhone Plus size). Build for any phone width; do not hardcode 428.

If the Figma MCP is connected, read screens with `get_design_context` or `get_screenshot` using the node IDs below. If it is not connected, ask Nabeel for screenshots of each screen before building it.

### 3.1 Visual style ("v2 style")

Colours (from Figma paint styles):

| Token | Figma style | Hex | Use |
|---|---|---|---|
| `bg` | Secondary/S Tint 6 | #F1F3F4 | Page background |
| `card` | White | #FFFFFF | Cards, sheets |
| `dark` | Secondary/Secondary Color | #131617 | Hero cards, primary buttons, active segments |
| `lime` | Primary/Primary Color | #CFFF58 | Actions, active states, text on dark buttons |
| `limeSoft` | Primary/P Tint 5 | #F2FFD0 | Soft pills, tips |
| `muted` | Secondary/S Tint 2 | #5D6061 | Secondary text on light |
| `mutedOnDark` | Secondary/S Tint 5 | #CCCFD0 | Secondary text on dark |
| `darkRaised` | Secondary/S Tint 1 | #383B3C | Raised items on dark cards |
| `orange` | Third/Third Color | #FE8A29 | Warnings, unread dots, destructive |
| `orangeSoft` | Third/T Tint 4 | #FECEA9 | Pending status, error backgrounds |
| `orangeText` | Third/T Shade 2 | #B15F1C | Destructive text |

Type: Manrope (Regular, Medium, SemiBold, Bold). Use the Figma text styles "Mobile H1 to H4" and "Body 16 / 15 / 14 / 12". Read the exact sizes from Figma.

Patterns used everywhere:
- White cards with radius 20 to 24 and no borders, on the grey page.
- Dark hero cards for the main thing on a screen.
- 44px white circle back button at the top left (y 52). Page title (H2) below it.
- Dark segmented control: 52 high, radius 26, lime active segment.
- Primary button: dark with lime text, pill shaped.
- Bottom sheets: white, radius 28, grab handle, 50% dark overlay.
- Sticky dark action bar at the bottom with a lime button, and a fade above it.
- Photo cards with a gradient scrim. Status bar is white on photo or dark headers.
- Status pills: soft lime (confirmed), soft orange (pending), dark with lime text (checked in / official).
- Onboarding, auth and success screens use a white "floating cards" style: logo centred at the top, floating UI cards inside dashed circles, centred H1, short grey line, elongated page dot, dark pill button.

### 3.2 Shared components to build first

In Figma section `Components` (`1955:3376`):
- `Nav/Bottom Bar` `1954:2722` (variants: Home, Bookings, Groups, Menu active)
- `Nav/Group Bar` `1958:3886` (dark, variants: For you, Suggestions, Plans, Chat, Members)

Also build these as reusable components (they repeat on many screens): `Screen` (grey background, safe area), `BackButton`, `PageTitle`, `Card`, `DarkCard`, `Button` (dark, lime, ghost, white, danger), `Pill`, `SegmentedControl`, `BottomSheet`, `StickyActionBar`, `PhotoCard` (with scrim), `AvatarStack`, `ListRow`, `TextField`, `OtpBoxes`, `Toggle`, `Checkbox`, `RadioRow`, `ProgressBar`, `EmptyState`.

### 3.3 Screen inventory (node IDs on `App Design 2`)

**Onboarding** `2005:3039`: Splash `2005:3365`, Onboarding 1 to 4 `2005:3040`, `2005:3138`, `2005:3200`, `2005:3285`

**Sign in and sign up** `2008:2992`:
- Login phone `2008:2993`, Login email `2008:3065`
- Code screens: phone `2008:3135`, filled `2008:3185`, wrong `2008:3238`, email `2008:3293`
- Finish signing up `2009:3162`, Finish signing up (email) `2009:3227`, Face ID `2009:3308`
- Enter password `2009:3347`, Forgot password `2009:3399`, Reset link sent `2009:3438`
- Sheets: Allow location `2009:3485`, Notifications `2009:3722`, Login to book `2009:3958`

**Home** `1955:3362`: Home `1988:3862`, Home full scroll `1988:3572`

**Home sections (See all)** `1955:3363`: Popular near you `1989:3576`, Top pros `1989:3724`, Group Trips `1989:3862`, Just for you `1989:3974`

**Search and filters** `2003:2918`:
- Search `2003:2919`, Results `2003:3005`, No results `2003:3123`
- Filters `2003:3176`, Filters full scroll `2003:3298`
- Sheets: Where `2003:3432`, When `2003:3587`, Language `2003:3952`

**Business details** `1990:3572`:
- Tabs: Popular `1990:3573`, Services `1990:3680`, Membership `1990:3793`, Reviews `1990:3884`, About `1991:3602`
- Membership details `1991:3758`, Write a review `1991:3827`, Solo pro profile `1991:3898`

**Booking flow** `1993:3433`:
- Confirm booking `1993:3570`, full scroll `1993:3434`
- Sheets: Pick a day `1994:3437`, Pick a time `1994:3675`, Guests `1994:3850`, Notes `1994:4025`, Payment method `1994:4182`, Coupon `1994:4358`
- Booking confirmed `1994:4521`

**Bookings** `1995:3181`:
- Bookings `1995:3182`, Empty `1995:3300`, Filter sheet `1995:3393`
- Cart `1995:3492`, Cart empty `1995:3591`
- Booking details `1996:3527`, full scroll `1996:3401`
- Chat with provider `1996:3638`

**Bucket List** `1999:3161`:
- Lists `1999:3162`, Empty `1999:3240`, List detail `1999:3281`
- Save flow: choose `2000:3180`, pick a list `2000:3435`, new list `2000:3690`, saved `2000:3933`
- List options `2000:4171`, Rename `2000:4320`, Delete `2000:4438`

**Groups** `1969:3842`:
- Groups home `1969:3843`, New user `1979:4316`, Discover public `1977:4443`, Group Trips tab `1977:4327`
- Inside a group: For you `1972:3873`, Suggestions `1973:3910`, Plans `1973:4017`, Plan detail `1973:4131`, Checklist `1974:4044`, Split payment `1974:4167`, Chat `1974:4248`, Members `1976:4114`, Join requests `1979:4407`
- Create group: 1 Basics `1976:4226`, 2 Interests `1976:4321`, 3 Privacy `1976:4400`
- Create plan `1977:4167`, Suggest to a group sheet `1977:4265`, Join from invite `1979:4248`

**Group Trips** `2011:2434`:
- Tour detail `2011:2582`, full scroll `2011:2435`
- Book seats `2012:2446`, Seats booked `2012:2524`, Trip group (hosted) `2012:2588`
- Ignore `2012:2674`. It is a business portal reference, not a mobile screen.

**Adventure Quiz** `1981:3551`:
- Intro `1981:3552`, Statement question `1981:3613`, Picture question `1981:3674`, Halfway `1982:3556`
- Building your type `1982:3605`, Result `1982:3660`, Does this feel like you `1983:3559`, All 16 types `1983:3637`
- Adventure stats (Menu) `1983:3762`, Group personality `1983:3881`

**Recommend a place** `2010:2451`: Type `2010:2452`, Details `2010:2502`, Category sheet `2010:2571`, Thanks `2010:2667`

**Menu** `2013:2388`:
- Menu `2013:2625`, full scroll `2013:2389`
- Account: Profile `2014:2534`, Personal information `2014:2617`, Notifications `2014:2703`
- Money: Wallet `2014:2779`, Payment methods `2015:2542`, Payment methods empty `2015:2615`, Add card `2015:2675`
- Extras: Offers `2015:2738`, Invite friends `2015:2796`, Privacy and sharing `2015:2876`
- Support: Get help `2016:2560`, Give us feedback `2016:2638`, Feedback sent `2016:2703`, Follow us `2016:2738`
- Other: List your business `2016:2811`, Privacy policy `2016:2875`, Terms `2016:2919`

## 4. Where the code is today

The consumer app was already built on the staging branch from the **old** design (2021, Airbnb-style, with experiences and an Explore map). The backend is on Supabase. So this is mostly a **restyle and restructure** of existing screens, plus new features (Groups v2, Group Trips, Bucket List, Quiz v2, Recommend).

Rules:
- Reuse existing data hooks, Supabase queries and navigation where they still fit. Do not rewrite working logic just to restyle it.
- Before changing the database, read the current schema and migrations. Add only what is missing, as new migrations. Never edit old migrations.
- Remove the Explore map, Experiences and the Inbox tab from navigation. Leave a note if code is left behind for later.
- Do not touch the business portal or admin apps.

## 5. How we work (important)

Nabeel wants to build step by step:
1. **One screen (or one component) per prompt.** No big multi-feature changes.
2. After each screen, **run Expo** and let Nabeel check it on his phone before moving on.
3. Start every screen by reading its Figma node (or screenshot). Match spacing, colours and copy.
4. Use the design tokens and shared components. No hardcoded hex values in screens.
5. Use mock data when the backend part does not exist yet, and say so clearly.
6. Commit to staging after each approved screen, with a short message.
7. Never use em dashes in UI copy.
8. When unsure about a product decision, ask instead of guessing.

## 6. Build order

Each phase ends with Nabeel checking it on the phone.

**Phase 0: Audit (no code changes)**
Read this plan, the repo and the Figma page. Write `docs/V2_GAP_LIST.md`. For every screen in section 3.3, mark it as one of: exists and needs restyle, exists and needs a rework, or new. Note any database tables that are missing.

**Phase 1: Foundations**
Theme tokens (section 3.1), Manrope fonts, then the shared components from 3.2. Add a temporary "Components" dev screen so Nabeel can check them all at once.

**Phase 2: Navigation shell**
Bottom nav (Home, Bookings, Groups, Menu). Remove Explore and Inbox. Add guest mode and the Login to book sheet.

**Phase 3: Onboarding and auth**
Splash, onboarding 1 to 4, Login (email first), Finish signing up, Enter password, Forgot password, Reset link sent, and the permission sheets. Phone and OTP screens go behind a feature flag.

**Phase 4: Home and discovery**
Home, the See all screens, Search, Results, No results, Filters and its sheets.

**Phase 5: Listing pages**
Business details tabs, Solo pro profile, Membership details, Write a review.

**Phase 6: Booking**
Confirm booking and its sheets, Booking confirmed, Bookings list, filter sheet, Cart, Booking details, Chat with provider. Payments stay mocked.

**Phase 7: Bucket List**
Save flow, lists, list detail, options, rename, delete.

**Phase 8: Groups**
- Groups home, create group (3 steps), inside-group bottom bar and its five tabs
- Plans, plan detail, checklist with reminders, split payment (mocked)
- Join requests, invites, discover public groups, suggest-to-group sheet

**Phase 9: Group Trips**
Group Trips tab, Tour detail, Book seats (solo or with my group, each pays or one pays), Seats booked, hosted Trip group.

**Phase 10: Adventure Quiz**
Intro, questions, halfway, building, result, the adjust step, all 16 types, stats in Menu, and group personality. Store the questions in a data file so they can be edited without code changes.

**Phase 11: Menu**
Menu, profile, personal info, notifications, wallet, payment methods, add card, offers, invite, privacy, help, feedback, follow us, list your business, legal pages.

**Phase 12: Recommend a place and polish**
The recommend flow. Then a pass over empty states, loading states, small phones and dark status bars.

## 7. Data likely needed for the new features

Check what already exists first. Then add what is missing.

- **Groups:** `groups` (type, interests, privacy, women_only, verified_only, hide_phone), `group_members` (role, status), `group_join_requests`, `group_messages`
- **Plans:** `plans`, `plan_options` (linked listing), `plan_votes`, `checklist_items` (assignee, due date, done), `split_payments` and `split_shares` (mocked)
- **Group trips:** `tours`, `tour_days`, `tour_seats` / `tour_bookings` (who booked, seats, payer mode), trip group link to `groups`
- **Bucket List:** `bucket_lists` (private or shared), `bucket_list_items`
- **Adventure Quiz:** `quiz_results` (4 spectrum scores, type code, adjusted flag, taken_at)
- **Recommendations:** `place_recommendations` (type, name, category, area, contact, note, status)
- **Listings:** a `provider_type` on providers: `shop`, `solo_pro` or `tour_company`

## 8. Open decisions (ask Nabeel, do not decide)

- Pakistan payment provider and payout model. Payments stay mocked until this is decided.
- SMS / OTP provider.
- Final names for the 16 adventure types.
- Final reward and offer amounts.
- The app's new name. It keeps the word "Moment" and drops "Booking".
