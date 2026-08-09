# Testing Checklist — /admin/packages

> Work through this before moving to Phase 4.
> Server: **http://localhost:3000** · Phone: **http://192.168.1.8:3000**
> Project: `D:\Mueen\WEB SYSTEMS\pr-platform` (capital **M** — lowercase breaks the build)

---

## Setup

```bash
cd "D:\Mueen\WEB SYSTEMS\pr-platform"
npm run db:sync-users -- --email YOUR@EMAIL.com --role super_admin
```

Then open <http://localhost:3000/admin/packages>

---

## 1. Security boundary — DO THIS FIRST

I could only test anonymous access. A *logged-in but unauthorized* user is a different
code path, and it's the highest-risk area in the build.

```bash
npm run db:sync-users -- --email YOUR@EMAIL.com --role editor
```

Reload, then try to reach each of these directly:

- [ ] `/admin/packages` → must bounce to `/staff/orders`
- [ ] `/admin/packages/new` → must bounce
- [ ] `/admin/packages/<any-id>/edit` → must bounce

Repeat with `--role customer` (should bounce to `/dashboard`):

- [ ] `/admin/packages` blocked for customer
- [ ] `/admin/packages/new` blocked for customer

Then restore: `npm run db:sync-users -- --email YOUR@EMAIL.com --role super_admin`

> **If any of these let you through, stop and report it. Nothing else matters until this holds.**

---

## 2. Create a package

Click **New package**.

- [ ] Typing a name auto-fills the slug
- [ ] After manually editing the slug, it stops auto-filling from the name
- [ ] Add feature rows; remove a middle one — the right one disappears
- [ ] Leave one feature row blank → it's silently dropped on save
- [ ] Filter outlets by "Nigeria", "tech", "Kenya" — results narrow correctly
- [ ] Select several outlets; the count in the legend updates
- [ ] Save → appears in the list with correct price and outlet count

---

## 3. Validation — try to break it

Each error must land **on the right field**, scroll into view, and **preserve your other input**.

| Input | Expected result | ✓ |
|---|---|---|
| Empty name | "Name must be at least 2 characters." | [ ] |
| Slug `My Package!` | Rejects — lowercase/numbers/hyphens only | [ ] |
| Slug `nigerian-starter` | "That slug is already in use." | [ ] |
| Discounted price **higher** than price | Rejects on the discount field | [ ] |
| Min delivery 10, max 5 | Rejects on the min field | [ ] |
| Price `abc` | Rejects as not a number | [ ] |
| No category selected | Rejects on category | [ ] |

---

## 4. Edit + archive dialog

Edit a package, change the price, save.

- [ ] Change persists and shows in the list

Then click **Archive** on a row and test the dialog:

- [ ] Opens with focus already on the confirm button
- [ ] **Tab** repeatedly — focus stays trapped inside the dialog
- [ ] **Escape** closes it, and focus returns to the archive button you clicked
- [ ] Clicking the backdrop closes it
- [ ] Press and drag from **inside** the dialog, release on the backdrop → must **NOT** close
- [ ] Confirm archive → row leaves the default list
- [ ] Status filter → **Archived** → the package is there
- [ ] Restore it → comes back as **Hidden**

---

## 5. Row quick-actions

- [ ] Star icon toggles the Popular badge
- [ ] Eye icon toggles Live / Hidden
- [ ] Archived rows only offer Restore (no star/eye/edit)

---

## 6. Filters (URL state)

- [ ] Search by name, slug, and description each return matches
- [ ] Category dropdown filters correctly
- [ ] Status: Live / Hidden / Archived / All each behave
- [ ] Sorting by name and by price works both directions
- [ ] The URL updates as you filter
- [ ] **Copy the filtered URL into a new tab → same filtered view**
- [ ] Browser **Back** returns to the previous filter state
- [ ] "Clear" resets everything

---

## 7. Dirty-form warning

- [ ] Edit a field, then hit browser Back without saving → "leave site?" prompt
- [ ] Save successfully → no prompt

---

## 8. The loop — the whole point of this build

1. In admin, change a package's price and toggle **Mark as popular**
2. Open <http://localhost:3000/packages> in another tab, reload

- [ ] New price shows on the public site
- [ ] Popular badge shows
- [ ] Hide a package (eye icon) → disappears from `/packages`, still visible in admin
- [ ] Public category pills filter correctly

> This is the client requirement: *"Package prices and media outlets must be editable
> without changing the source code."*

---

## 9. Audit trail

No UI for this yet, so check the database directly:

```bash
cd "D:\Mueen\WEB SYSTEMS\pr-platform"
npm run db:audit
```

- [ ] Every create / edit / archive / restore / toggle you performed has a row
- [ ] Counts match what you actually did (10 actions → 10 rows)

---

## 10. Mobile

Open <http://192.168.1.8:3000/admin/packages> on your phone.

- [ ] Table scrolls horizontally without breaking the page
- [ ] Form is usable; nothing overflows the viewport
- [ ] Sidebar drawer opens/closes

---

## Known broken — do NOT file these

- **"Select Package" 404s** — `/packages/[slug]` is Phase 4
- **New signups can't log in** — Clerk webhook is a stub; `db:sync-users` is the workaround
- **Other admin nav links 404** — only Packages is built
- **Dashboards show zeros** — still hardcoded placeholders
- **Typo'd URLs redirect to sign-in instead of 404** — default-deny proxy
- **`npm run lint` shows 1 error** in `sidebar.tsx` — pre-existing, not from this work

---

## Recommended next step

**Implement the Clerk webhook properly.** It's small, it's the last thing blocking real
users from existing in the system, and every later phase (orders, payments, messaging)
assumes a real `users` row exists. Building checkout on a stubbed user sync is building
on sand.
