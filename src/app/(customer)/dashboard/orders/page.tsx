import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, MessageSquare, Package, Plus } from 'lucide-react'
import { PageHeader } from '@/components/shell/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { OrderStatusBadge } from '@/components/dashboard/order-status-badge'
import { requireActor } from '@/lib/auth/dal'
import {
  ACTION_REQUIRED_STATUSES,
  listOrdersForActor,
  orderCountsForActor,
} from '@/lib/dal/customer-orders'
import type { OrderStatus } from '@/lib/dal/orders'
import { formatCurrency, formatRelativeTime } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'My Orders',
  description: 'Track your press release orders.',
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const TABS = {
  all: { label: 'All', statuses: undefined },
  action: { label: 'Needs your action', statuses: ACTION_REQUIRED_STATUSES },
  progress: {
    label: 'In progress',
    statuses: [
      'submitted',
      'under_review',
      'approved',
      'scheduled',
      'distribution_in_progress',
      'partially_published',
    ] as OrderStatus[],
  },
  completed: { label: 'Completed', statuses: ['completed'] as OrderStatus[] },
} as const

type TabKey = keyof typeof TABS

export default async function CustomerOrdersPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  const actor = await requireActor()
  const params = await searchParams
  const raw = Array.isArray(params.tab) ? params.tab[0] : params.tab
  const tab: TabKey = raw && raw in TABS ? (raw as TabKey) : 'all'

  const [rows, counts] = await Promise.all([
    listOrdersForActor(actor, TABS[tab].statuses),
    orderCountsForActor(actor),
  ])

  const tabCount: Record<TabKey, number> = {
    all: counts.total,
    action: counts.actionRequired,
    progress: counts.inProgress,
    completed: counts.completed,
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="My Orders"
        subtitle="Track every order from payment through to publication."
        actions={
          <Link
            href="/packages"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            New order
          </Link>
        }
      />

      {/* Filter tabs — URL-owned so views are shareable and survive reload */}
      <nav aria-label="Filter orders">
        <ul className="flex items-center gap-2 overflow-x-auto pb-1">
          {(Object.keys(TABS) as TabKey[]).map((key) => {
            const active = key === tab
            return (
              <li key={key} className="shrink-0">
                <Link
                  href={key === 'all' ? '/dashboard/orders' : `/dashboard/orders?tab=${key}`}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    active
                      ? 'bg-ink text-paper'
                      : 'bg-surface-muted text-foreground-muted hover:text-foreground'
                  }`}
                >
                  {TABS[key].label}
                  <span className="tabular-nums opacity-70">{tabCount[key]}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface-raised">
          <EmptyState
            icon={Package}
            title={tab === 'all' ? 'No orders yet' : 'Nothing here'}
            description={
              tab === 'all'
                ? 'When you order a package it will appear here with live progress.'
                : 'Try another filter to see your other orders.'
            }
            action={
              tab === 'all' ? (
                <Link
                  href="/packages"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors"
                >
                  Browse packages
                </Link>
              ) : (
                <Link
                  href="/dashboard/orders"
                  className="inline-flex items-center px-4 py-2 text-sm font-medium text-foreground-muted border border-border rounded-lg hover:bg-surface-muted transition-colors"
                >
                  Show all orders
                </Link>
              )
            }
          />
        </div>
      ) : (
        <ul className="space-y-3">
          {rows.map((order) => {
            const needsAction = ACTION_REQUIRED_STATUSES.includes(order.status)
            const total = order.packageSnapshot?.pricing?.totalCents

            return (
              <li key={order.id}>
                <Link
                  href={`/dashboard/orders/${order.id}`}
                  className={`block p-4 sm:p-5 rounded-xl border bg-surface-raised transition-all hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    needsAction ? 'border-green/40' : 'border-border hover:border-green/20'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-3 flex-wrap mb-1">
                        <span className="font-mono text-sm text-foreground-muted">
                          {order.orderNumber}
                        </span>
                        <OrderStatusBadge status={order.status} />
                        {order.unreadCount > 0 && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-coral">
                            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                            {order.unreadCount} new
                          </span>
                        )}
                      </div>

                      <p className="font-semibold text-ink truncate">
                        {order.packageSnapshot?.name ?? 'Package'}
                      </p>
                      {order.publicationTitle && (
                        <p className="text-sm text-foreground-muted truncate mt-0.5">
                          {order.publicationTitle}
                        </p>
                      )}

                      <p className="text-sm text-foreground-muted mt-2">
                        Ordered {formatRelativeTime(order.createdAt)}
                        {order.outletCount > 0 && (
                          <>
                            {' · '}
                            <span className="tabular-nums">
                              {order.publishedCount}/{order.outletCount}
                            </span>{' '}
                            published
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-border">
                      {total !== undefined && (
                        <span className="font-semibold text-ink tabular-nums">
                          {formatCurrency(total, order.packageSnapshot.currency ?? 'NGN')}
                        </span>
                      )}
                      <ArrowRight
                        className="w-4 h-4 text-foreground-muted"
                        aria-hidden="true"
                      />
                    </div>
                  </div>

                  {/* Outlet progress */}
                  {order.outletCount > 0 && (
                    <div
                      className="mt-4 h-1.5 rounded-full bg-surface-muted overflow-hidden"
                      role="progressbar"
                      aria-valuenow={order.publishedCount}
                      aria-valuemin={0}
                      aria-valuemax={order.outletCount}
                      aria-label="Outlets published"
                    >
                      <div
                        className="h-full bg-green-bright transition-all"
                        style={{
                          width: `${(order.publishedCount / order.outletCount) * 100}%`,
                        }}
                      />
                    </div>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
