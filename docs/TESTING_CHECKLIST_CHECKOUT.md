# Testing Checklist — Phase 4 (Package Detail → Checkout → Payment)

> Server: **http://localhost:3000** · Phone: **http://192.168.1.8:3000**
> Project: `D:\Mueen\WEB SYSTEMS\pr-platform` (capital **M**)
> You are currently **super_admin**.

**Paystack keys are not set yet**, so the card path is deliberately disabled and
shows a notice. The **bank transfer path is fully working** — that's the one that
creates a real order end to end. Test that first.

---

## 1. Package detail page

Start at <http://localhost:3000/packages> and click any package.

- [ ] "Select Package" no longer 404s
- [ ] Price, delivery days, outlet count all correct
- [ ] Full outlet list shows, **grouped by region** (Nigeria, Kenya, United States…)
- [ ] Nigerian Pro shows 15 outlets; Global Authority shows 20
- [ ] Social Media Boost (0 outlets) shows the "no direct placements" copy instead of an empty list
- [ ] "What's included" features render
- [ ] Guarantee box appears
- [ ] Related packages at the bottom link correctly
- [ ] Purchase panel sticks to the top as you scroll (desktop)
- [ ] `/packages/made-up-slug` → 404

**Security check:**
- [ ] In admin, hide a package (eye icon) → its `/packages/<slug>` now 404s publicly

---

## 2. Checkout form

Click **Order this package**.

- [ ] Order summary on the right matches the package
- [ ] As a signed-in user, name and email are pre-filled
- [ ] Breadcrumb (Packages / Name / Checkout) works

**Validation — submit deliberately bad input:**

| Input | Expected | ✓ |
|---|---|---|
| Empty name | "Enter your full name." | [ ] |
| Email `notanemail` | "Enter a valid email address." | [ ] |
| Phone `12` | "Enter a valid phone number." | [ ] |
| All blank | Focus jumps to the **first** invalid field | [ ] |
| Fix one error, resubmit | Your other input is **preserved** | [ ] |

---

## 3. Discount codes

No codes exist in the database yet, so first create one:

```bash
cd "D:\Mueen\WEB SYSTEMS\pr-platform"
node --env-file=.env.local -e "const{neon}=require('@neondatabase/serverless');neon(process.env.DATABASE_URL)`INSERT INTO discount_codes (code,discount_type,value,max_uses,is_active) VALUES ('FIRST15','percent',15,100,true) ON CONFLICT (code) DO NOTHING`.then(()=>console.log('FIRST15 created'))"
```

Then on the checkout page:

- [ ] Enter `first15` **in lowercase** → still applies (case-insensitive)
- [ ] Total drops by 15% and a green "applied" row appears
- [ ] Pressing **Enter** in the code box applies it — does **not** submit the order
- [ ] The X button removes it and the total returns
- [ ] Enter `RUBBISH` → "That code is not recognised."

---

## 4. Place a real order (bank transfer)

- [ ] Choose **Manual bank transfer**
- [ ] Click **Continue to payment**
- [ ] You land on the pay page with an order number like `PRP-2026-XXXXXX`
- [ ] Transfer details show, with your order number as the **payment reference**
- [ ] Amount matches (including discount if applied)
- [ ] Click "I've made the transfer" → confirmation page
- [ ] Confirmation shows order number, package, outlet count, and next steps

**Verify it actually landed in the database:**

```bash
cd "D:\Mueen\WEB SYSTEMS\pr-platform"
npm run db:orders
```

- [ ] Your order appears, status `pending_payment`
- [ ] Outlet count matches the package
- [ ] Status history shows `pending_payment`

---

## 5. Card path (shows as disabled — expected)

- [ ] Choose **Card or bank (Paystack)** → continue
- [ ] Pay page shows the amber "card payment isn't configured" notice
- [ ] Pay button is disabled

That is correct behaviour without keys, **not a bug**. Once you add
`PAYSTACK_SECRET_KEY` and `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` to `.env.local` and
restart the dev server, this button redirects to Paystack.

---

## 6. Edge cases worth trying

- [ ] Open the pay page for an order, then visit it again → still works
- [ ] `/checkout/success?order=NONSENSE` → 404
- [ ] `/checkout/does-not-exist` → 404
- [ ] Place a **second** order — order numbers must differ
- [ ] Mobile: run the whole flow on your phone

---

## 7. Admin-side visibility

- [ ] Archive a package in admin that you already ordered
- [ ] Your existing order still shows the correct package name and price

> This is the snapshot guarantee: orders freeze what was bought, so editing or
> archiving a package never rewrites purchase history.

---

## Known gaps — not bugs

- **No upload page after payment.** Orders sit at `submission_required` with nowhere
  to send materials. That's Phase 5.
- **Bank account numbers are placeholders** (`0000000000`) in
  `src/app/(public)/checkout/[slug]/pay/page.tsx`. Send me the real details.
- **No confirmation email.** Resend isn't wired up yet (Phase 7).
- **`/dashboard` doesn't list orders yet** — the "Go to dashboard" button lands on
  the placeholder dashboard.
- **Guest orders aren't linked to an account** if the guest later signs up.
