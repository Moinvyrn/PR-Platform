'use server'

import { randomUUID } from 'node:crypto'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { db } from '@/lib/db'
import {
  orderOutlets,
  orderStatusHistory,
  orders,
  payments,
} from '@/lib/db/schema'
import { getCurrentActor } from '@/lib/auth/dal'
import { getPackageBySlug } from '@/lib/dal/packages'
import {
  buildPackageSnapshot,
  existingPlatformIds,
  generateUniqueOrderNumber,
  getPackageOutletIds,
} from '@/lib/dal/orders'
import { applyDiscount, incrementDiscountUse } from '@/lib/dal/discounts'
import { getPlatformSettings } from '@/lib/dal/settings'
import { notifyOrderStatus } from '@/lib/email/notifications'
import {
  type ActionState,
  fieldErrorState,
  formErrorState,
} from '@/lib/types/action-state'

export type CheckoutField =
  | 'fullName'
  | 'email'
  | 'phone'
  | 'businessName'
  | 'publicationTitle'
  | 'submissionType'
  | 'preferredPublicationDate'
  | 'additionalInstructions'
  | 'extraRequirements'
  | 'discountCode'
  | 'paymentMethod'

const checkoutSchema = z.object({
  packageSlug: z.string().trim().min(1),
  fullName: z
    .string()
    .trim()
    .min(2, 'Enter your full name.')
    .max(120, 'Name is too long.'),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  phone: z
    .string()
    .trim()
    .min(7, 'Enter a valid phone number.')
    .max(32, 'Phone number is too long.'),
  businessName: z
    .string()
    .trim()
    .max(160, 'Business name is too long.')
    .transform((v) => (v.length === 0 ? null : v))
    .nullable(),
  publicationTitle: z
    .string()
    .trim()
    .max(200, 'Title is too long.')
    .transform((v) => (v.length === 0 ? null : v))
    .nullable(),
  submissionType: z.enum(['has_release', 'needs_writing', 'needs_editing'], {
    message: 'Choose how you want to supply your release.',
  }),
  preferredPublicationDate: z
    .string()
    .trim()
    .transform((v) => (v.length === 0 ? null : v))
    .nullable()
    .refine(
      (v) => v === null || !Number.isNaN(Date.parse(v)),
      'Enter a valid date.'
    ),
  additionalInstructions: z
    .string()
    .trim()
    .max(2000, 'Keep instructions under 2000 characters.')
    .transform((v) => (v.length === 0 ? null : v))
    .nullable(),
  // Catch-all for anything the form cannot accept — images, logos, video.
  extraRequirements: z
    .string()
    .trim()
    .max(5000, 'Keep this under 5000 characters.')
    .transform((v) => (v.length === 0 ? null : v))
    .nullable(),
  discountCode: z
    .string()
    .trim()
    .transform((v) => (v.length === 0 ? null : v))
    .nullable(),
  paymentMethod: z.enum(['paystack', 'flutterwave', 'bank_transfer'], {
    message: 'Choose a payment method.',
  }),
})

function readCheckoutForm(formData: FormData) {
  return {
    packageSlug: String(formData.get('packageSlug') ?? ''),
    fullName: String(formData.get('fullName') ?? ''),
    email: String(formData.get('email') ?? ''),
    phone: String(formData.get('phone') ?? ''),
    businessName: String(formData.get('businessName') ?? ''),
    publicationTitle: String(formData.get('publicationTitle') ?? ''),
    submissionType: String(formData.get('submissionType') ?? ''),
    preferredPublicationDate: String(formData.get('preferredPublicationDate') ?? ''),
    additionalInstructions: String(formData.get('additionalInstructions') ?? ''),
    extraRequirements: String(formData.get('extraRequirements') ?? ''),
    discountCode: String(formData.get('discountCode') ?? ''),
    paymentMethod: String(formData.get('paymentMethod') ?? ''),
  }
}

/**
 * Create an order from the checkout form.
 *
 * Guests and signed-in customers both land here; an authenticated actor is
 * attached as `customerId`, otherwise the guest contact fields are used.
 *
 * Everything is written in one `db.batch()` — order, seeded outlet rows, the
 * opening status-history entry, the pending payment row, and the discount
 * increment — so a partial order can never exist.
 *
 * Pricing is always recomputed on the server from the package and discount
 * records. Nothing about the amount is taken from the submitted form.
 */
