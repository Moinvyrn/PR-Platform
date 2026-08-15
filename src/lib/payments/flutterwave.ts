import 'server-only'
import { timingSafeEqual } from 'node:crypto'
import { getPaymentSecrets } from '@/lib/dal/settings'

/**
 * Flutterwave integration.
 *
 * Amounts are exchanged in major units (naira, not kobo) — unlike Paystack,
 * Flutterwave's API expects the decimal amount. Conversion happens at the
 * boundary of this module so every caller still deals only in minor units,
 * matching how the database stores them.
 */

const FLUTTERWAVE_API = 'https://api.flutterwave.com/v3'

export class FlutterwaveNotConfiguredError extends Error {
  constructor() {
    super('FLUTTERWAVE_SECRET_KEY is not set')
    this.name = 'FlutterwaveNotConfiguredError'
  }
}

/**
 * Resolve the secret key. `getPaymentSecrets()` prefers the environment
 * variable and falls back to whatever is saved in Admin → Settings, so the
 * business can supply its own credentials without a redeploy.
 */
async function secretKey(): Promise<string> {
  const { flutterwaveSecretKey } = await getPaymentSecrets()
  if (!flutterwaveSecretKey) throw new FlutterwaveNotConfiguredError()
  return flutterwaveSecretKey
}

/** Whether Flutterwave is usable — from either source. */
export async function isFlutterwaveConfigured(): Promise<boolean> {
  const { flutterwaveSecretKey } = await getPaymentSecrets()
  return Boolean(flutterwaveSecretKey)
}

// ---------------------------------------------------------------------------
// Transaction initialisation
// ---------------------------------------------------------------------------

type InitializeArgs = {
  email: string
  name: string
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
 * Create a Flutterwave transaction and return the hosted checkout URL.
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
    const response = await fetch(`${FLUTTERWAVE_API}/payments`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tx_ref: args.reference,
        amount: args.amountCents / 100,
        currency: args.currency,
        redirect_url: args.callbackUrl,
        customer: { email: args.email, name: args.name },
        meta: args.metadata ?? {},
      }),
      cache: 'no-store',
    })

    const payload = (await response.json()) as {
      status?: string
      message?: string
      data?: { link?: string }
    }

    if (!response.ok || payload.status !== 'success' || !payload.data?.link) {
      console.error('[flutterwave] initialize failed', response.status, payload.message)
      return {
        ok: false,
        error: payload.message ?? 'Could not start the payment. Please try again.',
      }
    }

    return {
      ok: true,
      authorizationUrl: payload.data.link,
      reference: args.reference,
    }
  } catch (error) {
    console.error('[flutterwave] initialize error', error)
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
 * Ask Flutterwave for the authoritative state of a transaction, keyed by the
 * `tx_ref` we supplied at initialization (the order number).
 *
 * Always called server-side after a redirect back — a customer returning to the
 * callback URL is not proof of payment, only Flutterwave's own record is.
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
      `${FLUTTERWAVE_API}/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${key}` },
        cache: 'no-store',
      }
    )

    const payload = (await response.json()) as {
      status?: string
      message?: string
      data?: {
        status?: string
        amount?: number
        currency?: string
        tx_ref?: string
        created_at?: string | null
      }
    }

    if (!response.ok || payload.status !== 'success' || !payload.data) {
      return { ok: false, error: payload.message ?? 'Could not verify the payment.' }
    }

    const status = payload.data.status
    return {
      ok: true,
      status:
        status === 'successful'
          ? 'success'
          : status === 'failed'
            ? 'failed'
            : status === 'cancelled'
              ? 'abandoned'
              : 'pending',
      amountCents: Math.round((payload.data.amount ?? 0) * 100),
      currency: payload.data.currency ?? 'NGN',
      reference: payload.data.tx_ref ?? reference,
      paidAt: payload.data.created_at ?? null,
      raw: payload.data,
    }
  } catch (error) {
    console.error('[flutterwave] verify error', error)
    return { ok: false, error: 'Could not reach the payment provider.' }
  }
}

// ---------------------------------------------------------------------------
// Webhook signature
// ---------------------------------------------------------------------------

/**
 * Verify the `verif-hash` header against the configured secret hash.
 *
 * Unlike Paystack's HMAC, Flutterwave webhooks carry a plain shared-secret
 * string set in the dashboard — compared directly, still via a constant-time
 * comparison so the check cannot be probed by timing.
 */
export async function verifyWebhookSignature(signature: string | null): Promise<boolean> {
  if (!signature) return false

  const { flutterwaveWebhookSecret: secret } = await getPaymentSecrets()
  if (!secret) return false

  const a = Buffer.from(secret, 'utf8')
  const b = Buffer.from(signature, 'utf8')
  if (a.length !== b.length) return false

  return timingSafeEqual(a, b)
}
