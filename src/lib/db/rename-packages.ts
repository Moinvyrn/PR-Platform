/**
 * One-off: apply the client's package naming (14 Aug) to the catalogue.
 *
 * Display names only — slugs are deliberately left alone so existing links
 * and any shared package URLs keep working. Historical orders are unaffected
 * either way, since they snapshot the package at purchase.
 *
 * Only the three unambiguous matches from the client's list are applied here.
 * "Business Visibility", "Executive Profile" and "Custom PR Campaign" are new
 * names with no existing counterpart, and "Nigeria Authority" is only a
 * probable match for "Nigerian Pro" — all four are still open questions with
 * the client, so nothing is guessed.
 *
 * Also retires the leftover "asd" test package. It is archived rather than
 * deleted — an order already references it, and packages are soft-deleted
 * everywhere else in the app precisely so order history stays intact.
 *
 * Idempotent: re-running finds nothing to change.
 *
 * Run with:  npx tsx --env-file=.env.local src/lib/db/rename-packages.ts
 */
import { eq } from 'drizzle-orm'
import { db } from './index'
import { packages } from './schema'

const RENAMES: { from: string; to: string }[] = [
  { from: 'Nigerian Starter', to: 'Nigeria Starter' },
  { from: 'African Reach', to: 'Africa Reach' },
  { from: 'Global Authority', to: 'Global Visibility' },
]

/** Junk row created while testing the admin form. */
const ARCHIVE_NAMES = ['asd']

async function main() {
  for (const { from, to } of RENAMES) {
    const [row] = await db
      .select({ id: packages.id, slug: packages.slug })
      .from(packages)
      .where(eq(packages.name, from))
      .limit(1)

    if (!row) {
      console.log(`  – "${from}" not found (already renamed?)`)
      continue
    }

    await db.update(packages).set({ name: to }).where(eq(packages.id, row.id))
    console.log(`  ✓ "${from}" → "${to}"  (slug kept as /${row.slug})`)
  }

  for (const name of ARCHIVE_NAMES) {
    const [row] = await db
      .select({ id: packages.id, deletedAt: packages.deletedAt })
      .from(packages)
      .where(eq(packages.name, name))
      .limit(1)

    if (!row) {
      console.log(`  – "${name}" not found (already removed?)`)
      continue
    }
    if (row.deletedAt) {
      console.log(`  – "${name}" already archived`)
      continue
    }

    await db
      .update(packages)
      .set({ deletedAt: new Date(), isActive: false })
      .where(eq(packages.id, row.id))
    console.log(`  ✓ archived test package "${name}"`)
  }

  console.log('\nDone.')
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
