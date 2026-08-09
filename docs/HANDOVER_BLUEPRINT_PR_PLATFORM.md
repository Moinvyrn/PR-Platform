# PR PLATFORM — ANTIGRAVITY AGENT HANDOVER BLUEPRINT

> **PROJECT:** PR & Media Publication Platform  
> **LOCATION:** `d:\Development\goal 27\WEB SYSTEMS\pr-platform`  
> **STATUS:** Phase 1 (Foundation & Shell) ✅ Complete | Phase 2 (Public Site & 16+ Pages) ✅ Complete  
> **CURRENT PHASE:** Ready for **Phase 3 (Database Seed & Core DAL)** & **Phase 4 (Order & Checkout Flow)**  
> **BUILD VERIFICATION:** `npm run build` passing cleanly with **23 routes** compiled (0 errors).

---

## 1. EXECUTIVE SUMMARY & ARCHITECTURAL PHILOSOPHY

This project is a high-end, editorial-grade **PR & Media Publication Platform** (inspired by Pressdia but branded originally). 
It bridges press release distribution with verified media outlets across Nigeria, Africa, and global markets.

### Primary Directives & Design Constraints:
1. **Engineering Blueprint Compliance**: Built strictly following `next-project-blueprint.md` (located at `d:\Development\goal 27\WEB SYSTEMS\next-project-blueprint.md`).
   - Server-first, React Server Components (RSC) by default.
   - Typed Data Access Layer (DAL) with per-request cached actor resolution (`React.cache`).
   - Seven-Layer Security Architecture (Layer 1: Network/Proxy, Layer 2: DAL/auth, Layer 3: DB level checks).
   - Strict status mapping via design tokens (no raw magic status strings in components).
   - Accessible UI primitives (focus traps, scroll locks, keyboard accessibility, semantic HTML).
2. **Visual & Aesthetic Identity**:
   - Minimalistic, editorial weight with generous whitespace.
   - Signature **Broadcast Ripple Motif** in logo icon and hero graphics.
   - Palette: Warm Paper (`#FAF9F6`), Deep Ink (`#12161C`), Metallic Gold (`#D9A441`), Emerald Success (`#2F9E62`), Soft Coral (`#D9564C`), Slate Muted (`#5B6472`).
   - Fonts: **Newsreader** (Editorial Display Serif via Google CDN), **Inter** (Interface Sans), **IBM Plex Mono** (Tabular Data & Codes).

---

## 2. REPOSITORY & ENVIRONMENT STATE

### Folder Path:
`d:\Development\goal 27\WEB SYSTEMS\pr-platform`

### Key Configuration Files:
- `.env.local` — Configured with live Clerk credentials and placeholder Neon PostgreSQL string.
- `drizzle.config.ts` — Drizzle ORM configuration pointing to `./src/lib/db/schema/index.ts`.
- `src/proxy.ts` — Next.js 16 replacement for `middleware.ts` using `@clerk/nextjs/server`.

### Active Environment Variables (`.env.local`):
```env
# --- Database (Neon.tech PostgreSQL) ---
DATABASE_URL=postgresql://<redacted — see .env.local>

# --- Clerk Authentication ---
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_<redacted — see .env.local>
CLERK_SECRET_KEY=sk_test_<redacted — see .env.local>

# Clerk redirect URLs
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/dashboard

# --- Application ---
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_NAME=PR Platform
```

---

## 3. ACCOMPLISHED WORK RECAP

### PHASE 1: FOUNDATION & APPLICATION SHELL (100% COMPLETE)
1. **Next.js 16 + Tailwind v4 + TypeScript Setup**:
   - Clean scaffold, `@theme inline` configured in `src/app/globals.css`.
   - Fonts loaded seamlessly (`Newsreader`, `Inter`, `IBM Plex Mono`).
