# MASTER IMPLEMENTATION PLAN — PR & MEDIA PUBLICATION PLATFORM

> **PROJECT:** PR & Media Publication Platform  
> **LOCATION:** `d:\Development\goal 27\WEB SYSTEMS\pr-platform`  
> **ARCHITECTURE SPEC:** `d:\Development\goal 27\WEB SYSTEMS\pr-platform-architecture.md`  
> **ENGINEERING BLUEPRINT:** `d:\Development\goal 27\WEB SYSTEMS\next-project-blueprint.md`  
> **HANDOVER BLUEPRINT:** `d:\Development\goal 27\WEB SYSTEMS\HANDOVER_BLUEPRINT_PR_PLATFORM.md`  

---

## 1. PROJECT SUMMARY & RECONCILED STACK

This document outlines the complete, end-to-end multi-phase technical implementation plan for building a full-stack PR & Media Publication Platform (inspired by Pressdia with original branding and architecture).

### Reconciled Technology Stack:
| Layer | Choice | Rationale |
|-------|--------|-----------|
| **Framework** | Next.js 15/16 App Router | Modern Server-first App Router with Turbopack |
| **Auth & Identity** | Clerk (`@clerk/nextjs`) | Authentication, user sign-up/in, role sync via webhooks |
| **Database & ORM** | Drizzle ORM + Neon PostgreSQL | Typed schema, serverless HTTP driver, high performance |
| **Styling & UI** | Tailwind CSS v4 + Lucide Icons | CSS-first `@theme` token strategy, warm editorial aesthetic |
| **Validation** | Zod | Server-side & client-side schema parsing |
| **Mutations** | React Server Actions | Type-safe server actions by default with standard result wrapper |
| **Proxy / Middleware** | Next.js 16 Proxy (`src/proxy.ts`) | Route protection & authentication boundary |

---

## 2. VISUAL DIRECTION & DESIGN SYSTEM

- **Editorial Weight**: Newsreader serif for headlines gives gravitas and editorial prestige.
- **Generous Whitespace**: High readability, elegant padding, structured cards.
- **Warm Palette**:
  - Ink Dark (`#12161C`) — Primary typography & dark accents
  - Warm Paper (`#FAF9F6`) — Core background
  - Metallic Gold (`#D9A441`) — Brand accent & signal badges
  - Emerald Green (`#2F9E62`) — Success states
  - Soft Coral (`#D9564C`) — Urgent alerts & errors
  - Slate Gray (`#5B6472`) — Muted secondary typography
- **The Broadcast Ripple Motif**: Concentric arcs in header icons, hero background, and brand marks communicating "reach" and "transmission".

---

## 3. SEVEN-PHASE ROADMAP & STATUS

```
[Phase 1: Foundation & App Shell]  ──────────► ✅ COMPLETE
[Phase 2: Public Site & 16+ Pages] ──────────► ✅ COMPLETE
[Phase 3: DB Push, Seed & Core DAL] ─────────► 🚀 NEXT IN LINE
[Phase 4: Order & Checkout Flow] ────────────► ⏳ UPCOMING
[Phase 5: Customer Dashboard & Submission] ─► ⏳ UPCOMING
[Phase 6: Admin Panel & Staff Portal] ───────► ⏳ UPCOMING
[Phase 7: Reports, Webhooks & Launch] ───────► ⏳ UPCOMING
```

---

## 4. DETAILED PHASE BREAKDOWN

### PHASE 1: FOUNDATION & APP SHELL (COMPLETE ✅)
- **Scaffold & Dependencies**: Next.js 16 App Router, TypeScript, Drizzle ORM, Neon serverless, Clerk, Zod, Lucide icons.
- **Design Tokens**: `src/app/globals.css` with `@theme inline`, `src/lib/design-tokens.ts`.
- **Complete Schema**: `src/lib/db/schema/*` covering users, packages, orders, payments, content, quiz, and all PostgreSQL enums.
- **Auth & Access Control**: `src/lib/auth/policy.ts`, `src/lib/auth/dal.ts` (`getCurrentActor`, `requireActor`, `requireRole`, `requirePermission`).
- **Next.js 16 Proxy**: `src/proxy.ts` protecting customer, admin, and editor route groups.
- **App Shell**: Desktop sidebar with `localStorage` collapse memory, accessible mobile drawer with focus trap, topbar with Clerk integration, page header primitive.
- **UI Primitives**: `StatusBadge` (with 13 order states, payment, outlet, blog, ticket badge mappings) and `EmptyState`.

