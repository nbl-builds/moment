# Mobile v2 gap list (Phase 0 audit)

Compares every screen in `docs/MOMENT_MOBILE_PLAN.md` section 3.3 with the current `apps/mobile` code, and the section 7 data with `supabase/migrations`. Audit date: 2026-12-03. No code was changed.

**Status per screen**
- **restyle**: exists, restyle only (same purpose, content and flow; visual changes)
- **rework**: exists, needs rework (structure, data, sections or flow change)
- **new**: nothing equivalent exists

**How each frame was checked** (Figma "App Design 2", frame by frame; the Figma MCP hit its rate limit partway through)
- no mark: screenshot compared
- **(M)**: Figma text and layer names only (no screenshot)
- **(N)**: frame name and plan only. Re-check against Figma before building these

Paths are relative to `apps/mobile/src` unless they start with `supabase/` or `packages/`.

## Summary

| Area | Screens | restyle | rework | new |
|---|---|---|---|---|
| Onboarding and auth | 20 | 10 | 10 | 0 |
| Home and See all | 6 | 0 | 4 | 2 |
| Search and filters | 8 | 0 | 8 | 0 |
| Business details | 8 | 4 | 4 | 0 |
| Booking flow | 9 | 6 | 3 | 0 |
| Bookings | 8 | 3 | 5 | 0 |
| Bucket List | 10 | 7 | 3 | 0 |
| Groups | 19 | 0 | 9 | 10 |
| Group Trips | 5 | 1 | 3 | 1 |
| Adventure Quiz | 10 | 1 | 4 | 5 |
| Recommend a place | 4 | 0 | 0 | 4 |
| Menu | 20 | 3 | 15 | 2 |
| **Total** | **127** | **35** | **68** | **24** |

Biggest pieces of work: Groups v2 (tabs inside a group, suggestions and votes, plans, checklist, split payment), Group Trips (no data model), Adventure Quiz v2 (40 questions, 4 spectrums, 16 types), Home and Search (shops and solo pros instead of experiences and hosts), and email-first auth with an OTP flag.

## Progress

