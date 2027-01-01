# SuperDads Alliance LMS — Phased Implementation Plan

**Last updated:** 2027-01-01  
**Principle:** Fix foundational P0 architecture defects before adding dependent modules. Every vertical slice includes safe migration, server-side authorization/logic, staff/member UI, and automated tests.

---

## Phase Status Overview

| Phase | Scope | Status | Key Gate / Deliverable |
|---|---|---|---|
| **Phase 0** | Repository audit, gap register, decisions, baseline checks | **Completed** | `docs/lms-current-state.md`, `docs/lms-feature-gap-register.csv`, `docs/lms-decisions.md`, `docs/lms-implementation-plan.md` |
| **Phase 1** | Identity, organization boundaries, multi-source grants & enrollments | **In Progress (Current Slice)** | Safe migration `009_sda_phase1_entitlements_foundation.sql`, `resolve_course_access` SQL/RPC, updated `admin-grant-access` & `get-signed-media`, unit/integration tests for multi-grant & revocation |
| **Phase 2** | Authorized private media, durable progress, assignment persistence, 4-mode drip | Pending (after Phase 1) | Private S3/storage signed access, `enrollments.drip_anchor_at`, persisted `assignment_attempts` |
| **Phase 3** | Transactional Razorpay fulfillment, inbox/outbox, atomic coupon redemption, refunds | Pending (after Phase 2) | Webhook `payment.captured` + `refund.processed` preserving independent grants |
| **Phase 4** | Customer administration, staged CSV import, suppression & essential email | Pending (after Phase 3) | Persistent suppression list enforced at dispatch & import |
| **Phase 5** | Events, DB-persisted registrations, Zoom/Demio sync, attendance intervals, reminders | Pending (after Phase 4) | Separate registration vs attendance, reminder revision cancellation |
| **Phase 6** | Community comments/moderation, announcement rooms, post Scheduler | Pending (after Phase 5) | Server-enforced room permissions & idempotent scheduled post worker |
| **Phase 7** | Broadcasts, WhatsApp templates & Path automation | Pending (after Phase 6) | Audience deduplication, exclusion precedence, dry-run preview |
| **Phase 8** | Storefront, versioned pages, persisted certificates, reconciled analytics | Pending (after Phase 7) | Draft/publish separation, CSV reconciliation |
| **Phase 9** | External-app registry & scoped SSO (`Activation Hub`, `EL`, `Era`) | Pending (after Phase 8) | Short-lived SSO exchange without credentials in URLs |
| **Phase 10** | Migration rehearsal, backup/restore verification, controlled cutover | Pending (after Phase 9) | Verified restore & reconciliation sign-off |

---

## Immediate Next Slice: Phase 1 Vertical Slice (Multi-Source Grants & Enrollments)
1. **Database (`009_sda_phase1_entitlements_foundation.sql`):**
   - Create `public.organizations` (seeded with default `'superdads-alliance'` org) and `public.audit_logs`.
   - Upgrade `public.entitlements` to support **multiple independent grants per user & course** (`source_type`, `source_id`, `starts_at`, `expires_at`, `organization_id`), replacing `UNIQUE(user_id, course_id)` with partial/source-scoped uniqueness (`(user_id, course_id, source_type, source_id)`).
   - Create `public.enrollments` (`user_id`, `course_id`, `first_eligible_at`, `drip_anchor_at`, `state`, `completed_at`) separate from `entitlements`.
   - Create server-side `public.resolve_course_access(p_user_id UUID, p_course_id UUID)` and `public.grant_course_entitlement(...)` / `public.revoke_entitlement_source(...)` SQL functions.
2. **Edge Functions:**
   - Update `admin-grant-access` to grant/revoke **by source (`offer_id` / `admin`)** and write to `audit_logs`, never revoking unrelated grants.
   - Update `get-signed-media` to check `starts_at <= now()` and `(expires_at IS NULL OR expires_at > now())`.
3. **Tests:**
   - Add Vitest (or Node built-in `node:test`) automated test suite verifying AC-03 (two grants -> revoke one -> access preserved), AC-04 (expired short grant + lifetime grant -> access preserved), AC-05 (hidden offering -> existing grant preserved), and AC-06 (no grant -> free preview only).
