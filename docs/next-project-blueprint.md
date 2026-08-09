# Next.js 16 Application Architecture & Product Conventions Blueprint

> **Status:** audited against the PH125 CRM repository on 2026-08-08
> **Audience:** product engineers and coding agents starting the next application
> **Target stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, Prisma 7 with PostgreSQL, NextAuth/Auth.js v5, Zod, and server actions
> **Purpose:** preserve the useful architecture and interaction language of PH125 without copying its product-specific roles, data model, or known defects

## 1. How to use this document

This is both an audit and a build blueprint. It deliberately distinguishes three kinds of guidance:

- **Observed:** what PH125 currently does.
- **Carry forward:** a proven convention that the next project should retain.
- **Correct first:** an incomplete, inconsistent, or unsafe PH125 behavior that must not become a new-project convention.

The new product's role names, record types, workflows, and signup policy are not known yet. Do not rename `admin`, `internal_ops`, and `agent` and assume the access model is finished. Before building feature routes, complete the capability matrix in [Section 7](#7-capability-based-access-control) using the new product's language.

The first engineering gate for the new project is therefore:

1. Confirm the canonical stack and supported deployment targets.
2. Name every human and system actor.
3. Approve the role, permission, record-scope, and field-visibility matrix.
4. Choose the account-creation policy: open signup, approval-gated signup, invitation, or a documented combination.
5. Confirm the app-shell information architecture and mobile behavior.
6. Only then implement feature modules.

## 2. Executive summary

PH125 is a server-first, dual-portal CRM:

- Server components authenticate and load Prisma data.
- Client components provide interactive tables, forms, drawers, notifications, and local optimistic state.
- Search, filters, sort, tabs, and pagination generally live in the URL.
- Server actions validate with Zod, authorize again on the server, write through Prisma, and revalidate affected paths.
- Next.js `proxy.ts` provides a fast optimistic redirect layer; `src/lib/dal.ts` is intended to be authoritative.
- NextAuth uses a credentials provider and a 30-day JWT. The DAL reloads the user from PostgreSQL so deleted or inactive accounts do not retain working access.
- Users are normally created through an email invitation. Password-reset and invitation links use single-use expiring tokens whose hashes, not raw values, are stored.
- Admin and agent areas use the same page shell shape: fixed sidebar, top header, full-width content, page header, then cards/tables/detail content.
- No global browser-state library is used. The project separates server state, URL state, form state, and transient component state.
- Prisma writes that span related records use transactions. Database scripts have a valuable fail-closed production-target guard.

The next project should retain those principles while fixing several structural gaps:

- RBAC must be capability- and scope-based rather than scattered string comparisons.
- Public-route definitions, navigation, home routing, and page authorization must derive from shared policy metadata.
- Every route handler and server action must use the authoritative user lookup and record-scope checks.
- Sidebars need real desktop collapse and mobile navigation; PH125 has neither.
- Dialogs and drawers need complete focus management.
- Tailwind tokens, fonts, and component APIs need one source of truth.
- Account provisioning, token consumption, file access, rate limiting, auditability, and automated coverage need stronger guarantees.

## 3. Canonical stack

| Concern | Pinned choice | Convention |
|---|---|---|
| Framework | Next.js 16 App Router | Read the installed `node_modules/next/dist/docs` before using framework APIs; Next 16 conventions may differ from older examples. |
| UI runtime | React 19 | Prefer server components; add `"use client"` only at the smallest interaction boundary. |
| Language | TypeScript, strict mode | Do not use `any` in product contracts. Validate untrusted runtime data even when types exist. |
| Styling | Tailwind CSS v4 | CSS-first setup with `@import "tailwindcss"`, `@theme`, and explicit source detection where necessary. |
| Authentication | NextAuth/Auth.js v5 | Auth library owns credentials/session cookies; application DAL owns authorization and active-user checks. |
| Database | PostgreSQL | Use constraints and indexes for invariants, not application checks alone. |
| ORM | Prisma 7 | Runtime uses the pg driver adapter; CLI URL lives in `prisma.config.ts`. |
| Validation | Zod 4 | Validate forms, query parameters, environment variables, webhooks, and API payloads at their boundaries. |
| Mutations | Server actions by default | Route handlers remain appropriate for external callbacks, uploads/downloads, webhooks, and non-React consumers. |
| Feedback | Inline state + Sonner | Field errors remain beside fields; global success/failure notifications use an accessible toast region. |
| Rich content | TipTap when required | Store sanitized HTML only when rich text is a real domain requirement. |
| Files | Private object storage | Authorize before issuing upload tokens and again before every download. |
| Testing | Node test runner plus browser E2E | Unit-test policies/query builders; integration-test authorization; browser-test critical workflows and accessibility. |

Do not copy exact dependency patch versions into a new repository without verifying compatibility. Pin the major architecture above, install compatible current releases together, generate a lockfile, and treat the lockfile as deploy input.

## 4. Module and dependency architecture

### 4.1 Recommended directory shape

~~~text
src/
  app/
    (public)/                 public marketing and account-entry routes
    (app)/                    authenticated product shell
      admin/                  only if the product truly has a separate admin area
      workspace/              primary authenticated experience
    api/
      auth/[...nextauth]/
      uploads/
      downloads/
      webhooks/
    globals.css
    layout.tsx
  components/
    shell/                    AppShell, Sidebar, TopNav, MobileNav
    ui/                       Button, Card, Badge, Drawer, Dialog, Field, DataTable
    features/
      <feature>/              feature-specific client islands and presentations
  lib/
    auth/
      config.ts               Auth.js provider and callbacks
      dal.ts                  current actor and require* helpers
      policy.ts               roles, permissions, navigation and route policies
      tokens.ts               invite/verify/reset token lifecycle
    actions/
      <feature>.ts            authenticated server mutations
    db/
      client.ts
      guard.ts
    queries/
      <feature>.ts            reusable, authorized reads/query builders
    validation/
    pagination.ts
    env.ts
  types/
prisma/
  schema.prisma
  migrations/
  seed.ts
docs/
  design-system.md
  authorization-matrix.md
  next-project-blueprint.md
~~~

Route groups may be renamed, but responsibilities must remain clear. PH125 places actions directly under `src/lib/actions` and its auth/DAL utilities directly under `src/lib`; a new project should use subfolders once the number of modules justifies them.

### 4.2 Dependency direction

The dependency flow is one way:

~~~mermaid
flowchart LR
  R[Pages, layouts, route handlers] --> D[Auth DAL and policy]
  R --> Q[Authorized queries]
  R --> C[Presentation components]
  C --> A[Server actions]
  A --> D
  A --> V[Zod/domain validation]
  A --> P[Prisma client]
  Q --> D
  Q --> P
  P --> DB[(PostgreSQL)]
~~~

Rules:

- Presentation components never import Prisma.
- Client components never import server-only DAL, database, secret, or email modules.
- Pages do not contain reusable mutation logic.
- A feature action authenticates, authorizes, validates, applies record-scope rules, mutates, audits, and revalidates.
- Query helpers accept an authenticated actor or derive it internally; they never trust a caller-supplied user ID as proof of identity.
- Domain calculations remain pure where possible and receive already validated inputs.
- Direct imports are preferred over broad barrel exports to keep bundles and server traces analyzable.