| Phase | Status | Where |
|---|---|---|
| 0 Audit | **Done** 2026-12-03 | this file |
| 1 Foundations: tokens | **Done** 2026-12-03 | `packages/shared/src/tokens/v2.ts` |
| 1 Foundations: shared components | **Done** 2026-12-03 (3 batches, all on `staging`) | `apps/mobile/src/components/v2` |
| 2 Navigation shell | **Done** 2026-12-03 (on `staging`) | `app/(tabs)/_layout.tsx` (v2 `BottomBar`; Menu shows Profile), `features/auth/login-to-book-sheet.tsx` + `guest-gate.ts`. Removed: Explore (`/map`, store, tab), Experience details, `booking/dates`, Host Profile, Group Match, group likes ("Add to Groups", Liked by group, likes visibility), Moment Groups intro |
| 3 Onboarding and auth | **Done** 2026-12-03 (on `staging`) | `app/onboarding.tsx`, `sign-in-email.tsx`, `enter-password.tsx`, `forgot-password.tsx`, `reset-password.tsx`, `finish-sign-up.tsx`, `face-id.tsx`, `verify-code.tsx`, `sign-in-phone.tsx`; `features/auth/{auth-parts,login-screen,email-flow}`, `features/onboarding/illustrations.tsx`, `features/permissions/*`. Removed: `create-password`, old login parts and slides |
| 4a Home and See all | **Done** 2026-12-03 (on `staging`; migration, seed and photos applied to staging Supabase) | `app/(tabs)/home.tsx`, `app/see-all/[section].tsx`, `app/trip/[id].tsx` (placeholder), `features/home/*`, `features/discovery/*`, `features/see-all/sections.ts`, `components/v2/filter-chips.tsx`; migration `20261203000037_provider_type_home.sql`, seed `supabase/seeds/v2_providers.sql`. Removed: area tile, category chip, quiz card, recommend card, service business card, Popular activities / Top Hosts / Services near you / Explore / Local fun / Must-trys / Recently viewed lists |
| 4b Search and filters | **Done** 2026-12-03, approved and merged into `staging` (`feat/mobile-v2-search`) | `app/search.tsx`, `app/search-results.tsx`, `app/filters.tsx`, `features/search/*` (filters, search, suggestions, labels, location, sheets, result card), `components/v2/{chip,search-field,slider,month-calendar,heart-circle}.tsx`; `catalog.searchListings` takes `categorySlugs`, `providerTypes`, `businessIds`, `languages`, half-star `minRating`; `catalog.listAreas`. Removed: old search chips and filter button, `components/picker-sheet.tsx`, `range-calendar.tsx`, `ui/slider.tsx`, `ui/range-slider.tsx`, the host-mode search mock |
| 5 Listing pages | **Done** 2026-12-03, approved and merged into `staging` (`feat/mobile-v2-listings`); migration 038 and the home visits seed applied to staging Supabase | `app/business/[slug]/index.tsx` (Business details and Solo pro profile, by `provider_type`), `app/business/[slug]/review.tsx`, `app/membership/[id].tsx`; `features/business/{labels.ts, components/{hero,identity-card,service-row,plan-cards,review-parts,about-cards}.tsx}`, `components/v2/tag-chip.tsx`; migration `20261203000038_listing_pages_home_visits.sql`, seed `supabase/seeds/v2_providers_home_visits.sql`, DB test `20_home_visits.test.sql`. Removed: `features/business/layout.ts` and the old `about-section` (with its map), `business-header`, `cart-bar`, `filter-chips`, `hero-carousel`, `plan-card`, `review-item`, `service-card`, `tab-pills` |
| 6a Booking flow | **Done** 2026-12-03, approved and merged into `staging` (`feat/mobile-v2-booking`); migration 039 applied to staging Supabase | `app/booking/confirm.tsx` (Confirm booking and Booking confirmed), `app/booking/new.tsx`; `features/booking/{payment.ts, format.ts, draft.ts, checkout.ts, mock.ts}`, `features/booking/components/{confirm-parts,date-sheet,time-sheet,guests-sheet,notes-sheet,payment-sheet,coupon-sheet,phone-sheet,address-sheet,booking-confirmed}.tsx`; `v2Booking` tokens; migration `20261203000039_booking_visit_address.sql`, DB test `21_visit_address.test.sql`; `expo-calendar` (config plugin, write-only access). Removed: `promo-row`, `host-line`. Kept until their phases: `booking-sheet` (other sheets), `business-card` (Bookings, Cart), `price-details` and `card` (Booking details), `success-sheet` (New group), `layout.ts` |
| 6b Bookings | **Done** 2026-12-04, approved and merged into `staging` (`feat/mobile-v2-bookings`); no migration | `app/(tabs)/bookings.tsx`, `app/cart.tsx`, `app/reservation/[id].tsx` (Booking details), `app/chat/[businessId].tsx`, `app/booking/new.tsx` (saved time re-check); `features/bookings/{labels.ts, components/{booking-row,next-booking-card,empty-art,filter-sheet,cart-button}.tsx}`, `features/business/cart.ts` (drafts), `features/chat/{bubble,composer,mock}`, `components/v2/unread-dot.tsx`, `BottomBar` dots; `v2Bookings` tokens; icons `v2-cart`, `v2-send`, `v2-landmark`; `BOOKING_LIST_SELECT` gains `provider_type`. Removed: `app/all-bookings.tsx`, `features/bookings/{layout.ts, pick-reservation.tsx, components/count-badge.tsx, components/pick-reservation-sheet.tsx}`, `features/booking/components/{business-card,price-details,card}.tsx`, `cart-empty.png`, `koala-empty.svg` |
| 7 Bucket List | **Done** 2026-12-04, approved and merged into `staging` (`feat/mobile-v2-bucket-list`); migration 040 applied to staging Supabase | `app/bucket-list/index.tsx` (Lists, Empty), `app/bucket-list/[id].tsx` (List detail, List options, Rename, Delete), `features/bucket-list/{bucket-sheets.tsx (save flow: choose, pick a list, new list, saved), labels.ts, mock.ts, components/{option-row,list-name-sheet,list-card,empty-art}.tsx}`, `Button` variant `orange`; `v2BucketList` tokens, `v2Colors.dashedBorder`; icons `v2-pencil`, `v2-trash`, `v2-more-vertical`; `bucketList.lists` returns `visibility` and three `photos`, `getList` returns `visibility` and each business's type and area, `createList` takes `visibility`, new `setVisibility`; migration `20261204000040_bucket_list_visibility.sql`, DB test `22_bucket_list_visibility.test.sql`. Removed: the old Bucket List and list screens, the "Your Bucketlist" picker and first-save sheets, `components/list-thumbnail.tsx`, `assets/illustrations/bucket-list.svg`. Kept until their phases: `components/sheet-option.tsx` and a trimmed `layout.ts` (Payment methods; `name-sheet.tsx` went with the old Group screen in 8a) |
| 8a Groups home, create and join | **Done** 2026-12-04, approved and merged into `staging` (`feat/mobile-v2-groups-a`); migration 041 and seed `v2_groups.sql` applied to staging Supabase | `app/(tabs)/groups.tsx` (Groups home, New user, Group Trips placeholder), `app/group/discover.tsx`, `app/group/new.tsx` (Create 1 Basics, 2 Interests, 3 Privacy), `app/group/join/[token].tsx` (Join from invite), `app/group/[id]/index.tsx` (placeholder until 8b), `app/group/[id]/requests.tsx`; `features/groups/{labels.ts, mock.ts, errors.ts, queries.ts, components/{group-row,coming-up-card,public-tile,discover-row,interest-picker,join-code-sheet,people}.tsx}`; `Toggle` size `sm`, `AvatarStack` sizes `xs` and `xl`, `BookingsEmptyArt` `photos`; `v2Groups` tokens, `v2TextStyles.body18Bold`, `v2Colors.outlineBorder`; icons `v2-backpack`, `v2-diamond`, `v2-activity`, `v2-teacher`; groups API `interestTags`, `discover`, `joinPublic`, `invitePreview`, `joinByInvite`, `joinRequests`, `decideRequest`, `create` takes type and safety; migration `20261204000041_groups_v2.sql`, seed `supabase/seeds/v2_groups.sql` (+ `seed-media/groups`), DB test `23_groups_v2.test.sql`; `seed.sql` tags skip slugs the migration adds. Removed: the old group page, Group Settings, `features/groups/components/{avatar-stack,invite-sheet,members-sheet,person-row}.tsx`, `features/bucket-list/components/name-sheet.tsx`, `features/booking/components/success-sheet.tsx`, `features/home/components/listing-card.tsx` |
| 8b Inside a group | **Done** 2026-12-04, approved and merged into `staging` (`feat/mobile-v2-groups-b`); migrations 042 and 043 and seed `v2_social_groups.sql` applied to staging Supabase | `app/group/[id]/(tabs)/{_layout (Nav/Group Bar), index (For you), suggestions, plans (placeholder until 8c), chat, members}.tsx`, `app/group/[id]/picks.tsx` (See all); `features/groups/{suggest-sheet.tsx, share.ts, components/{group-cover,pick-card}.tsx}`, `features/bucket-list/components/collab-sheets.tsx` (Share with a group, Invite to edit), `features/chat/use-live-chat.ts` (live chat hook shared with Chat with provider), `Bubble` sender names and avatars, `Composer` "Start a vote"; `v2GroupInside` tokens, `v2Colors.rowDivider`; groups API `picks`, `suggestions`, `suggest`, `vote`, `decideSuggestion`, `polls`, `startPoll`, `votePoll`, `openVotes`, `setMyInterests`, `setRole`, `memberPhones`, `updateSafety`, `conversationId`, `myPeople`, `sharedLists`, `get` returns member interests and quiz badges; bucket list API `lists` and `getList` return role, owner and group, `addItem` keeps the owner on friends' lists, new `shareWithGroup`, `inviteEditors`, `removeEditor`; migration `20261205000042_groups_inside.sql`, seed `supabase/seeds/v2_social_groups.sql`, migration `20261205000043_group_votes_live.sql` (live votes), DB test `24_groups_inside.test.sql`. Removed: the 8a placeholder `app/group/[id]/index.tsx`, `features/bucket-list/mock.ts` |
| 8c Group plans | **Done** 2026-12-04, approved and merged into `staging` (`feat/mobile-v2-groups-c`); migrations 044 and 045 and seed `v2_social_plans.sql` applied to staging Supabase | `app/group/[id]/(tabs)/plans/{_layout (stack under the Group bar), index (Plans), [planId]/index (Plan detail), [planId]/checklist}.tsx`, `app/group/[id]/plan-new.tsx` (Create plan), `app/group/[id]/split/[planId].tsx` (Split payment); `features/plans/{queries,labels,reminders,mock}.ts`, `features/plans/components/{plan-parts,plan-cover,task-sheet}.tsx`; booking entry `groupPlanId` and Confirm "Book for the group" (`bookingDraft.groupPlan`, `submitCheckout` links the booking); Groups home Coming up and rows from plans; "Start a plan" on Suggestions and List detail; `SegmentedControl` size `sm`; `v2GroupPlans` tokens, `v2Sizes.segmentedSm`; plans API (`api.plans`), `createPlanSchema`, `planTaskSchema`; migration `20261206000044_group_plans.sql`, migration `20261206000045_group_plans_live.sql` (live plans), seed `supabase/seeds/v2_social_plans.sql`, DB test `25_group_plans.test.sql`; reminder taps (`useReminderTaps` in `app/_layout.tsx`), `usePlansLive` in the group tab layout. Removed: the 8b Plans placeholder, `features/groups/mock.ts` (`votingActivity` moved to `features/groups/labels.ts`) |
| 9 Group Trips | **Done** 2026-12-04, approved and merged into `staging` (`feat/mobile-v2-group-trips`); migration 046 and seed `v2_trips.sql` applied to staging Supabase | `app/(tabs)/groups.tsx` (Group Trips segment), `app/trip/[id]/index.tsx` (Tour detail, replaces the 4a placeholder), `app/trip/[id]/book.tsx` (Book seats), `app/trip/[id]/booked.tsx` (Seats booked), `app/trip-group/[id].tsx` (Trip group, hosted: Updates, Itinerary, To bring, Chat); `app/group/[id]/plan-new.tsx` takes a trip (`listingId`, `start`, `end`); `features/trips/{labels,queries,checkout}.ts`, `features/trips/components/{trip-card,itinerary,group-picker-sheet,trips-segment}.tsx`; chat `Bubble` sender `official`; `v2Trips` tokens; trips API (`departures`, `book`, `mine`, `group`, `updates`, `packed`, `setPacked`); migration `20261207000046_group_trips.sql`, seed `supabase/seeds/v2_trips.sql`, assets `assets/v2/trips/orbit-*.png`, DB test `26_group_trips.test.sql` |
| 10 Adventure Quiz | **Done** 2026-12-04, approved and merged into `staging` (`feat/mobile-v2-quiz`); migration 047 and seed `v2_quiz.sql` applied to staging Supabase | `packages/shared/src/quiz/{adventure-quiz.json (40 questions, 16 types, 8 group types, XP rules), index.ts (scoring, types, levels, group personality), quiz.test.ts}`; `app/quiz/{index (Intro, questions, Halfway, Building), result, adjust (Does this feel like you), types (All 16 types)}.tsx`, `app/me/badge.tsx` (Adventure stats), `app/group/[id]/(tabs)/personality.tsx` (Group personality, linked from For you); `features/quiz/{images,progress,queries,share}.ts`, `features/quiz/components/{type-badge,spectrum-bar,quiz-intro,question-parts,quiz-moments}.tsx`, assets `assets/v2/quiz/*`; `Button` variant `raised`, `FilterChips` size `compact`, `StepProgress` `doneTone`; `v2Quiz` tokens; quiz API `save`, `adjust`, `history`, `stats`, `groupMembers`; migration `20261208000047_adventure_quiz_v2.sql`, seed `supabase/seeds/v2_quiz.sql`, DB test `07_quiz.test.sql` rewritten. Removed: `app/quiz.tsx`, `features/quiz/{model,layout}.ts`, `features/quiz/components/{answer-cards,glass-question,seat-question,thermometer-question,quiz-top-bar,leave-quiz-sheet,quiz-result,quiz-analyzing}.tsx`, the retake-after-3-bookings rule (`RETAKE_AFTER_BOOKINGS`, `profile.completedBookingCount`), `submit_quiz` |
| 11a Menu, account and money | **Done** 2026-12-04, approved and merged into `staging` (`feat/mobile-v2-menu-a`); no migration | `app/(tabs)/profile.tsx` (Menu, replaces the old Profile tab), `app/me/{index (Profile), edit (Personal information), verify (v2 restyle)}.tsx`, `app/notifications.tsx`, `app/wallet.tsx`, `app/payment-methods/{index (list and empty), card (Add card)}.tsx` (was `app/payment-methods.tsx`), `app/memberships.tsx` and `app/coming-soon.tsx` (v2 restyle); `features/wallet/components/money-sheets.tsx` (Add money, Withdraw); `methodTile`, `requestWithdrawal` mock; `ListRow` `accessibilityLabel`; profile API `updateDateOfBirth`, `updateBio`; tokens `v2Menu`, `v2Account`, `v2PersonalInfo`, `v2Notifications`, `v2Wallet`, `v2PaymentMethods`, `v2Kept`, colours `credit`, `v2AddDashed`; icons `v2-lock`, `v2-apps`, asset `v2-mastercard.svg`. Removed: `features/profile/components/{menu-card,info-card}.tsx`, `features/profile/badge.ts`, `features/wallet/components/{deposit-sheet,transaction-row,transactions-sheet}.tsx`, `features/payment-methods/components/{add-method-sheet,method-picker-sheet}.tsx` |
| 11b Menu extras and support | **Done** 2026-12-04, approved and merged into `staging` (`feat/mobile-v2-menu-b`); migration 048 applied locally, **not yet on staging Supabase** | `app/{offers,invite,privacy,help,support,feedback,feedback-sent,follow-us,list-your-business}.tsx`, `app/legal/[type].tsx`; `features/referrals/components/invite-panel.tsx` (Invite and Offers > Referrals), `features/support/{faq (v2 topics),api (FEEDBACK_CHOICES),mock (screenshot)}.ts`, legal renderer `features/profile/components/markdown.tsx` in v2; `Chip` size `sm`, `SearchField` variant `card`, chat `Composer` without attachments; `privacyPrefsSchema` v2 keys + `DEFAULT_PRIVACY_PREFS`; `BUSINESS_SIGNUP_URL` (`lib/env.ts`); `v2MenuExtras` tokens; migration `20261209000048_privacy_prefs_v2.sql` (v2 defaults, backfill, `find_people` and `group_member_phones` respect the switches), DB tests 14, 15 and 24 updated; assets `assets/v2/menu/*`. Removed: `app/coming-soon.tsx`, `features/profile/components/{follow-us-sheet,page-header}.tsx`, `features/support/components/{titled-sheet,option-sheet,support-composer}.tsx`, `features/referrals/components/invites-sheet.tsx`, `features/home/{promos.ts,components/promo-carousel.tsx}`, `deactivateAccount` mock, old images (feedback hero, invite illustration, offers banner, piggy bank) |
| 12 Recommend a place and polish | **Done** 2026-12-04 on `feat/mobile-v2-polish`, waiting for approval (not merged); migrations 049 to 051 applied locally, **not yet on staging Supabase**; needs a **new staging APK** (see Phase 12 notes) | `app/recommend/{index (Type), details (Details and Category sheet), thanks}.tsx`, `features/recommend/categories.ts`, `recommendPlaceSchema`; migrations `20261210000049_recommend_place_v2.sql`, `20261210000050_plan_tasks_live.sql`, `20261210000051_taken_times.sql`; DB test `27_recommend_place.test.sql`; `lib/status-bar.ts`, `components/v2/message-screen.tsx`, v2 `share-sheet.tsx` and `confirm-sheet.tsx`, Pick a time taken slots, group chat presence |

