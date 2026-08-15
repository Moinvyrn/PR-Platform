import 'server-only'
import { and, asc, desc, eq, ilike, inArray, isNull, isNotNull, or, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  packageCategories,
  packages,
  mediaPlatforms,
  packageMediaPlatforms,
} from '@/lib/db/schema'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type PackageListItem = {
  id: string
  name: string
  slug: string
  description: string | null
  priceCents: number
  discountedPriceCents: number | null
  currency: 'NGN' | 'USD' | 'GBP' | 'EUR'
  deliveryDaysMin: number | null
  deliveryDaysMax: number | null
  targetRegion: string | null
  industry: string | null
  features: string[]
  guaranteeText: string | null
  isFeatured: boolean
  isActive: boolean
  deletedAt: Date | null
  categoryId: string | null
  categoryName: string | null
  categorySlug: string | null
  outletCount: number
}

export type PackageDetail = PackageListItem & {
  outlets: {
    id: string
    name: string
    region: string | null
    category: string | null
    isActive: boolean
    isVerified: boolean
    logoUrl: string | null
  }[]
}

export type CategoryOption = { id: string; name: string; slug: string }

export type MediaPlatformOption = {
  id: string
  name: string
  region: string | null
  category: string | null
  isActive: boolean
  isVerified: boolean
  logoUrl: string | null
}

/** Archived packages are soft-deleted; `all` is admin-only. */
export type PackageStatusFilter = 'active' | 'inactive' | 'archived' | 'all'
export type PackageSort = 'name' | 'price_asc' | 'price_desc' | 'newest'

export type GetPackagesOptions = {
  search?: string
  categorySlug?: string
  status?: PackageStatusFilter
  sort?: PackageSort
  /** Public callers must leave this false so archived/inactive rows never leak. */
  includeArchived?: boolean
}

// ---------------------------------------------------------------------------
// Shared column selection
// ---------------------------------------------------------------------------

const outletCountSql = sql<number>`(
  select count(*)::int
  from ${packageMediaPlatforms}
  where ${packageMediaPlatforms.packageId} = ${packages.id}
)`

const packageColumns = {
  id: packages.id,
  name: packages.name,
  slug: packages.slug,
  description: packages.description,
  priceCents: packages.priceCents,
  discountedPriceCents: packages.discountedPriceCents,
  currency: packages.currency,
  deliveryDaysMin: packages.deliveryDaysMin,
  deliveryDaysMax: packages.deliveryDaysMax,
  targetRegion: packages.targetRegion,
  industry: packages.industry,
  features: packages.features,
  guaranteeText: packages.guaranteeText,
  isFeatured: packages.isFeatured,
  isActive: packages.isActive,
  deletedAt: packages.deletedAt,
  categoryId: packages.categoryId,
  categoryName: packageCategories.name,
  categorySlug: packageCategories.slug,
  outletCount: outletCountSql,
}

