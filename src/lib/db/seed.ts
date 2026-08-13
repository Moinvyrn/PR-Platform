/**
 * Database seed — package categories, media platforms, and the package catalog.
 *
 * Idempotent: safe to re-run. Categories and packages upsert on their unique
 * slug; media platforms are matched by name (no unique constraint on the table),
 * and package↔platform links rely on the composite primary key.
 *
 * Run with:  npm run db:seed
 */
import { eq, inArray, notInArray, sql } from 'drizzle-orm'
import { db } from './index'
import {
  packageCategories,
  packages,
  mediaPlatforms,
  packageMediaPlatforms,
} from './schema'

// ---------------------------------------------------------------------------
// Categories — mirrors the filter pills on /packages
// ---------------------------------------------------------------------------

const CATEGORIES = [
  { name: 'Nigerian Media', slug: 'nigerian-media' },
  { name: 'African Media', slug: 'african-media' },
  { name: 'International Media', slug: 'international-media' },
  { name: 'Industry Specific', slug: 'industry-specific' },
  { name: 'Social Media', slug: 'social-media' },
  { name: 'Personal Branding', slug: 'personal-branding' },
]

// ---------------------------------------------------------------------------
// Media platforms — the outlet roster packages draw from
// ---------------------------------------------------------------------------

type PlatformSeed = { name: string; region: string; category: string }

// Sourced from pressdia.com (the client's named reference site) — real outlet
// names only, no invented placeholders. Categories mirror how Pressdia itself
// groups its network (African News, Tech, Lifestyle, Women's Media, Music,
// Film, Crypto, UK, US, and global/premium business coverage).
const MEDIA_PLATFORMS: PlatformSeed[] = [
  // Nigerian — general news
  { name: 'Punch', region: 'Nigeria', category: 'News' },
  { name: 'Vanguard', region: 'Nigeria', category: 'News' },
  { name: 'Guardian Nigeria', region: 'Nigeria', category: 'News' },
  { name: 'The Nation', region: 'Nigeria', category: 'News' },
  { name: 'Leadership', region: 'Nigeria', category: 'News' },
  { name: 'ThisDay', region: 'Nigeria', category: 'News' },
  { name: 'BusinessDay', region: 'Nigeria', category: 'Business' },
  { name: 'Nairametrics', region: 'Nigeria', category: 'Business' },
  // African — general & tech
  { name: 'Crest Africa', region: 'Africa', category: 'News' },
  { name: 'Techpoint', region: 'Africa', category: 'Technology' },
  { name: 'TechCabal', region: 'Africa', category: 'Technology' },
  { name: 'Techeconomy', region: 'Africa', category: 'Technology' },
  { name: 'Forbes Africa', region: 'Africa', category: 'Business' },
  // Lifestyle & entertainment (Nigeria)
  { name: 'Pulse.ng', region: 'Nigeria', category: 'Lifestyle' },
  { name: 'Linda Ikeji', region: 'Nigeria', category: 'Lifestyle' },
  { name: 'Bella Naija', region: 'Nigeria', category: 'Lifestyle' },
  // Women's media
  { name: 'Marie Claire', region: 'Africa', category: 'Women' },
  { name: 'She Leads Africa', region: 'Africa', category: 'Women' },
  { name: 'Guardian Woman', region: 'Africa', category: 'Women' },
  // Music media
  { name: 'Naijaloaded', region: 'Nigeria', category: 'Music' },
  { name: 'Tooxclusive', region: 'Nigeria', category: 'Music' },
  { name: 'NotJustOk', region: 'Nigeria', category: 'Music' },
  // Film media
  { name: 'Nollywire', region: 'Africa', category: 'Film' },
  { name: 'The Nollywood Reporter', region: 'Africa', category: 'Film' },
  { name: 'What Kept Me Up', region: 'Africa', category: 'Film' },
  // Crypto media
  { name: 'The Crypto Week', region: 'International', category: 'Crypto' },
  { name: 'The Coins Herald', region: 'International', category: 'Crypto' },
  { name: 'The Coins Wire', region: 'International', category: 'Crypto' },
  // UK news
  { name: 'London Journal', region: 'United Kingdom', category: 'News' },
  { name: 'Glasgow Report', region: 'United Kingdom', category: 'News' },
  { name: 'Manchester Times', region: 'United Kingdom', category: 'News' },
  // US publications
  { name: 'Texas Today', region: 'United States', category: 'News' },
  { name: 'Voyage NY', region: 'United States', category: 'News' },
  { name: 'USA Today', region: 'United States', category: 'News' },
  { name: 'Market Watch', region: 'United States', category: 'Business' },
  { name: 'Finance AZ Central', region: 'United States', category: 'Business' },
  { name: 'The US Times', region: 'United States', category: 'News' },
  // Premium & global business/news
  { name: 'Forbes', region: 'International', category: 'Business' },
  { name: 'Reuters', region: 'International', category: 'News' },
  { name: 'Bloomberg', region: 'International', category: 'Business' },
  { name: 'Yahoo Finance', region: 'International', category: 'Business' },
  { name: 'CNBC', region: 'International', category: 'Business' },
  { name: 'Entrepreneur', region: 'International', category: 'Business' },
  { name: 'Business Insider', region: 'International', category: 'Business' },
  { name: 'Fox News', region: 'International', category: 'News' },
  { name: 'Google News', region: 'International', category: 'News' },
  { name: 'NBC', region: 'International', category: 'News' },
  { name: 'CBS', region: 'International', category: 'News' },
  { name: 'Digital Journal', region: 'International', category: 'News' },
  { name: 'Canadian Insider', region: 'International', category: 'Business' },
  { name: 'The Open News', region: 'International', category: 'News' },
  { name: 'Verna Magazine', region: 'International', category: 'Lifestyle' },
  { name: 'All News Buzz', region: 'International', category: 'News' },
  { name: 'Stars of Entrepreneurship', region: 'International', category: 'Business' },
  { name: 'Business Shark', region: 'International', category: 'Business' },
]

