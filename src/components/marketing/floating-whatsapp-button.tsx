import { getPlatformSettings } from '@/lib/dal/settings'
import { clientEnv } from '@/lib/env'
import { WhatsAppWidget } from './whatsapp-widget'

const DEFAULT_MESSAGE = "Hi! I'd like to ask about PR Platform."

/**
 * Site-wide WhatsApp chat widget — mounted once in the root layout so it
 * appears on every route group (public, customer, admin, editor). Renders
 * nothing when no number is configured, in settings or as a fallback env var.
 */
export async function FloatingWhatsAppButton() {
  const settings = await getPlatformSettings()
  const number = settings.whatsappNumber || clientEnv.NEXT_PUBLIC_WHATSAPP_NUMBER

  if (!number) return null

  const digitsOnly = number.replace(/[^0-9]/g, '')
  const href = `https://wa.me/${digitsOnly}?text=${encodeURIComponent(DEFAULT_MESSAGE)}`

  return <WhatsAppWidget href={href} />
}