2. **Database Schema (`src/lib/db/schema/*`)**:
   - `enums.ts`: All pgEnums defined (`user_role`, `staff_permission`, `order_status`, `submission_type`, `file_type`, `outlet_status`, `payment_provider`, `payment_status`, `discount_type`, `blog_status`, `ticket_status`, `currency`).
   - `users.ts`: `users`, `staffPermissions`, `auditLogs`.
   - `packages.ts`: `packageCategories`, `packages`, `mediaPlatforms`, `packageMediaPlatforms`.
   - `orders.ts`: `orders`, `orderStatusHistory`, `orderFiles`, `orderOutlets`, `orderMessages`, `orderMessageAttachments`, `publicationReports`.
   - `payments.ts`: `payments`, `refunds`, `discountCodes`.
   - `content.ts`: `blogPosts`, `supportTickets`, `emailTemplates`.
   - `quiz.ts`: `quizResponses`.
   - `index.ts`: Barrel export of all tables & enums.
   - `src/lib/db/index.ts`: Neon HTTP connection with HMR global caching.
3. **Auth & Security Layer (`src/lib/auth/*`, `src/proxy.ts`)**:
   - `policy.ts`: Explicit `ROLES`, `PERMISSIONS`, `ROLE_PERMISSIONS` matrix, `STAFF_PERMISSION_MAP`, and `resolveScope` helper.
   - `dal.ts`: `getCurrentActor()` cached per request using `React.cache`. Includes `requireActor()`, `requireRole()`, `requirePermission()`, `requirePermissionOrThrow()`, and `requireAdmin()`.
   - `proxy.ts`: Middleware proxy handling public vs protected route enforcement.
4. **App Shell Components (`src/components/shell/*`)**:
   - `nav-policy.ts`: Navigation items for Customer, Admin, and Editor roles.
   - `sidebar.tsx`: Collapsible desktop sidebar with `localStorage` state persistence.
   - `mobile-nav.tsx`: Accessible mobile drawer (focus trap, body scroll lock, Escape key, backdrop click close).
   - `top-navbar.tsx`: Header displaying current section, notifications, actor name/role, and Clerk `UserButton`.
   - `page-header.tsx`: Standard page header with `<h1>`, subtitle, optional back button, and actions slot.
   - `app-shell.tsx`: Master shell wrapper.
5. **UI Primitives (`src/components/ui/*`)**:
   - `status-badge.tsx`: Domain status badges for orders, payments, outlets, blog posts, tickets, and roles with full color tokens.
   - `empty-state.tsx`: Standard empty state primitive.

---

### PHASE 2: PUBLIC MARKETING SITE (100% COMPLETE)
Extracted shared layout `src/app/(public)/layout.tsx` with sticky glassmorphism `PublicNavbar` and complete `PublicFooter`.

**Completed 16 Public Routes:**
1. `/` — Homepage (Hero with ripple motif, 4-step process, stats bar, trust signals, testimonials preview, dual CTAs).
2. `/packages` — Package catalog with category filter pills, price formatters, feature checklists, and popular badges.
3. `/about` — Company background, mission, core values, and service pillars.
4. `/how-it-works` — Detailed 6-step workflow breakdown with connector visualizers and bullet point highlights.
5. `/services` — Overview of all 8 core services (Distribution, Writing, Editing, Personal Branding, Social Media, Monthly Retainers, Google Business, AI Search).
6. `/contact` — Interactive contact form with state management, success feedback, and office contact info.
7. `/faq` — Grouped accordion sections (Getting Started, Packages & Pricing, Orders & Distribution, Refunds & Support).
8. `/blog` — Editorial blog grid with category pills, read times, and article preview cards.
9. `/testimonials` — Masonry layout with 9 client reviews, star ratings, and company badges.
10. `/press-release-writing` — Specialized service landing page with process steps & feature checklist.
11. `/pr-agencies` — Agency partnership page highlighting white-label reports, volume pricing, and priority review.
12. `/offers` — Promotional offers page with active promo codes (`FIRST15`, `BUNDLE20`, `STARTUP50K`) and terms.
13. `/editorial-guidelines` — Content standards, formatting requirements, prohibited items, and review process details.
14. `/refund-policy` — Full, partial, and non-refundable criteria plus refund procedures.
15. `/privacy-policy` — Data collection, usage, encryption, and user rights.
16. `/terms` — 8-point legal terms of service.

---

## 4. ALL COMPILED ROUTES MAP (23 TOTAL)

Run `npm run build` at any time to verify consistency. Current route manifest:

