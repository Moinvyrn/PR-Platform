# PR & Media Publication Platform — Build Specification
Prepared for: the build session
Prepared by: Moin Ali — Developer
Client: Fawaad S. introduction, Nigerian contact (+234)

---

## 0. How to use this document

This is the master spec for the build. Paste it into Antigravity as the project brief, then work stage by stage (Section 9). Two standing rules for the agent:

1. **Reconcile before replace.** If a codebase already exists in the workspace (an MVP was pushed earlier), inspect what's there first — schema, components, routes, styling tokens. Keep anything compatible with this spec. Only add or override where something is missing or genuinely conflicts. Never wipe and restart from scratch.
2. **Nothing in Section 15 (requirements coverage) gets silently dropped.** If something is deferred to Phase 2/3, say so explicitly in the build log — don't just omit it.

---

## 1. Project Overview

A custom PR/media-publication platform, functionally inspired by Pressdia.com but with fully original branding, design, and copy. Customers buy publication packages, submit or request a press release, upload supporting files, track the order through a defined status workflow, and download a final publication report. Article distribution to outlets is a **manual process run by the client's team** — the platform manages everything around that process (ordering, payment, submission, editorial review, status tracking, reporting), not the distribution itself.

---

## 2. Tech Stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js 15 (App Router) | Full-stack — UI + API routes / route handlers |
| Language | TypeScript | Strict mode on |
| Database | PostgreSQL on Neon.tech | Serverless Postgres, branching for staging |
| ORM | Drizzle ORM | Type-safe schema, lightweight migrations |
| Auth | Clerk | Login, registration, email verification, session mgmt, org/role support for staff |
| Payments | Paystack (primary) + manual bank transfer | Flutterwave deferred unless confirmed needed |
| File storage | UploadThing or Cloudflare R2 | Signed uploads, size/type validation server-side |
| PDF generation | `@react-pdf/renderer` (server-side) | For publication reports |
| Email | Resend (or Postmark) + React Email | Editable templates, transactional sends |
| Styling | Tailwind CSS + shadcn/ui | Design tokens per Section 6 |
| State/data | TanStack Query for client fetching | Server Components as default where possible |
| Hosting | Vercel | Matches Next.js; Neon integrates natively |
| Analytics | Google Analytics 4 + Meta Pixel | Server-side conversion events for payment/completion |

---

## 3. User Roles

- **Customer** — browses, orders (account or guest), uploads, tracks, messages, downloads reports
- **Super Admin** — full control: packages, orders, payments, users, staff, settings, audit log
- **Editor/Staff** — scoped to assigned orders; permission-gated for anything financial/administrative
- **Media Partner** — schema reserved, no UI/portal in V1 (Phase 3)

Role and permission state lives in Postgres, mirrored from Clerk's `publicMetadata` on user sync (webhook) — never trust the client for role checks; every server action re-verifies role from the DB.

---

## 4. Database Schema

Naming: snake_case tables, `id` as UUID default `gen_random_uuid()`, `created_at`/`updated_at` timestamps on every table.

### 4.1 Identity & Access
```
users
  id (uuid, pk)
  clerk_id (text, unique)          -- from Clerk webhook sync
  role (enum: customer, super_admin, editor, media_partner)
  full_name, email (unique), phone
  business_name, business_info (jsonb)
  email_verified (bool)
  created_at, updated_at

staff_permissions
  id (uuid, pk)
  user_id (fk -> users)
  permission (enum: view_orders, manage_orders, manage_payments,
              manage_packages, manage_customers, manage_staff,
              manage_discounts, view_audit_log, manage_settings)
  granted_by (fk -> users)
  created_at

audit_logs
  id (uuid, pk)
  actor_id (fk -> users, nullable for system events)
  action (text)                    -- e.g. "order.status_changed"
  target_type, target_id (text)
  metadata (jsonb)
  created_at
```