export async function createOrder(
  _previous: ActionState<CheckoutField>,
  formData: FormData
): Promise<ActionState<CheckoutField>> {
  const parsed = checkoutSchema.safeParse(readCheckoutForm(formData))
  if (!parsed.success) {
    return fieldErrorState<CheckoutField>(
      z.flattenError(parsed.error).fieldErrors as Partial<
        Record<CheckoutField, readonly string[]>
      >
    )
  }
  const data = parsed.data

  // Never trust the client-submitted method — re-check it's actually enabled.
  const settings = await getPlatformSettings()
  const providerEnabled =
    (data.paymentMethod === 'paystack' && settings.paystackEnabled) ||
    (data.paymentMethod === 'flutterwave' && settings.flutterwaveEnabled) ||
    (data.paymentMethod === 'bank_transfer' && settings.bankTransferEnabled)
  if (!providerEnabled) {
    return fieldErrorState<CheckoutField>(
      { paymentMethod: ['That payment method is not currently available.'] },
      'Choose a different payment method.'
    )
  }

  // Re-resolve the package server-side; an inactive or archived one is rejected.
  const pkg = await getPackageBySlug(data.packageSlug)
  if (!pkg) {
    return formErrorState<CheckoutField>(
      'This package is no longer available. Please choose another.'
    )
  }

  const actor = await getCurrentActor()

  // Authoritative price — the form never gets a say.
  const subtotalCents = pkg.discountedPriceCents ?? pkg.priceCents

  let discountCents = 0
  let discountCodeId: string | null = null

  if (data.discountCode) {
    const result = await applyDiscount(data.discountCode, subtotalCents)
    if (!result.ok) {
      return fieldErrorState<CheckoutField>(
        { discountCode: [result.reason] },
        'That discount code could not be applied.'
      )
    }
    discountCents = result.discountCents
    discountCodeId = result.code.id
  }

  const totalCents = subtotalCents - discountCents

  const snapshot = await buildPackageSnapshot(pkg.id)
  if (!snapshot) {
    return formErrorState<CheckoutField>('This package is no longer available.')
  }

  // Only seed outlet rows for platforms that still exist.
  const outletIds = await existingPlatformIds(await getPackageOutletIds(pkg.id))

  let orderNumber: string
  try {
    orderNumber = await generateUniqueOrderNumber()
  } catch (error) {
    console.error('[createOrder] order number', error)
    return formErrorState<CheckoutField>('Could not start your order. Please try again.')
  }

  const orderId = randomUUID()
  const paymentId = randomUUID()
  const provider = data.paymentMethod

  const statements = [
    db.insert(orders).values({
      id: orderId,
      orderNumber,
      customerId: actor?.id ?? null,
      guestEmail: actor ? null : data.email,
      guestName: actor ? null : data.fullName,
      guestPhone: actor ? null : data.phone,
      packageId: pkg.id,
      packageSnapshot: {
        ...snapshot,
        pricing: {
          subtotalCents,
          discountCents,
          totalCents,
          discountCode: data.discountCode?.toUpperCase() ?? null,
        },
        contact: {
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
        },
      },
      status: 'pending_payment',
      submissionType: data.submissionType,
      businessName: data.businessName,
      publicationTitle: data.publicationTitle,
      preferredPublicationDate: data.preferredPublicationDate
        ? new Date(data.preferredPublicationDate)
        : null,
      additionalInstructions: data.additionalInstructions,
      extraRequirements: data.extraRequirements,
    }),

    // Opening entry so the timeline starts at creation, not first staff touch.
    db.insert(orderStatusHistory).values({
      orderId,
      fromStatus: null,
      toStatus: 'pending_payment',
      changedBy: actor?.id ?? null,
      note: 'Order created',
    }),

    db.insert(payments).values({
      id: paymentId,
      orderId,
      provider,
      amountCents: totalCents,
      currency: pkg.currency,
      status: 'pending',
    }),

    ...(outletIds.length > 0
      ? [
          db.insert(orderOutlets).values(
            outletIds.map((mediaPlatformId) => ({
              orderId,
              mediaPlatformId,
              status: 'pending' as const,
            }))
          ),
        ]
      : []),

    ...(discountCodeId ? [incrementDiscountUse(discountCodeId)] : []),
  ] as const

  try {
    await db.batch(statements as never)
  } catch (error) {
    console.error('[createOrder]', error)
    return formErrorState<CheckoutField>(
      'Could not create your order. Please try again.'
    )
  }

  // Best-effort: a failed email must never undo a committed order.
  await notifyOrderStatus(orderId, 'pending_payment')

  // redirect() throws, so it must sit outside the try block above.
  redirect(`/checkout/${pkg.slug}/pay?order=${orderNumber}`)
}
