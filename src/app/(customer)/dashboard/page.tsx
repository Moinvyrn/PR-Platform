import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, MessageSquare, Package, Plus, Upload } from 'lucide-react'
import { PageHeader } from '@/components/shell/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { OrderStatusBadge } from '@/components/dashboard/order-status-badge'
import { requireActor } from '@/lib/auth/dal'
import {
  ACTION_REQUIRED_STATUSES,
  listOrdersForActor,
  orderCountsForActor,
} from '@/lib/dal/customer-orders'
import { formatCurrency, formatRelativeTime } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Dashboard',
  description: 'Your orders at a glance.',
}

export default async function CustomerDashboardPage() {
  const actor = await requireActor()

  const [orders, counts] = await Promise.all([
    listOrdersForActor(actor),
    orderCountsForActor(actor),
  ])

  const recent = orders.slice(0, 5)
  const needsAction = orders.filter((o) => ACTION_REQUIRED_STATUSES.includes(o.status))
  const firstName = actor.fullName.split(' ')[0]

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        subtitle="Here's where your orders stand."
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

      {/* Action required */}
      {needsAction.length > 0 && (
        <section
          aria-labelledby="action-heading"
          className="p-6 rounded-xl border border-green/40 bg-green/10"
        >
          <h2
            id="action-heading"
            className="flex items-center gap-2 font-semibold text-ink mb-3"
          >
            <Upload className="w-5 h-5 text-green" aria-hidden="true" />
            {needsAction.length} order{needsAction.length === 1 ? '' : 's'} need
            {needsAction.length === 1 ? 's' : ''} your attention
          </h2>
          <ul className="space-y-2">
            {needsAction.map((order) => {
              // Say what is needed and link straight to the thing that fixes it,
              // rather than making the customer hunt through the order page.
              const needsMaterials =
                order.status === 'submission_required' ||
                order.status === 'revision_requested'

              const cta = needsMaterials
                ? {
                    href: `/dashboard/orders/${order.id}/submit`,
                    label:
                      order.status === 'revision_requested'
                        ? 'Send revisions'
                        : 'Send materials',
                    hint:
                      order.status === 'revision_requested'
                        ? 'Our editors asked for changes.'
                        : 'Send us your press release so we can begin.',
                  }
                : {
                    href: `/dashboard/orders/${order.id}`,
                    label: 'View order',
                    hint: 'Waiting for payment to be confirmed.',
                  }

              return (
                <li
                  key={order.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 px-4 py-3 rounded-lg bg-surface-raised border border-border"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/dashboard/orders/${order.id}`}
                      className="block font-medium text-ink truncate hover:text-green transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 rounded-sm"
                    >
                      {order.packageSnapshot?.name ?? 'Order'}
                    </Link>
                    <span className="block text-sm text-foreground-muted">{cta.hint}</span>
                    <span className="block text-xs text-foreground-muted font-mono mt-0.5">
                      {order.orderNumber}
                    </span>
                  </div>

                  {/* Full-width tap target on phones, inline button from sm up. */}
                  <Link
                    href={cta.href}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 shrink-0 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    {needsMaterials && <Upload className="w-4 h-4" aria-hidden="true" />}
                    {cta.label}
                    {!needsMaterials && (
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {/* Stats */}
      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total orders', value: counts.total },
          { label: 'Needs action', value: counts.actionRequired },
          { label: 'In progress', value: counts.inProgress },
          { label: 'Completed', value: counts.completed },
        ].map((stat) => (
          <div
            key={stat.label}
            className="flex flex-col p-5 rounded-xl border border-border bg-surface-raised"
          >
            <dt className="text-sm text-foreground-muted mb-1">{stat.label}</dt>
            <dd className="text-2xl font-semibold text-ink tabular-nums">{stat.value}</dd>
          </div>
        ))}
      </dl>

      {/* Recent orders */}
      <section aria-labelledby="recent-heading">
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <h2 id="recent-heading" className="text-base font-semibold text-ink">
            Recent orders
          </h2>
          {orders.length > 5 && (
            <Link
              href="/dashboard/orders"
              className="text-sm font-medium text-green hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              View all
            </Link>
          )}
        </div>

        {recent.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface-raised">
            <EmptyState
              icon={Package}
              title="No orders yet"
              description="Choose a package and your order will show up here with live progress."
              action={
                <Link
                  href="/packages"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors"
                >
                  Browse packages
                </Link>
              }
            />
          </div>
        ) : (
          <ul className="space-y-3">
            {recent.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/dashboard/orders/${order.id}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 p-4 sm:p-5 rounded-xl border border-border bg-surface-raised hover:border-green/20 hover:shadow-md transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-3 flex-wrap mb-1">
                      <span className="font-mono text-sm text-foreground-muted">
                        {order.orderNumber}
                      </span>
                      <OrderStatusBadge status={order.status} />
                      {order.unreadCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-coral">
                          <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                          {order.unreadCount}
                        </span>
                      )}
                    </div>
                    <p className="font-semibold text-ink truncate">
                      {order.packageSnapshot?.name ?? 'Package'}
                    </p>
                    <p className="text-sm text-foreground-muted mt-1">
                      {formatRelativeTime(order.createdAt)}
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
                    {order.packageSnapshot?.pricing && (
                      <span className="font-semibold text-ink tabular-nums">
                        {formatCurrency(
                          order.packageSnapshot.pricing.totalCents,
                          order.packageSnapshot.currency ?? 'NGN'
                        )}
                      </span>
                    )}
                    <ArrowRight className="w-4 h-4 text-foreground-muted" aria-hidden="true" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