### 4.3 Server and client boundaries

Use a server component by default when it:

- Reads the session, database, environment, filesystem, or secrets.
- Performs initial data loading.
- Renders static or request-specific presentation.
- Can avoid browser-only state and event handlers.

Use a client component when it:

- Responds to user events without navigation.
- Uses `useState`, `useActionState`, `useTransition`, `usePathname`, `useRouter`, or `useSearchParams`.
- Integrates a browser-only editor, chart, clipboard, upload, or portal.
- Manages a drawer, dialog, popover, or optimistic interaction.

Keep client boundaries narrow. Serialize only the fields the client needs, convert Prisma `Decimal` and `Date` values intentionally, and do not pass a large database object through React merely because it is convenient.

## 5. Request and data flows

### 5.1 Protected page read

~~~mermaid
sequenceDiagram
  participant B as Browser
  participant X as proxy.ts
  participant L as Layout/Page
  participant D as Auth DAL
  participant Q as Authorized query
  participant DB as PostgreSQL
  B->>X: GET /workspace/items?q=acme&page=2
  X->>X: Cheap cookie/JWT check
  X-->>B: Redirect only when obviously invalid
  X->>L: Continue request
  L->>D: requirePermission(...)
  D->>DB: Reload active user and access metadata
  D-->>L: SessionActor
  L->>Q: Parse URL and query within actor scope
  Q->>DB: findMany + count
  DB-->>Q: Minimal selected records
  Q-->>L: Serializable page result
  L-->>B: Server-rendered page + client islands
~~~

Proxy is not the authorization boundary. It exists to avoid rendering work for obvious anonymous or wrong-area requests. The page/query remains secure if proxy is bypassed.

### 5.2 Server-action mutation

~~~mermaid
sequenceDiagram
  participant F as Form/client event
  participant A as Server action
  participant D as Auth DAL
  participant V as Zod/domain rules
  participant DB as PostgreSQL
  participant N as Cache/UI
  F->>A: FormData or typed command
  A->>D: requirePermission(...)
  D-->>A: Active actor
  A->>V: Parse and normalize untrusted input
  V-->>A: Typed data or field errors
  A->>DB: Scoped lookup + transaction
  DB-->>A: Result
  A->>DB: Audit event in same transaction when required
  A->>N: revalidatePath/revalidateTag
  A-->>F: Typed ActionState
~~~

Authenticate before expensive parsing or database work when the action is private. Never accept `actorId`, `role`, `tenantId`, or record ownership from the form as authority.

## 6. Identity, authentication, and account lifecycle

### 6.1 What PH125 currently does

PH125 uses a NextAuth v5 credentials provider in `src/lib/auth.ts`:

- Email is trimmed and lowercased.
- The user row must exist, be active, have a password hash, and pass bcrypt comparison.
- The JWT stores ID, role, and referral code.
- Session lifetime is 30 days.
- `src/lib/dal.ts` reloads the user on protected server renders and rejects missing or inactive rows.
- `src/proxy.ts` reads the optimistic JWT to redirect anonymous and visibly wrong-role traffic.
- `/api/auth/clear-stale` signs out a JWT whose database user no longer exists.

This separation is worth retaining: the auth library proves the session cookie, while the application's DAL establishes current access.

### 6.2 Account states

Do not overload one Boolean to describe the entire account lifecycle. Recommended states:

| State | May authenticate? | Meaning |
|---|---:|---|
| `pending_verification` | No | Open-signup email has not been verified. |
| `pending_approval` | No | Product requires an administrator to approve the application. |
| `invited` | No | Account exists but the invitation has not been consumed. |
| `active` | Yes | Account may sign in, subject to role and scope. |
| `suspended` | No | Temporarily disabled; preserve audit/history. |
| `closed` | No | Ended account; retention/deletion policy applies. |

If the product only needs `isActive`, document what “active but no password” means. PH125 creates invitees with `isActive: true` and distinguishes activation by a null password hash; that works but makes reporting and policy less explicit.

### 6.3 Choose account-creation modes explicitly

The new product may support one or more modes:

1. **Invitation only:** an authorized user creates an account; the recipient sets a password through an expiring link.
2. **Open signup:** a person registers, verifies email, and receives a safe default role/scope.
3. **Approval-gated signup:** a person applies, staff approves, then the account is invited or activated.
4. **Organization invitation:** a tenant administrator invites a person into a specific tenant and role.

Each mode must specify:

- Who may initiate it.
- Which role and tenant/scope are assigned.
- Whether email verification or human approval is required.
- Duplicate-email behavior.
- Token TTL and resend rules.
- Abuse protection and rate limits.
- Audit events and notification recipients.
- What happens if email delivery fails.

Never let a public signup form choose a privileged role. The server assigns the safe default or applies an approved invitation.

### 6.4 Login

Login requirements:

- Normalize email through one shared function on every read and write.
- Validate shape before the database lookup.
- Return one generic credential error for unknown email, inactive account, missing password, and wrong password.
- Rate-limit by a privacy-conscious combination of account key and network signal.
- Log security events without logging passwords, full reset tokens, session cookies, connection URLs, or provider secrets.
- Redirect only to a validated same-origin destination or a known route.
- Use `autocomplete="email"` and `autocomplete="current-password"`.
- Preserve the intended destination in a safe callback parameter.
- Do not reveal whether an invite exists from the login error.

### 6.5 Sessions and current actor

The session payload must stay minimal. ID plus a coarse optimistic role hint is enough; personal profile fields should be read from the database.

~~~ts
export type SessionActor = {
  id: string
  email: string
  displayName: string
  status: 'active'
  role: Role
  tenantId: string | null
}
~~~

Use React `cache` for per-request deduplication of `getCurrentActor`. Do not use module-level mutable request state. Decide and document:

- JWT or database sessions.
- Absolute and idle expiry.
- Whether role/permission changes invalidate existing sessions immediately.
- “Sign out all devices” behavior.
- Session/device audit metadata.

JWT sessions are acceptable, but every sensitive read/write still reloads current authorization facts. Route handlers must use the same DAL rather than calling low-level `auth()` and trusting stale JWT claims.

### 6.6 Invitation, verification, and reset tokens

Carry forward PH125's core token design:

- Generate at least 32 random bytes.
- Email the raw token once.
- Persist only a SHA-256 hash.
- Store a typed purpose, user ID, creation time, expiry, and consumption time.
- Invalidate previous unused tokens of the same purpose when issuing a replacement.
- Atomically mark a valid unused token consumed so concurrent submissions have one winner.
- Give password resets a short TTL; invitations may have a longer documented TTL.
- Return a generic password-reset request result whether or not the email exists.

Improve the transaction boundary: token consumption and the resulting password/account update must succeed together. PH125 consumes the token before hashing/updating the password, so an unexpected later failure can burn a valid link.

Conceptual transaction:

~~~ts
await prisma.$transaction(async (tx) => {
  const token = await consumeValidToken(tx, rawToken, 'password_reset')
  if (!token) throw new InvalidTokenError()

  await tx.user.update({
    where: { id: token.userId },
    data: { passwordHash, accountStatus: 'active' },
  })

  await tx.securityAudit.create({
    data: { actorId: token.userId, event: 'password_changed' },
  })
})
~~~

