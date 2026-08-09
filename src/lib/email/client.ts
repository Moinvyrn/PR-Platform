import 'server-only'
import { Resend } from 'resend'

/**
 * Email transport.
 *
 * Two hard rules:
 *
 *  1. **Sending must never break the caller.** Every send is wrapped so a
 *     provider outage, a bad address, or a missing key can never roll back an
 *     order or fail a request. Failures are logged and swallowed.
 *
 *  2. **Unconfigured is a working mode, not an error.** Without
 *     `RESEND_API_KEY` the message is rendered in full and written to the
 *     server log (and to `.emails/` in development) so the whole flow can be
 *     exercised before a sending domain exists.
 */

export type SendResult =
  | { ok: true; id: string; mode: 'sent' }
  | { ok: true; mode: 'logged' }
  | { ok: false; error: string }

export type EmailMessage = {
  to: string
  subject: string
  html: string
  text: string
  replyTo?: string
}

let client: Resend | null = null

function getClient(): Resend | null {
  const key = process.env.RESEND_API_KEY
  if (!key) return null
  if (!client) client = new Resend(key)
  return client
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY)
}

function fromAddress(): string {
  const configured = process.env.RESEND_FROM_EMAIL
  if (configured && configured !== 'noreply@example.com') return configured
  // Resend's shared sender works without domain verification, but only
  // delivers to the account owner's own verified address.
  return 'PR Platform <onboarding@resend.dev>'
}

/**
 * In test mode, drop a readable copy of the message somewhere it can be
 * inspected. Best-effort only — a read-only filesystem must not cause noise.
 */
async function writePreview(message: EmailMessage) {
  if (process.env.NODE_ENV === 'production') return

  try {
    const { mkdir, writeFile } = await import('node:fs/promises')
    const dir = '.emails'
    await mkdir(dir, { recursive: true })

    const stamp = new Date().toISOString().replace(/[:.]/g, '-')
    const slug = message.subject
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60)

    await writeFile(`${dir}/${stamp}__${slug}.html`, message.html, 'utf8')
  } catch {
    // Preview files are a convenience; never let them affect the request.
  }
}

/**
 * Send one message. Always resolves — callers do not need to handle failure.
 */
export async function sendEmail(message: EmailMessage): Promise<SendResult> {
  const resend = getClient()

  if (!resend) {
    console.info(
      [
        '',
        '─────────────────────────────────────────────────────────────',
        ' EMAIL (test mode — RESEND_API_KEY not set, nothing delivered)',
        '─────────────────────────────────────────────────────────────',
        ` To:      ${message.to}`,
        ` Subject: ${message.subject}`,
        '',
        message.text
          .split('\n')
          .map((l) => ` │ ${l}`)
          .join('\n'),
        '─────────────────────────────────────────────────────────────',
        '',
      ].join('\n')
    )

    await writePreview(message)
    return { ok: true, mode: 'logged' }
  }

  try {
    const { data, error } = await resend.emails.send({
      from: fromAddress(),
      to: message.to,
      subject: message.subject,
      html: message.html,
      text: message.text,
      ...(message.replyTo ? { replyTo: message.replyTo } : {}),
    })

    if (error) {
      console.error('[email] send failed', message.subject, '->', message.to, error)
      return { ok: false, error: error.message ?? 'Unknown provider error' }
    }

    return { ok: true, id: data?.id ?? 'unknown', mode: 'sent' }
  } catch (error) {
    console.error('[email] threw', message.subject, '->', message.to, error)
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}