### PHASE 2: PUBLIC SITE & MARKETING (COMPLETE ✅)
- Shared public layout `src/app/(public)/layout.tsx` with `PublicNavbar` and `PublicFooter`.
- **16 Public Pages Built**:
  1. `/` — Homepage (Hero, 4-step process, stats, trust signals, testimonials preview, CTAs).
  2. `/packages` — Catalog with category filters, prices in NGN, feature lists, popular badges.
  3. `/about` — Company background, mission, values, service pillars.
  4. `/how-it-works` — 6-step breakdown with connector lines and bullet details.
  5. `/services` — All 8 service categories detailed.
  6. `/contact` — Interactive contact form with state handling & contact info.
  7. `/faq` — Grouped accordions (Getting Started, Pricing, Orders, Refunds).
  8. `/blog` — Articles list with category pills and read times.
  9. `/testimonials` — Masonry layout with 9 client reviews & ratings.
  10. `/press-release-writing` — Writing service landing page.
  11. `/pr-agencies` — White-label agency partnership page.
  12. `/offers` — Promotional offers page with promo codes.
  13. `/editorial-guidelines` — Content quality standards & prohibited items.
  14. `/refund-policy` — Full/partial refund eligibility & instructions.
  15. `/privacy-policy` — Data security & user rights.
  16. `/terms` — Terms of Service agreement.

---

### PHASE 3: DATABASE SEED & CORE DAL (IN PROGRESS / NEXT 🚀)
1. **Database Schema Push**:
   - Execute `npx drizzle-kit push` against a live PostgreSQL / Neon database.
2. **Database Seeding (`src/lib/db/seed.ts`)**:
   - Seed default package categories: `Nigerian Media`, `African Media`, `International Media`, `Industry Specific`, `Social Media`, `Personal Branding`.
   - Seed default media platforms (e.g. Punch, Vanguard, TechCabal, BusinessDay, CNBC Africa, Yahoo Finance).
   - Seed initial package catalog with pricing in kobo/cents.
3. **Core Data Access Layer (DAL) Functions**:
   - `src/lib/dal/packages.ts`: `getPackages()`, `getPackageBySlug()`, `getCategories()`.
   - `src/lib/dal/orders.ts`: `createOrder()`, `getOrdersByCustomer()`, `getOrderById()`, `updateOrderStatus()`.
   - `src/lib/dal/payments.ts`: `createPayment()`, `verifyPayment()`, `getDiscountCode()`.

---

### PHASE 4: CHECKOUT & PAYMENT INTEGRATION (UPCOMING ⏳)
1. **Package Detail Page (`/packages/[slug]`)**:
   - Complete outlet list breakdown, delivery timeframe, guarantee text, and "Order Now" action.
2. **Checkout Flow (`/checkout/[packageSlug]`)**:
   - Supports guest checkout (name, email, phone) & authenticated checkout.
   - Discount code application & validation.
   - Package snapshot frozen at purchase.
3. **Paystack Gateway Integration**:
   - Server-side transaction initialization.
   - Payment popup / redirect integration.
   - Bank transfer proof upload path (`bank_transfer`).
   - Webhook route `src/app/api/webhooks/paystack/route.ts` to transition order status from `pending_payment` -> `payment_received` -> `submission_required`.

---

### PHASE 5: CUSTOMER DASHBOARD & SUBMISSION WIZARD (UPCOMING ⏳)
1. **Press Release Submission Wizard**:
   - Upload press release document (`.pdf`, `.docx`) or paste text / Google Doc link.
   - Upload brand logos & supporting images.
   - Specify target publication date & special editorial instructions.
   - Submission transitions status to `submitted` -> `under_review`.
2. **Customer Order Management (`/dashboard/orders`)**:
   - Filterable list of orders with `StatusBadge`.
   - Order detail page (`/dashboard/orders/[id]`):
     - Workflow stepper (Payment -> Materials -> Review -> Approval -> Distribution -> Complete).
     - Live outlet publication status tracker (Pending -> Submitted -> Accepted -> Published).
     - Downloadable publication report PDF.
     - Direct order messaging thread between customer & staff.

---

### PHASE 6: ADMIN PANEL & STAFF PORTAL (UPCOMING ⏳)
1. **Admin Order Queue (`/admin/orders`)**:
   - Filter by status, assign assigned staff (`editor`), change order statuses with audit notes.
   - Outlet fulfillment manager: mark outlet as published (add published URL) or replace outlet.
2. **Package Manager (`/admin/packages`)**:
   - Create, edit, feature, or soft-delete packages.
   - Associate media platforms with packages via junction table.
3. **Payments & Refunds Manager (`/admin/payments`)**:
   - Verify manual bank transfers.
   - Process full/partial refunds with mandatory reason logging.
4. **Editor Portal (`/staff/orders`)**:
   - Scoped view showing only orders assigned to the logged-in staff member.

---

### PHASE 7: POLISH, REPORTS & LAUNCH (UPCOMING ⏳)
1. **Publication Report Generator**:
   - PDF generation engine compiling campaign summary, published links, and reach metrics.
2. **Email Notifications (Resend API)**:
   - Automated transactional emails on every key status change (Order Confirmed, Revision Requested, Published, Report Ready).
3. **Audit Log & Security Hardening**:
   - Ensure all staff actions write to `audit_logs`.
   - Final end-to-end QA pass and performance optimization.

---

## 5. VERIFICATION COMMANDS FOR AGENTS

To test the codebase integrity at any stage, run:
```bash
# Typecheck & production build verification
npm run build

# Start local development server
npm run dev

# Drizzle schema push (when DATABASE_URL is set)
npx drizzle-kit push
```

---

*This document, together with `HANDOVER_BLUEPRINT_PR_PLATFORM.md`, completes the master technical documentation package inside the workspace folder.*