Do not store token values in analytics, URLs copied into logs, or error monitoring. After success, remove the token-bearing URL through navigation.

## 7. Capability-based access control

### 7.1 The seven control layers

“RBAC” is more than hiding sidebar links. Define all seven layers:

1. **Authentication:** is there a current active actor?
2. **Area/route access:** may this actor enter this app section?
3. **Capability:** may the actor perform this operation?
4. **Record scope:** on which records may the operation run?
5. **Field visibility:** which values may the actor see or change?
6. **Lifecycle rules:** is the operation allowed in the record's current state?
7. **Presentation:** which navigation items, buttons, and columns should appear?

Layers 2–6 are enforced on the server. Layer 7 improves clarity but is not security.

### 7.2 PH125 role model

| Actor | Current access |
|---|---|
| `admin` | Back-office access, system configuration, users, downline/rate configuration, commissions, deals, content, and approvals. |
| `internal_ops` | Back-office operational access but no user/configuration administration and no commission figures. |
| `agent` | Agent portal, record visibility determined by downline hierarchy, own submissions/applicants, resources, and announcements. |
| House/system user | Database participant for commission calculations; no login and excluded from normal user lists. |
| Public applicant/prospect | No authenticated role; can submit only through explicitly public, validated flows. |

The reusable idea is not those names. It is the distinction between system administration, operational work, scoped external work, and non-human records.

### 7.3 Required new-product matrix

Complete one row per new role:

| Role | Purpose | Home | Permissions | Record scope | Hidden fields | Account management | Configuration |
|---|---|---|---|---|---|---|---|
| `<role-a>` | TBD | TBD | TBD | own / team / tenant / all | TBD | TBD | TBD |
| `<role-b>` | TBD | TBD | TBD | own / team / tenant / all | TBD | TBD | TBD |
| `<role-c>` | TBD | TBD | TBD | own / team / tenant / all | TBD | TBD | TBD |

Then complete a capability matrix:

| Permission | Public | Role A | Role B | Role C | Record-scope rule |
|---|---:|---:|---:|---:|---|
| `user.read` | No | TBD | TBD | TBD | tenant/all |
| `user.invite` | No | TBD | TBD | TBD | tenant/all |
| `record.read` | No | TBD | TBD | TBD | own/team/tenant/all |
| `record.create` | No | TBD | TBD | TBD | assigned tenant |
| `record.update` | No | TBD | TBD | TBD | scoped + state |
| `record.delete` | No | TBD | TBD | TBD | scoped + state |
| `settings.manage` | No | TBD | TBD | TBD | tenant/system |
| `audit.read` | No | TBD | TBD | TBD | tenant/system |

No feature work is complete until its permissions and scopes appear in this matrix.

### 7.4 Typed policy contracts

~~~ts
export const ROLES = ['role_a', 'role_b', 'role_c'] as const
export type Role = (typeof ROLES)[number]

export const PERMISSIONS = [
  'user.read',
  'user.invite',
  'record.read',
  'record.create',
  'record.update',
  'record.delete',
  'settings.manage',
  'audit.read',
] as const
export type Permission = (typeof PERMISSIONS)[number]

export type AccessScope =
  | { kind: 'all' }
  | { kind: 'tenant'; tenantId: string }
  | { kind: 'team'; teamIds: readonly string[] }
  | { kind: 'own'; actorId: string }

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  role_a: [],
  role_b: [],
  role_c: [],
}
~~~

Replace placeholders only after product approval. Keep permissions stable and product-oriented; do not create one role check per button.

### 7.5 DAL API

~~~ts
import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'

export const getCurrentActor = cache(async (): Promise<SessionActor | null> => {
  const session = await auth()
  if (!session?.user?.id) return null

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      displayName: true,
      status: true,
      role: true,
      tenantId: true,
    },
  })

  return user?.status === 'active' ? (user as SessionActor) : null
})

export async function requireActor(): Promise<SessionActor> {
  const actor = await getCurrentActor()
  if (!actor) redirect('/login')
  return actor
}

export async function requirePermission(
  permission: Permission,
): Promise<SessionActor> {
  const actor = await requireActor()
  if (!ROLE_PERMISSIONS[actor.role].includes(permission)) {
    redirect(homePathForRole(actor.role))
  }
  return actor
}
~~~

For route handlers, return `401` or `403` instead of redirecting. Put the shared policy decision in a pure function and expose page/action/route-specific adapters.

### 7.6 Record scopes

PH125's `src/lib/visibility.ts` calculates deal visibility from hierarchy membership and position. That is a good example of record-level access beyond role checks.

For the new product:

- Express scope as a Prisma `where` fragment whenever possible.
- Use the same scope builder for list, count, detail, export, mutation lookup, and file access.
- Fetch a target with `where: { id, ...scope }` instead of fetching by ID and checking later.
- Return “not found” where revealing record existence would leak information.
- Test every role against own, peer, subordinate, parent, other-tenant, inactive, and missing records.

~~~ts
export function recordScopeWhere(
  actor: SessionActor,
  permission: Permission,
): Prisma.RecordWhereInput {
  const scope = resolveScope(actor, permission)
  switch (scope.kind) {
    case 'all':
      return {}
    case 'tenant':
      return { tenantId: scope.tenantId }
    case 'team':
      return { teamId: { in: [...scope.teamIds] } }
    case 'own':
      return { ownerId: scope.actorId }
  }
}
~~~

### 7.7 Field visibility and lifecycle authorization

PH125 hides commission values from `internal_ops` in page mapping, which illustrates field-level access. Generalize this by shaping server queries and DTOs, not merely hiding a client column.

Lifecycle rules belong beside domain policy:

~~~ts
export function canEditRecord(actor: SessionActor, record: RecordSummary) {
  return (
    hasPermission(actor, 'record.update') &&
    isWithinScope(actor, record) &&
    ['draft', 'returned'].includes(record.status)
  )
}
~~~

The server action repeats this decision immediately before mutation. Use database constraints or conditional updates when concurrent status changes matter.

## 8. Proxy, routes, navigation, and layouts

### 8.1 Proxy

Next.js 16 renamed Middleware to Proxy. Use `src/proxy.ts`. It should:

- Identify truly public prefixes and exact auth pages.
- Perform cheap session-cookie/JWT checks only.
- Preserve a safe callback path for anonymous users.
- Redirect signed-in users away from login/reset-request pages.
- Route obvious role-area mismatches to the actor's home.
- Skip Next internals and static assets through a documented matcher.

It must not query the database or become the sole authorization layer.

### 8.2 One route and navigation policy source

PH125 duplicates section names and route rules across sidebars, headers, proxy, and DAL. The new project should centralize declarative metadata:

~~~ts
export type NavItem = {
  href: string
  label: string
  icon: IconComponent
  section: 'workspace' | 'manage'
  permission: Permission
  exact?: boolean
}

export const NAV_ITEMS: readonly NavItem[] = [
  // Filled after the capability matrix is approved.
]

