'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { auditLogs, packageMediaPlatforms, packages } from '@/lib/db/schema'
import { requirePermission } from '@/lib/auth/dal'
import {
  findMissingPlatformIds,
  getPackageById,
  slugExists,
} from '@/lib/dal/packages'
import {
  type ActionState,
  fieldErrorState,
  formErrorState,
  successState,
} from '@/lib/types/action-state'

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

export type PackageField =
  | 'name'
  | 'slug'
  | 'categoryId'
  | 'description'
  | 'priceCents'
  | 'discountedPriceCents'
  | 'currency'
  | 'deliveryDaysMin'
  | 'deliveryDaysMax'
  | 'targetRegion'
  | 'industry'
  | 'features'
  | 'guaranteeText'
  | 'outletIds'

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Prices arrive as major units (naira) and are stored as minor units (kobo). */
const majorToMinor = (value: string) => Math.round(Number(value) * 100)

const optionalText = z
  .string()
  .trim()
  .transform((v) => (v.length === 0 ? null : v))
  .nullable()

const packageSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters.')
      .max(120, 'Name must be 120 characters or fewer.'),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .min(2, 'Slug must be at least 2 characters.')
      .max(120, 'Slug must be 120 characters or fewer.')
      .regex(SLUG_PATTERN, 'Use lowercase letters, numbers, and single hyphens only.'),
    categoryId: z.string().uuid('Select a category.'),
    description: optionalText,
    priceCents: z
      .string()
      .trim()
      .min(1, 'Price is required.')
      .refine((v) => !Number.isNaN(Number(v)), 'Price must be a number.')
      .refine((v) => Number(v) >= 0, 'Price cannot be negative.')
      .refine((v) => Number(v) <= 99_999_999, 'Price is too large.')
      .transform(majorToMinor),
    discountedPriceCents: z
      .string()
      .trim()
      .transform((v) => (v.length === 0 ? null : v))
      .nullable()
      .refine((v) => v === null || !Number.isNaN(Number(v)), 'Discounted price must be a number.')
      .refine((v) => v === null || Number(v) >= 0, 'Discounted price cannot be negative.')
      .transform((v) => (v === null ? null : majorToMinor(v))),
    currency: z.enum(['NGN', 'USD', 'GBP', 'EUR']),
    deliveryDaysMin: z
      .string()
      .trim()
      .transform((v) => (v.length === 0 ? null : Number(v)))
      .nullable()
      .refine((v) => v === null || (Number.isInteger(v) && v >= 0), 'Must be a whole number of days.'),
    deliveryDaysMax: z
      .string()
      .trim()
      .transform((v) => (v.length === 0 ? null : Number(v)))
      .nullable()
      .refine((v) => v === null || (Number.isInteger(v) && v >= 0), 'Must be a whole number of days.'),
    targetRegion: optionalText,
    industry: optionalText,
    features: z.array(z.string().trim().min(1)).max(30, 'At most 30 features.'),
    guaranteeText: optionalText,
    outletIds: z.array(z.string().uuid()).max(200, 'At most 200 outlets.'),
    isFeatured: z.boolean(),
    isActive: z.boolean(),
  })
  .refine(
    (data) =>
      data.discountedPriceCents === null ||
      data.discountedPriceCents < data.priceCents,
    {
      message: 'Discounted price must be lower than the regular price.',
      path: ['discountedPriceCents'],
    }
  )
  .refine(
    (data) =>
      data.deliveryDaysMin === null ||
      data.deliveryDaysMax === null ||
      data.deliveryDaysMin <= data.deliveryDaysMax,
    {
      message: 'Minimum delivery days cannot exceed the maximum.',
      path: ['deliveryDaysMin'],
    }
  )

