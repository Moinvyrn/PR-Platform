'use server'

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { auditLogs, mediaPlatforms } from '@/lib/db/schema'
import { requirePermission } from '@/lib/auth/dal'
import { uploadFile } from '@/lib/storage/files'
import {
  type ActionState,
  fieldErrorState,
  formErrorState,
  successState,
} from '@/lib/types/action-state'

export type MediaPlatformField = 'name' | 'region' | 'category' | 'logoUrl'

const optionalText = z
  .string()
  .trim()
  .transform((v) => (v.length === 0 ? null : v))
  .nullable()

const mediaPlatformSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(120, 'Name must be 120 characters or fewer.'),
  region: optionalText,
  category: optionalText,
  logoUrl: optionalText.refine(
    (v) => v === null || /^https?:\/\/\S+$/i.test(v),
    'Enter a valid link starting with http:// or https://'
  ),
  isVerified: z.boolean(),
})

function readMediaPlatformForm(formData: FormData) {
  return {
    name: String(formData.get('name') ?? ''),
    region: String(formData.get('region') ?? ''),
    category: String(formData.get('category') ?? ''),
    logoUrl: String(formData.get('logoUrl') ?? ''),
    isVerified: formData.get('isVerified') === 'on',
  }
}

/** Logo comes from either an uploaded file or a pasted URL — file wins if both are given. */
async function resolveLogoUrl(
  formData: FormData
): Promise<{ url: string | null } | { error: string }> {
  const file = formData.get('logoFile')
  if (!(file instanceof File) || file.size === 0) return { url: null }

  if (!file.type.startsWith('image/')) {
    return { error: 'Logo must be an image file.' }
  }
  if (file.size > 2 * 1024 * 1024) {
    return { error: 'Logo must be 2MB or smaller.' }
  }

  const result = await uploadFile(file, 'media-platforms/logos')
  if (!result.ok) return { error: result.error }
  return { url: result.url }
}

function auditInsert(actorId: string, action: string, targetId: string, metadata: Record<string, unknown>) {
  return db.insert(auditLogs).values({
    actorId,
    action,
    targetType: 'media_platform',
    targetId,
    metadata,
  })
}

function revalidateMediaPlatforms() {
  revalidatePath('/admin/media-platforms')
  revalidatePath('/admin/packages')
  revalidatePath('/packages')
}

export async function createMediaPlatform(
  _previous: ActionState<MediaPlatformField>,
  formData: FormData
): Promise<ActionState<MediaPlatformField>> {
  const actor = await requirePermission('media_platform.manage')

  const logo = await resolveLogoUrl(formData)
  if ('error' in logo) {
    return fieldErrorState<MediaPlatformField>({ logoUrl: [logo.error] })
  }

  const raw = readMediaPlatformForm(formData)
  if (logo.url) raw.logoUrl = logo.url

  const parsed = mediaPlatformSchema.safeParse(raw)
  if (!parsed.success) {
    return fieldErrorState<MediaPlatformField>(
      z.flattenError(parsed.error).fieldErrors as Partial<
        Record<MediaPlatformField, readonly string[]>
      >
    )
  }
  const data = parsed.data

  let created: { id: string }
  try {
    ;[created] = await db.insert(mediaPlatforms).values(data).returning({ id: mediaPlatforms.id })
    await auditInsert(actor.id, 'media_platform.created', created.id, { name: data.name })
  } catch (error) {
    console.error('[createMediaPlatform]', error)
    return formErrorState<MediaPlatformField>('Could not create the outlet. Please try again.')
  }

  revalidateMediaPlatforms()
  return successState<MediaPlatformField>(`"${data.name}" created.`)
}

