'use server'

import { z } from 'zod'
import { applyDiscount } from '@/lib/dal/discounts'

export type DiscountPreview =
  | { ok: true; code: string; discountCents: number; totalCents: number }
  | { ok: false; reason: string }

const previewSchema = z.object({
  code: z.string().trim().min(1).max(64),
  subtotalCents: z.number().int().positive().max(1_000_000_000),
})

/**
 * Preview a discount before the order is placed, so the customer sees the real
 * total up front.
 *
 * This is a convenience read only — `createOrder` re-validates the code and
 * recomputes the amount server-side, so tampering with the preview cannot
 * change what is actually charged.
 */
export async function checkDiscount(
  code: string,
  subtotalCents: number
): Promise<DiscountPreview> {
  const parsed = previewSchema.safeParse({ code, subtotalCents })
  if (!parsed.success) {
    return { ok: false, reason: 'Enter a valid discount code.' }
  }

  const result = await applyDiscount(parsed.data.code, parsed.data.subtotalCents)
  if (!result.ok) return { ok: false, reason: result.reason }

  return {
    ok: true,
    code: result.code.code,
    discountCents: result.discountCents,
    totalCents: result.totalCents,
  }
}
