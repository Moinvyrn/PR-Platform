import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { getPaymentSecrets } from '@/lib/dal/settings'

/**
 * Paystack integration.
 *
 * Amounts are exchanged in minor units (kobo for NGN), which matches how the
 * database stores them — no conversion is needed in either direction.
 */

const PAYSTACK_API = 'https://api.paystack.co'

export class PaystackNotConfiguredError extends Error {
  constructor() {
    super('No Paystack secret key — set one in Admin → Settings or PAYSTACK_SECRET_KEY')
    this.name = 'PaystackNotConfiguredError'
  }
}

/**
 * Resolve the secret key. `getPaymentSecrets()` prefers the environment
 * variable and falls back to whatever is saved in Admin → Settings, so the
 * business can supply its own credentials without a redeploy.
 */
async function secretKey(): Promise<string> {
  const { paystackSecretKey } = await getPaymentSecrets()
  if (!paystackSecretKey) throw new PaystackNotConfiguredError()
  return paystackSecretKey
}

/** Whether Paystack is usable — from either source. */
export async function isPaystackConfigured(): Promise<boolean> {
  const { paystackSecretKey } = await getPaymentSecrets()
  return Boolean(paystackSecretKey)
}

// ---------------------------------------------------------------------------
// Transaction initialisation
// ---------------------------------------------------------------------------

type InitializeArgs = {
  email: string
  amountCents: number
  reference: string
  currency: string
  callbackUrl: string
  metadata?: Record<string, unknown>
}

export type InitializeResult =
  | { ok: true; authorizationUrl: string; reference: string }
  | { ok: false; error: string }

/**
 * Create a Paystack transaction and return the hosted checkout URL.
 *
 * The caller supplies `reference`; we use the order number so a transaction can
 * always be traced back to an order without an extra lookup table.
 */
export async function initializeTransaction(
  args: InitializeArgs
): Promise<InitializeResult> {
  let key: string
  try {
    key = await secretKey()
  } catch {
    return {
      ok: false,
      error: 'Card payment is not configured yet. Choose bank transfer, or contact us.',
    }
  }

  try {
    const response = await fetch(`${PAYSTACK_API}/transaction/initialize`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: args.email,
        amount: args.amountCents,
        reference: args.reference,
        currency: args.currency,
        callback_url: args.callbackUrl,
        metadata: args.metadata ?? {},
      }),
      cache: 'no-store',
    })

    const payload = (await response.json()) as {
      status?: boolean
      message?: string
      data?: { authorization_url?: string; reference?: string }
    }

    if (!response.ok || !payload.status || !payload.data?.authorization_url) {
      console.error('[paystack] initialize failed', response.status, payload.message)
      return {
        ok: false,
        error: payload.message ?? 'Could not start the payment. Please try again.',
      }
    }

    return {
      ok: true,
      authorizationUrl: payload.data.authorization_url,
      reference: payload.data.reference ?? args.reference,
    }
  } catch (error) {
    console.error('[paystack] initialize error', error)
    return { ok: false, error: 'Could not reach the payment provider. Please try again.' }
  }
}

// ---------------------------------------------------------------------------
// Verification
// ---------------------------------------------------------------------------

export type VerifyResult =
  | {
      ok: true
      status: 'success' | 'failed' | 'abandoned' | 'pending'
      amountCents: number
      currency: string
      reference: string
      paidAt: string | null
      raw: unknown
    }
  | { ok: false; error: string }

/**
 * Ask Paystack for the authoritative state of a transaction.
 *
 * Always called server-side after a redirect back — a customer returning to the
 * callback URL is not proof of payment, only Paystack's own record is.
 */
export async function verifyTransaction(reference: string): Promise<VerifyResult> {
  let key: string
  try {
    key = await secretKey()
  } catch {
    return { ok: false, error: 'Payment provider is not configured.' }
  }

  try {
    const response = await fetch(
      `${PAYSTACK_API}/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${key}` },
        cache: 'no-store',
      }
    )

    const payload = (await response.json()) as {
      status?: boolean
      message?: string
      data?: {
        status?: string
        amount?: number
        currency?: string
        reference?: string
        paid_at?: string | null
      }
    }

    if (!response.ok || !payload.status || !payload.data) {
      return { ok: false, error: payload.message ?? 'Could not verify the payment.' }
    }

    const status = payload.data.status
    return {
      ok: true,
      status:
        status === 'success'
          ? 'success'
          : status === 'failed'
            ? 'failed'
            : status === 'abandoned'
              ? 'abandoned'
              : 'pending',
      amountCents: payload.data.amount ?? 0,
      currency: payload.data.currency ?? 'NGN',
      reference: payload.data.reference ?? reference,
      paidAt: payload.data.paid_at ?? null,
      raw: payload.data,
    }
  } catch (error) {
    console.error('[paystack] verify error', error)
    return { ok: false, error: 'Could not reach the payment provider.' }
  }
}

// ---------------------------------------------------------------------------
// Webhook signature
// ---------------------------------------------------------------------------

/**
 * Verify the `x-paystack-signature` header: HMAC-SHA512 of the raw request body
 * keyed with the secret key.
 *
 * Compared with `timingSafeEqual` so the check cannot be probed by timing. Must
 * run against the *raw* body — re-serialising parsed JSON would change the bytes
 * and break the digest.
 */
export async function verifyWebhookSignature(
  rawBody: string,
  signature: string | null
): Promise<boolean> {
  if (!signature) return false

  // Paystack signs with the account's secret key unless a dedicated webhook
  // secret is configured, so fall through to the resolved secret key.
  const { paystackSecretKey } = await getPaymentSecrets()
  const key = process.env.PAYSTACK_WEBHOOK_SECRET ?? paystackSecretKey
  if (!key) return false

  const expected = createHmac('sha512', key).update(rawBody, 'utf8').digest('hex')

  const a = Buffer.from(expected, 'utf8')
  const b = Buffer.from(signature, 'utf8')
  if (a.length !== b.length) return false

  return timingSafeEqual(a, b)
}
