import type { Metadata } from 'next'
import Link from 'next/link'
import { Users } from 'lucide-react'
import { PageHeader } from '@/components/shell/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { PersonCard } from '@/components/admin/staff/person-card'
import { requirePermission } from '@/lib/auth/dal'
import { listPeople, peopleCounts, type DirectoryFilter } from '@/lib/dal/staff'

export const metadata: Metadata = {
  title: 'Staff',
  description: 'Manage who can access the back office and what they can do.',
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const TABS: { key: DirectoryFilter; label: string }[] = [
  { key: 'staff', label: 'Staff' },
  { key: 'customers', label: 'Customers' },
  { key: 'all', label: 'Everyone' },
]

export default async function AdminStaffPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  const actor = await requirePermission('staff.manage')

  const params = await searchParams
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

  const raw = one(params.filter)
  const filter: DirectoryFilter = TABS.some((t) => t.key === raw)
    ? (raw as DirectoryFilter)
    : 'staff'
  const search = one(params.q) ?? ''

  const [people, counts] = await Promise.all([
    listPeople(filter, search),
    peopleCounts(),
  ])

  const countFor: Record<DirectoryFilter, number> = {
    staff: counts.admins + counts.editors,
    customers: counts.customers,
    all: counts.total,
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Staff"
        subtitle="Control who can access the back office and exactly what they can do."
      />

      {/* How someone becomes staff */}
      <div className="px-5 py-4 rounded-xl border border-border bg-surface-raised shadow-xs">
        <h2 className="text-sm font-semibold text-ink mb-1">Adding a new editor</h2>
        <p className="text-sm text-foreground-muted leading-relaxed">
          Send them the site link and ask them to sign in once — they will appear
          here as a customer. Find them under{' '}
          <Link
            href="/admin/staff?filter=customers"
            className="text-green font-medium hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Customers
          </Link>
          , then choose{' '}
          <strong className="font-medium text-foreground">Make editor</strong>.
        </p>
        <p className="mt-2 text-sm text-foreground-muted leading-relaxed">
          Editors see and work only the orders assigned to them — they cannot
          confirm payments, run distribution, complete orders, or reassign work.
          Anything beyond that needs an administrator.
        </p>
      </div>

      <dl className="grid grid-cols-3 gap-4">
        {[
          { label: 'Administrators', value: counts.admins },
          { label: 'Editors', value: counts.editors },
          { label: 'Customers', value: counts.customers },
        ].map((stat) => (
          <div
            key={stat.label}
            className="flex flex-col p-4 rounded-xl border border-border bg-surface-raised shadow-xs"
          >
            <dt className="text-sm text-foreground-muted">{stat.label}</dt>
            <dd className="text-[26px] leading-tight font-semibold text-ink tabular-nums mt-1">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      <nav aria-label="Filter people">
        <ul className="flex items-center gap-2 overflow-x-auto pb-1">
          {TABS.map((tab) => {
            const active = tab.key === filter
            const href = new URLSearchParams()
            if (tab.key !== 'staff') href.set('filter', tab.key)
            if (search) href.set('q', search)
            const q = href.toString()

            return (
              <li key={tab.key} className="shrink-0">
                <Link
                  href={q ? `/admin/staff?${q}` : '/admin/staff'}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    active
                      ? 'bg-ink text-paper'
                      : 'bg-surface-muted text-foreground-muted hover:text-foreground'
                  }`}
                >
                  {tab.label}
                  <span className="tabular-nums opacity-70">{countFor[tab.key]}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Search — plain GET so this page needs no client JS */}
      <form action="/admin/staff" className="flex gap-2">
        {filter !== 'staff' && <input type="hidden" name="filter" value={filter} />}
        <label htmlFor="staff-search" className="sr-only">
          Search people
        </label>
        <input
          id="staff-search"
          name="q"
          type="search"
          defaultValue={search}
          placeholder="Search by name or email"
          className="flex-1 px-3 py-2 text-sm rounded-lg border border-border bg-surface-raised text-foreground placeholder:text-foreground-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        />
        <button
          type="submit"
          className="px-4 py-2 text-sm font-medium text-foreground border border-border rounded-lg hover:bg-surface-muted transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Search
        </button>
      </form>

      {people.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface-raised">
          <EmptyState
            icon={Users}
            title={search ? 'Nobody matches that search' : 'Nobody here yet'}
            description={
              search
                ? 'Try a different name or email address.'
                : 'People appear here once they have signed in at least once.'
            }
            action={
              search ? (
                <Link
                  href="/admin/staff"
                  className="inline-flex items-center px-4 py-2 text-sm font-medium text-foreground-muted border border-border rounded-lg hover:bg-surface-muted transition-colors"
                >
                  Clear search
                </Link>
              ) : undefined
            }
          />
        </div>
      ) : (
        <ul className="space-y-3">
          {people.map((person) => (
            <PersonCard
              key={person.id}
              person={person}
              isSelf={person.id === actor.id}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