export function navForActor(actor: SessionActor) {
  return NAV_ITEMS.filter((item) => hasPermission(actor, item.permission))
}
~~~

The proxy may use a small edge-safe route policy derived from the same permission vocabulary. Do not import Prisma or Node-only modules into proxy.

### 8.3 Shared authenticated shell

PH125's useful shell convention is:

~~~text
viewport-height flex container
├── sidebar
└── min-width-zero content column
    ├── top navbar
    ├── optional environment banner
    └── vertically scrolling main
        └── full-width page padding
~~~

Carry forward:

- List and dashboard pages are full width; no global `max-w` cap.
- Long forms and single-record detail pages may use a deliberate inner width.
- Every feature page starts with a shared `PageHeader`.
- Nested pages include a back link.
- The page owns its title, subtitle, and actions; the shell owns global identity and navigation.
- The main area is the only vertical document region that scrolls unless a deliberate nested panel requires otherwise.
- Add a “Skip to main content” link and a stable `main` target.

Recommended shell API:

~~~ts
type AppShellProps = {
  actor: SessionActor
  navigation: readonly NavItem[]
  notifications: NotificationSummary
  children: React.ReactNode
}
~~~

### 8.4 Sidebar behavior

**Observed:** PH125 renders a 16rem sidebar at `md` and above, hides it below `md`, and shows a mobile-disclaimer modal. It has no collapse control, persisted collapse state, or usable mobile navigation.

**Required next-project behavior:**

- Desktop expanded width: approximately 16rem.
- Desktop collapsed width: approximately 4–5rem.
- Collapsed items show icons with accessible names and hover/focus tooltips.
- A semantic button toggles collapse and exposes `aria-expanded`.
- Persist only a versioned preference, for example `app-shell:v1:sidebar=collapsed`.
- Initialize without a hydration flash. A tiny pre-paint script or CSS/server-safe default is preferable to a mounted-state effect that causes an extra render.
- Collapse affects layout through CSS classes/variables, not JavaScript width measurements.
- At mobile widths, use a menu button and modal navigation drawer; do not reuse “collapsed desktop” as mobile navigation.
- Mobile drawer traps focus, closes on Escape/backdrop, restores focus, prevents background interaction, contains overscroll, and respects safe-area insets.
- The currently active item uses exact matching for the home route and prefix matching for nested feature routes.
- Badges remain visible and announced without using animation as the only signal.
- Hide unauthorized items, but continue enforcing their permissions on the server.

Sidebar state is presentation state. Local storage is appropriate; do not put it in PostgreSQL unless cross-device preference syncing is a product requirement.

### 8.5 Top navbar

The top navbar owns:

- Mobile navigation trigger.
- Current area/section label or compact breadcrumb.
- Optional global search only if it searches across modules.
- Notification trigger and unread count.
- Actor identity and role label.
- Account menu and sign-out action.

Use links for navigation and buttons for menus/actions. Long names must truncate. Icon-only controls require accessible labels. Popovers close on Escape and outside interaction and restore focus.

### 8.6 Page header

~~~ts
type PageHeaderProps = {
  title: string
  subtitle?: string
  backHref?: string
  backLabel?: string
  actions?: React.ReactNode
}
~~~

Conventions:

- Render the page title as `h1`. PH125's current shared component uses `h2`; correct this in the new project.
- Keep one visible `h1` per page.
- Actions wrap or stack on narrow screens.
- Back navigation is a link with an explicit destination, not `router.back()`.
- Title copy uses the new product's domain language consistently.
- Extend this primitive when a page needs breadcrumbs or status; do not hand-roll a competing header.

## 9. Design system and Tailwind CSS v4

### 9.1 CSS-first configuration

Carry forward the valid PH125 v4 mechanics:

~~~css
@import "tailwindcss";
@source "../";

@theme {
  --color-brand: #000000;
  --color-accent: #000000;
  --font-sans: var(--font-app);
}
~~~

- Use `@theme` for tokens that should generate utilities such as `bg-brand`, `text-accent`, radii, shadows, fonts, and breakpoints.
- Use `:root` for ordinary variables that should not generate Tailwind utilities.
- Keep theme variables at the top level as required by Tailwind v4.
- Use explicit `@source` only where source discovery needs help, such as PH125's `src/components` under its current Turbopack/PostCSS arrangement.
- Use complete static class strings. Map variants to full class names; never build `bg-` + color fragments dynamically.
- Use `@utility` for small low-level behavior Tailwind does not supply.
- Use `@layer components` for a small stable component-class API or uncontrolled third-party/rich-text markup.
- Use `@apply` sparingly.

### 9.2 Token strategy

PH125 duplicates brand colors in `@theme` and `:root`. The new project must define one governed semantic model:

~~~css
@theme {
  --color-brand: var(--brand);
  --color-accent: var(--accent);
  --color-surface: var(--surface);
  --color-surface-muted: var(--surface-muted);
  --color-foreground: var(--foreground);
  --color-muted: var(--muted);
  --color-border: var(--border);
  --color-danger: var(--danger);
  --radius-card: 0.75rem;
  --shadow-card: 0 1px 3px rgb(0 0 0 / 0.08);
}

:root {
  --brand: #0c1b33;
  --accent: #3ca1e6;
  --surface: #ffffff;
  --surface-muted: #f8fafc;
  --foreground: #0f172a;
  --muted: #64748b;
  --border: #d8e2ee;
  --danger: #dc2626;
}
~~~

If theming is required, override the ordinary semantic variables under a documented selector and set `color-scheme`. Do not define an unused theme such as PH125's current `[data-theme="portal"]` block.

### 9.3 Typography and fonts

Choose one font-loading strategy. Prefer `next/font` for primary web fonts and bind its variable to Tailwind. PH125 currently imports Inter in CSS while root layout also loads Geist; the effective choice is unclear and duplicates work.

Typography rules:

- Use semantic headings in hierarchical order.
- Use tabular numerals for financial or comparative columns.
- Format dates, numbers, and currency through cached `Intl` formatters.
- Use `text-pretty` or `text-balance` on prominent headings.
- Long user content must wrap, truncate, or clamp deliberately.
- Loading text uses an ellipsis character: “Saving…”.

### 9.4 Abstraction ladder

Apply this order:

1. Compose existing Tailwind utilities in markup.
2. Extract repeated markup into a shared React component.
3. Add a missing design token.
4. Add a low-level custom utility.
5. Add a small stable component class.

Do not create giant page-specific CSS classes. Do not hide every utility behind `@apply`. Rich text is the main exception: render it inside a scoped wrapper and sanitize the HTML.

## 10. Shared UI primitives

### 10.1 Cards

Use one neutral card primitive with optional regions:

~~~ts
type CardProps = {
  as?: 'section' | 'article' | 'div'
  title?: string
  description?: string
  actions?: React.ReactNode
  footer?: React.ReactNode
  children: React.ReactNode
}
~~~

Card rules:

- Cards group related information; do not wrap every element for decoration.
- A clickable card uses one real link stretched appropriately, not a clickable `div`.
- Stat cards have a label, value, optional comparison/context, loading skeleton, and permission-aware value.
- Status color is accompanied by text.
- Preserve consistent border, radius, shadow, and padding tokens.
- Handle missing/zero values explicitly.

