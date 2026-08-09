import type { Metadata } from 'next'
import Link from 'next/link'
import { ShoppingBag } from 'lucide-react'
import { PageHeader } from '@/components/shell/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { OrderQueueTable } from '@/components/admin/orders/order-queue-table'
import { requireActor } from '@/lib/auth/dal'
import {
  listOrdersForStaff,
  orderQueueCounts,
  type QueueFilter,
} from '@/lib/dal/admin-orders'

export const metadata: Metadata = {
  title: 'My Assignments',
  description: 'Orders assigned to you for review and processing.',
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const TABS: { key: QueueFilter; label: string }[] = [
  { key: 'needs_attention', label: 'Needs attention' },
  { key: 'in_review', label: 'In review' },
  { key: 'distribution', label: 'Distribution' },
  { key: 'all', label: 'All' },
]

export default async function StaffOrdersPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  // The DAL hard-scopes editors to their own assignments regardless of filters.
  const actor = await requireActor()

  const params = await searchParams
  const raw = Array.isArray(params.filter) ? params.filter[0] : params.filter
  const filter: QueueFilter = TABS.some((t) => t.key === raw)
    ? (raw as QueueFilter)
    : 'needs_attention'

  const [rows, counts] = await Promise.all([
    listOrdersForStaff(actor, { filter }),
    orderQueueCounts(actor),
  ])

  const countFor: Partial<Record<QueueFilter, number>> = {
    needs_attention: counts.needsAttention,
    in_review: counts.inReview,
    distribution: counts.distribution,
    all: counts.all,
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="My Assignments"
        subtitle="Orders assigned to you for review and processing."
      />

      <nav aria-label="Filter assignments">
        <ul className="flex items-center gap-2 overflow-x-auto pb-1">
          {TABS.map((tab) => {
            const active = tab.key === filter
            return (
              <li key={tab.key} className="shrink-0">
                <Link
                  href={
                    tab.key === 'needs_attention'
                      ? '/staff/orders'
                      : `/staff/orders?filter=${tab.key}`
                  }
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    active
                      ? 'bg-ink text-paper'
                      : 'bg-surface-muted text-foreground-muted hover:text-foreground'
                  }`}
                >
                  {tab.label}
                  <span className="tabular-nums opacity-70">{countFor[tab.key] ?? 0}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface-raised">
          <EmptyState
            icon={ShoppingBag}
            title="No assignments here"
            description="Orders appear once an admin assigns them to you. Try another tab to see the rest of your work."
          />
        </div>
      ) : (
        <OrderQueueTable rows={rows} basePath="/staff/orders" />
      )}
    </div>
  )
}
