import type { Metadata } from 'next'
import Link from 'next/link'
import { ShoppingBag, UserRoundX, ArrowUpRight } from 'lucide-react'
import { PageHeader } from '@/components/shell/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { QueueFilters } from '@/components/admin/orders/queue-filters'
import { OrderQueueTable } from '@/components/admin/orders/order-queue-table'
import { actorCan, requirePermission } from '@/lib/auth/dal'
import {
  listAssignableStaff,
  listOrdersForStaff,
  orderQueueCounts,
  type QueueFilter,
} from '@/lib/dal/admin-orders'

export const metadata: Metadata = {
  title: 'Orders',
  description: 'Manage every order through its lifecycle.',
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const TABS: { key: QueueFilter; label: string }[] = [
  { key: 'needs_attention', label: 'Needs attention' },
  { key: 'awaiting_payment', label: 'Awaiting payment' },
  { key: 'in_review', label: 'In review' },
  { key: 'distribution', label: 'Distribution' },
  { key: 'completed', label: 'Closed' },
  { key: 'all', label: 'All' },
]

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  const actor = await requirePermission('order.manage')

  const params = await searchParams
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

  const rawFilter = one(params.filter)
  const filter: QueueFilter = TABS.some((t) => t.key === rawFilter)
    ? (rawFilter as QueueFilter)
    : 'needs_attention'
  const search = one(params.q) ?? ''
  const assignee = one(params.assignee) ?? ''

  const [rows, counts, staff] = await Promise.all([
    listOrdersForStaff(actor, { filter, search, assigneeId: assignee || undefined }),
    orderQueueCounts(actor),
    listAssignableStaff(),
  ])

  const countFor: Record<QueueFilter, number> = {
    needs_attention: counts.needsAttention,
    awaiting_payment: counts.awaitingPayment,
    in_review: counts.inReview,
    distribution: counts.distribution,
    completed: counts.completed,
    all: counts.all,
  }

  const buildHref = (key: QueueFilter) => {
    const p = new URLSearchParams()
    if (key !== 'needs_attention') p.set('filter', key)
    if (search) p.set('q', search)
    if (assignee) p.set('assignee', assignee)
    const q = p.toString()
    return q ? `/admin/orders?${q}` : '/admin/orders'
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Orders"
        subtitle="Assign, review, and move orders through to publication."
      />

      {counts.unassigned > 0 && (
        <div className="flex items-center gap-4 px-5 py-4 rounded-xl border border-border bg-surface-raised shadow-xs flex-wrap">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-green/10 text-green shrink-0" aria-hidden="true">
            <UserRoundX className="w-[18px] h-[18px]" />
          </div>
          <p className="text-sm text-ink flex-1 min-w-0">
            <strong className="font-semibold tabular-nums">{counts.unassigned}</strong>{' '}
            <span className="text-foreground-muted">
              active order{counts.unassigned === 1 ? '' : 's'} not yet assigned to anyone.
            </span>
          </p>
          <Link
            href="/admin/orders?filter=all&assignee=unassigned"
            className="inline-flex items-center gap-1 text-sm font-semibold text-green hover:text-green/80 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 rounded-sm shrink-0"
          >
            Show unassigned
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      <nav aria-label="Filter orders">
        <ul className="flex items-center gap-2 overflow-x-auto pb-1">
          {TABS.map((tab) => {
            const active = tab.key === filter
            return (
              <li key={tab.key} className="shrink-0">
                <Link
                  href={buildHref(tab.key)}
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

      <QueueFilters
        staff={staff}
        search={search}
        assignee={assignee}
        filter={filter}
        canAssign={actorCan(actor, 'order.manage')}
      />

      {rows.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface-raised">
          <EmptyState
            icon={ShoppingBag}
            title="Nothing in this queue"
            description="Try another tab, clear your filters, or check back once new orders arrive."
            action={
              <Link
                href="/admin/orders?filter=all"
                className="inline-flex items-center px-4 py-2 text-sm font-medium text-foreground-muted border border-border rounded-lg hover:bg-surface-muted transition-colors"
              >
                Show all orders
              </Link>
            }
          />
        </div>
      ) : (
        <OrderQueueTable rows={rows} basePath="/admin/orders" />
      )}
    </div>
  )
}