### 10.2 Data tables

Tables are for comparative structured data. They must provide:

- Semantic `table`, `thead`, `tbody`, `th scope="col"`, and row headers where appropriate.
- Server-side filtering/sorting/pagination for database-backed lists.
- Link-based primary navigation.
- Buttons only for row actions.
- Empty, loading, error, and no-filter-results states.
- A horizontally scrollable wrapper where columns cannot collapse safely.
- Stable sorting with a deterministic tie-breaker.
- `aria-sort` on the active sortable header.
- Tabular numeric alignment and `Intl` formatting.
- Permission-based column shaping on the server.
- A responsive alternative for genuinely unusable mobile tables, not a blanket desktop-only warning.

For more than roughly 50 browser-rendered rows, consider server paging, virtualization, or `content-visibility`. Do not render an unbounded dataset.

### 10.3 Badges and statuses

Use a typed mapping from domain state to label and full static Tailwind classes. Unknown states render a safe neutral fallback and generate an observable error in development.

~~~ts
const STATUS_VIEW: Record<RecordStatus, {
  label: string
  className: string
}> = {
  active: {
    label: 'Active',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  inactive: {
    label: 'Inactive',
    className: 'border-slate-200 bg-slate-100 text-slate-600',
  },
}
~~~

### 10.4 Empty, loading, and error states

Every async region defines:

- Initial loading skeleton with stable dimensions.
- Empty state for no records.
- Filtered-empty state with a clear-filter action.
- Recoverable error with a next step.
- Permission-denied/not-found behavior without leaking data.
- Pending mutation state that preserves context.

Use route-level `loading.tsx` and `error.tsx` where a route segment benefits. Use Suspense boundaries around independent slower regions rather than making the entire page wait.

## 11. Forms, drawers, and dialogs

### 11.1 Which surface to use

| Surface | Use when | Avoid when |
|---|---|---|
| Inline form | Small action belongs to the current context | It crowds a dense list or has many fields |
| Drawer | Create/edit is contextual, short-to-medium, and should preserve the underlying list | The flow needs deep linking, multiple major sections, or large previews |
| Modal dialog | Brief confirmation, focused choice, or compact task | Long scrolling forms or complex navigation |
| Dedicated page | Long form, multi-step workflow, complex record, shareable URL, or high-risk operation | A 2-field contextual edit |

PH125's right-side drawer convention is valuable: headers and footers remain fixed while the body scrolls, and forms submit through an external footer button linked by `form` ID.

### 11.2 Shared form state

~~~ts
export type ActionState<Field extends string = string> = {
  status: 'idle' | 'success' | 'error'
  message?: string
  fieldErrors?: Partial<Record<Field, readonly string[]>>
  formError?: string
}
~~~

For ordinary server-action forms:

- Prefer uncontrolled inputs with `name` and `defaultValue`.
- Use `useActionState` for returned validation and submission state.
- Use controlled state only for genuinely interactive dependent fields, live previews, editors, or search.
- Normalize strings on the server.
- Give every control a linked label, correct type, meaningful autocomplete, and stable error ID.
- Set `aria-invalid` and `aria-describedby` when an error exists.
- Focus the first invalid field after submission.
- Keep values after recoverable validation failures.
- Disable submit only after submission begins and show a specific pending label.
- Use one success pathway: close/reset/refresh/notify exactly once.
- Warn before leaving a materially dirty long form.

### 11.3 Server action template

~~~ts
'use server'

const schema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(100),
})

export async function saveRecord(
  _previous: ActionState<'name'>,
  formData: FormData,
): Promise<ActionState<'name'>> {
  const actor = await requirePermission('record.update')

  const parsed = schema.safeParse({
    id: formData.get('id'),
    name: formData.get('name'),
  })
  if (!parsed.success) {
    return {
      status: 'error',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    }
  }

  const scope = recordScopeWhere(actor, 'record.update')
  const existing = parsed.data.id
    ? await prisma.record.findFirst({
        where: { id: parsed.data.id, ...scope },
        select: { id: true, status: true },
      })
    : null

  if (parsed.data.id && !existing) {
    return { status: 'error', formError: 'Record not found.' }
  }

  await prisma.$transaction(async (tx) => {
    // Apply mutation and audit event.
  })

  revalidatePath('/workspace/records')
  return { status: 'success', message: 'Changes saved.' }
}
~~~

### 11.4 Accessible drawer/dialog contract

Recommended API:

~~~ts
type OverlayProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  initialFocusRef?: React.RefObject<HTMLElement | null>
  closeLabel?: string
  children: React.ReactNode
  footer?: React.ReactNode
}
~~~

Required behavior:

- Render in a portal.
- Use `role="dialog"` and `aria-modal="true"`.
- Associate visible title and description with `aria-labelledby` and `aria-describedby`.
- Move focus inside when opened.
- Trap Tab and Shift+Tab.
- Close on Escape unless the operation explicitly cannot be interrupted.
- Close on a true backdrop click, not a drag that began inside.
- Restore focus to the opener.
- Make background content inert and lock body scroll without losing the prior style.
- Contain overscroll and account for safe-area insets.
- Keep a visible close button with an accessible label.
- Respect reduced motion and animate only transform/opacity.
- Avoid `transition: all`.

PH125's `Overlay.tsx` already portals, locks body scroll, handles Escape and backdrop clicks, and provides modal/drawer sizing. It lacks focus trap, initial focus, focus restoration, inert background, labelled-by semantics, reduced-motion handling, and overscroll/safe-area behavior. Do not copy it unchanged.

### 11.5 Destructive actions

- Never delete on the first click.
- Use a confirmation dialog for material deletion or an undo window for reversible removal.
- Name the target and consequence.
- Require typed confirmation only for exceptionally destructive/bulk operations.
- Re-authorize and re-check record state on the server.
- Prefer archive/disable where retention and history matter.
- Record an audit event.

## 12. State management

### 12.1 State hierarchy

Use the narrowest durable owner:

| State | Owner | Examples |
|---|---|---|
| Database/server state | PostgreSQL + server components | Users, records, permissions, totals |
| URL state | Search parameters/path | Search, filters, sort, page, selected tab, shareable panel |
| Form action state | `useActionState` | Validation, pending, submission result |
| Transition/optimistic state | `useTransition` / `useOptimistic` | Star, read/unread, quick status |
| Local component state | `useState` | Open menu, draft input, temporary confirmation |
| Persistent UI preference | Versioned local storage | Sidebar collapsed, table density |
| Global client store | Add only with evidence | Cross-route offline draft or complex client workflow |

PH125 correctly avoids a global state library. Keep that default.

### 12.2 URL state

URL state is required for list criteria so refresh, back/forward, copy/paste, and server rendering agree.

Conventions:

- Defaults are omitted from the URL.
- Changing search/filter/sort resets `page`.
- Search debounce uses `router.replace` with `scroll: false` so typing does not flood history.
- Explicit tab/filter/sort choices may use `router.push` so Back returns to the previous view.
- Preserve unrelated query parameters.
- Server parsing allowlists every tab, sort, stage, and filter value.
- Client labels derive from the same allowed definitions.
- Invalid values safely fall back; they never become raw Prisma keys.
- Deep-link a selected record/drawer only if returning to it is useful.