export async function updateMediaPlatform(
  _previous: ActionState<MediaPlatformField>,
  formData: FormData
): Promise<ActionState<MediaPlatformField>> {
  const actor = await requirePermission('media_platform.manage')

  const id = String(formData.get('id') ?? '')
  if (!z.string().uuid().safeParse(id).success) {
    return formErrorState<MediaPlatformField>('Invalid outlet reference.')
  }

  const logo = await resolveLogoUrl(formData)
  if ('error' in logo) {
    return fieldErrorState<MediaPlatformField>({ logoUrl: [logo.error] })
  }

  const raw = readMediaPlatformForm(formData)
  if (logo.url) raw.logoUrl = logo.url

  const parsed = mediaPlatformSchema.safeParse(raw)
  if (!parsed.success) {
    return fieldErrorState<MediaPlatformField>(
      z.flattenError(parsed.error).fieldErrors as Partial<
        Record<MediaPlatformField, readonly string[]>
      >
    )
  }
  const data = parsed.data

  try {
    await db.batch([
      db.update(mediaPlatforms).set(data).where(eq(mediaPlatforms.id, id)),
      auditInsert(actor.id, 'media_platform.updated', id, { name: data.name }),
    ] as never)
  } catch (error) {
    console.error('[updateMediaPlatform]', error)
    return formErrorState<MediaPlatformField>('Could not save the outlet. Please try again.')
  }

  revalidateMediaPlatforms()
  return successState<MediaPlatformField>(`"${data.name}" saved.`)
}

/**
 * Add or remove an outlet from the PressCo Verified Media Network.
 *
 * Kept separate from the active toggle on purpose: "we can publish here" and
 * "we have a confirmed relationship here" are different claims, and the
 * verified badge is customer-facing, so it should never be flipped as a side
 * effect of changing visibility.
 */
export async function toggleMediaPlatformVerified(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const actor = await requirePermission('media_platform.manage')

  const id = String(formData.get('id') ?? '')
  if (!z.string().uuid().safeParse(id).success) {
    return formErrorState('Invalid outlet reference.')
  }

  const [existing] = await db
    .select({ name: mediaPlatforms.name, isVerified: mediaPlatforms.isVerified })
    .from(mediaPlatforms)
    .where(eq(mediaPlatforms.id, id))
    .limit(1)
  if (!existing) return formErrorState('That outlet no longer exists.')

  const next = !existing.isVerified

  try {
    await db.batch([
      db.update(mediaPlatforms).set({ isVerified: next }).where(eq(mediaPlatforms.id, id)),
      auditInsert(actor.id, 'media_platform.verification_changed', id, {
        name: existing.name,
        isVerified: next,
      }),
    ] as never)
  } catch (error) {
    console.error('[toggleMediaPlatformVerified]', error)
    return formErrorState('Could not update the outlet. Please try again.')
  }

  revalidateMediaPlatforms()
  return successState(
    next
      ? `"${existing.name}" added to the Verified Media Network.`
      : `"${existing.name}" removed from the Verified Media Network.`
  )
}

export async function toggleMediaPlatformActive(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const actor = await requirePermission('media_platform.manage')

  const id = String(formData.get('id') ?? '')
  if (!z.string().uuid().safeParse(id).success) {
    return formErrorState('Invalid outlet reference.')
  }

  const [existing] = await db
    .select({ name: mediaPlatforms.name, isActive: mediaPlatforms.isActive })
    .from(mediaPlatforms)
    .where(eq(mediaPlatforms.id, id))
    .limit(1)
  if (!existing) return formErrorState('That outlet no longer exists.')

  const next = !existing.isActive

  try {
    await db.batch([
      db.update(mediaPlatforms).set({ isActive: next }).where(eq(mediaPlatforms.id, id)),
      auditInsert(actor.id, 'media_platform.visibility_changed', id, {
        name: existing.name,
        isActive: next,
      }),
    ] as never)
  } catch (error) {
    console.error('[toggleMediaPlatformActive]', error)
    return formErrorState('Could not update the outlet. Please try again.')
  }

  revalidateMediaPlatforms()
  return successState(
    `"${existing.name}" is now ${next ? 'active' : 'inactive'}.`
  )
}

/** Bulk toggle every outlet sharing a category — satisfies "deactivate a
 *  category" without a separate categories table, since category is just a
 *  free-text field per outlet. */
export async function toggleCategoryActive(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const actor = await requirePermission('media_platform.manage')

  const category = String(formData.get('category') ?? '').trim()
  const active = formData.get('active') === 'true'
  if (!category) return formErrorState('Missing category.')

  try {
    await db.batch([
      db.update(mediaPlatforms).set({ isActive: active }).where(eq(mediaPlatforms.category, category)),
      auditInsert(actor.id, 'media_platform.category_visibility_changed', category, {
        category,
        isActive: active,
      }),
    ] as never)
  } catch (error) {
    console.error('[toggleCategoryActive]', error)
    return formErrorState('Could not update that category. Please try again.')
  }

  revalidateMediaPlatforms()
  return successState(`"${category}" outlets are now ${active ? 'active' : 'inactive'}.`)
}