/** FormData → plain object, collecting the repeated feature/outlet fields. */
function readPackageForm(formData: FormData) {
  return {
    name: String(formData.get('name') ?? ''),
    slug: String(formData.get('slug') ?? ''),
    categoryId: String(formData.get('categoryId') ?? ''),
    description: String(formData.get('description') ?? ''),
    priceCents: String(formData.get('price') ?? ''),
    discountedPriceCents: String(formData.get('discountedPrice') ?? ''),
    currency: String(formData.get('currency') ?? 'NGN'),
    deliveryDaysMin: String(formData.get('deliveryDaysMin') ?? ''),
    deliveryDaysMax: String(formData.get('deliveryDaysMax') ?? ''),
    targetRegion: String(formData.get('targetRegion') ?? ''),
    industry: String(formData.get('industry') ?? ''),
    features: formData
      .getAll('features')
      .map((f) => String(f).trim())
      .filter((f) => f.length > 0),
    guaranteeText: String(formData.get('guaranteeText') ?? ''),
    outletIds: formData.getAll('outletIds').map((o) => String(o)),
    isFeatured: formData.get('isFeatured') === 'on',
    isActive: formData.get('isActive') === 'on',
  }
}

// ---------------------------------------------------------------------------
// Audit helper
// ---------------------------------------------------------------------------

type AuditInput = {
  actorId: string
  action: string
  targetId: string
  metadata: Record<string, unknown>
}

/** Audit rows are written inside the same batch as the mutation they describe. */
function auditInsert({ actorId, action, targetId, metadata }: AuditInput) {
  return db.insert(auditLogs).values({
    actorId,
    action,
    targetType: 'package',
    targetId,
    metadata,
  })
}

function revalidatePackages(slug?: string) {
  revalidatePath('/admin/packages')
  revalidatePath('/packages')
  if (slug) revalidatePath(`/packages/${slug}`)
}

// ---------------------------------------------------------------------------
// Create
// ---------------------------------------------------------------------------

export async function createPackage(
  _previous: ActionState<PackageField>,
  formData: FormData
): Promise<ActionState<PackageField>> {
  const actor = await requirePermission('package.manage')

  const parsed = packageSchema.safeParse(readPackageForm(formData))
  if (!parsed.success) {
    return fieldErrorState<PackageField>(
      z.flattenError(parsed.error).fieldErrors as Partial<
        Record<PackageField, readonly string[]>
      >
    )
  }
  const data = parsed.data

  if (await slugExists(data.slug)) {
    return fieldErrorState<PackageField>(
      { slug: ['That slug is already in use.'] },
      'This slug belongs to another package.'
    )
  }

  const missing = await findMissingPlatformIds(data.outletIds)
  if (missing.length > 0) {
    return fieldErrorState<PackageField>(
      { outletIds: ['One or more selected outlets no longer exist.'] },
      'Refresh the page and reselect the outlets.'
    )
  }

  // Generate the id up front so the audit row and outlet links can reference it
  // inside a single atomic batch (neon-http has no interactive transactions).
  const packageId = randomUUID()

  const statements = [
    db.insert(packages).values({
      id: packageId,
      categoryId: data.categoryId,
      name: data.name,
      slug: data.slug,
      description: data.description,
      priceCents: data.priceCents,
      currency: data.currency,
      discountedPriceCents: data.discountedPriceCents,
      deliveryDaysMin: data.deliveryDaysMin,
      deliveryDaysMax: data.deliveryDaysMax,
      targetRegion: data.targetRegion,
      industry: data.industry,
      features: data.features,
      guaranteeText: data.guaranteeText,
      isFeatured: data.isFeatured,
      isActive: data.isActive,
    }),
    ...(data.outletIds.length > 0
      ? [
          db.insert(packageMediaPlatforms).values(
            data.outletIds.map((mediaPlatformId) => ({ packageId, mediaPlatformId }))
          ),
        ]
      : []),
    auditInsert({
      actorId: actor.id,
      action: 'package.created',
      targetId: packageId,
      metadata: {
        name: data.name,
        slug: data.slug,
        priceCents: data.priceCents,
        outletCount: data.outletIds.length,
      },
    }),
  ] as const

  try {
    await db.batch(statements as never)
  } catch (error) {
    console.error('[createPackage]', error)
    return formErrorState<PackageField>('Could not create the package. Please try again.')
  }

  revalidatePackages(data.slug)
  return successState<PackageField>(`"${data.name}" created.`)
}

