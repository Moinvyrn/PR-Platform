/**
 * Dev utility — sync Clerk users into the `users` table.
 *
 * The Clerk webhook (src/app/api/webhooks/clerk/route.ts) is still a stub, so
 * signing up creates a Clerk account with no matching DB row. `getCurrentActor()`
 * then returns null and every authenticated route bounces back to /sign-in.
 * This script bridges that gap until the webhook is implemented.
 *
 *   npm run db:sync-users                              # sync all, role=customer
 *   npm run db:sync-users -- --role super_admin        # sync all as admin
 *   npm run db:sync-users -- --email me@x.com --role super_admin
 *   npm run db:sync-users -- --list                    # show DB users, no writes
 */
import { sql } from 'drizzle-orm'
import { db } from './index'
import { users } from './schema'

const ROLES = ['customer', 'super_admin', 'editor', 'media_partner'] as const
type Role = (typeof ROLES)[number]

type ClerkUser = {
  id: string
  first_name: string | null
  last_name: string | null
  email_addresses: {
    email_address: string
    verification: { status: string } | null
  }[]
  primary_email_address_id: string | null
}

function parseArgs() {
  const argv = process.argv.slice(2)
  const get = (flag: string) => {
    const i = argv.indexOf(flag)
    return i !== -1 ? argv[i + 1] : undefined
  }

  const role = (get('--role') ?? 'customer') as Role
  if (!ROLES.includes(role)) {
    throw new Error(`Invalid --role "${role}". Expected one of: ${ROLES.join(', ')}`)
  }

  return { role, email: get('--email'), list: argv.includes('--list') }
}

async function listDbUsers() {
  const rows = await db
    .select({
      email: users.email,
      fullName: users.fullName,
      role: users.role,
      clerkId: users.clerkId,
    })
    .from(users)

  if (rows.length === 0) {
    console.log('\nNo users in the database yet.\n')
    return
  }

  console.log(`\nUsers in database (${rows.length}):\n`)
  for (const u of rows) {
    console.log(`  ${u.email.padEnd(32)} ${u.role.padEnd(14)} ${u.fullName || '(no name)'}`)
  }
  console.log()
}

async function fetchClerkUsers(): Promise<ClerkUser[]> {
  const secret = process.env.CLERK_SECRET_KEY
  if (!secret) throw new Error('CLERK_SECRET_KEY is not set in .env.local')

  const res = await fetch('https://api.clerk.com/v1/users?limit=100', {
    headers: { Authorization: `Bearer ${secret}` },
  })

  if (!res.ok) {
    throw new Error(`Clerk API returned ${res.status}: ${await res.text()}`)
  }
  return res.json()
}

async function main() {
  const { role, email, list } = parseArgs()

  if (list) {
    await listDbUsers()
    return
  }

  console.log('\nFetching users from Clerk...')
  let clerkUsers = await fetchClerkUsers()

  if (email) {
    clerkUsers = clerkUsers.filter((u) =>
      u.email_addresses.some(
        (e) => e.email_address.toLowerCase() === email.toLowerCase()
      )
    )
    if (clerkUsers.length === 0) {
      console.error(`\nNo Clerk user found with email "${email}".`)
      console.error('Sign up at http://localhost:3000/sign-up first.\n')
      process.exit(1)
    }
  }

  if (clerkUsers.length === 0) {
    console.log('\nNo Clerk users found. Sign up at http://localhost:3000/sign-up first.\n')
    return
  }

  console.log(`Syncing ${clerkUsers.length} user(s) with role "${role}"...\n`)

  for (const u of clerkUsers) {
    const primary =
      u.email_addresses.find((e) => e.verification !== null) ?? u.email_addresses[0]
    if (!primary) {
      console.log(`  ! ${u.id} skipped — no email address on the Clerk account`)
      continue
    }

    const fullName =
      [u.first_name, u.last_name].filter(Boolean).join(' ').trim() ||
      primary.email_address.split('@')[0]

    const values = {
      clerkId: u.id,
      email: primary.email_address,
      fullName,
      role,
      emailVerified: primary.verification?.status === 'verified',
    }

    // clerk_id is unique; on re-run refresh the profile and role in place.
    await db
      .insert(users)
      .values(values)
      .onConflictDoUpdate({
        target: users.clerkId,
        set: {
          email: sql`excluded.email`,
          fullName: sql`excluded.full_name`,
          role: sql`excluded.role`,
          emailVerified: sql`excluded.email_verified`,
        },
      })

    console.log(`  ✓ ${primary.email_address.padEnd(32)} ${role}`)
  }

  console.log('\nDone. Reload the page — you should reach the dashboard now.\n')
}

main()
  .catch((err) => {
    console.error('\nSync failed:', err.message ?? err)
    process.exit(1)
  })
  .then(() => process.exit(0))
