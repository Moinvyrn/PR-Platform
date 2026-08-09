import 'server-only'
import { eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { discountCodes } from '@/lib/db/schema'

export type DiscountCode = {
  id: string
  code: string
  discountType: 'percent' | 'fixed'
  /** Percent: whole percentage points. Fixed: minor units (kobo). */
  value: number
  maxUses: number | null
  usedCount: number
}

export type DiscountResult =
  | { ok: true; code: DiscountCode; discountCents: number; totalCents: number }
  | { ok: false; reason: string }

/** Look up a code regardless of validity — callers decide what to do. */
export async function getDiscountCode(code: string): Promise<DiscountCode | null> {
  const [row] = await db
    .select({
      id: discountCodes.id,
      code: discountCodes.code,
      discountType: discountCodes.discountType,
      value: discountCodes.value,
      maxUses: discountCodes.maxUses,
      usedCount: discountCodes.usedCount,
      isActive: discountCodes.isActive,
      validFrom: discountCodes.validFrom,
      validUntil: discountCodes.validUntil,
    })
    .from(discountCodes)
    // Codes are stored and compared uppercase so entry is case-insensitive.
    .where(eq(discountCodes.code, code.trim().toUpperCase()))
    .limit(1)

  return row ?? null
}

/**
 * Validate a discount code against an order subtotal and compute the result.
 *
 * Never lets a discount exceed the subtotal, so the payable total cannot go
 * negative. Returns a plain reason string on failure — safe to show the user.
 */
export async function applyDiscount(
  code: string,
  subtotalCents: number
): Promise<DiscountResult> {
  const trimmed = code.trim()
  if (trimmed === '') return { ok: false, reason: 'Enter a discount code.' }

  const [row] = await db
    .select()
    .from(discountCodes)
    .where(eq(discountCodes.code, trimmed.toUpperCase()))
    .limit(1)

  if (!row) return { ok: false, reason: 'That code is not recognised.' }
  if (!row.isActive) return { ok: false, reason: 'That code is no longer active.' }

  const now = new Date()
  if (row.validFrom && now < row.validFrom) {
    return { ok: false, reason: 'That code is not valid yet.' }
  }
  if (row.validUntil && now > row.validUntil) {
    return { ok: false, reason: 'That code has expired.' }
  }
  if (row.maxUses !== null && row.usedCount >= row.maxUses) {
    return { ok: false, reason: 'That code has reached its usage limit.' }
  }

  const rawDiscount =
    row.discountType === 'percent'
      ? Math.round((subtotalCents * row.value) / 100)
      : row.value

  // Clamp so the customer is never quoted a negative total.
  const discountCents = Math.min(Math.max(rawDiscount, 0), subtotalCents)

  return {
    ok: true,
    code: {
      id: row.id,
      code: row.code,
      discountType: row.discountType,
      value: row.value,
      maxUses: row.maxUses,
      usedCount: row.usedCount,
    },
    discountCents,
    totalCents: subtotalCents - discountCents,
  }
}

/**
 * Conditional increment used when an order is placed. The `used_count < max_uses`
 * guard lives in the WHERE clause so two concurrent checkouts cannot push a
 * limited code past its cap.
 */
export function incrementDiscountUse(codeId: string) {
  return db
    .update(discountCodes)
    .set({ usedCount: sql`${discountCodes.usedCount} + 1` })
    .where(
      sql`${discountCodes.id} = ${codeId} and (${discountCodes.maxUses} is null or ${discountCodes.usedCount} < ${discountCodes.maxUses})`
    )
}