// ---------------------------------------------------------------------------
// Update
// ---------------------------------------------------------------------------

export async function updatePackage(
  _previous: ActionState<PackageField>,
  formData: FormData
): Promise<ActionState<PackageField>> {
  const actor = await requirePermission('package.manage')

  const id = String(formData.get('id') ?? '')
  if (!z.string().uuid().safeParse(id).success) {
    return formErrorState<PackageField>('Invalid package reference.')
  }

  const existing = await getPackageById(id)
  if (!existing) {
    return formErrorState<PackageField>('That package no longer exists.')
  }

  const parsed = packageSchema.safeParse(readPackageForm(formData))
  if (!parsed.success) {
    return fieldErrorState<PackageField>(
      z.flattenError(parsed.error).fieldErrors as Partial<
        Record<PackageField, readonly string[]>
      >
    )
  }
  const data = parsed.data

  if (await slugExists(data.slug, id)) {
    return fieldErrorState<PackageField>(
      { slug: ['That slug is already in use.'] },
      'This slug belongs to another package.'
    )
  }

  const missing = await findMissingPlatformIds(data.outletIds)
  if (missing.length > 0) {
    return fieldErrorState<PackageField>(
      { outletIds: ['One or more selected outlets no longer exist.'] },
      'Refresh the page and reselect the outlets.'
    )
  }

  // Record only what actually changed, so the audit trail stays readable.
  const changes: Record<string, { from: unknown; to: unknown }> = {}
  const track = (key: string, from: unknown, to: unknown) => {
    if (JSON.stringify(from) !== JSON.stringify(to)) changes[key] = { from, to }
  }
  track('name', existing.name, data.name)
  track('slug', existing.slug, data.slug)
  track('categoryId', existing.categoryId, data.categoryId)
  track('priceCents', existing.priceCents, data.priceCents)
  track('discountedPriceCents', existing.discountedPriceCents, data.discountedPriceCents)
  track('currency', existing.currency, data.currency)
  track('isFeatured', existing.isFeatured, data.isFeatured)
  track('isActive', existing.isActive, data.isActive)
  track('features', existing.features, data.features)
  track(
    'outlets',
    existing.outlets.map((o) => o.id).sort(),
    [...data.outletIds].sort()
  )

  const statements = [
    db
      .update(packages)
      .set({
        categoryId: data.categoryId,
        name: data.name,
        slug: data.slug,
        description: data.description,
        priceCents: data.priceCents,
        currency: data.currency,
        discountedPriceCents: data.discountedPriceCents,
        deliveryDaysMin: data.deliveryDaysMin,
        deliveryDaysMax: data.deliveryDaysMax,
        targetRegion: data.targetRegion,
        industry: data.industry,
        features: data.features,
        guaranteeText: data.guaranteeText,
        isFeatured: data.isFeatured,
        isActive: data.isActive,
      })
      .where(eq(packages.id, id)),
    // Replace the outlet set wholesale so removals take effect.
    db.delete(packageMediaPlatforms).where(eq(packageMediaPlatforms.packageId, id)),
    ...(data.outletIds.length > 0
      ? [
          db.insert(packageMediaPlatforms).values(
            data.outletIds.map((mediaPlatformId) => ({ packageId: id, mediaPlatformId }))
          ),
        ]
      : []),
    auditInsert({
      actorId: actor.id,
      action: 'package.updated',
      targetId: id,
      metadata: { name: data.name, slug: data.slug, changes },
    }),
  ] as const

  try {
    await db.batch(statements as never)
  } catch (error) {
    console.error('[updatePackage]', error)
    return formErrorState<PackageField>('Could not save the package. Please try again.')
  }

  revalidatePackages(data.slug)
  if (existing.slug !== data.slug) revalidatePackages(existing.slug)

  return successState<PackageField>(`"${data.name}" saved.`)
}

