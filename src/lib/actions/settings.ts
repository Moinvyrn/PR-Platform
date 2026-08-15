'use server'

import { revalidatePath } from 'next/cache'
import { sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { auditLogs, platformSettings } from '@/lib/db/schema'
import { requirePermission } from '@/lib/auth/dal'
import { getPlatformSettings } from '@/lib/dal/settings'
import {
  type ActionState,
  fieldErrorState,
  formErrorState,
  successState,
} from '@/lib/types/action-state'

export type SettingsField =
  | 'paystackEnabled'
  | 'flutterwaveEnabled'
  | 'bankTransferEnabled'
  | 'whatsappNumber'
  | 'bankName'
  | 'bankAccountName'
  | 'bankAccountNumber'
  | 'paystackPublicKey'
  | 'paystackSecretKey'
  | 'flutterwavePublicKey'
  | 'flutterwaveSecretKey'
  | 'flutterwaveWebhookSecret'

const optionalText = z
  .string()
  .trim()
  .transform((v) => (v.length === 0 ? null : v))
  .nullable()

const settingsSchema = z
  .object({
    paystackEnabled: z.boolean(),
    flutterwaveEnabled: z.boolean(),
    bankTransferEnabled: z.boolean(),
    whatsappNumber: z
      .string()
      .trim()
      .transform((v) => (v.length === 0 ? null : v))
      .nullable()
      .refine(
        (v) => v === null || /^\+?[0-9]{7,15}$/.test(v),
        'Enter digits only, optionally starting with +.'
      ),
    bankName: optionalText,
    bankAccountName: optionalText,
    bankAccountNumber: optionalText.refine(
      (v) => v === null || /^[0-9]{6,20}$/.test(v),
      'Account number should be digits only.'
    ),
    paystackPublicKey: optionalText,
    flutterwavePublicKey: optionalText,
    // Secrets: blank means "leave whatever is already saved alone", so an
    // admin editing an unrelated field can never accidentally wipe a key.
    paystackSecretKey: optionalText,
    flutterwaveSecretKey: optionalText,
    flutterwaveWebhookSecret: optionalText,
  })
  .refine(
    (data) => data.paystackEnabled || data.flutterwaveEnabled || data.bankTransferEnabled,
    { message: 'At least one payment method must stay enabled.', path: ['bankTransferEnabled'] }
  )
  .refine(
    (data) =>
      !data.bankTransferEnabled ||
      (data.bankName && data.bankAccountName && data.bankAccountNumber),
    {
      message:
        'Bank transfer is enabled, so customers need somewhere to pay — fill in all three bank fields.',
      path: ['bankName'],
    }
  )

function readSettingsForm(formData: FormData) {
  const str = (k: string) => String(formData.get(k) ?? '')
  return {
    paystackEnabled: formData.get('paystackEnabled') === 'on',
    flutterwaveEnabled: formData.get('flutterwaveEnabled') === 'on',
    bankTransferEnabled: formData.get('bankTransferEnabled') === 'on',
    whatsappNumber: str('whatsappNumber'),
    bankName: str('bankName'),
    bankAccountName: str('bankAccountName'),
    bankAccountNumber: str('bankAccountNumber'),
    paystackPublicKey: str('paystackPublicKey'),
    flutterwavePublicKey: str('flutterwavePublicKey'),
    paystackSecretKey: str('paystackSecretKey'),
    flutterwaveSecretKey: str('flutterwaveSecretKey'),
    flutterwaveWebhookSecret: str('flutterwaveWebhookSecret'),
  }
}

function revalidateSettings() {
  revalidatePath('/admin/settings')
  revalidatePath('/checkout', 'layout')
  // WhatsApp button lives in the root layout, shared by every route group.
  revalidatePath('/', 'layout')
}

export async function updatePlatformSettings(
  _previous: ActionState<SettingsField>,
  formData: FormData
): Promise<ActionState<SettingsField>> {
  const actor = await requirePermission('settings.manage')

  const raw = readSettingsForm(formData)
  const parsed = settingsSchema.safeParse(raw)
  if (!parsed.success) {
    return fieldErrorState<SettingsField>(
      z.flattenError(parsed.error).fieldErrors as Partial<
        Record<SettingsField, readonly string[]>
      >
    )
  }
  const data = parsed.data

  const existing = await getPlatformSettings()
  const changes: Record<string, { from: unknown; to: unknown }> = {}
  const track = (key: string, from: unknown, to: unknown) => {
    if (from !== to) changes[key] = { from, to }
  }
  track('paystackEnabled', existing.paystackEnabled, data.paystackEnabled)
  track('flutterwaveEnabled', existing.flutterwaveEnabled, data.flutterwaveEnabled)
  track('bankTransferEnabled', existing.bankTransferEnabled, data.bankTransferEnabled)
  track('whatsappNumber', existing.whatsappNumber, data.whatsappNumber)
  track('bankName', existing.bankName, data.bankName)
  track('bankAccountName', existing.bankAccountName, data.bankAccountName)
  track('bankAccountNumber', existing.bankAccountNumber, data.bankAccountNumber)
  track('paystackPublicKey', existing.paystackPublicKey, data.paystackPublicKey)
  track('flutterwavePublicKey', existing.flutterwavePublicKey, data.flutterwavePublicKey)
  // Secret *values* never enter the audit log — only whether one was replaced.
  if (data.paystackSecretKey) changes.paystackSecretKey = { from: '(hidden)', to: '(replaced)' }
  if (data.flutterwaveSecretKey)
    changes.flutterwaveSecretKey = { from: '(hidden)', to: '(replaced)' }
  if (data.flutterwaveWebhookSecret)
    changes.flutterwaveWebhookSecret = { from: '(hidden)', to: '(replaced)' }

  // A blank secret field means "keep the stored value", so only overwrite the
  // column when the admin actually typed something new.
  const secretUpdate = {
    ...(data.paystackSecretKey ? { paystackSecretKey: sql`excluded.paystack_secret_key` } : {}),
    ...(data.flutterwaveSecretKey
      ? { flutterwaveSecretKey: sql`excluded.flutterwave_secret_key` }
      : {}),
    ...(data.flutterwaveWebhookSecret
      ? { flutterwaveWebhookSecret: sql`excluded.flutterwave_webhook_secret` }
      : {}),
  }

  try {
    await db.batch([
      db
        .insert(platformSettings)
        .values({
          id: 1,
          paystackEnabled: data.paystackEnabled,
          flutterwaveEnabled: data.flutterwaveEnabled,
          bankTransferEnabled: data.bankTransferEnabled,
          whatsappNumber: data.whatsappNumber,
          bankName: data.bankName,
          bankAccountName: data.bankAccountName,
          bankAccountNumber: data.bankAccountNumber,
          paystackPublicKey: data.paystackPublicKey,
          flutterwavePublicKey: data.flutterwavePublicKey,
          paystackSecretKey: data.paystackSecretKey,
          flutterwaveSecretKey: data.flutterwaveSecretKey,
          flutterwaveWebhookSecret: data.flutterwaveWebhookSecret,
          updatedBy: actor.id,
        })
        .onConflictDoUpdate({
          target: platformSettings.id,
          set: {
            paystackEnabled: sql`excluded.paystack_enabled`,
            flutterwaveEnabled: sql`excluded.flutterwave_enabled`,
            bankTransferEnabled: sql`excluded.bank_transfer_enabled`,
            whatsappNumber: sql`excluded.whatsapp_number`,
            bankName: sql`excluded.bank_name`,
            bankAccountName: sql`excluded.bank_account_name`,
            bankAccountNumber: sql`excluded.bank_account_number`,
            paystackPublicKey: sql`excluded.paystack_public_key`,
            flutterwavePublicKey: sql`excluded.flutterwave_public_key`,
            ...secretUpdate,
            updatedBy: sql`excluded.updated_by`,
            updatedAt: sql`now()`,
          },
        }),
      db.insert(auditLogs).values({
        actorId: actor.id,
        action: 'settings.updated',
        targetType: 'platform_settings',
        targetId: '1',
        metadata: { changes },
      }),
    ] as never)
  } catch (error) {
    console.error('[updatePlatformSettings]', error)
    return formErrorState<SettingsField>('Could not save settings. Please try again.')
  }

  revalidateSettings()
  return successState<SettingsField>('Settings saved.')
}