// ---------------------------------------------------------------------------
// Packages — values mirror the approved /packages design
// ---------------------------------------------------------------------------

type PackageSeed = {
  name: string
  slug: string
  categorySlug: string
  description: string
  priceCents: number
  discountedPriceCents: number | null
  deliveryDaysMin: number
  deliveryDaysMax: number
  targetRegion: string
  industry: string | null
  features: string[]
  guaranteeText: string | null
  isFeatured: boolean
  platforms: string[]
}

const PACKAGES: PackageSeed[] = [
  {
    name: 'Nigerian Starter',
    slug: 'nigerian-starter',
    categorySlug: 'nigerian-media',
    description:
      'Get published on 5 top Nigerian media outlets. Perfect for local brand awareness and press coverage.',
    priceCents: 7_500_000,
    discountedPriceCents: null,
    deliveryDaysMin: 3,
    deliveryDaysMax: 5,
    targetRegion: 'Nigeria',
    industry: null,
    features: [
      '5 Nigerian media outlets',
      'Press release review',
      'Publication report with live links',
      '3-5 business day delivery',
    ],
    guaranteeText: 'Guaranteed placement on all listed outlets or your money back.',
    isFeatured: false,
    platforms: ['Punch', 'Vanguard', 'Legit.ng', 'Pulse Nigeria', 'Nairametrics'],
  },
  {
    name: 'Nigerian Pro',
    slug: 'nigerian-pro',
    categorySlug: 'nigerian-media',
    description:
      'Comprehensive Nigerian media coverage across 15 outlets including premium publications.',
    priceCents: 15_000_000,
    discountedPriceCents: 12_500_000,
    deliveryDaysMin: 5,
    deliveryDaysMax: 7,
    targetRegion: 'Nigeria',
    industry: null,
    features: [
      '15 Nigerian media outlets',
      'Premium publications included',
      'Press release writing available',
      'Publication report with analytics',
      '5-7 business day delivery',
    ],
    guaranteeText: 'Guaranteed placement on all listed outlets or your money back.',
    isFeatured: true,
    platforms: [
      'Punch',
      'Vanguard',
      'The Guardian Nigeria',
      'ThisDay',
      'Premium Times',
      'The Nation',
      'Daily Trust',
      'Leadership',
      'The Sun Nigeria',
      'Legit.ng',
      'Pulse Nigeria',
      'BusinessDay',
      'Nairametrics',
      'TechCabal',
      'Techpoint Africa',
    ],
  },
  {
    name: 'African Reach',
    slug: 'african-reach',
    categorySlug: 'african-media',
    description:
      'Expand across Africa with coverage in 10 outlets spanning Nigeria, Kenya, South Africa, and Ghana.',
    priceCents: 25_000_000,
    discountedPriceCents: null,
    deliveryDaysMin: 7,
    deliveryDaysMax: 10,
    targetRegion: 'Africa',
    industry: null,
    features: [
      '10 African media outlets',
      'Multi-country coverage',
      'Press release editing included',
      'Detailed publication report',
      '7-10 business day delivery',
    ],
    guaranteeText: 'Guaranteed placement on all listed outlets or your money back.',
    isFeatured: false,
    platforms: [
      'Punch',
      'BusinessDay',
      'CNBC Africa',
      'African Business',
      'Nation Africa',
      'The Standard',
      'Mail & Guardian',
      'IOL',
      'GhanaWeb',
      'MyJoyOnline',
    ],
  },
  {
    name: 'Global Authority',
    slug: 'global-authority',
    categorySlug: 'international-media',
    description:
      'Maximum credibility with publication on 20+ international media outlets including major US and UK publications.',
    priceCents: 50_000_000,
    discountedPriceCents: 45_000_000,
    deliveryDaysMin: 10,
    deliveryDaysMax: 14,
    targetRegion: 'International',
    industry: null,
    features: [
      '20+ international outlets',
      'US, UK, and global media',
      'Press release writing included',
      'Social media amplification',
      'Comprehensive analytics report',
      '10-14 business day delivery',
    ],
    guaranteeText: 'Guaranteed placement on all listed outlets or your money back.',
    isFeatured: true,
    platforms: [
      'Yahoo Finance',
      'Business Insider',
      'MarketWatch',
      'Benzinga',
      'Digital Journal',
      'International Business Times',
      'AP News',
      'Street Insider',
      'The Independent',
      'City AM',
      'Tech Times',
      'TechBullion',
      'Hackernoon',
      'VentureBeat',
      'The Next Web',
      'Startup Info',
      'CNBC Africa',
      'African Business',
      'BusinessDay',
      'TechCabal',
    ],
  },
  {
    name: 'Tech & Startup Pack',
    slug: 'tech-startup-pack',
    categorySlug: 'industry-specific',
    description:
      'Tailored for tech companies and startups. Reach industry-specific outlets that cover technology and innovation.',
    priceCents: 20_000_000,
    discountedPriceCents: null,
    deliveryDaysMin: 5,
    deliveryDaysMax: 7,
    targetRegion: 'International',
    industry: 'Technology',
    features: [
      '12 tech-focused media outlets',
      'Industry-specific targeting',
      'Press release review',
      'Publication report',
      '5-7 business day delivery',
    ],
    guaranteeText: 'Guaranteed placement on all listed outlets or your money back.',
    isFeatured: false,
    platforms: [
      'TechCabal',
      'Techpoint Africa',
      'Disrupt Africa',
      'Tech Times',
      'TechBullion',
      'Hackernoon',
      'VentureBeat',
      'The Next Web',
      'Startup Info',
      'Digital Journal',
      'Business Insider',
      'Benzinga',
    ],
  },
  {
    name: 'Social Media Boost',
    slug: 'social-media-boost',
    categorySlug: 'social-media',
    description:
      'Amplify your press release across social media platforms with targeted promotion and engagement.',
    priceCents: 10_000_000,
    discountedPriceCents: null,
    deliveryDaysMin: 3,
    deliveryDaysMax: 5,
    targetRegion: 'International',
    industry: null,
    features: [
      'Social media promotion',
      'Targeted audience reach',
      'Engagement tracking',
      'Performance report',
      '3-5 business day delivery',
    ],
    guaranteeText: null,
    isFeatured: false,
    platforms: [],
  },
]