// ---------------------------------------------------------------------------
// Archive / restore / feature toggles
// ---------------------------------------------------------------------------

/**
 * Soft-delete. Orders snapshot their package at purchase, so archived packages
 * stay in the table and simply leave the catalogue (blueprint 11.5: prefer
 * archive over destructive delete where history matters).
 */
export async function archivePackage(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const actor = await requirePermission('package.manage')

  const id = String(formData.get('id') ?? '')
  if (!z.string().uuid().safeParse(id).success) {
    return formErrorState('Invalid package reference.')
  }

  const existing = await getPackageById(id)
  if (!existing) return formErrorState('That package no longer exists.')
  if (existing.deletedAt) return formErrorState('That package is already archived.')

  try {
    await db.batch([
      db
        .update(packages)
        .set({ deletedAt: new Date(), isActive: false })
        .where(eq(packages.id, id)),
      auditInsert({
        actorId: actor.id,
        action: 'package.archived',
        targetId: id,
        metadata: { name: existing.name, slug: existing.slug },
      }),
    ] as never)
  } catch (error) {
    console.error('[archivePackage]', error)
    return formErrorState('Could not archive the package. Please try again.')
  }

  revalidatePackages(existing.slug)
  return successState(`"${existing.name}" archived.`)
}

export async function restorePackage(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const actor = await requirePermission('package.manage')

  const id = String(formData.get('id') ?? '')
  if (!z.string().uuid().safeParse(id).success) {
    return formErrorState('Invalid package reference.')
  }

  const existing = await getPackageById(id)
  if (!existing) return formErrorState('That package no longer exists.')
  if (!existing.deletedAt) return formErrorState('That package is not archived.')

  try {
    await db.batch([
      db.update(packages).set({ deletedAt: null }).where(eq(packages.id, id)),
      auditInsert({
        actorId: actor.id,
        action: 'package.restored',
        targetId: id,
        metadata: { name: existing.name, slug: existing.slug },
      }),
    ] as never)
  } catch (error) {
    console.error('[restorePackage]', error)
    return formErrorState('Could not restore the package. Please try again.')
  }

  revalidatePackages(existing.slug)
  return successState(`"${existing.name}" restored as inactive.`)
}

/** Quick toggles from the list view — each still re-authorizes and audits. */
export async function togglePackageFlag(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const actor = await requirePermission('package.manage')

  const id = String(formData.get('id') ?? '')
  const flag = String(formData.get('flag') ?? '')

  if (!z.string().uuid().safeParse(id).success) {
    return formErrorState('Invalid package reference.')
  }
  if (flag !== 'isFeatured' && flag !== 'isActive') {
    return formErrorState('Unknown field.')
  }

  const existing = await getPackageById(id)
  if (!existing) return formErrorState('That package no longer exists.')
  if (existing.deletedAt) {
    return formErrorState('Restore the package before changing its visibility.')
  }

  const next = !existing[flag]

  try {
    await db.batch([
      db.update(packages).set({ [flag]: next }).where(eq(packages.id, id)),
      auditInsert({
        actorId: actor.id,
        action: flag === 'isActive' ? 'package.visibility_changed' : 'package.featured_changed',
        targetId: id,
        metadata: { name: existing.name, slug: existing.slug, [flag]: next },
      }),
    ] as never)
  } catch (error) {
    console.error('[togglePackageFlag]', error)
    return formErrorState('Could not update the package. Please try again.')
  }

  revalidatePackages(existing.slug)

  const label =
    flag === 'isActive'
      ? next
        ? 'is now visible on the public site.'
        : 'is now hidden from the public site.'
      : next
        ? 'is now marked popular.'
        : 'is no longer marked popular.'

  return successState(`"${existing.name}" ${label}`)
}