### 12.3 Avoid derived-state effects

React 19 lint flags many PH125 effects that synchronously call `setState`. Prefer:

- Deriving values during render.
- Keying/remounting a form when its identity changes.
- Updating related state in the originating event.
- Lazy initializers for expensive initial state.
- Separate components for independent lifecycles.

Effects synchronize with external systems; they are not the default mechanism for calculating React state from props.

## 13. Searching, filters, sorting, and pagination

### 13.1 Canonical query contract

~~~ts
export const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().catch(1),
  q: z.string().trim().max(200).catch(''),
  sort: z.enum(['name-asc', 'name-desc', 'newest']).catch('name-asc'),
  status: z.enum(['all', 'active', 'inactive']).catch('all'),
})

export type ListQuery = z.infer<typeof listQuerySchema>
~~~

In Next.js 16, page `searchParams` are asynchronous in the current project. Await them, then parse on the server.

### 13.2 Search

PH125's stronger deal search:

- Trims the query.
- Splits it into terms.
- Requires every term.
- Searches each term across several relevant fields with case-insensitive `contains`.

Carry that pattern when datasets are modest and the fields are indexed appropriately. For larger/fuzzier search, use PostgreSQL full-text/trigram search or a dedicated service; do not grow an unbounded forest of `contains` clauses.

Search rules:

- Normalize whitespace.
- Limit query length.
- Search only approved fields.
- Escape nothing manually when Prisma parameterization handles values.
- Add indexes informed by real query plans.
- Define whether terms use AND or OR semantics.
- Show the active criteria and a clear action.

### 13.3 Filters and sort

- Parse filters and sort into typed allowlisted values.
- Build Prisma `where` and `orderBy` in a pure testable function.
- Apply the actor scope and product filters together.
- Always add a stable secondary order, usually name or ID/created time.
- Keep private/personal filters, such as PH125's starred deals, tied to the current actor from the DAL.
- Do not accept arbitrary column names or sort directions from the URL.

### 13.4 Offset pagination

PH125 uses one shared page size of 20:

~~~ts
export const PAGE_SIZE = 20

export function pageRange(page: number, size = PAGE_SIZE) {
  return { skip: (page - 1) * size, take: size }
}
~~~

Use offset pagination when:

- Users navigate by page number.
- Counts are affordable.
- The result set is moderate.
- Slight movement between pages under concurrent writes is acceptable.

Query items and count in parallel when independent:

~~~ts
const [items, total] = await Promise.all([
  prisma.record.findMany({ where, orderBy, skip, take, select }),
  prisma.record.count({ where }),
])
~~~

Return `page`, `pageSize`, `totalItems`, and `totalPages`. If a requested page exceeds the final page, redirect or render the final valid page rather than a confusing blank state.

Pager controls should be links for navigation so browser link behavior works. Preserve filters and omit `page=1`.

### 13.5 Cursor pagination

Use cursor pagination for large or rapidly changing feeds, infinite scrolling, audit logs, or activity streams. The cursor must use a stable unique ordering pair such as `createdAt + id`. Document forward/back behavior and do not claim an exact total unless one is separately computed.

## 14. Prisma, data modeling, and mutation conventions

### 14.1 Prisma 7 client

PH125 correctly uses the PostgreSQL driver adapter:

~~~ts
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })
~~~