// ---------------------------------------------------------------------------
// Seed routine
// ---------------------------------------------------------------------------

async function seedCategories() {
  await db
    .insert(packageCategories)
    .values(CATEGORIES)
    .onConflictDoUpdate({
      target: packageCategories.slug,
      set: { name: sql`excluded.name` },
    })

  const rows = await db.select().from(packageCategories)
  const bySlug = new Map(rows.map((r) => [r.slug, r.id]))
  console.log(`  categories:      ${rows.length}`)
  return bySlug
}

async function seedMediaPlatforms() {
  // media_platforms has no unique constraint on name, so insert only what's missing.
  const names = MEDIA_PLATFORMS.map((p) => p.name)
  const existing = await db
    .select()
    .from(mediaPlatforms)
    .where(inArray(mediaPlatforms.name, names))
  const existingNames = new Set(existing.map((r) => r.name))

  const missing = MEDIA_PLATFORMS.filter((p) => !existingNames.has(p.name))
  if (missing.length > 0) {
    await db.insert(mediaPlatforms).values(missing)
  }

  // Reactivate anything in the curated list that a previous run deactivated.
  await db.update(mediaPlatforms).set({ isActive: true }).where(inArray(mediaPlatforms.name, names))

  // Outlets left over from an earlier placeholder seed that aren't part of the
  // curated list are deactivated rather than deleted — any existing package or
  // order still referencing one keeps working, it just stops showing publicly.
  const stale = await db
    .select({ id: mediaPlatforms.id })
    .from(mediaPlatforms)
    .where(notInArray(mediaPlatforms.name, names))
  if (stale.length > 0) {
    await db
      .update(mediaPlatforms)
      .set({ isActive: false })
      .where(inArray(mediaPlatforms.id, stale.map((s) => s.id)))
  }

  const rows = await db.select().from(mediaPlatforms)
  const byName = new Map(rows.map((r) => [r.name, r.id]))
  console.log(
    `  media platforms: ${rows.length} (${missing.length} new, ${stale.length} deactivated as stale)`
  )
  return byName
}