Phase 12 notes (Recommend a place and polish):
- **Recommend a place (migration 049):** `place_recommendations` gains `provider_type` (shop or solo_pro), `area` and `contact_handle` (Instagram); `city` is optional (a city or an area is required) and is read from the area when it names Islamabad, Lahore or Karachi. Phone or Instagram takes a +92 number or an @handle / instagram.com link. Categories in Figma order map to category slugs; a chip whose category isn't in the database (Repairs today) still reaches the team as "Category: X" in the note. The Rs 500 line on Type shows only when `recommendations.reward_amount` is set in config. Entry points: Menu "Recommend a place" and Search no results. Guests get the login sheet on Send. Thanks: Sounds good goes back to where Recommend started, Recommend another goes back to Type
- **Deviations:** the Thanks card shows the name's first letter on lime instead of a photo (a recommended place has no photo); the share sheet has no Figma frame (built in the Menu row style); the status bar change can't be seen on the iOS simulator (Expo Go there keeps dark icons), so check it on Android
- **Polish:** checklist ticks update live (migration 050 broadcasts task changes on the plan topic); "2 online" in the group chat header (Realtime presence, shown from 2 members online); the business share sheet is v2 with "Suggest to a group" first; Pick a time shows taken times greyed out with a dashed border (migration 051, `get_taken_times`; for several services it uses the first one's); Yes / No confirm sheets are v2; light status bar on photo and dark headers (business, trip, group, plan, join, bucket list detail, quiz, splash); loading, empty and error states with Try again across screens and sheets (Home says why it is bare, plan, review, quiz adjust, group, listing, confirm, Withdraw, Save to list, Share with a group, Create plan, Menu, Adventure stats, chat cards, Add a place, Seats booked); the Components dev screen redirects to Home outside development builds
- **Removed:** `app/get-started.tsx`, `features/placeholders/`, the old `components/ui` button / input / text / toggle / back button / OTP input, the old `components/bottom-sheet.tsx`, the host card, old booking sheet and map fallback, old layout files, 78 unused icons and 39 unused images. The 50000 referral fallback is gone (the invite reward shows only when config has it)
- **Small phones:** checked in code at 375pt (iPhone SE width): wide art scales down or is capped and rails scroll. The SE simulator couldn't be driven here, so a quick look on a small phone is still worth doing
- **New APK needed:** the staging APK (version 0.1.0, versionCode 1, built at `88c5472`) is older than `expo-calendar` (Add to calendar, Phase 6a) and the dark native splash (Phase 3). Both are native, so an `eas update` can't add them; build a new APK (bump `version` to 0.1.1 and `versionCode` to 2) before the next update
- **Tests:** shared unit 175, integration 43, database 28 files / 622 tests, typecheck (shared, mobile, web) and lint all pass. DB test 17 now restores the portal demo inbox itself, so it passes after the integration tests

Phase 11b notes (Menu extras and support):
- **Config:** invite reward (Rs 1,000) from `referrals.reward_amount`, first-booking offer (60%) from `offers.first_booking_discount_pct`, social links from `app.social_links`; List your business > Get started opens `<portal>/business/signup` (staging portal in development and staging, `EXPO_PUBLIC_BUSINESS_PORTAL_URL` overrides)
- **Offers > Referrals** shows the same invite panel as Invite friends (Figma has no Referrals frame)
- **Privacy and sharing (Nabeel, 2026-12-04):** enforced in migration 048. "Hide my phone number" (default on) keeps your number out of `group_member_phones` even when a group shows numbers; pros you book still get it on the booking. "Let friends find me" (default off) is needed for `find_people` to match your phone number (name search still works). New accounts get these defaults and existing rows were backfilled (v1 keys dropped). "Show my profile to group members" is hidden until group member lists respect it (profiles are readable app-wide; more than a small change). Deactivate account is gone (not in Figma)
- **Delete account (app stores):** reachable from Menu > Personal information > Delete my account and Menu > Privacy and sharing > Delete my data; both are still mocked requests (to wire before store submission)
- **Get help:** the contact card says "We’ll get back to you as soon as we can" (Nabeel, 2026-12-04), not Figma's "under 5 minutes"
- **Get help:** a search looks through every topic; the topic chips filter; one answer open at a time. "Chat with Moment support" opens the kept support chat, restyled like Chat with provider (no photos or voice notes)
- **Deviations from Figma:** the Offers hero has no end date (no config for it); "Applied" coupons turn dark; Follow us hides networks without a link (YouTube until it is in config); Feedback shows a Remove link for a picked screenshot; Legal headings are numbered from the document's sections and the cancellation policy has no Menu row
- **Mocks:** referrals (link, invites, earnings), feedback screenshot upload, data export and account deletion

Phase 11a notes (Menu, account and money):
- **Menu tab:** replaces the old Profile screen (same route `(tabs)/profile`). Links to Bucket List, Adventure stats (quiz badge) or the quiz, Membership, Personal information, Payment methods, Wallet, Notifications. The 11b rows (Offers, Invite, Privacy and sharing, Get help, Give us feedback, Follow us, Legal) open the existing old screens until 11b restyles them; List your business opens the v2 "Coming soon" screen
- **Kept screens:** Verify identity (`app/me/verify.tsx`, from the Profile verify card) and Membership (`app/memberships.tsx`) restyled in v2 with no frame; `app/coming-soon.tsx` restyled too
- **Deviations from Figma:** Personal information has an "About you" card (bio and home city, which Figma has no place for); Language offers English only (Urdu shows "Coming later"); date of birth can be set once, then "Need to change it? Contact support" links to Get help (Nabeel, 2026-12-04); Notifications no longer mark everything read on open (tap one, or Mark all read); Add money and Withdraw are v2 sheets (no frames); Apple Pay is hidden (not available in Pakistan; Nabeel, 2026-12-04): the row stays in code behind `EXPO_PUBLIC_APPLE_PAY` (`lib/flags.ts`, off) and only shows a toast when on; a "Manage" link under the default card opens its actions (Make default, Remove)
- **Mocks:** wallet top-up (pending row), withdrawals, card tokenizing, Apple Pay; "Vote now" on notifications appears only for `group_vote` notifications, which nothing sends yet

Phase 10 notes (Adventure Quiz v2):
- **Data file:** questions, the 16 types, group types, mix labels and XP rules live in `packages/shared/src/quiz/adventure-quiz.json` (validated by zod on load), so copy changes need no code. `namesApproved: false`: the type and group type names are placeholders (open decision, plan section 8)
- **Scoring:** each spectrum is 0 to 100 toward its left side (Thrill, Nature, Small circle, Planner); 50 or more is the left side. Statements score 1 (strongly agree) to 7; pictures carry a weight of -3 to 3. The app scores, the server derives the type code and badge
- **Data (migration 047):** `quiz_results` gains `quiz_version`, `pace`, `setting`, `company`, `style`, `type_code`, `adjusted`, `answers`; `completed_at` is renamed `taken_at`. Old v1 results stay (version 1) and are still shown with a nudge to take the new quiz. The 16 types are `badges` (code = type code) with `badge_tags`, so `just_for_you` and `group_picks` work unchanged; v1 personality badges are retired. RPCs `save_quiz_result`, `adjust_quiz_result` (latest result only), `adventure_stats`, `group_personality` (members only). `quiz_questions` rows are switched off and `submit_quiz` is dropped
- **Retake:** any time (the "after 3 bookings" rule is gone). Every result is kept, which feeds the drift note on Adventure stats ("This month you moved 3% towards Planner")
- **Progress:** answers are saved on the phone as you go ("Finish later" and closing the app lose nothing). Guests answer everything, then sign in; the quiz saves itself after (Home also resumes it)
- **Deviations from Figma:** a "Done" pill on Result (Figma has no way out); "Best for you" shows in full (Figma clips it); Adventure stats is a pushed screen without the bottom bar (Phase 11 decides the Menu); Group personality opens from a new "See your group's type ›" link under "Your group's vibe"; the 24pt member badge uses 10pt initials
- **Reviews written:** Figma's "Rating" tile on Adventure stats shows "Reviews written" (count) for now (Nabeel, 2026-12-04). A guest rating given by businesses is a later idea (roadmap)
- **Open for Nabeel:** the 16 type names and 8 group names; the XP rules stay placeholders (quiz 50, booking 40, trip 100, review 20, 250 XP a level)

Phase 9 notes (Group Trips):
- **Data (migration 046):** a Group Trip is a published `experience` in slot mode from a tour company, or from a solo guide with the new `listings.is_group_trip`. A departure is a slot (capacity = seats). New: `listing_itinerary_steps.day_from` / `day_to` (multi-day days), `bookings.payer_mode` (each / one), `groups.trip_slot_id` and `host_business_id` (the hosted trip group, one per departure, owned by the business owner: the Official host), `trip_updates` (host posts, pinned first) and `trip_packing_ticks` (each traveller's own ticks). Clients can't set or change the trip fields on a group
- **RPCs:** `book_trip_seats` wraps `create_booking` (seats left, idempotency key, no second booking on the same departure). With a group it puts the trip on the group's planning plan that already has this trip as an option, or makes a new trip plan, then links the booking (8c split). `trip_departures` (seats, travellers' first names and faces, trips run) and `my_trip_groups`; `group_trips` gains `slot_id`, `next_ends_at`, `capacity`
- **Joining the trip group:** the booker joins at once; friends join when their share is paid (trigger on `group_plan_shares`). Trip groups open the hosted Trip group screen from My Groups (Official pill)
- **Paying (mocked):** just me: the booking payments mock. With my group: "Everyone pays their own seat" pays my share; "I'll pay for everyone" covers every pending share in one mocked charge
- **Older trips:** the Home seed's trips got highlights, six photos and itineraries, and the older single-day trips (seed.sql) now have their stops on Day 1. The itinerary shows a day's label once, on its first stop. All DB tests pass (09, 13, 15 and 16 fixed: missing seed content added; memberships are checked for shops and services for businesses that sell them; the referral reward follows migration 037; only shops' and tour companies' categories need a sign-up group)
- **Open:** Tutoring and Home Repairs are top-level categories with no business portal sign-up tile, so a tutor or electrician can't pick them when signing up in the portal
- **Deviations from Figma:** the hold tip reads "Seats are held until 9 PM tomorrow while everyone pays" (the 8c hold), not "24 hours". The group split is equal per person in the plan, not per seat. The countdown says "Leaves Faizabad, 6:00 AM, 18 Dec" (not "Bus leaves", since not every trip is by bus). The Updates tab's message bar opens the Chat tab
- **Not in 9:** posting updates from the business portal (hosts post from SQL or a later portal screen), push for new updates, a seat map, waiting lists, refunds

Phase 8c notes (group plans):
- **Data (migration 044):** `group_plans` (kind trip / dinner / event / outing, name, place, dates, status planning / booked / completed / cancelled, split equally, the decided option, the group booking and who booked), `group_plan_people` (who's coming), `group_plan_options` (the shortlist: listings) with `group_plan_votes` (one pick per member, only until an option is decided), `group_plan_tasks` (checklist: assignee, due date, done and who ticked it), `group_plan_splits` and `group_plan_shares` (each member's amount, pending / paid, who paid it, provider and ref). Members read everything in their group; plans are created and decided, booked, split and paid only through RPCs (`create_group_plan`, `decide_group_plan_option`, `link_group_plan_booking`, `set_group_plan_split`, `pay_group_plan_share`, `set_group_plan_status`)
- **Booking together:** "Book" on Plan detail opens the normal Confirm booking for the decided place (the first session on or after the plan's first day with enough seats; services find the first free time) with everyone going as guests. Confirm reads "Book for the group" and nobody pays there: `create_booking` runs with the group's id, then `link_group_plan_booking` opens the split (the booking total shared equally, rounding on the booker; seats held until 9 PM tomorrow) and Split payment opens
- **Paying:** each person pays their own share from Split payment (payment method sheet, mocked charge, share marked paid with provider `mock`); the booker or an admin can switch to custom amounts (must add up to what is still owed) or cover someone's share (tap their row). When every share is paid the booking is `paid`, else `partially_paid`
- **Checklist:** anyone in the group adds, ticks, takes ("Assign") and re-dates tasks; tapping a task opens who and when (presets around the plan's first day, or "Pick a date" for any day from today) and Delete. My open tasks with a due date get a local notification at 9 AM that day (`expo-notifications`; permission is asked on Checklist the first time I have one); tapping it, also from a closed app, opens that plan's Checklist. Dev builds have "Dev: test reminder in 5 seconds" on a task. "Nudge", "Remind all" and "Remind N pending" are mocked (no push notifications yet)
- **Live (migration 045):** plan votes, the shortlist, the decided option, status, the booking and paid shares send a `plan` event ({ id }) on the group's private `group:<id>` Realtime topic (members receive only); while you are in the group, plan screens and Groups home refresh
- **Plans list:** cards show "60% ready" (the average of the Booking, Payment and Checklist steps), the meta line and pills (Vote open, Booked / Not booked, "2 of 4 paid", "3 tasks left"); completed and called-off plans are under Past plans. Plan detail: while choosing, a "Vote on a place" card (vote, take back, "+ Add a place" from the group's suggestions, and "Go with the top pick" for the plan's creator or an admin); then the three steps and "Your tasks"; "•••" has Open group chat, Change the place, Mark as done, Reopen, I'm out, Call off and Delete
- **Start a plan:** from a suggestion (sheet on Suggestions: a decided one becomes the decided place) and from a list shared with a group (its places become the shortlist). Groups home: Coming up shows the soonest plan with dates ("2 of 4 paid"), rows show "Vote open" or "1 plan · 2 of 4 paid"
- **Changes on approval (2026-12-04):** "Pick a date" next to the due date presets, tapping a reminder opens the Checklist, and plans update live
- **Not in 8c:** push nudges, a real payment provider, plan cards in the group chat, live checklist ticks (pull to refresh)

Phase 8b notes (inside a group):
- **Data (migration 042):** `group_suggestions` (a listing or business, optional note, open / decided / dropped; one open suggestion per item and group) with `group_suggestion_votes` (yes / no, one per member, only while open); suggesting posts a card in the group chat. `group_polls` and `group_poll_votes` for "Start a vote" in the chat (2 to 4 options). For you picks come from `group_picks`: `group_type_categories` (type to categories) and `interest_tag_links` (interest to listing tags) are data, so the Moment team can tune them; a member "fits" a pick when their interests (else the group's) or their quiz badge match its tags. `group_member_phones` returns numbers only when the group shows them. Owners stay owners (role changes to owner are refused). Bucket lists: `bucket_lists.group_id` (shared with a group you're in), `bucket_list_members` (friends invited to edit), `bucket_list_items.added_by`
- **Navigation:** the group is a tab navigator under the dark Nav/Group Bar (For you, Suggestions, Plans, Chat, Members). The bar hides while a sheet or the keyboard is up. Join requests and See all picks are pushed screens. Someone still invited is sent to their invite
- **For you:** the vote card shows the newest open suggestion I haven't voted on (Vote opens Suggestions). "Your group's vibe" shows the group's and members' interests and members' quiz badges (soft lime); Edit sets my own interests in this group. Picks have "✓ Fits 3 of 4" and Suggest (this group preselected). Lists shared with the group show below
- **Suggestions:** Open sorts by yes votes; the first is the "Leading" card with the vote keys, the rest are rows that open a sheet (vote, see details, and for the suggester or an admin Mark as decided / Drop). Tapping your vote again takes it back
- **Chat:** reuses the conversation, messages and Realtime from Chat with provider (`useLiveChat`). Others' messages show name and photo; suggestions arrive as cards; votes are dark cards (leading option lime, tap to pick, tap again to take back). Votes on chat votes and suggestions update live (migration 043 sends a `vote` event on the chat's Realtime topic). Presence ("2 online") is not built, so the header shows the member count
- **Members:** invite card (link and code), Join requests for admins, member rows (quiz badge, Owner / Admin), a sheet per member (phone when the group shows numbers; Make / Remove admin and Remove for admins). Settings rows for admins: Group type, Who can join (private or public plus the safety switches; women only keeps approval on), Phone numbers. Leave group, or Delete group for the owner
- **Suggest to a group** opens from the Save sheet (every heart: Search, business page, Solo pro profile) and For you picks. Bucket List: "Plan it with your crew" > Share and "Start a plan" share a list with a group (Start a plan opens the group when already shared); List options gain Invite to edit (people you share a group with) and Share with a group; friends' lists show in Bucket List as "Fatima's list"; editors can add and remove places and Leave list; group members only view
- **Not in 8b:** plans, dates and paying together (8c; Plans tab is a placeholder), a push for new suggestions
- **Phase 12 polish (decided 2026-12-04, done in Phase 12):** "2 online" in the group chat header (presence over the chat's Realtime channel), and restyling the old business share sheet (`features/business/components/share-sheet.tsx`, still the pre-v2 look, no "Suggest to a group" row)

Phase 8a notes (Groups home, create and join):
- **Data (migration 041):** `groups.type` (trip crew, family, friends, wedding, fitness, study), `requires_approval` (default on), `verified_only`, `women_only`, `hide_phone` (default on); `group_members.interest_tag_ids`; `tags.interest_group` with 15 interests in three sections. Groups stay private by default. RPCs: `discover_groups` (guests too), `join_public_group` (joins or sends a request; verified only checks `profiles.identity_verified_at`), `group_invite_preview` and `join_group_by_invite` (by `invite_token`), `group_join_requests` (admins: verified, quiz badge, completed bookings, interest match)
- **Women only (decided 2026-12-04):** for now a women-only group always approves each request, so an admin checks who joins. Enforced in the database (`groups_women_only_needs_approval`), the API and Create 3 (Approve each request stays on and reads "Always on for women-only groups")
- **Women only, later (plan b):** record gender during CNIC verification (verification review stores it on the profile), then let women-only groups skip approval for verified women and hide them from others in Discover. Needs a migration on the verification flow and a privacy note in the verify screen
- **Invites:** every group has a short `invite_code` (8 characters, no 0, O, 1, I or L). Invite shares `moment://group/join/<code>` and the code; "Join with invite code" takes the code in any case, with spaces or dashes, or a pasted link. Old links with the long `invite_token` still work. Seed: Cousins Eid trip has the fixed code `CUZ7SWAT`. An invite lets you straight in (no request); invited groups show "Invited" on Groups home and open Join from invite
- **Coming up:** the group whose start date is next (today or later). Until plans exist the title is "<destination> trip" for trip crews, else the group name. Row status pills, "Fairy Meadows vs Naran · 2 votes left" and "3 of 4 paid" come from plans and payments (replaced in 8c: real plans; see Phase 8c notes)
- **Discover:** Near me keeps the user's city (profile home city, else device location); without a city all groups show. Topic chips: Hiking (tag), Women only, Food (tag `food-walks`). Tapping a popular public group opens Discover searched by its name (no public group page in Figma). Pushed screen without the bottom bar
- **Not in 8a:** "Planning now" on Join from invite (plans, 8b), the Group bar on Join requests (8b), Group Trips (Phase 9)

Phase 7 notes (Bucket List):
- **Private or shared** (migration 040): `bucket_lists.visibility` is `private` (Only me) or `shared`, picked on New list; existing lists stay private. Lists read "6 places · Shared" or "· Private". "Share a link" makes a private list shared first (anyone with the link can view); opening a list by its link still comes later
- **Hearts:** Search results, the business page and the Solo pro profile open the save flow with the item's photo, name and subtitle; guests get the Login to save sheet. v2 Home cards have no hearts in Figma, so Home keeps its Saved button (opens Bucket List). The old Group screen's cards open the flow without the header until Phase 8
- **Save flow:** "Add to a bucket list" goes to "Save to a list" (or straight to New list when there are none). The list already holding the item is preselected and reads "Saved here"; choosing it turns Save into "Remove from list", the only way to unsave outside List detail. New list from a heart saves the item in it and ends on Saved; from the Lists screen it makes an empty list. Saved always shows (the old first-save sheet and toast are gone)
- **Groups (wired in 8b):** "Suggest to a group", Share on Plan it with your crew, Start a plan, Invite to edit and "Shared with <group>" with faces on the cover now work (see Phase 8b notes)
- **Menu:** the Saved sheet says "Find it any time in Menu, Bucket List", so the current Menu gains a Bucket List row (restyled in the Menu phase)
- **List detail:** type pills only show kinds the list has (All always). Saved businesses (not a service) show "Shop · F-7 Markaz, Islamabad" and no price. The lime heart takes an item out with an Undo toast. An empty list shows "Nothing saved here yet" with Explore Moment and no Start a plan bar. Delete drops "People you shared it with lose access too" for private lists

Phase 6b notes (Bookings):
- **Unread dot:** no Bookings, Booking details or Chat frame shows an unread marker, so the orange 10pt dot (as on Home's chat button) shows on the Bookings tab icon, on booking rows and the Next booking card of providers with unread messages, and on Message in Booking details
- **Cart = drafts** (decision 3): a cart is the services picked at a provider plus, once Confirm booking showed a time, that time. Nothing is held. Checkout (and Continue on the business page) asks for that day's free times again; if the time was taken, a toast says so and Confirm picks the next free time. Changing the services drops the saved time. Home-visit carts read "Sun 8 Feb · 3:00 PM · at home" (Figma drops the time). Cart shows the bottom bar, as in Figma
- **Filter sheet:** one choice: All, Shops, Solo pros, Group trips (tour companies' listings and experiences) or Last 30 days ("Next 30 days" on Upcoming). A dark chip shows the active filter. Past and Cancelled use the same list with "Past bookings" / "Cancelled bookings" headers (Figma only shows Upcoming)
- **Booking details:** the status banner covers every status (pending orange as Figma; confirmed and completed soft lime; cancelled white). "Usually within 2 hours" is replaced by "We'll let you know as soon as they reply" (no data). Home visits show the visit address instead of the provider's address and Directions. Completed bookings show Write a review (opens the Phase 5 review screen) and Book again. Guests reads "1 guest" (bookings keep a count, not adults / children). Figma's Call icon is an empty layer, so the old call icon is used
- **Chat:** "Usually replies in 10 min" is mocked (`features/chat/mock.ts`); closed providers read "Replies when they open" with a grey dot. The booking card on top is the one opened from (`bookingId`), else the next booking with that provider. The call and close buttons are gone (Figma has back only; Call is on Booking details). Photos and voice notes stay under "+"
- Reschedule is still the session-only mock; the support chat uses the new bubbles until the Menu phase restyles it

Phase 6a notes (booking flow):
- **Home visits address step** (decided in the Phase 5 plan): when a service in the cart is a home visit, Confirm booking adds a "Your address" card and Confirm and pay waits for it. The Address sheet (no Figma frame) shows the pro's named areas as chips, or a free-text area with "within 8 km of G-11" for radius pros, plus house and street. Saved on each booking as `bookings.visit_area` / `visit_address` through `create_bookings` (migration 039); the server checks named areas, but cannot check the radius until maps exist. Booking details and the business portal don't show the address yet (Phase 6b and portal)
- Pick a day has month arrows beside "January 2026" (not in Figma) to move through the 60-day window; Pick a time shows only free times, so Figma's dashed taken times never appear; times are grouped Morning (before 12), Afternoon (12 to 5) and Evening
- Services carts are one person, so Guests shows only for sessions (`slot`, Phase 9 trips); Figma shows Guests on a services booking. Pets are gone from the Guests sheet
- Price details: subtotal, the listing's offer, Service fee and Tax (16%) from `BOOKING_CHARGES` (placeholders), coupon and Total, as Figma
- Pay with: saved methods (default first), then Card / JazzCash / Easypaisa not linked yet ("Not linked yet"), then the Moment wallet with its balance (greyed out when it doesn't cover the total). "+ Add a card" opens Payment methods. All mocked
- No coupon: a white "Have a coupon? Add" banner (Figma only shows the applied state); a bad code shows the server's reason in orange with Change
- Booking confirmed copy: "It's in your Bookings. Vertex Med Spa will see you on Saturday." instead of Figma's "We've sent the details to your phone" (no SMS provider). Requests that wait for the provider say "Request sent!"; memberships show Plan / Billing and Done. The third ticket box is "Length" for services (Figma "Guests"). "Share with group" opens the share sheet until Groups v2 can take a booking
- Add to calendar uses `expo-calendar/legacy` `createEventInCalendarAsync` (the system add event screen); works in Expo Go. The next dev build includes the calendar permission text
- Needed for this booking: shown while the phone or photo is missing, and stays (with "✓ Added") until you leave once it was shown

Phase 2 notes:
- Experience and host cards (Home, See all, Search results, bucket lists, group recommendations) now open their business page; Top Hosts becomes Top pros in the Home phase. Old `/listing/<id>` links open the business
- The Bookings unread badge is gone with the old bar (the v2 bar has no badge); unread shows again in the v2 Bookings and chat entry points
- Login to book keeps the phone field from Figma because sign-in is still phone OTP (with the dev bypass); the auth phase moves it to email first, with phone behind the OTP flag. "Skip for now" is not in Figma: it closes the sheet (on onboarding it starts guest browsing)
- Guest gates: book (business Continue, membership Apply, Confirm Reservation), save (hearts, Bucket List), join (New group, group links), message (chat links). After signing in the guest lands back on the screen they were on (15 min)
- `features/business/components/about-section.tsx` still shows a small map (react-native-maps); it goes with the Business details phase

Phase 3 notes:
- Email first: email -> existing account: Enter password; new email: Finish signing up (email), which has the password field and strength meter (no separate Create password screen). Accounts made by phone with no password go to "Set a password" (reset link)
- Phone login and the code screens are behind `EXPO_PUBLIC_PHONE_AUTH=1` (off by default); `/sign-in-phone` and `/verify-code` redirect to email login when off (phone change still works)
- Staging: `mailer_autoconfirm` is on, so email sign up returns a session with no email sent. Forgot password still needs real email (built-in mailer, link template, team addresses only)
- Deviations: reset link copy says "1 hour" (real expiry 3600 s; Figma says 30 minutes); onboarding logo row is centred; "Skip for now" in Login to book is not in Figma; Login to book third button is Facebook (Phone with the flag); sheet handle 44x5 (shared) vs 40x4
- Decided at review: minimum sign-up age is 18 (`MIN_SIGNUP_AGE`, shared validation only; no database check). The area picker (`features/profile/components/location-sheet.tsx`, also used by Show profile) and the date of birth picker (`components/v2/date-picker-sheet.tsx`, native wheel on iOS, system dialog on Android) are restyled in v2; the old `components/date-picker-sheet.tsx` is gone. The bottom bar hides while the after-sign-up sheets show on Home
- Social buttons (Apple, Google, Facebook) show "Coming soon". The native splash change in `app.json` needs a new build (Expo Go shows its own)

Phase 4a notes:
- Data is real, no mocks: `businesses.provider_type` (`shop` / `solo_pro` / `tour_company`, backfilled from `kind`: venue -> shop, host -> solo_pro, operator -> tour_company; a trigger keeps it in step with `kind` unless set) and three RPCs: `discover_providers` (Popular near you, Top pros, category taps; "Open now" from `business_hours`), `group_trips` (tour companies' experiences with the next slot that has seats) and `just_for_you` (quiz badge affinity, else popular; mixes shops, solo pros and trips, one listing per business first)
- Seed (`supabase/seeds/v2_providers.sql`): 12 solo pros (4 per city) and 5 tour companies with 9 trips; categories Makeup, Fitness, Tutoring, Repairs. Applied to staging on 2026-12-03 (migration 037, this seed in one transaction, `seed buckets`); see `docs/STAGING.md`
- Config: `offers.first_booking_discount_pct` (60), `referrals.reward_amount` now Rs 1,000 (decision 8), `recommendations.reward_amount` (Rs 500). The promo banner on Offers reads the percent; `useAppSettings` exposes all three
- Group Trips cards and trip picks open a placeholder (`/trip/[id]`: photo, title, company and "See company"); the trip detail and seat booking come in Phase 9. Multi-day trips are listings with `duration_minutes` of one day or more until the tours data decision
- Category tiles: Beauty, Tutoring, Fitness, Repairs open Popular near you for that category (title and subtitle from the category); Trips opens Group Trips; More opens the current Search (Search v2 is Phase 4b)
- Chat button opens the Bookings tab (chat lives there; there is no inbox), with a dot when there are unread messages. Saved opens Bucket List (Login sheet for guests)
- Lists fall back to every city when the user's city has fewer than 3 results, like the old Home. A guest with no city or location sees "Pakistan" in the header
- Deviations: Home's "Just for you" row subtitle is "by · area" (Figma mixes "Solo pro" into it, which the pill already shows); Popular rows always say "From Rs"; Top pros shows the Verified pill only for verified pros (`is_verified`). Not built: the "Home visits" flag (no column yet; solo pro subtitles show the area instead; planned for Phase 5 below)

Phase 4b notes:
- Data is real except the When day (mock, every listing counts as available). Results are listings (services and trips) from shops, solo pros and tour companies, labelled "Business · Shop / Solo pro / Group trip"; trips open the `/trip/[id]` placeholder. No migration
- Quick chips on Results are shortcuts for filters and count in "Filters · N": Near me = within 5 km (asks for location), Open now (business hours), Solo pros, Under Rs 5k. Open now has no row on Filters (Figma has none); it shows only as the chip
- Category chips map to category groups: Beauty, Health & Wellness, Tutoring, Trips (Tours + Adventure groups), Food, Art & Culture, Entertainment. A single category picked from a suggestion ("Skin Care") shows as an extra chip on Filters
- Where defaults to Anywhere (Figma shows the saved Home area preselected; profiles only store a home city, offered as "Saved · Home"). Tap the chosen option again to clear it. "Use my current location" searches within 20 km (or the Distance value)
- Saved heart (app-wide): Figma shows it on Bucket List items (1999:3345): a dark (#131617) outline heart on a lime (#CFFF58) 36pt circle; not saved is the same heart on a white circle. `components/v2/heart-circle.tsx` draws it for Results; the old listing card and the business page top button use the same lime circle. The old red and orange filled hearts (`heart-solid`, `heart-saved`) are removed
- Deviations: month arrows on the When sheet (Figma shows one month; the window is 90 days); tap the chosen day again for "Choose any day"; a "Categories" block on Search when there are no recent searches; "Search for …" row when nothing matches; sliders' top ends mean any distance / any price; the Results chips row stays on No results when filters are set (so they can be changed); sheet handle 44x5 (shared)

Phase 5 notes:
- One page for every provider: shops and tour companies get Business details (Popular, Services, Membership, Reviews, About), solo pros the Solo pro profile (Services with "Recent work", Portfolio, Reviews, About, plus Membership only if they sell one). `openBusiness` callers need no change; the page picks the layout from `provider_type`
- **Home visits** (migration 038, decided 2026-12-03): `businesses.comes_to_you` (provider default), `listings.comes_to_you` (per-service override, null follows the provider), service area as `businesses.service_areas` (named areas) or `service_radius_km` (1 to 50 km), not both. Shown as the "Comes to you" pill and "Home visits" subtitle on the Solo pro profile, "at your home" on service rows and the cart bar, a "Home visits" card on About ("Comes to you in F-10, F-11 and F-7" / "within 8 km of G-11"), and "Home visits" in solo pro subtitles on Home and See all Popular (`discover_providers` returns `comes_to_you`). Seeded: 8 solo pros (Ayesha, Usman, Sana, Bilal, Zara, Mariam, Hira, Asad); Sana's park class and Usman's crash course are at their place. Still to do: Search filter (later), the address step in booking (Phase 6), the portal setting (later)
- Review quick tags are real: `reviews.tags` (on_time, friendly, clean, good_value; same migration), saved by Write a review. Not shown on review cards (Figma shows none)
- Real data everywhere; the only mock is payment (Membership details "Pay with" lists saved methods, then JazzCash / Easypaisa; Join opens the mocked checkout with the plan and that method)
- About: no map (the About frame has none); "Directions" opens the maps app. Hours show Today, then the days that differ from the usual hours ("Every day" when all match). Team shows first names (shops only); solo pros get Languages and a "Based in" location
- Fixed a Phase 4b bug: `listBusinessServices` asked for `category` twice, which the server rejects, so the Services tab, Cart and booking start failed on staging until this merge
- Deviations: Popular says "All time" (Figma "This week"; booking counts are all-time); the first membership plan is the dark featured card and says "Most popular" only when there are two or more plans (by sort order, no sales data); bookings round down to hundreds ("2,600+"); rating summary hidden with no reviews; review photos and business replies show under the review text (not in Figma); the cart bar shows on every tab while the cart has services, and "Ready to book?" on About when it's empty
- Decided at review: the tab row pins under the top buttons once it scrolls up to them (on the page grey; the status bar turns dark while pinned), so the tabs are always reachable. Not in Figma

Temporary: the Components dev screen (`apps/mobile/src/app/dev/components.tsx`, `features/dev/components-batch-2.tsx`) and its dev pill (`components/dev-components-button.tsx`, development builds only). Remove them when Phase 1 checks are no longer needed.

## Shared components (plan 3.2)

All built in `apps/mobile/src/components/v2` (import from `@/components/v2`), with values from App Design 2 and v2 tokens only. Old screens keep `components/ui` until each screen is rebuilt; the old code listed is what each v2 component replaces.

| Component | Node | Status | v2 code | Replaces (old code) | Notes |
|---|---|---|---|---|---|
| Nav/Bottom Bar | 1954:2722 | **done** (wired in Phase 2) | `nav-bars.tsx` (`BottomBar`) | `components/tab-bar/floating-tab-bar.tsx`, `app/(tabs)/_layout.tsx` | Phase 2 wires it and drops Explore and shrink-on-scroll |
| Nav/Group Bar | 1958:3886 | **done** (not wired) | `nav-bars.tsx` (`GroupBar`) | none | Needs a nested tab layout under `app/group/[id]` (Phase 8) |
| Screen | | **done** | `screen.tsx` | | Grey or white page, safe areas, 20pt margins |
| BackButton | | **done** | `back-button.tsx` | `components/ui/back-button.tsx` | 44pt white circle |
| PageTitle | | **done** | `page-title.tsx` | `features/profile/components/page-header.tsx` | H2 plus optional subtitle |
| Card, DarkCard | | **done** | `card.tsx` | `features/booking/components/card.tsx` | Radius 22 (large 24), 16 padding, optional press |
| Button | | **done** | `button.tsx` | `components/ui/button.tsx` | dark / lime / white / danger / ghost; rounded (radius 16, default) or pill; large 56, compact 52, small; loading, disabled |
| Pill | | **done** | `pill.tsx` | `features/home/components/category-chip.tsx`, `features/business/components/filter-chips.tsx`, `tab-pills.tsx` | limeSoft, orangeSoft, dark, lime |
| ListRow | | **done** | `list-row.tsx` (`ListRow`, `ListRowTile`, `ListCard`) | `features/profile/components/menu-card.tsx` | |
| EmptyState | | **done** | `empty-state.tsx` | | |
| TextField | | **done** | `text-field.tsx` (`TextField`, `StrengthMeter`) | `components/ui/input.tsx` | Error state not in Figma: uses the OTP error colours |
| OtpBoxes | | **done** | `otp-boxes.tsx` | `components/ui/otp-input.tsx` | Empty, active, filled, error with banner |
| Toggle | | **done** | `toggle.tsx` | `components/ui/toggle.tsx` | Dark track, lime knob |
| Checkbox | | **done** | `checkbox.tsx` (`Checkbox`, `CheckboxBox`, `CheckRow`) | | sm 22, md 24, lg 26 (checklist) |
| RadioRow | | **done** | `radio-row.tsx` (`Radio`, `RadioRow`) | | Selected radio: lime with a dark dot |
| SegmentedControl | | **done** | `segmented-control.tsx` | | Light (Bookings, Groups) and dark (Offers) |
| ProgressBar | | **done** | `progress-bar.tsx` (`ProgressBar`, `StepProgress`) | | Quiz spectrum bars are their own draggable `SpectrumBar` (`features/quiz/components/spectrum-bar.tsx`, Phase 10) |
| BottomSheet | | **done** | `bottom-sheet.tsx` | `components/bottom-sheet.tsx`, `features/support/components/titled-sheet.tsx` | Swipe, overlay tap and Android back close it; title, subtitle, footer |
| StickyActionBar | | **done** | `sticky-action-bar.tsx` | | Leave `v2Sizes.stickyBarSpace` at the bottom of the screen |
| PhotoCard | | **done** | `photo-card.tsx` | | Full-bleed with scrim; default and hero. The split photo cards (Home Popular, Group Trips list) are built with their screens |
| AvatarStack | | **done** | `avatar-stack.tsx` | `features/groups/components/avatar-stack.tsx` | sm 22, md 28, lg 30, "+N", caption |
| Stepper (extra) | | **done** | `stepper.tsx` (`Stepper`, `StepperRow`) | `features/booking/components/guests-sheet.tsx` | From the Guests sheet |
| V2Text (extra) | | **done** | `text.tsx` | `components/ui/text.tsx` | v2 text styles and colours |

Tokens and fonts: done. `v2Colors`, `v2TextStyles`, `v2Radii`, `v2Space`, `v2Sizes`, `v2Shadows`, `v2Opacity` and `v2Scrim` in `packages/shared/src/tokens/v2.ts`, beside the original tokens (unchanged, so the business portal keeps its look). New palette entries: `v2CheckBorder`, `v2ErrorBorder`, `v2DisabledBorder`. Manrope 400 to 800 was already loaded. 13 Huge Icons added for the bars and the password eye (`apps/mobile/assets/icons/v2-*.svg`, registered in `components/ui/icons.ts`); `Icon` takes a `v2Color`.

## Screens

### Onboarding `2005:3039`
| Screen | Node | Status | Existing code | Notes |
|---|---|---|---|---|
| Splash | 2005:3365 | restyle | `components/brand-splash.tsx`, `app/_layout.tsx`, `apps/mobile/app.json` | v2 is dark with the lime icon, wordmark, tagline and dashed circles. Native splash image changes too |
| Onboarding 1 | 2005:3040 | rework | `app/onboarding.tsx`, `features/onboarding/*` | Old: 4 photos with the same copy. v2: white floating-cards slides, own copy each, dark Next pill. Pager and dots reusable |
| Onboarding 2 | 2005:3138 | rework | same | "Shops and solo pros" |
| Onboarding 3 | 2005:3200 | rework | same | "Plan it together" |
| Onboarding 4 | 2005:3285 | rework | same | "Join a Group Trip"; "Get started" goes to Login or Home as guest (today opens the login sheet) |

### Sign in and sign up `2008:2992`
| Screen | Node | Status | Existing code | Notes |
|---|---|---|---|---|
| Login phone | 2008:2993 | rework | `features/auth/login-sheet-content.tsx`, `login-sheet-provider.tsx`, `login-parts.tsx` | Sheet becomes a full screen with an illustrated header, +92 field, Apple / Google / Facebook row. Behind the OTP flag |
| Login email | 2008:3065 | rework | `app/sign-in-email.tsx`, `features/auth/email-flow.ts` | Becomes the default entry. "Continue with phone" hidden by the flag |
| Code (phone) | 2008:3135 | restyle | `app/verify-code.tsx`, `features/auth/otp.ts` | Behind the OTP flag |
| Code filled | 2008:3185 | restyle | same | |
| Code wrong | 2008:3238 | restyle | same | Orange cells and an orange banner |
| Code (email) | 2008:3293 | restyle | same (`email` param) | Decide whether email codes stay at all under email + password |
| Finish signing up | 2009:3162 | restyle | `app/finish-sign-up.tsx` | Adds "Send me deals" opt-in (no profile column) |
| Finish signing up (email) | 2009:3227 | rework | `app/finish-sign-up.tsx`, `app/create-password.tsx`, `features/auth/password-screen.tsx` | Password plus strength meter move into this form. Flow becomes email → this form (no code step, no separate Create password) |
| Face ID | 2009:3308 | rework | `app/face-id.tsx`, `features/auth/biometrics.ts` | Adds "Use a passcode instead": no passcode screens exist |
| Enter password | 2009:3347 | restyle | `app/enter-password.tsx` | "Welcome back", email chip with Change |
| Forgot password | 2009:3399 | restyle | `app/forgot-password.tsx` | |
| Reset link sent | 2009:3438 | restyle | `app/forgot-password.tsx` (sheet) | Sheet becomes a full screen. `app/reset-password.tsx` has no v2 frame |
| Sheet: Allow location | 2009:3485 | rework | `features/permissions/onboarding-permissions.tsx`, `permission-sheet.tsx` | "Choose an area instead" needs an area picker (reuse the Where sheet) |
| Sheet: Notifications | 2009:3722 | restyle | same | "Not now" replaces Skip |
| Sheet: Login to book | 2009:3958 | rework | `features/auth/login-sheet-provider.tsx`, `sign-in-flow.ts`, `guest-mode.ts` | Needs a context (book / save / join) and an email field. Return-after-sign-in already works |

### Home `1955:3362` and See all `1955:3363`
| Screen | Node | Status | Existing code | Notes |
|---|---|---|---|---|
| Home | 1988:3862 | rework | `app/(tabs)/home.tsx`, `features/home/*` | New header (greeting, city, chat, heart, search with filter), category icon row, "Coming up" card, 4-tab bar |
| Home full scroll | 1988:3572 | rework | same | v2 sections: Coming up, quiz, Popular near you (shops + solo pros), Top pros, Group Trips, Just for you, Invite banner. Old Popular activities, Top Hosts, More to explore, Local fun, Must-trys go |
| Popular near you | 1989:3576 | rework | `app/see-all/[section].tsx`, `features/see-all/sections.ts` | Chips All / Shops / Solo pros / Open now; Shop or Solo pro pill. "Open now" needs hours logic |
| Top pros | 1989:3724 | rework | same (`api.catalog.topHosts`) | Hosts become solo pros; booking count and Verified pill |
| Group Trips | 1989:3862 | new | none | Real data (`group_trips` RPC); cards open Tour detail (Phase 9, on staging) |
| Just for you | 1989:3974 | new | none | Real data (`just_for_you` RPC) |

### Search and filters `2003:2918`
| Screen | Node | Status | Existing code | Notes |
|---|---|---|---|---|
| Search | 2003:2919 | rework | `app/search.tsx`, `features/search/recent-searches.ts` | Live suggestions while typing (no endpoint: mock) |
| Results | 2003:3005 | rework | `app/search-results.tsx`, `features/search/*` | Quick chips, result count, Shop / Solo pro cards. Host mode becomes a solo-pro filter |
| No results | 2003:3123 | rework | `app/search-results.tsx` | "Recommend a place" call to action, Clear filters |
| Filters | 2003:3176 | rework | `app/filters.tsx`, `features/search/filters.ts` | New category set, Where / When / Language rows, "Solo pros only", live "Show N results" |
| Filters full scroll | 2003:3298 | rework | same | Price becomes one "Up to" slider; rating becomes chips |
| Sheet: Where | 2003:3432 | rework | `app/filters.tsx`, `components/picker-sheet.tsx` | Current location, saved Home area, Done |
| Sheet: When | 2003:3587 | rework | `app/filters.tsx`, `components/range-calendar.tsx` | Single day instead of a range |
| Sheet: Language | 2003:3952 | rework | `app/filters.tsx` | Multi-select; filter state and API take an array |

### Business details `1990:3572`
| Screen | Node | Status | Existing code | Notes |
|---|---|---|---|---|
| Popular tab | 1990:3573 | restyle | `app/business/[slug]/index.tsx`, `features/business/components/*` | Data already there |
| Services tab | 1990:3680 | restyle | same, `filter-chips.tsx` | Chips with counts |
| Membership tab | 1990:3793 | restyle | same, `plan-card.tsx` | "Most popular" from sort order or a new column |
| Reviews tab | 1990:3884 | restyle | same, `review-item.tsx` | Rating bars (stats already returned) |
| About tab | 1991:3602 | rework | `features/business/components/about-section.tsx` | Adds hours and Team; map removed; sticky Book now bar |
| Membership details | 1991:3758 | rework | `app/membership/[id].tsx`, `app/memberships.tsx` | Pay-with list and Join button on the page. Payment mocked |
| Write a review | 1991:3827 | rework | `app/business/[slug]/review.tsx` | Quick tag chips (no `reviews.tags`; mock or column) |
| Solo pro profile | 1991:3898 | rework | `app/host/[id].tsx`, `features/host/*` | Business-page layout with Services / Portfolio / Reviews / About, CNIC verified and "Comes to you" pills. Needs `provider_type`, verification, home-visit flag, portfolio |

### Booking flow `1993:3433`
| Screen | Node | Status | Existing code | Notes |
|---|---|---|---|---|
| Confirm booking | 1993:3570 | restyle | `app/booking/confirm.tsx`, `features/booking/*` | Dark business card, Date / Start / Ends boxes |
| Confirm booking full scroll | 1993:3434 | restyle | same | |
| Sheet: Pick a day | 1994:3437 | restyle | `features/booking/components/date-sheet.tsx` | |
| Sheet: Pick a time | 1994:3675 | rework | `features/booking/components/time-sheet.tsx` | Grid grouped Morning / Afternoon / Evening |
| Sheet: Guests | 1994:3850 | restyle | `features/booking/components/guests-sheet.tsx` | Pets dropped |
| Sheet: Notes | 1994:4025 | restyle | `features/booking/components/notes-sheet.tsx` | Quick chips; limit 300 |
| Sheet: Payment method | 1994:4182 | rework | `features/booking/components/payment-sheet.tsx`, `features/payment-methods/*` | Saved methods and Moment wallet instead of generic types. Mocked |
| Sheet: Coupon | 1994:4358 | restyle | `features/booking/components/coupon-sheet.tsx` | |
| Booking confirmed | 1994:4521 | rework | `features/booking/components/success-sheet.tsx` | Full dark screen; Add to calendar needs `expo-calendar` (not installed); Share with group needs Groups v2 |

### Bookings `1995:3181`
| Screen | Node | Status | Existing code | Notes |
|---|---|---|---|---|
| Bookings | 1995:3182 (M) | rework | `app/(tabs)/bookings.tsx`, `app/all-bookings.tsx`, `features/bookings/*` | Upcoming / Past / Cancelled, Next booking hero, status pills, cart in header. Today: rows per business with unread counts |
| Empty | 1995:3300 (M) | restyle | `app/(tabs)/bookings.tsx` | |
| Filter sheet | 1995:3393 (M) | rework | `app/all-bookings.tsx` | Filter by Shops / Solo pros / Group trips: needs `provider_type` |
| Cart | 1995:3492 (M) | rework | `app/cart.tsx`, `features/business/cart.ts` | Cards per provider with time and Checkout. **Decision needed:** unpaid bookings or drafts with a chosen time |
| Cart empty | 1995:3591 (N) | restyle | `app/cart.tsx` | |
| Booking details | 1996:3527 | rework | `app/reservation/[id].tsx` | Checked via the full scroll frame. Status banner, dark card, Directions, Message / Call / Calendar |
| Booking details full scroll | 1996:3401 | rework | same | |
| Chat with provider | 1996:3638 (M) | restyle | `app/chat/[businessId].tsx`, `features/chat/*` | "Usually replies in" needs data or mock |

### Bucket List `1999:3161`
| Screen | Node | Status | Existing code | Notes |
|---|---|---|---|---|
| Lists | 1999:3162 (M) | rework | `app/bucket-list/index.tsx`, `features/bucket-list/*` | Grid of collage cards, Shared / Private, New list tile |
| Empty | 1999:3240 (N) | restyle | `app/bucket-list/index.tsx` | |
| List detail | 1999:3281 (M) | rework | `app/bucket-list/[id].tsx` | Cover, shared-with, type chips, "Start a plan" (Groups v2) |
| Save: choose | 2000:3180 (M) | restyle | `features/bucket-list/bucket-sheets.tsx` | "Suggest to a group" replaces "Add to Groups" |
| Save: pick a list | 2000:3435 (N) | restyle | same | |
| Save: new list | 2000:3690 (N) | restyle | same, `components/name-sheet.tsx` | Maybe a private / shared toggle |
| Save: saved | 2000:3933 (N) | restyle | same | |
| List options | 2000:4171 (M) | rework | `app/bucket-list/[id].tsx` | One sheet; "Invite to edit" needs collaborators (mock) |
| Rename | 2000:4320 (N) | restyle | same | |
| Delete | 2000:4438 (N) | restyle | same | |

### Groups `1969:3842`

**Phase 8 plan: carried over from Bucket List (Phase 7)**
- **Invite to edit** (List options 2000:4292, **done in 8b**): friends who can add and remove places in a list. Needs a `bucket_list_members` table (list, user, role, invited_by) with RLS so members read and edit the list's items, an invite flow (pick group members or friends), and read access to shared lists by `share_token`. Replaces `inviteToEdit` and `listCollaborators` in `features/bucket-list/mock.ts`; the faces on the List detail cover then show the members
- **Shared with <group>** (List detail 1999:3281, "6 places · Shared with Weekend Hikers", **done in 8b**): share a list to a group from "Share" on Plan it with your crew (1999:3162). Needs a list-to-group link (e.g. `bucket_lists.group_id` or a share table) so the cover reads "Shared with <group name>" and group members see the list; "Start a plan" (1999:3281) and "Suggest to a group" (2000:3180) then wire to group plans and suggestions (replaces `shareToGroup`)

| Screen | Node | Status | Existing code | Notes |
|---|---|---|---|---|
| Groups home | 1969:3843 | rework | `app/(tabs)/groups.tsx` | My Groups / Group Trips segment, Coming up hero, rich rows with plan status |
| New user | 1979:4316 | rework | `app/(tabs)/groups.tsx`, `app/group/intro.tsx` | Create, Join with invite code (no API), Popular public groups |
| Discover public | 1977:4443 | new | (`api.groups.findMatching`, `requestToJoin` exist) | Needs a public-groups query and privacy columns |
| Group Trips tab | 1977:4327 | new | none | Trip cards; mock |
| For you | 1972:3873 | rework | `app/group/[id]/index.tsx`, `features/groups/queries.ts` | Reuses `group_recommendations` RPC; fit score and vote are new |
| Suggestions | 1973:3910 | new | (closest: `group_likes`) | Suggestions and votes |
| Plans | 1973:4017 | new | none | Mock |
| Plan detail | 1973:4131 | new | none | Mock |
| Checklist | 1974:4044 | new | none | Assignees, reminders; mock |
| Split payment | 1974:4167 | new | none | Mocked payments |
| Chat | 1974:4248 | rework | `app/chat/[businessId].tsx`, `features/chat/*` | Group route, sender names, plan card, poll message. Group conversation already exists in the DB |
| Members | 1976:4114 | rework | `features/groups/components/members-sheet.tsx`, `invite-sheet.tsx`, `app/group/[id]/settings.tsx` | Full tab; absorbs settings |
| Join requests | 1979:4407 | new | (status `requested` exists) | Approve / Decline API, verification, match score (mock) |
| Create 1 Basics | 1976:4226 | rework | `app/group/new.tsx` | 3-step wizard, type grid (needs `groups.type`) |
| Create 2 Interests | 1976:4321 | new | (`groups.interest_tag_ids`, `tags` exist) | Needs a tag seed |
| Create 3 Privacy | 1976:4400 (N) | rework | `app/group/[id]/settings.tsx` | Needs privacy columns |
| Create plan | 1977:4167 | new | none | Mock |
| Suggest to a group sheet | 1977:4265 | rework | `features/groups/components/group-picker-sheet.tsx` | Single select plus note; writes a suggestion, not a like |
| Join from invite | 1979:4248 | rework | `app/(tabs)/groups.tsx` (`answerInvite` alert) | Full screen; needs a deep-link route for `invite_token` |

### Group Trips `2011:2434`
| Screen | Node | Status | Existing code | Notes |
|---|---|---|---|---|
| Tour detail | 2011:2582 (N) | rework | `app/experience/[id]/index.tsx`, `features/experience/timeline.tsx` | Itinerary timeline reusable; needs dates, seats left, organiser type, per-day plan |
| Tour detail full scroll | 2011:2435 (N) | rework | same | |
| Book seats | 2012:2446 (N) | rework | `app/booking/confirm.tsx`, `features/booking/components/guests-sheet.tsx` | Solo or with group, each pays or one pays. Mocked |
| Seats booked | 2012:2524 (N) | restyle | `features/booking/components/success-sheet.tsx` | Adds the trip group call to action |
| Trip group (hosted) | 2012:2588 (N) | new | none | Tour-to-group link, official host role |

### Adventure Quiz `1981:3551`
Built in Phase 10 (see the progress table and Phase 10 notes). Was: 6 questions, 6 traits, 6 badges.

| Screen | Node | Status | Existing code | Notes |
|---|---|---|---|---|
| Intro | 1981:3552 | restyle | `features/quiz/components/quiz-intro.tsx`, `app/quiz.tsx` | |
| Statement question | 1981:3613 | new | none | 7-point agree scale (new question kind) |
| Picture question | 1981:3674 | rework | `features/quiz/components/answer-cards.tsx` | 2x2 grid, section progress; weights move to spectrums |
| Halfway | 1982:3556 | new | none | Needs saved progress |
| Building your type | 1982:3605 | rework | `features/quiz/components/quiz-analyzing.tsx` | |
| Result | 1982:3660 | rework | `features/quiz/components/quiz-result.tsx` | Type name, 4 spectrum bars |
| Does this feel like you | 1983:3559 | new | none | Drag spectrum bars; save adjusted type |
| All 16 types | 1983:3637 | new | none | Names are placeholders (open decision) |
| Adventure stats (Menu) | 1983:3762 | rework | `app/me/badge.tsx`, `features/profile/badge.ts` | Level, spectrum bars, drift note |
| Group personality | 1983:3881 | new | none | |

Questions go in a data file (plan Phase 10), not hardcoded in screens.

### Recommend a place `2010:2451`
| Screen | Node | Status | Existing code | Notes |
|---|---|---|---|---|
| Type | 2010:2452 | **done** (Phase 12) | `app/recommend/index.tsx` | Business or solo pro. "Rs 500 off" from config |
| Details | 2010:2502 | **done** (Phase 12) | `app/recommend/details.tsx` | `place_recommendations` with the new columns (migration 049) |
| Category sheet | 2010:2571 | **done** (Phase 12) | `app/recommend/details.tsx` | |
| Thanks | 2010:2667 | **done** (Phase 12) | `app/recommend/thanks.tsx` | Initial tile instead of a photo |

### Menu `2013:2388`
| Screen | Node | Status | Existing code | Notes |
|---|---|---|---|---|
| Menu | 2013:2625 | rework | `app/(tabs)/profile.tsx`, `features/profile/components/menu-card.tsx` | Tab renamed Menu; dark profile card, tiles |
| Menu full scroll | 2013:2389 | rework | same | "Your stuff", "Moment for business" sections |
| Profile | 2014:2534 | rework | `app/me/index.tsx` | Bio, counts, verify card, type card |
| Personal information | 2014:2617 | rework | `app/me/edit.tsx` | Adds date of birth and language |
| Notifications | 2014:2703 | rework | `app/notifications.tsx` | Filter chips, Mark all read, grouped |
| Wallet | 2014:2779 | rework | `app/wallet.tsx`, `features/wallet/*` | Add money, Withdraw, inline transactions. Mocked |
| Payment methods | 2015:2542 | restyle | `app/payment-methods.tsx`, `features/payment-methods/*` | Adds Moment wallet row |
| Payment methods empty | 2015:2615 | rework | same | Inline picker; adds Apple Pay (not in `PAYMENT_METHODS`) |
| Add card | 2015:2675 | rework | `features/payment-methods/components/add-method-sheet.tsx` | Sheet becomes a screen with card preview |
| Offers | 2015:2738 | rework | `app/offers.tsx`, `features/offers/*` | Coupons / Referrals segments; "Up to 60%" from config |
| Invite friends | 2015:2796 | rework | `app/invite.tsx`, `features/referrals/*` | Share buttons, stats, inline invites |
| Privacy and sharing | 2015:2876 | rework | `app/privacy.tsx` | Inline toggles; different settings |
| Get help | 2016:2560 | rework | `app/help.tsx`, `app/support.tsx`, `features/support/*` | Search, topic chips, inline answers |
| Give us feedback | 2016:2638 | rework | `app/feedback.tsx` | Topic chips, rating, screenshot |
| Feedback sent | 2016:2703 | new | (today a toast) | |
| Follow us | 2016:2738 | rework | `features/profile/components/follow-us-sheet.tsx` | Full screen; YouTube missing in `app.social_links` |
| List your business | 2016:2811 | new | none | |
| Privacy policy | 2016:2875 | restyle | `app/legal/[type].tsx` | |
| Terms | 2016:2919 | restyle | `app/legal/[type].tsx` | |

Screens with no v2 frame: `app/get-started.tsx` was removed in Phase 12 (nothing linked to it); `app/reset-password.tsx` stays (deep-link target). Kept and restyled in v2 in Phase 11a: `app/me/verify.tsx`, `app/memberships.tsx`; Phase 11b: `app/support.tsx` (support chat). `app/coming-soon.tsx` was removed in 11b (no links left).

## Data (plan section 7)

| Table | Status | Details |
|---|---|---|
| `groups` | exists, needs new columns | Has `visibility` (private/public), `interest_tag_ids`, dates, `invite_token`. Add: `type`, `requires_approval`, `women_only`, `verified_only`, `hide_phone` |
| `group_members` | exists | `role` (owner/admin/member) and `status` (invited/requested/active/left) |
| `group_join_requests` | missing | `group_members.status = 'requested'` already models a request; a separate table is only needed for a note, decided_by, or decided_at |
| `group_messages` | exists (as `conversations` type `group` + `messages`) | One conversation per group already. Polls and plan cards in chat need a message kind or attachment type |
| `plans` | missing | |
| `plan_options` | missing | |
| `plan_votes` | missing | Suggestion votes also need a home (can grow from `group_likes`) |
| `checklist_items` | missing | |
| `split_payments`, `split_shares` | missing | Mocked for now |
| `tours` | done (Phase 9) | Tours are `listings` (type `experience`), `slots` (capacity, seats_booked) and `listing_itinerary_steps` with `day_from` / `day_to`; no new tour tables (migration 046) |
| `tour_days` | missing | `listing_itinerary_steps` has steps, not days |
| `tour_seats` / `tour_bookings` | missing | `bookings` has `guest_count`, `slot_id` and `group_id`; payer mode is missing |
| Trip group link to `groups` | missing | Needs `groups.tour_id` (or similar) and a host/official role |
| `bucket_lists` | exists, needs new columns | Has `name`, `share_token`. Add: `visibility` (private/shared), optional `cover_url`; collaborators table for "Invite to edit" |
| `bucket_list_items` | exists | Holds a listing or a business; tour items depend on the tours decision |
| `quiz_results` | exists, needs new columns | Has `trait_scores` jsonb, `badge_id`, `completed_at` (= taken_at). Add: four spectrum scores (`pace`, `setting`, `company`, `style`), `type_code`, `adjusted`. Also: `quiz_question_kind` needs a `statement` value; `badges` needs the 16 types; answer weights move to spectrums |
| `place_recommendations` | **done** (Phase 12, migration 049) | Added `provider_type` (shop/solo_pro), `area`, `contact_handle` (Instagram); `city` optional |
| `provider_type` on providers | **added** (Phase 4a, new column) | `businesses.kind` is enum `business_kind` (`host`, `operator`, `venue`). Natural mapping: host → solo_pro, venue → shop, operator → tour_company, but `operator` also covers workshop studios. Decide: new column or rename the enum |

Other data gaps found on the screens: `reviews.tags`, a "deals opt-in" and date of birth on profiles, a home-visit flag on services or providers, portfolio media for solo pros, solo-pro verification (only `business_private.verified_at` exists), a "most popular" flag on membership plans, categories Tutoring / Fitness / Repairs, and config keys for the first-booking offer and the recommend reward.

## Offers in config

- Done in Phase 4a: `offers.first_booking_discount_pct` (60) drives the promo copy; `referrals.reward_amount` is Rs 1,000; `recommendations.reward_amount` (Rs 500) is in config and `useAppSettings` (the Recommend screen reads it in its phase).
- Done in Phase 12: the 50000 fallback is gone; the recommend reward shows on Recommend Type when config has it.

## What v2 removes

- **Explore map:** the `explore` tab and its handler in `app/(tabs)/_layout.tsx`, `app/(tabs)/explore.tsx`, `app/map.tsx`, `features/explore/*`, `components/map-fallback.tsx`. Links to `/map` in `app/(tabs)/bookings.tsx:75`, `app/memberships.tsx:72`, `app/me/badge.tsx:69`, `app/group/[id]/index.tsx:170`. `exploreStore` imports in `app/search.tsx`, `app/filters.tsx`, `app/group/[id]/index.tsx`. `react-native-maps` in `features/business/components/about-section.tsx` (v2 About has no map). The `react-native-maps` dependency and Maps env (`lib/env.ts`) can go once nothing uses them.
- **Experiences:** `app/experience/[id]/*` (index, photos, reviews), `features/experience/*`, `app/booking/dates/[listingId].tsx`, the `'slot'` draft kind in `features/booking/draft.ts`, `features/booking/components/slot-card.tsx` and `host-line.tsx`, `app/listing/[id].tsx` (redirects experiences), `api.catalog.popularActivities` and the `explore` section in `features/see-all/sections.ts`, experience-era `CATEGORY_GROUPS`. Some of this (timeline, slot booking) may be reused for Group Trips.
- **Hosts:** `app/host/[id].tsx`, `features/host/*`, `features/home/components/host-card.tsx`, `api.catalog.topHosts`, `searchHosts` in `features/search/mock.ts`, `staff_members.is_host`. Replaced by solo pros.
- **Inbox tab:** there is no Inbox tab in the current navigation (chat lives under Bookings). Nothing to remove.
- **Old Groups:** Group Match (`features/groups/components/match-deck.tsx`, match queries and API, `group_match_requests`, `group_matches` RPC, `is_open_to_match`), Liked by group (`liked-card.tsx`, `group_likes`, `likes_visibility`), the intro collage (`app/group/intro.tsx`, `features/groups/intro-seen.ts`), the single-scroll group page.
- **Profile tab** becomes Menu; `app/get-started.tsx` has no v2 frame.

Per plan section 4: unlink these from navigation first and leave a note where code stays for later; delete only when nothing references it.

## Business portal changes for later (not part of this plan)

- **Provider type:** onboarding (`apps/web/src/app/business/(auth)/onboarding/type/page.tsx`) offers Host or Business (→ `host`, `operator`, `venue`). It needs Shop / Solo pro / Tour company, with `create_business` and the category groups' `business_kind` mapping updated to match.
- **Solo pros:** the business is the person. Needs CNIC verification, a home-visit option ("Comes to you"), portfolio photos, and no staff/host split (`staff_members.is_host` goes away).
- **Listing wizard** (`apps/web/src/features/listing-wizard/*`) is built around experiences (idea step, itinerary, slots). Shops and solo pros list services; experiences become Group Trips.
- **Tour companies and solo guides:** create and manage Group Trips (dates, seats, per-day plan, price per person, payer mode) and the hosted trip group (Figma reference frame `2012:2674` on App Design 2).
- **Bookings in the portal:** group bookings, split payments and seat bookings.
- **Smaller:** categories Tutoring / Fitness / Repairs, membership "most popular" flag, review tags, a "usually replies in" stat for chat, and super admin handling of place recommendations (business or solo pro).

## Decisions (Nabeel, 2026-12-03)

1. **Provider type:** add `provider_type` as a NEW column (`shop` / `solo_pro` / `tour_company`), backfilled from `businesses.kind`: `host` → `solo_pro`, `venue` → `shop`, `operator` → `tour_company`. Keep `kind` for now so the business portal keeps working.
2. **Group Trips:** reuse `listings`, `slots` and `listing_itinerary_steps`. Add only what is missing: multi-day days, payer mode, and the trip group link. No separate tours booking engine.
3. **Cart:** drafts with a chosen time, no hold. Re-check availability at checkout.
4. **Email code screen:** keep it, behind the same feature flag as phone / OTP.
5. **Passcode:** no custom passcode. "Use a passcode instead" uses the device passcode fallback of `expo-local-authentication`.
6. **Add to calendar:** add `expo-calendar`.
7. **Removals:** remove the screens v2 explicitly drops (Explore map, experience detail, host profile, Group Match and likes) from the app. For any other old screen without a v2 frame, list it with a recommendation first and remove nothing until Nabeel decides (list below).
8. **Offers** (do this when we reach those screens): move "60% off" to config, set the invite reward to Rs 1,000, and add the Rs 500 recommend reward to config.

### Old screens without a v2 frame (awaiting a decision; nothing removed)

| Screen | What it is | Recommendation |
|---|---|---|
| `app/get-started.tsx` | Profile guide that talks about the Explore map and hosts | **Removed** in Phase 12 |
| `app/all-bookings.tsx` | Booking history with a date filter | Remove once Bookings v2 has its Past / Cancelled tabs and filter sheet |
| `app/create-password.tsx` | Separate password step for new email users | Remove once Finish signing up (email) holds the password field |
| `app/group/intro.tsx` | Groups intro collage | Remove. Replaced by the Groups "New user" state |
| `app/group/[id]/settings.tsx` | Group settings page | Remove once the Members tab and Create 3 Privacy absorb its settings |
| `app/listing/[id].tsx` | Redirect for old `/listing/<id>` links | Keep, but send every listing to its business page (old shared links) |
| `app/reset-password.tsx` | Target of the reset email link | Keep and restyle in v2 style (no frame, but the flow needs it) |
| `app/me/verify.tsx` | Identity verification (mocked) | Keep and restyle: verified-only groups and "CNIC verified" pills need it |
| `app/memberships.tsx` | The user's memberships list | Keep and restyle; link it from Menu (the plan lists membership under Profile) |
| `app/support.tsx` | Chat with Moment support | Keep and restyle: Get help's "Chat with Moment support" card opens it |
| `app/coming-soon.tsx` | Placeholder for unbuilt links | **Removed** in Phase 11b |