function normalizeRow(row: {
  features: string[] | null
  [key: string]: unknown
}): PackageListItem {
  return { ...row, features: row.features ?? [] } as PackageListItem
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

/**
 * List packages with optional search, category filter, status filter, and sort.
 *
 * Soft-deleted rows are excluded unless `includeArchived` is set, so public
 * callers cannot surface archived packages by passing a crafted status.
 */
export async function getPackages(
  options: GetPackagesOptions = {}
): Promise<PackageListItem[]> {
  const { search, categorySlug, sort = 'name', includeArchived = false } = options
  const status: PackageStatusFilter = includeArchived ? (options.status ?? 'all') : 'active'

  const conditions = []

  if (status === 'active') {
    conditions.push(eq(packages.isActive, true), isNull(packages.deletedAt))
  } else if (status === 'inactive') {
    conditions.push(eq(packages.isActive, false), isNull(packages.deletedAt))
  } else if (status === 'archived') {
    conditions.push(isNotNull(packages.deletedAt))
  } else if (!includeArchived) {
    conditions.push(isNull(packages.deletedAt))
  }

  if (categorySlug && categorySlug !== 'all') {
    conditions.push(eq(packageCategories.slug, categorySlug))
  }

  if (search?.trim()) {
    const term = `%${search.trim()}%`
    conditions.push(
      or(
        ilike(packages.name, term),
        ilike(packages.slug, term),
        ilike(packages.description, term)
      )!
    )
  }

  const orderBy = {
    name: [asc(packages.name)],
    price_asc: [asc(packages.priceCents)],
    price_desc: [desc(packages.priceCents)],
    newest: [desc(packages.createdAt)],
  }[sort]

  const rows = await db
    .select(packageColumns)
    .from(packages)
    .leftJoin(packageCategories, eq(packages.categoryId, packageCategories.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(...orderBy)

  return rows.map(normalizeRow)
}

/** Fetch one package with its full outlet list. Returns null when not found. */
export async function getPackageById(id: string): Promise<PackageDetail | null> {
  const rows = await db
    .select(packageColumns)
    .from(packages)
    .leftJoin(packageCategories, eq(packages.categoryId, packageCategories.id))
    .where(eq(packages.id, id))
    .limit(1)

  if (rows.length === 0) return null

  return { ...normalizeRow(rows[0]), outlets: await getPackageOutlets(id) }
}

/** Public-facing lookup — never returns archived or inactive packages. */
export async function getPackageBySlug(slug: string): Promise<PackageDetail | null> {
  const rows = await db
    .select(packageColumns)
    .from(packages)
    .leftJoin(packageCategories, eq(packages.categoryId, packageCategories.id))
    .where(
      and(
        eq(packages.slug, slug),
        eq(packages.isActive, true),
        isNull(packages.deletedAt)
      )
    )
    .limit(1)

  if (rows.length === 0) return null

  return {
    ...normalizeRow(rows[0]),
    outlets: await getPackageOutlets(rows[0].id, { activeOnly: true }),
  }
}

/**
 * Outlets attached to a package, alphabetised.
 *
 * `activeOnly` defaults to false so admin callers (editing a package) always
 * see the true current state, including any outlet that's since been
 * deactivated. The public-facing lookup passes `activeOnly: true` so
 * customers never see an outlet staff has turned off.
 */
export async function getPackageOutlets(packageId: string, options: { activeOnly?: boolean } = {}) {
  const { activeOnly = false } = options

  return db
    .select({
      id: mediaPlatforms.id,
      name: mediaPlatforms.name,
      region: mediaPlatforms.region,
      category: mediaPlatforms.category,
      isActive: mediaPlatforms.isActive,
      isVerified: mediaPlatforms.isVerified,
      logoUrl: mediaPlatforms.logoUrl,
    })
    .from(packageMediaPlatforms)
    .innerJoin(
      mediaPlatforms,
      eq(packageMediaPlatforms.mediaPlatformId, mediaPlatforms.id)
    )
    .where(
      activeOnly
        ? and(eq(packageMediaPlatforms.packageId, packageId), eq(mediaPlatforms.isActive, true))
        : eq(packageMediaPlatforms.packageId, packageId)
    )
    .orderBy(asc(mediaPlatforms.name))
}

/** All categories, alphabetised — used by filters and the package form. */
export async function getCategories(): Promise<CategoryOption[]> {
  return db
    .select({
      id: packageCategories.id,
      name: packageCategories.name,
      slug: packageCategories.slug,
    })
    .from(packageCategories)
    .orderBy(asc(packageCategories.name))
}

/** Categories that have at least one publicly visible package. */
export async function getCategoriesWithPackages(): Promise<CategoryOption[]> {
  return db
    .selectDistinct({
      id: packageCategories.id,
      name: packageCategories.name,
      slug: packageCategories.slug,
    })
    .from(packageCategories)
    .innerJoin(packages, eq(packages.categoryId, packageCategories.id))
    .where(and(eq(packages.isActive, true), isNull(packages.deletedAt)))
    .orderBy(asc(packageCategories.name))
}

/**
 * Full outlet roster — active and inactive both, since callers (the package
 * form's picker, and the admin media-platforms page) need full visibility.
 * Nothing public reads this directly; public outlet display goes through
 * `getPackageOutlets({ activeOnly: true })` instead.
 */
export async function getMediaPlatforms(): Promise<MediaPlatformOption[]> {
  return db
    .select({
      id: mediaPlatforms.id,
      name: mediaPlatforms.name,
      region: mediaPlatforms.region,
      category: mediaPlatforms.category,
      isActive: mediaPlatforms.isActive,
      isVerified: mediaPlatforms.isVerified,
      logoUrl: mediaPlatforms.logoUrl,
    })
    .from(mediaPlatforms)
    .orderBy(asc(mediaPlatforms.region), asc(mediaPlatforms.name))
}

/** Single outlet lookup, for the admin edit form. */
export async function getMediaPlatformById(id: string): Promise<MediaPlatformOption | null> {
  const [row] = await db
    .select({
      id: mediaPlatforms.id,
      name: mediaPlatforms.name,
      region: mediaPlatforms.region,
      category: mediaPlatforms.category,
      isActive: mediaPlatforms.isActive,
      isVerified: mediaPlatforms.isVerified,
      logoUrl: mediaPlatforms.logoUrl,
    })
    .from(mediaPlatforms)
    .where(eq(mediaPlatforms.id, id))
    .limit(1)

  return row ?? null
}

/**
 * True when `slug` is already taken by a different package.
 * `excludeId` lets an edit keep its own slug.
 */
export async function slugExists(slug: string, excludeId?: string): Promise<boolean> {
  const rows = await db
    .select({ id: packages.id })
    .from(packages)
    .where(eq(packages.slug, slug))
    .limit(2)

  return rows.some((r) => r.id !== excludeId)
}

/** Validate that every supplied outlet id exists, so links can't dangle. */
export async function findMissingPlatformIds(ids: string[]): Promise<string[]> {
  if (ids.length === 0) return []

  const found = await db
    .select({ id: mediaPlatforms.id })
    .from(mediaPlatforms)
    .where(inArray(mediaPlatforms.id, ids))

  const foundIds = new Set(found.map((r) => r.id))
  return ids.filter((id) => !foundIds.has(id))
}

/** Counts for the admin list header. */
export async function getPackageCounts() {
  const [row] = await db
    .select({
      total: sql<number>`count(*) filter (where ${packages.deletedAt} is null)::int`,
      active: sql<number>`count(*) filter (where ${packages.isActive} = true and ${packages.deletedAt} is null)::int`,
      inactive: sql<number>`count(*) filter (where ${packages.isActive} = false and ${packages.deletedAt} is null)::int`,
      archived: sql<number>`count(*) filter (where ${packages.deletedAt} is not null)::int`,
    })
    .from(packages)

  return row ?? { total: 0, active: 0, inactive: 0, archived: 0 }
}

/** Counts for the admin media platforms list header. */
export async function getMediaPlatformCounts() {
  const [row] = await db
    .select({
      total: sql<number>`count(*)::int`,
      active: sql<number>`count(*) filter (where ${mediaPlatforms.isActive} = true)::int`,
      inactive: sql<number>`count(*) filter (where ${mediaPlatforms.isActive} = false)::int`,
    })
    .from(mediaPlatforms)

  return row ?? { total: 0, active: 0, inactive: 0 }
}
