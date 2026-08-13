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

const settingsSchema = z
  .object({
    paystackEnabled: z.boolean(),
    flutterwaveEnabled: z.boolean(),
    bankTransferEnabled: z.boolean(),
    whatsappNumber: z
      .string()
      .trim()
      .regex(/^\+?[0-9]{7,15}$/, 'Enter digits only, optionally starting with +.')
      .transform((v) => (v.length === 0 ? null : v))
      .nullable(),
  })
  .refine(
    (data) => data.paystackEnabled || data.flutterwaveEnabled || data.bankTransferEnabled,
    { message: 'At least one payment method must stay enabled.', path: ['bankTransferEnabled'] }
  )

function readSettingsForm(formData: FormData) {
  return {
    paystackEnabled: formData.get('paystackEnabled') === 'on',
    flutterwaveEnabled: formData.get('flutterwaveEnabled') === 'on',
    bankTransferEnabled: formData.get('bankTransferEnabled') === 'on',
    whatsappNumber: String(formData.get('whatsappNumber') ?? ''),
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
          updatedBy: actor.id,
        })
        .onConflictDoUpdate({
          target: platformSettings.id,
          set: {
            paystackEnabled: sql`excluded.paystack_enabled`,
            flutterwaveEnabled: sql`excluded.flutterwave_enabled`,
            bankTransferEnabled: sql`excluded.bank_transfer_enabled`,
            whatsappNumber: sql`excluded.whatsapp_number`,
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