### 4.2 Packages & Catalog
```
package_categories
  id (uuid, pk)
  name, slug (unique)
  -- Nigerian media, African media, International media, Business & tech media,
  -- Entertainment media, Music promotion, Personal branding, Social media promotion,
  -- Monthly PR retainers, Press release writing, Google Business Profile, AI search visibility

packages
  id (uuid, pk)
  category_id (fk -> package_categories)
  name, slug (unique), description (text)
  price_cents (int), currency (enum: NGN, USD, ...), discounted_price_cents (int, nullable)
  delivery_days_min, delivery_days_max (int)
  target_region (text)             -- country/region label
  industry (text)
  features (jsonb)                 -- array of feature strings
  guarantee_text (text, nullable)
  is_featured (bool), is_active (bool)
  created_at, updated_at
  -- Preserve on delete: never hard-delete; soft-delete via is_active + deleted_at
  deleted_at (timestamptz, nullable)

media_platforms
  id (uuid, pk)
  name, logo_url, region, category
  created_at

package_media_platforms
  package_id (fk -> packages), media_platform_id (fk -> media_platforms)
  primary key (package_id, media_platform_id)
```

Business rule from the brief: *"Package prices and media outlets must be editable without changing the source code"* and *"completed order records persist even if a package is later edited or deleted"* — hence packages are soft-deleted, and orders snapshot the package data they were purchased under (see `orders.package_snapshot` below) rather than joining live.

### 4.3 Orders & Workflow
```
order_status enum:
  pending_payment, payment_received, submission_required, submitted,
  under_review, revision_requested, approved, scheduled,
  distribution_in_progress, partially_published, completed,
  cancelled, refunded

orders
  id (uuid, pk)
  order_number (text, unique)       -- human-readable ref, e.g. PRP-2026-000123
  customer_id (fk -> users, nullable) -- nullable for guest checkout
  guest_email, guest_name, guest_phone (nullable, used if customer_id null)
  package_id (fk -> packages)
  package_snapshot (jsonb)          -- frozen copy of package at purchase time
  status (order_status, default pending_payment)
  submission_type (enum: has_release, needs_writing, needs_editing)
  business_name, publication_title, preferred_publication_date
  additional_instructions (text)
  assigned_staff_id (fk -> users, nullable)
  deadline (timestamptz, nullable)
  created_at, updated_at

order_status_history
  id (uuid, pk)
  order_id (fk -> orders)
  from_status, to_status (order_status)
  changed_by (fk -> users, nullable)  -- null for system/webhook-driven changes
  note (text, nullable)
  created_at

order_files
  id (uuid, pk)
  order_id (fk -> orders)
  uploaded_by (fk -> users, nullable)
  file_type (enum: press_release, image, logo, supporting, edited_document, google_doc_link)
  file_url, file_name, mime_type, size_bytes
  google_doc_url (text, nullable)
  created_at

order_outlets
  id (uuid, pk)
  order_id (fk -> orders)
  media_platform_id (fk -> media_platforms)
  status (enum: pending, submitted, accepted, published, rejected, replaced)
  published_url (text, nullable)
  replaced_by_outlet_id (fk -> media_platforms, nullable)
  notes (text, nullable)
  updated_at

order_messages
  id (uuid, pk)
  order_id (fk -> orders)
  sender_id (fk -> users)
  body (text)
  is_internal_note (bool, default false)  -- staff-only notes vs customer-visible
  read_at (timestamptz, nullable)
  created_at

order_message_attachments
  id (uuid, pk)
  message_id (fk -> order_messages)
  file_url, file_name

publication_reports
  id (uuid, pk)
  order_id (fk -> orders, unique)
  pdf_url (text)
  campaign_summary (text)
  reach_data (jsonb, nullable)      -- optional reach/performance stats
  generated_at (timestamptz)
```

### 4.4 Payments
```
payments
  id (uuid, pk)
  order_id (fk -> orders)
  provider (enum: paystack, flutterwave, bank_transfer)
  provider_reference (text, unique, nullable) -- paystack/flutterwave tx ref
  amount_cents (int), currency
  status (enum: pending, successful, failed, refunded)
  verified_at (timestamptz, nullable)   -- set only after webhook verification
  verified_by (fk -> users, nullable)   -- for manual bank transfer admin confirmation
  bank_transfer_proof_url (text, nullable)
  raw_webhook_payload (jsonb, nullable)
  created_at

refunds
  id (uuid, pk)
  payment_id (fk -> payments)
  amount_cents (int)
  reason (text)
  processed_by (fk -> users)
  created_at

discount_codes
  id (uuid, pk)
  code (text, unique)
  discount_type (enum: percent, fixed)
  value (int)
  max_uses (int, nullable), used_count (int, default 0)
  valid_from, valid_until (timestamptz, nullable)
  is_active (bool)
```

