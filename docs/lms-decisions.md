# SuperDads Alliance LMS — Architecture Decisions (Phase 0)

**Date:** 2027-01-01  
**Author:** Senior Architect & Lead Engineer  
**Status:** Active

---

## ADR-0001: Preserve Existing React + Vite + Supabase + Vercel Stack
- **Decision:** Keep the existing React 19 + TypeScript + Vite + Tailwind + Supabase (PostgreSQL, Auth, Storage, Deno Edge Functions) + Vercel stack rather than introducing a separate Node/Express backend or resetting the database.
- **Consequences:** All server-side invariants, transactional fulfillment, and entitlement resolution will live in PostgreSQL functions (PL/pgSQL) + RLS + Supabase Edge Functions.

## ADR-0002: Explicit Organization Boundary (Single Org First)
- **Decision:** Introduce `public.organizations` (seeded with `SuperDads Alliance`, id `'00000000-0000-0000-0000-000000000001'`) and attach `organization_id` to core business tables with safe defaults so multi-org expansion is clean without building creator SaaS billing or marketplace wallets.

## ADR-0003: Separate Course, Offering, Order, Payment, Grant, and Enrollment
- **Decision:**
  - `courses`: learning content only.
  - `offers` / `offer_payment_plans` / `offer_items`: commercial packages. Hiding an offer (`is_active = false`) hides it from discovery/purchase but **never** revokes existing grants.
  - `orders`: immutable price/discount/tax/buyer snapshot.
  - `entitlements` (Grants): traceable source of access (`source_type`: `'order' | 'admin' | 'free_signup' | 'subscription'`, `source_id`, `starts_at`, `expires_at`, `revoked_at`). Multiple active grants may unlock the same `course_id` for the same `user_id`.
  - `enrollments`: learner's relationship to a course (`drip_anchor_at`, `state`, `completed_at`), created idempotently on first eligible grant and preserved across subsequent purchases or single-source revocations.

## ADR-0004: Synthetic Fixtures Isolation & No Silent Mock Fallbacks in Production
- **Decision:** Keep `src/data/sdaSeed.ts` strictly for unconfigured local preview (`!isSupabaseConfigured`). When Supabase is configured, never silently fall back to fake grants or fake payment confirmations.

## ADR-0005: Excluded External Apps
- **Decision:** Do not rebuild `Activation Hub`, `Emotional Leadership`, `SuperDads Era`, `Blog`, `YouTube`, or `Instagram`. Provide configurable navigation / external app registry + scoped SSO exchange in Phase 9.

## ADR-0006: Safe Operations Boundary
- **Decision:** Database migrations and Edge Function deployments are authored and verified locally (build + lint + automated unit/domain tests) first; production migration pushes, live payments/refunds, and public deployments require explicit authorization.