```
Route (app)
┌ ○ /
├ ○ /_not-found
├ ○ /about
├ ƒ /admin/dashboard
├ ƒ /api/webhooks/clerk
├ ○ /blog
├ ○ /contact
├ ƒ /dashboard
├ ○ /editorial-guidelines
├ ○ /faq
├ ○ /how-it-works
├ ○ /offers
├ ○ /packages
├ ○ /pr-agencies
├ ○ /press-release-writing
├ ○ /privacy-policy
├ ○ /refund-policy
├ ○ /services
├ ƒ /sign-in/[[...sign-in]]
├ ƒ /sign-up/[[...sign-up]]
├ ƒ /staff/orders
├ ○ /terms
└ ○ /testimonials

ƒ Proxy (Middleware)
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

---

## 5. IMMEDIATE NEXT STEPS & ACTION PLAN FOR NEXT AGENT

The foundation and public interface are completely ready. You are entering **Phase 3 & Phase 4**.

### STEP 1: DATABASE CONNECTION & SEEDING (Phase 3)
1. Request or update a real `DATABASE_URL` in `.env.local` for Neon PostgreSQL.
2. Run database migration / push:
   ```bash
   npx drizzle-kit push
   ```
3. Create a seed script `src/lib/db/seed.ts` to populate default package categories, media platforms, and initial packages (e.g., Nigerian Starter, Nigerian Pro, African Reach, Global Authority).

### STEP 2: TYPED DAL & SERVER ACTIONS (Phase 3.2 / 3.3)
1. **Packages DAL (`src/lib/dal/packages.ts`)**:
   - `getPackages()`, `getPackageBySlug(slug)`, `getPackageCategories()`.
2. **Orders DAL (`src/lib/dal/orders.ts`)**:
   - `createOrder()`, `getCustomerOrders(customerId)`, `getOrderById(orderId)`, `updateOrderStatus()`.
3. **Server Actions (`src/lib/actions/*`)**:
   - Standard action state wrappers following `next-project-blueprint.md`:
     ```ts
     type ActionState<T> =
       | { success: true; data: T }
       | { success: false; error: string; fieldErrors?: Record<string, string[]> }
     ```

### STEP 3: CHECKOUT & PAYMENT FLOW (Phase 4)
1. Build `src/app/(public)/packages/[slug]/page.tsx` (Package Detail page with full outlet breakdown).
2. Build `src/app/(checkout)/checkout/[packageSlug]/page.tsx` (Checkout form supporting guest checkout and authenticated checkout).
3. Integrate Paystack payment gateway:
   - Server-side initialization endpoint.
   - Paystack Webhook handler `src/app/api/webhooks/paystack/route.ts` to transition order status from `pending_payment` -> `payment_received` -> `submission_required`.
   - Bank transfer proof upload flow (`bank_transfer`).

### STEP 4: SUBMISSION & CUSTOMER DASHBOARD (Phase 5)
1. Build PR submission wizard (`submission_required` -> `submitted`):
   - Upload press release file or paste text.
   - Upload images & logo assets.
   - Add target date & special instructions.
2. Build Customer Dashboard pages:
   - `/dashboard/orders` (Order list with filter tabs & StatusBadge).
   - `/dashboard/orders/[id]` (Order details stepper, outlet progress tracker, file downloads, messaging tab).
   - `/dashboard/messages` (Threaded customer ↔ staff messaging).

### STEP 5: ADMIN & STAFF PORTAL (Phase 6)
1. `/admin/orders` — Master order queue, assignment to editors, status changer, outlet fulfillment manager.
2. `/admin/packages` — CRUD package manager.
3. `/admin/payments` — Verify bank transfer proofs, view transactions, issue refunds.
4. `/staff/orders` — Editor portal showing only assigned orders.

---

## 6. CRITICAL RULES & CODE QUALITY CHECKS FOR THE NEXT AGENT

1. **Do Not Touch Working Shell & Public Components Unnecessarily**:
   - `src/components/shell/*` and `src/components/marketing/*` are styled, responsive, and fully tested.
2. **Obey Auth DAL**:
   - Always resolve user identity via `getCurrentActor()` or `requireActor()` from `@/lib/auth/dal`. Never read raw Clerk claims directly in components.
3. **Use Design Tokens & Status Badges**:
   - Use `<StatusBadge status={order.status} category="order" />` for status visuals.
4. **Validation via Zod**:
   - Validate all Server Action inputs using Zod schemas.
5. **Verification before Handing Off**:
   - Always run `npm run build` after implementing features to ensure clean compilation.

---

*This document serves as the complete source of truth for the next Antigravity session.*