**Hard rule**: an `orders.status` never moves past `payment_received` without a corresponding `payments` row whose `status = successful` and `verified_at` set by webhook (or admin confirmation for bank transfer). No status transition is trusted from a client-side redirect.

### 4.5 Content & Support
```
blog_posts
  id (uuid, pk)
  title, slug (unique), excerpt, content (text/mdx)
  featured_image_url
  category, tags (text[])
  seo_title, seo_description
  status (enum: draft, scheduled, published, unpublished)
  scheduled_for (timestamptz, nullable)
  author_id (fk -> users)
  published_at (timestamptz, nullable)
  created_at, updated_at

support_tickets
  id (uuid, pk)
  customer_id (fk -> users, nullable)
  guest_email (nullable)
  subject, message (text)
  status (enum: open, in_progress, resolved, closed)
  assigned_to (fk -> users, nullable)
  created_at, updated_at

email_templates
  id (uuid, pk)
  key (text, unique)  -- e.g. "order_confirmation", "revision_requested"
  subject, body_html (text)
  updated_by (fk -> users)
  updated_at
```

### 4.6 Recommendation Quiz (Phase 2, schema now / build later)
```
quiz_responses
  id (uuid, pk)
  session_id (text)               -- anonymous until they order
  goal, budget_range, industry, preferred_country, delivery_time (text)
  recommended_package_ids (uuid[])
  created_at
```

---

## 5. Folder Structure (Next.js App Router)

```
/app
  /(public)
    page.tsx                      -- Homepage
    /about
    /how-it-works
    /packages
      page.tsx                    -- listing + filters + quiz entry
      /[slug]/page.tsx             -- package detail
    /services
    /offers
    /press-release-writing
    /pr-agencies
    /testimonials
    /faq
    /editorial-guidelines
    /refund-policy
    /privacy-policy
    /terms
    /contact
    /blog
      page.tsx
      /[slug]/page.tsx
  /(auth)
    /sign-in, /sign-up             -- Clerk components
  /(checkout)
    /packages/[slug]/order
      /step-1-details
      /step-2-upload
      /step-3-payment
  /(customer)
    /dashboard
      page.tsx                    -- overview
      /orders/[id]/page.tsx
      /profile
      /messages
  /(admin)
    /admin
      /dashboard
      /orders/[id]
      /packages
      /media-platforms
      /customers
      /staff
      /discounts
      /payments
      /audit-log
      /blog
      /settings/email-templates
  /(editor)
    /staff
      /orders/[id]
  /api
    /webhooks/paystack/route.ts
    /webhooks/clerk/route.ts
    /orders/route.ts
    /orders/[id]/status/route.ts
    /orders/[id]/messages/route.ts
    /reports/[orderId]/route.ts    -- streams generated PDF
    /uploads/route.ts

/lib
  /db (drizzle schema, client, migrations)
  /auth (role guards, permission checks)
  /payments (paystack client, verification logic)
  /email (send helpers, template rendering)
  /pdf (report generation)
  /validations (zod schemas per form)

/components
  /ui (shadcn primitives)
  /marketing (public site sections)
  /dashboard (customer)
  /admin (admin-specific)
  /shared (status badges, file uploader, etc.)

/emails (React Email templates, one per email_templates key)
```

---

## 6. Design System