Cache the client on `globalThis` outside production to avoid duplicate development pools. The runtime singleton is the deliberate place where a client is constructed. Scripts use the guarded client factory described in [Section 16](#16-database-and-operational-safety).

### 14.2 Schema conventions

- Use UUID/CUID IDs consistently.
- Map database snake_case only if that is a deliberate database convention.
- Add `createdAt` and `updatedAt` where lifecycle/history matters.
- Use explicit relations and deletion behaviors.
- Use unique constraints for real invariants.
- Add indexes for foreign keys and common scope/filter/sort predicates.
- Prefer enums or checked reference data for closed states; PH125 stores many state and role values as free strings.
- Store money as decimal or integer minor units, never floating point.
- Store timestamps with timezone and format them at the UI boundary.
- Distinguish human users, service actors, and domain participants rather than using login-null heuristics alone.
- Avoid hard deletion when auditability or historical relations matter.

PH125's domain is organized into identity/tokens, applications, hierarchical profiles, commission configuration, pipeline templates and snapshots, deals/notes/files/tasks, prospects, announcements/resources/notifications, and audit logs. The transferable convention is grouping models by bounded domain and preserving immutable snapshots where later configuration changes must not rewrite history.

### 14.3 Reads

- Query through authorized server code.
- Select the minimal scalar fields and required relations.
- Apply record scope inside the database query.
- Parallelize independent queries with `Promise.all`.
- Avoid serial request waterfalls by starting independent work early.
- Build Maps/Sets for repeated lookups rather than repeated array scans.
- Use React `cache` only for per-request deduplication unless a deliberate cross-request cache and invalidation policy exists.
- Do not cache personalized authorization results across users.

### 14.4 Writes and transactions

Use a transaction when several writes represent one business outcome:

- Approve application + create account + assign membership + audit event.
- Create record + initialize workflow stages/tasks.
- Update configuration + normalize order + audit before/after.
- Consume reset token + update password + revoke sessions.
- Delete/replace file metadata + update owning record.

External email/object-storage calls cannot participate in a database transaction. Choose a failure model:

- Transactional outbox and background delivery for reliable workflows.
- Commit then send with a retryable delivery state.
- For low-risk flows, return “created but delivery failed” and expose a resend action.

Do not leave a half-created account without a documented recovery path.

### 14.5 Validation and errors

- Zod validates syntax and basic bounds.
- Domain policy validates relationships, current state, and authorization.
- Database constraints arbitrate races.
- Map expected Prisma codes to specific user-facing outcomes.
- Let unexpected errors reach structured monitoring with sensitive fields redacted.
- Error messages state what the user can do next.
- Do not catch and silently convert every failure to success.

### 14.6 Revalidation and optimistic UI

After a mutation:

- Revalidate the narrowest affected route or tag.
- Revalidate shared layouts only when their data changed.
- Redirect after create when the new record has a canonical detail page.
- Use optimistic updates for small reversible interactions such as stars/read status.
- Roll back the optimistic state and show an actionable error on failure.
- Do not use optimistic UI for irreversible or security-sensitive completion.

## 15. Files, rich text, notifications, and auditing

### 15.1 Private file lifecycle

Required upload flow:

1. Client asks the server for an upload token with intended owner/type/name/size.
2. Server loads the active actor through the DAL.
3. Server checks upload permission and record scope.
4. Server validates file size, MIME type, and filename metadata.
5. Storage issues a short-lived token bound to those constraints.
6. Completion callback verifies provider authenticity and trusted token payload.
7. Server re-checks the target/invariants and writes metadata.
8. Replacement/deletion schedules old-object cleanup.
9. Download route re-authenticates and applies the same record-scope policy.
10. Response uses private/no-store cache policy and safe content-disposition handling.

Never assume an unguessable object ID is authorization. Never trust client-supplied `userId` or `tenantId` in upload metadata. Consider malware scanning and content sniffing requirements for the product's risk level.

### 15.2 Rich text

- Store rich text only where plain text is insufficient.
- Sanitize on the server before persistence or before rendering.
- Scope rendered styles to a `.rich-text` wrapper.
- Validate maximum size.
- Treat pasted links and embedded media as untrusted.
- Keep editor code in a client island and dynamically load it if it materially affects the bundle.

### 15.3 Notifications

Model notification rows per recipient when individual read state and auditability are required. Notification APIs must:

- Derive the recipient from the current actor for “my notifications.”
- Require a privileged permission for broadcasts.
- Prevent arbitrary client invocation of internal fan-out helpers.
- Mark read using `where: { id, userId: actor.id }`.
- Paginate history.
- Render unread counts consistently in header/sidebar.
- Use `aria-live="polite"` for asynchronous feedback, not for every list item.

### 15.4 Audit logs

Record high-value events:

- Authentication failure thresholds, password changes, session revocation.
- User invite/activation/suspension/role change.
- Permission/configuration changes.
- Record create/update/archive/delete and workflow transitions.
- File upload/download/delete when sensitivity warrants it.
- Administrative exports.

An audit event should include actor, tenant, action, target type/ID, timestamp, request correlation ID, and safe before/after data. Never store secrets or entire sensitive payloads by default.

## 16. Database and operational safety

PH125's database target guard is a strong convention to carry forward:

- Classify the hostname as local, preproduction, production, or unknown.
- Fail closed for unknown targets.
- Construct script clients only after the guard passes.
- Require a production-write unlock whose value equals the exact resolved hostname, not `true` or `1`.
- Hard-lock destructive demo seeding to localhost.
- Gate destructive Prisma CLI verbs.
- Keep read-only and forward-only commands usable, while printing non-local targets prominently.
- Exempt build-time generation carefully so deploys do not fail.

Generalize names and host rules for the next product; never copy PH125's real host prefixes or credentials into documentation or another repository.

Additional operational rules:

- Parse environment variables once through a server-only schema and fail at startup for missing required values.
- Keep separate credentials per project and environment.
- Never reuse a production database URL in a demo fork.
- Migrations are forward-only in deployment; destructive development commands are not production workflows.
- Seed scripts are idempotent unless explicitly named and guarded as destructive.
- Backups and restore drills are part of production readiness.
- Logs redact database URLs, auth headers, cookies, raw tokens, and provider keys. PH125's blob route currently logs a token prefix; do not carry that behavior forward.
- Add request IDs to server logs and provider callbacks.
- Send email/storage failures to monitoring with retry context.

## 17. Testing and quality gates

### 17.1 Required test layers

**Pure unit tests**

- Permission lookup and scope resolution.
- Lifecycle policy.
- URL parsing and serialization.
- Query-builder `where` and `orderBy` output.
- Pagination boundaries.
- Zod schemas and normalization.
- Token hashing/expiry decisions.
- Domain calculations.
- Database target classification.

**Database integration tests**

- Each role against own/team/tenant/foreign records.
- Active, suspended, deleted, and stale-session users.
- Uniqueness and concurrent token consumption.
- Transaction rollback for multi-write workflows.
- Account provisioning and resend recovery.
- Private file metadata authorization.
- Audit-event creation.

**Route/action integration tests**

- Anonymous `401`/redirect behavior.
- Authenticated `403` behavior.
- Server actions cannot be called with forged IDs/roles/tenant IDs.
- Public endpoints are exactly the intended set.
- Upload and download authorization.
- Webhook signature verification.
- Revalidation outcomes.

**Browser E2E tests**

- Signup/invite, verification/set-password, login, logout, forgotten password.
- Every role's landing page and navigation.
- Search, filter, sort, pagination, back/forward, copied URLs.
- Drawer create/edit, validation errors, close and focus restoration.
- Mobile navigation and desktop sidebar persistence.
- Destructive confirmations.
- Keyboard-only operation and automated accessibility checks.

### 17.2 CI gates

Every pull request must run:

- Type check.
- ESLint with zero errors.
- Unit and integration tests.
- Production build.
- Migration/schema validation.
- Secret scanning and dependency audit appropriate to the organization.
- Browser smoke tests for critical paths.

For UI primitives, add visual regression coverage if the team has infrastructure for it.

### 17.3 Current PH125 baseline

At audit time:

- `test:pipeline-config`: 4 tests passed.
- `test:deals`: 6 tests passed.
- `test:resources`: 4 tests passed.
- Total focused domain tests: 14 passed.
- ESLint reported 25 findings: 18 errors and 7 warnings.

Do not state that PH125 is lint-clean. Major failure categories include explicit `any`, synchronously setting state in effects under React 19 lint rules, unused imports, and unescaped content. The next project starts with a clean CI gate rather than inheriting this debt.

## 18. Prioritized PH125 audit findings

These findings are evidence for the blueprint. They are not instructions to modify PH125 as part of this document task.

### Critical: authorization and public-route consistency

1. **The public application page is not public in proxy.** `src/app/join/[code]/page.tsx` presents a public recruiting application, but `src/proxy.ts` does not include `/join` in `PUBLIC_PREFIXES`. Anonymous applicants are redirected to login.
2. **Deal upload authorization is incomplete.** `src/app/api/blob/upload/route.ts` authenticates the session and checks staff role for resources, but a supplied `dealId` is not checked against role or record visibility before issuing a token. Completion checks only that the deal exists.
3. **Legacy deal-file downloads lack record scope.** `src/app/api/files/[dealId]/[filename]/route.ts` requires any session but does not verify the actor may see the deal. Prefer the private blob download proxy and remove/secure legacy routes.
4. **Route handlers bypass the authoritative DAL.** Several handlers call low-level `auth()` directly. They do not consistently reload active status/current role as `getCurrentUser` does.
5. **Notification server-action surface needs review.** Internal fan-out/read helpers and getter functions should not accept arbitrary user IDs from callable action boundaries without deriving/authorizing the actor.

### High: account and policy integrity

1. **Proxy and portal DAL disagree.** Proxy comments/logic allow an admin into `/portal` for support, but `PortalLayout` calls `requireAgent()` and redirects the admin.
2. **Password reset is not atomic.** `consumeAuthToken` marks the token used before password hashing/user update.
3. **Application approval is multi-step without a recovery state.** User creation, application update, token creation, and email delivery can partially succeed.
4. **Roles and statuses are free strings.** Prisma does not constrain `User.role` or several domain states, while TypeScript frequently casts strings to role unions.
5. **No visible rate limiting/abuse controls.** Login, reset requests, public lead/application forms, and resend actions need explicit controls in the next product.
6. **Flyer generation checks only “signed in.”** `src/app/api/flyer/route.ts` describes an agent operation but does not enforce the agent role.

### High: responsive and accessible application shell

1. **No sidebar collapse exists.** Both sidebars are fixed at `w-64` and hidden below `md`.
2. **No functional mobile navigation exists.** `MobileViewportDisclaimer` is a dismissal stored in local storage, not navigation.
3. **Dialog/drawer focus behavior is incomplete.** `Overlay.tsx` lacks focus trap, initial focus, focus restoration, and inert background.
4. **No reduced-motion policy.** Global animations and drawer transitions do not provide a `prefers-reduced-motion` alternative.
5. **Form labels are inconsistent.** Some shared field renderers output labels without `htmlFor` or wrapping the control.
6. **Async feedback is not consistently announced.** Banners/toasts need deliberate live regions.

### Medium: architecture and design-system drift

1. **The documented source of truth is missing.** `README.md` and `globals.css` refer to `docs/design-system.md`, but the file is absent.
2. **Brand implementation contradicts instructions.** Instructions say `BrandEmblem` is an inline SVG and not a PNG; the component currently renders `/images/logo-1.png` through `next/image`.
3. **Font strategy conflicts.** `globals.css` imports Inter while root layout loads Geist through `next/font`.
4. **Tokens are duplicated.** Brand colors appear in both `@theme` and `:root`, increasing drift risk.
5. **Portal theme is unused.** `[data-theme="portal"]` exists in CSS, but no source component applies that data attribute.
6. **Navigation metadata is duplicated.** Admin/portal sidebars and headers separately define route labels and matching.
7. **Shared primitives are named by one portal.** Portal pages import `PageHeader` and `Overlay` from `components/admin`; these belong under shared UI/shell modules.
8. **Legacy naming remains.** `CasesBoard` and “case” symbols coexist with the required “Deals” UI vocabulary.
9. **Pagination uses imperative buttons.** `Pager` works but navigation links would preserve standard browser link behavior.
10. **Page-title semantics vary.** The shared page header renders `h2` while some pages hand-roll `h1`.

### Medium: performance and state hygiene

1. Several components use mount effects or prop-to-state effects that React 19 lint rejects.
2. Some independent server reads are correctly parallelized; preserve that convention throughout.
3. Record visibility currently loads IDs and filters in JavaScript. For larger datasets, express scope as database predicates to avoid large ID arrays and repeated work.
4. Date/currency formatting is inconsistent between shared `Intl` formatters and inline locale calls.
5. Heavy editors/charts should remain isolated client modules and be dynamically loaded when bundle analysis justifies it.

## 19. New-project implementation sequence

### Phase 0: decisions and safeguards

- Approve product actors, roles, permissions, scopes, and hidden fields.
- Choose signup modes and account states.
- Define tenant/team ownership if applicable.
- Confirm supported devices, responsive behavior, and accessibility target.
- Establish environment separation and database guard rules.
- Write `docs/authorization-matrix.md` and `docs/design-system.md`.

**Exit:** no TBD remains in the approved policy matrix.

### Phase 1: foundation

- Scaffold the pinned stack and strict TypeScript.
- Configure Tailwind v4 tokens and `next/font`.
- Configure Prisma 7 adapter, schema, migrations, indexes, and guarded scripts.
- Add Auth.js configuration, minimal session types, DAL, permission policy, and proxy.
- Add structured logging, environment validation, and CI quality gates.

**Exit:** anonymous/active/suspended/wrong-role tests pass and lint/build are clean.

### Phase 2: shell and primitives

- Build AppShell, desktop sidebar, mobile drawer, top navbar, skip link, PageHeader.
- Build Button, Card, Badge, Field, Drawer, Dialog, DataTable, Pager, EmptyState, and feedback primitives.
- Add focus, keyboard, reduced-motion, safe-area, and responsive tests.

**Exit:** shell works for every approved role on desktop/mobile and passes accessibility checks.

### Phase 3: account workflows

- Implement the chosen signup/invitation/approval flows.
- Add verification/reset tokens, email delivery state, resend, rate limits, and security audit events.
- Add login/logout/session revocation and safe callback routing.

**Exit:** end-to-end account workflows pass including expiry, replay, duplicate, suspended, and delivery-failure cases.

### Phase 4: first vertical feature

- Implement one full module: schema, permission/scope, query builder, list URL state, detail, drawer/page form, action, audit, tests.
- Use it to validate conventions before duplicating modules.

**Exit:** the module satisfies every layer in the capability matrix and becomes the reference feature.

### Phase 5: remaining modules and operations

- Add modules by copying architecture, not product code.
- Add private files, notifications, exports, and rich text only when required.
- Load-test real list/search patterns.
- Complete backup, migration, monitoring, incident, and rollback runbooks.

**Exit:** production readiness review passes.

## 20. Definition of done for every feature module

- [ ] Product vocabulary and ownership are defined.
- [ ] Permissions, record scopes, hidden fields, and lifecycle rules are in the approved matrix.
- [ ] Route/page uses authoritative DAL checks.
- [ ] Every server action and route handler re-authorizes.
- [ ] Queries apply record scope in the database.
- [ ] Zod parses every untrusted input.
- [ ] Database constraints/indexes support invariants and query patterns.
- [ ] Multi-write outcomes use a transaction or documented recovery workflow.
- [ ] URL owns shareable list state.
- [ ] Search, filters, sort, and page parameters are allowlisted and tested.
- [ ] Changing criteria resets pagination.
- [ ] Page uses AppShell and PageHeader conventions.
- [ ] Forms use the appropriate inline/drawer/dialog/page surface.
- [ ] Empty, loading, error, success, and permission-denied states exist.
- [ ] Keyboard, focus, labels, live feedback, contrast, reduced motion, and mobile behavior are tested.
- [ ] Dates, numbers, and currency use `Intl`.
- [ ] Audit events exist for sensitive changes.
- [ ] Logs contain no secrets or raw tokens.
- [ ] Unit, integration, authorization, and E2E tests pass.
- [ ] Type check, lint, and production build pass.
- [ ] Documentation and navigation policy are updated.

## 21. Primary research references

Use version-matched local documentation first, then current primary sources:

- Next.js 16 bundled docs: `node_modules/next/dist/docs/01-app/02-guides/authentication.md`, `forms.md`, and `01-getting-started/16-proxy.md`.
- [Next.js authentication guide](https://nextjs.org/docs/app/guides/authentication)
- [Next.js forms guide](https://nextjs.org/docs/app/guides/forms)
- [Next.js Proxy guide](https://nextjs.org/docs/app/getting-started/proxy)
- [Auth.js protecting resources](https://authjs.dev/getting-started/session-management/protecting)
- [Prisma 7 upgrade guide](https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7)
- [Tailwind CSS theme variables](https://tailwindcss.com/docs/theme)
- [Tailwind CSS source detection](https://tailwindcss.com/docs/detecting-classes-in-source-files)
- Tailwind v4 local snapshot used for this audit: commit `90c7718a7fd970c5f891ec3fd2d552a1168a65ef`, snapshot date 2026-08-08.
- [Vercel Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines)
- [WAI-ARIA modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)
- [React: You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect)

## 22. Final handoff rule

The next agent should use PH125 as evidence, not as a template repository to copy wholesale. Preserve its strongest ideas—server-first rendering, authoritative DAL checks, URL-owned list state, Zod server actions, scoped data access, shared shells, email token hashing, transactions, audit history, and fail-closed database tooling—while implementing the corrected interfaces and acceptance gates in this document.