async function seedPackages(
  categoryIds: Map<string, string>,
  platformIds: Map<string, string>
) {
  for (const pkg of PACKAGES) {
    const categoryId = categoryIds.get(pkg.categorySlug)
    if (!categoryId) {
      throw new Error(
        `Package "${pkg.slug}" references unknown category "${pkg.categorySlug}"`
      )
    }

    const values = {
      categoryId,
      name: pkg.name,
      slug: pkg.slug,
      description: pkg.description,
      priceCents: pkg.priceCents,
      currency: 'NGN' as const,
      discountedPriceCents: pkg.discountedPriceCents,
      deliveryDaysMin: pkg.deliveryDaysMin,
      deliveryDaysMax: pkg.deliveryDaysMax,
      targetRegion: pkg.targetRegion,
      industry: pkg.industry,
      features: pkg.features,
      guaranteeText: pkg.guaranteeText,
      isFeatured: pkg.isFeatured,
      isActive: true,
    }

    const [row] = await db
      .insert(packages)
      .values(values)
      .onConflictDoUpdate({ target: packages.slug, set: values })
      .returning({ id: packages.id })

    // Re-link outlets: clear then re-insert so removals in the seed take effect.
    await db
      .delete(packageMediaPlatforms)
      .where(eq(packageMediaPlatforms.packageId, row.id))

    if (pkg.platforms.length > 0) {
      const links = pkg.platforms.map((name) => {
        const mediaPlatformId = platformIds.get(name)
        if (!mediaPlatformId) {
          throw new Error(
            `Package "${pkg.slug}" references unknown media platform "${name}"`
          )
        }
        return { packageId: row.id, mediaPlatformId }
      })
      await db.insert(packageMediaPlatforms).values(links).onConflictDoNothing()
    }

    console.log(
      `  ✓ ${pkg.name.padEnd(20)} ${String(pkg.platforms.length).padStart(2)} outlets`
    )
  }
}

async function main() {
  console.log('\nSeeding database...\n')

  const categoryIds = await seedCategories()
  const platformIds = await seedMediaPlatforms()

  console.log('\n  packages:')
  await seedPackages(categoryIds, platformIds)

  console.log('\nSeed complete.\n')
}

main()
  .catch((err) => {
    console.error('\nSeed failed:', err)
    process.exit(1)
  })
  .then(() => process.exit(0))