No branding assets exist yet (client hasn't provided logo/colors — see open questions). Below is an original direction to build against now, swappable once the client supplies real branding.

**Concept.** The subject is *reach* — a story going out from one brand to many verified outlets. The signature motif is a **broadcast ripple**: concentric arcs radiating from a single point, used literally on package cards (dot = brand, arcs = outlets reached) and subtly in the homepage hero. This ties every screen back to what the product actually does, instead of decorating.

**Palette**
- Ink `#12161C` — primary dark, headers, editorial credibility
- Paper `#FAF9F6` — light background (warm white, not cream-beige)
- Signal Gold `#D9A441` — primary accent, CTAs, "amplification"
- Verified Green `#2F9E62` — success/published/approved states
- Alert Coral `#D9564C` — revision requested/rejected/failed states
- Slate `#5B6472` — secondary text, borders

**Type**
- Display: **Newsreader** (serif) — editorial weight for headlines, used at large sizes only, restrained elsewhere
- Body/UI: **Inter** — all interface text, forms, dashboards
- Utility/data: **IBM Plex Mono** — order numbers, timestamps, transaction refs

**Layout principles**
- Mobile-first, tested down to 360px; dashboards collapse to single-column with a bottom tab bar on mobile
- Low-bandwidth: no hero video, compressed images, system fonts as fallback while custom fonts load
- Package cards use the ripple motif instead of generic star ratings or badges
- Status workflow (Section 4.3) renders as a horizontal stepper on desktop, vertical timeline on mobile — same component, reused on both customer and admin order views

**Voice**
- Plain, active verbs — "Submit your press release," not "Initiate submission"
- Status labels are what the customer actually experiences: "We're reviewing your release," not "Under review" as raw enum text (map enum → human copy at render time)
- Empty/error states explain what happened and the next action, never a generic "Something went wrong"

Build a compact token file (`/lib/design-tokens.ts` or Tailwind config extension) from this before any UI work starts, so every screen pulls from the same source rather than ad hoc values.

---

## 7. Order Status State Machine

```
pending_payment
   → payment_received (on verified webhook / admin bank confirmation)
   → cancelled (customer/admin, before payment)

payment_received
   → submission_required (system, immediately)

submission_required
   → submitted (customer uploads / provides press release)

submitted
   → under_review (staff picks up)

under_review
   → revision_requested (staff flags issue)
   → approved (staff clears it)

revision_requested
   → submitted (customer resubmits)

approved
   → scheduled (staff sets publication date)

scheduled
   → distribution_in_progress (staff begins manual outlet submission)

distribution_in_progress
   → partially_published (some order_outlets marked published)
   → completed (all required outlets published + publication links present)

partially_published
   → completed

[any pre-completion state]
   → cancelled / refunded (admin only, requires reason logged in refunds/audit_logs)
```

Every transition writes an `order_status_history` row and triggers the matching email (Section 4.5 `email_templates`). `completed` is blocked server-side unless every non-replaced `order_outlets` row has a `published_url` — matches the business rule that final orders must contain publication links before completion.

---

## 8. Admin Permission Structure

Super Admin has all permissions implicitly. Editor/Staff accounts get explicit rows in `staff_permissions`; a staff member with no `manage_orders` permission but assigned to an order can still view/update *that order only* (ownership via `assigned_staff_id`), never the full queue or financial data. Every admin-side server action starts with a permission check against `staff_permissions`, not just role — a staff member is never assumed to have implicit access beyond what's granted.

---

## 9. Development Stages

**Stage 1 — Foundation**
Project scaffold, Drizzle schema + migrations against Neon, Clerk integration + webhook sync to `users`, base layout/design tokens.

**Stage 2 — Core Build (V1 scope, matches client-agreed Phase 1)**
Public site (Section 5 public routes), package management (admin CRUD), package listing/detail/filtering, checkout flow (steps 1–8 from the brief), Paystack integration + webhook verification, file uploads, customer dashboard, admin dashboard, order status workflow + email notifications, publication-link submission (`order_outlets`), PDF report generation.

**Stage 3 — Testing & Handover**
End-to-end test of the full order lifecycle (guest + account, success + failure payment paths, revision loop, refund path), client review against this spec, fixes to anything in agreed scope, then handover of code + this doc.

**Deferred (confirmed with client as Phase 2/3, do not build now — but don't let the schema block them later):**
Recommendation quiz UI (schema exists, Section 4.6), staff/editor portal UI polish, internal messaging UI, discount codes UI, bank transfer verification UI, multi-currency display, Flutterwave, media partner portal, automated distribution, AI-assisted writing, campaign analytics, white-label/affiliate.

---

## 10. Payment Workflow

1. Customer reaches checkout step 6, order created with `status = pending_payment`, `payments` row created with `status = pending`.
2. Redirect to Paystack; on return, **do not** trust the redirect — only the `/api/webhooks/paystack` handler, verified against Paystack's signature, may set `payments.status = successful` and cascade `orders.status → payment_received`.
3. Failed payment → `payments.status = failed`, order stays `pending_payment`, customer notified, can retry.
4. Bank transfer path: customer uploads proof (`bank_transfer_proof_url`), order sits at `pending_payment` until an admin with `manage_payments` permission manually confirms — that confirmation is itself logged to `audit_logs`.
5. Refund: admin-only action, requires `reason` + `amount`, creates a `refunds` row, moves order to `refunded`, logged to `audit_logs`.

---

## 11. Security Requirements → Implementation Notes

- Password hashing: delegated to Clerk (no custom hashing to maintain)
- RBAC: role on `users` + granular `staff_permissions`, checked server-side on every mutation
- Rate limiting: Vercel Edge Middleware or Upstash Ratelimit on auth + checkout + contact form routes
- CSRF/XSS: Next.js server actions + Zod validation on every input; sanitize any rendered user content (messages, blog)
- File upload validation: MIME + size checks server-side before storage write, virus-scan hook if provider supports it
- Webhook verification: signature check on both Paystack and Clerk webhooks, reject unsigned/invalid payloads
- 2FA: enabled for Super Admin via Clerk's built-in MFA
- File access: signed, time-limited URLs for `order_files`, scoped so only the order's customer + assigned staff + admin can generate one

---

## 12. SEO & Analytics

Per-page editable title/description (stored on `packages`, `blog_posts`, and a generic `page_meta` table for static pages), OG image generation via `next/og`, `sitemap.xml` and `robots.txt` via Next.js metadata routes, GA4 + Meta Pixel loaded client-side with consent gating, server-side conversion events fired from the Paystack webhook handler (not client-side) for payment/completion accuracy.

---

## 13. Business Rules Checklist (from the client brief — verify each is enforced server-side, not just UI-side)

- [ ] Customers can only query their own `orders`/`order_files` (row-level check on every query, not just hidden UI)
- [ ] Staff limited to `assigned_staff_id` orders unless `manage_orders` permission granted
- [ ] `orders.status` only advances past `pending_payment` via verified payment
- [ ] Every status change writes `order_status_history`
- [ ] Admin can set `order_outlets.status = replaced` and link `replaced_by_outlet_id`
- [ ] `completed` blocked until all outlets have `published_url`
- [ ] Refunds always carry reason + amount + `processed_by`
- [ ] Packages editable via admin UI only — no hardcoded pricing/outlets in code
- [ ] Package edits/deletes never mutate historical orders (`package_snapshot` is the source of truth for a placed order)

---

## 14. Confirmed Client Answers (as of this spec)

- No minimum order value
- All order status/update notifications go out via email (no in-app-only requirement blocking V1)
- Everything else in the original scope doc: confirmed as-is

Still open (carry into Stage 1 kickoff, don't block scaffolding on these): default currency display, Flutterwave necessity, whether client already has a media outlet list, upload size/type limits, discount codes launch timing, revision round limits, domain/hosting preference, in-order messaging vs. email-only for V1.

---

## 15. Requirements Coverage Map

Every numbered section (1–22) from the client's original brief maps to a section above — nothing has been silently dropped:

| Brief section | Covered in |
|---|---|
| 1 User types | §3 |
| 2 Registration/login | §4.1, §5 (auth) |
| 3 Packages | §4.2 |
| 4 Search/filter/quiz | §4.2, §4.6 (quiz schema, Phase 2 build) |
| 5 Order/checkout | §4.3, §5, §10 |
| 6 Payments | §4.4, §10 |
| 7 Order status workflow | §4.3, §7 |
| 8 Customer dashboard | §5 |
| 9 Admin dashboard | §5, §8 |
| 10 Order management (admin) | §4.3, §5 |
| 11 Editor/staff portal | §3, §8 |
| 12 Communication system | §4.3 (order_messages) |
| 13 Email/notifications | §4.5, §7 |
| 14 Publication report | §4.3 (publication_reports), §2 (PDF) |
| 15 Website pages | §5 public routes |
| 16 Blog/CMS | §4.5, §5 |
| 17 Contact/support | §4.5 (support_tickets), §5 |
| 18 SEO/analytics | §12 |
| 19 Design | §6 |
| 20 Security | §11 |
| 21 Business rules | §13 |
| 22 Delivery phases | §9 |
