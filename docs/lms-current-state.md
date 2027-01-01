# SuperDads Alliance LMS — Current State Audit (Phase 0)

**Audit date:** 2027-01-01  
**Repository:** `/home/antigravity/academy-lms` (`superdads-lms`)  
**Blueprint reference:** `TagMango-LMS-Architecture-Blueprint-2027-01-01` (`01-module-catalogue.md` .. `05-antigravity-handoff.md`)

---

## 1. Stack, Runtime & Deployment Inventory

| Layer | Observed Implementation | File / Config Evidence |
|---|---|---|
| Frontend framework | React `19.3.1`, TypeScript `~7.1.2`, Vite `^8.4.5`, Tailwind CSS `^4.3.5`, React Router `^7.18.8` | `package.json`, `src/App.tsx` |
| Icons & Media SDK | `lucide-react` `^1.96.0`, `@vimeo/player` `^2.30.4` | `package.json`, `src/components/ProtectedVimeoPlayer.tsx` |
| Client SDK | `@supabase/supabase-js` `^2.121.0` | `package.json`, `src/lib/supabase.ts` |
| Backend / DB / Auth | Supabase (PostgreSQL + Auth + Storage + 7 Deno Edge Functions) | `supabase/migrations/001`..`008`, `supabase/functions/*` |
| Hosting / CI | GitHub `main` + Vercel auto-deploy | `supabase/.temp/linked-project.json` |
| Automated Tests | **None** (`package.json` has `dev`, `build`, `lint`, `preview`; no unit/integration test runner configured yet) | `package.json` |

### Baseline Checks Run (2027-01-01)
- `npm run lint` (`oxlint`): **Exited 0** — 0 errors, 6 warnings (`react/set-state-in-effect` in `ProtectedVimeoPlayer.tsx`, `ProtectedAudioPlayer.tsx`, `OfferCheckoutPage.tsx`; `react-hooks/exhaustive-deps` in `OfferCheckoutPage.tsx`; `no-unused-vars` in `supabase/functions/sync-access/index.ts`; `only-export-components` in `SdaContext.tsx`).
- `npm run build` (`tsc -b && vite build`): **Exited 0** — built `dist/assets/index-gSaTyHvd.js` (543.72 kB) in 1.24s.
- Environment secret presence (checked by name only): `SUPABASE_ACCESS_TOKEN=true`, `VERCEL_TOKEN=true`; `VITE_SUPABASE_URL=false`, `VITE_SUPABASE_ANON_KEY=false`, `RAZORPAY_KEY_ID=false`, `RAZORPAY_KEY_SECRET=false` in the local shell (production env vars live on Vercel/Supabase).

---

## 2. Database Schema & Migrations Inventory

| Migration | Tables / Columns Created | Status |
|---|---|---|
| `001_sda_phase1_schema.sql` | `profiles`, `contacts`, `courses`, `modules`, `lessons`, `flipbook_resources`, `memberships`, `offers`, `offer_payment_plans`, `offer_items`, `coupons`, `countdown_timers`, `checkout_pages`, `orders`, `entitlements`, `lesson_progress`, `webhook_events`, `is_admin()`, RLS policies | Applied in prior session |
| `002_sda_phase2_3_schema.sql` | Phase 2/3 tables (community, affiliates, assignments, certificates, gamification, automations) | Applied in prior session |
| `003_sda_live_auth_crm_comms.sql` | `handle_new_user()` trigger (auto-bootstrap first user as `admin`), `integration_settings`, `communication_logs` | Applied in prior session |
| `004_sda_live_community_aws_s3.sql` | `community_groups`, `community_posts`, `s3_audio_key`, `s3_pdf_key` | Applied in prior session |
| `005_sda_module1_2_branding_offers.sql` | `site_settings`, `sda-public-assets` bucket, `checkout_pages` rich fields (`highlights`, `cta_text`, `allow_coupons`, `show_timer`, `timer_deadline`) | Applied in prior session |
| `006_sda_module3_curriculum_builder.sql` | `lessons.drip_day`, `lessons.assignment_prompt` | Applied in prior session |
| `007_sda_module3_lesson_resources.sql` | `lessons.media_url`, `lessons.article_content`, `lessons.resources`, `community_resources` | Applied in prior session |
| `008_sda_coupons_events_zoom_demio.sql` | `coupons.is_secret_key`, `live_events`, `integration_settings` seeds for `zoom` and `demio` | Applied in prior session |

---

## 3. Critical Architectural Findings vs. Blueprint

1. **Entitlements Multi-Source Defect (P0 Blocker in `001_sda_phase1_schema.sql` & `admin-grant-access`):**
   - `public.entitlements` has `UNIQUE(user_id, course_id)`. A learner **cannot** hold two separate grants (e.g. Offer A + Offer B, or Admin Grant + Paid Order) for the same course!
   - `admin-grant-access/index.ts` revokes by `eq('user_id', targetUserId).in('course_id', courseIds)` without scoping to `offer_id` or `source_id`, which revokes access even if another valid grant exists.
   - `entitlements` lacks `starts_at`, `expires_at`, `source_type` (`order | admin | free_signup | subscription`), `source_id`, `organization_id`, and there is no `enrollments` table to anchor drip scheduling (`drip_anchor_at`).
2. **Organization Boundary (P0):**
   - Single-tenant today; no explicit `organization_id` column or `organizations` / `organization_members` / `audit_logs` tables yet.
3. **Client-Side State Fallback Mixing Live & Seed Data (`SdaContext.tsx`):**
   - `SdaContext.tsx` initializes `courses`, `offers`, `events`, `communityGroups`, `posts`, `certificates`, `automations` with `sdaService.get*()` synthetic seed fixtures when Supabase isn't configured or returns 0 rows. For production safety, live and synthetic fixtures must be cleanly separated and entitlement resolution must run server-side.
4. **Payment Fulfillment & Transactionality (`create-order`, `verify-payment`, `razorpay-webhook`):**
   - `verify-payment` updates `orders`, `contacts`, `entitlements`, and calls CRM webhook inline without a single DB transaction or `outbox_events` table.
   - `razorpay-webhook` only handles `refund.processed` and does not handle `payment.captured` / `order.paid` / `subscription.charged` reconciliation.
5. **Edge Function `send-communication`:**
   - Logs to `communication_logs`, but does not check contact suppression/unsubscribed status before dispatch.
6. **Events, Community, Messaging, Scheduler:**
   - `live_events` table exists (`008`), but `event_registrations`, `attendance_intervals`, and automated Zoom/Demio sync + reminder scheduling are missing.
   - `community_posts` exists, but comments, moderation, announcement-only room enforcement, and post Scheduler (`scheduled_posts`) are missing or client-only.
