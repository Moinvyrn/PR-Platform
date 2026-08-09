import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowRight,
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react'
import { PageHeader } from '@/components/shell/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { OrderStatusBadge } from '@/components/dashboard/order-status-badge'
import { requirePermission } from '@/lib/auth/dal'
import {
  adminDashboardStats,
  listOrdersForStaff,
  orderQueueCounts,
} from '@/lib/dal/admin-orders'
import { formatCurrency, formatRelativeTime } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Admin Dashboard',
  description: 'Platform overview and key metrics.',
}

export default async function AdminDashboardPage() {
  const actor = await requirePermission('order.manage')

  const [stats, counts, attention] = await Promise.all([
    adminDashboardStats(),
    orderQueueCounts(actor),
    listOrdersForStaff(actor, { filter: 'needs_attention' }),
  ])

  const recent = attention.slice(0, 6)

  return (
    <div className="space-y-8">
      <PageHeader
        title="Admin Dashboard"
        subtitle="Platform overview and what needs attention."
        actions={
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink text-paper text-sm font-medium rounded-lg hover:bg-ink/90 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Order queue
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        }
      />

      {/* KPIs */}
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Revenue collected',
            value: formatCurrency(stats.grossCents),
            hint: `${stats.successfulCount} payment${stats.successfulCount === 1 ? '' : 's'}`,
            icon: DollarSign,
            iconBg: 'bg-green/10',
            iconColor: 'text-green',
          },
          {
            label: 'Total orders',
            value: String(stats.totalOrders),
            hint: `${stats.activeOrders} active`,
            icon: ShoppingBag,
            iconBg: 'bg-gold/10',
            iconColor: 'text-gold-dark',
          },
          {
            label: 'Customers',
            value: String(stats.customers),
            hint: 'registered accounts',
            icon: Users,
            iconBg: 'bg-surface-muted',
            iconColor: 'text-foreground-muted',
          },
          {
            label: 'Completion rate',
            value: `${stats.completionRate}%`,
            hint: `${stats.completedOrders} completed`,
            icon: TrendingUp,
            iconBg: 'bg-green/10',
            iconColor: 'text-green',
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="flex items-start gap-4 p-5 rounded-xl border border-border bg-surface-raised"
          >
            <div
              className={`flex items-center justify-center w-10 h-10 rounded-lg ${stat.iconBg} shrink-0`}
              aria-hidden="true"
            >
              <stat.icon className={`w-5 h-5 ${stat.iconColor}`} />
            </div>
            <div className="min-w-0">
              <dt className="text-sm text-foreground-muted">{stat.label}</dt>
              <dd className="text-2xl font-semibold text-ink tabular-nums mt-0.5">
                {stat.value}
              </dd>
              <p className="text-xs text-foreground-muted mt-0.5">{stat.hint}</p>
            </div>
          </div>
        ))}
      </dl>

      {/* Money waiting on manual verification */}
      {stats.pendingCount > 0 && (
        <div className="flex items-center justify-between gap-4 px-5 py-4 rounded-xl border border-gold/40 bg-gold/10 flex-wrap">
          <p className="text-sm text-ink">
            <strong className="font-semibold tabular-nums">
              {formatCurrency(stats.pendingCents)}
            </strong>{' '}
            across {stats.pendingCount} payment
            {stats.pendingCount === 1 ? '' : 's'} awaiting confirmation.
          </p>
          <Link
            href="/admin/orders?filter=awaiting_payment"
            className="text-sm font-medium text-gold-dark hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Review payments
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Needs attention */}
        <section className="lg:col-span-2 rounded-xl border border-border bg-surface-raised p-6">
          <div className="flex items-baseline justify-between gap-4 mb-4">
            <h2 className="text-base font-semibold text-ink">Needs attention</h2>
            {counts.needsAttention > recent.length && (
              <Link
                href="/admin/orders"
                className="text-sm font-medium text-gold-dark hover:underline"
              >
                View all {counts.needsAttention}
              </Link>
            )}
          </div>

          {recent.length === 0 ? (
            <EmptyState
              icon={ShoppingBag}
              title="Nothing waiting on you"
              description="Orders needing review or action will appear here."
            />
          ) : (
            <ul className="space-y-2">
              {recent.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg border border-border hover:border-gold/40 hover:bg-surface-muted/40 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    <span className="min-w-0">
                      <span className="block font-medium text-ink truncate">
                        {order.packageSnapshot?.name ?? 'Order'}
                      </span>
                      <span className="block text-xs text-foreground-muted font-mono">
                        {order.orderNumber} ·{' '}
                        {order.customerName ?? order.guestName ?? 'Guest'}
                      </span>
                    </span>
                    <span className="flex items-center gap-3 shrink-0">
                      {!order.assignedStaffId && (
                        <span className="text-xs font-medium text-gold-dark">
                          Unassigned
                        </span>
                      )}
                      <OrderStatusBadge status={order.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Queue breakdown */}
        <section className="rounded-xl border border-border bg-surface-raised p-6">
          <h2 className="text-base font-semibold text-ink mb-4">Queue</h2>
          <dl className="space-y-3">
            {[
              { label: 'Needs attention', value: counts.needsAttention, filter: 'needs_attention' },
              { label: 'Awaiting payment', value: counts.awaitingPayment, filter: 'awaiting_payment' },
              { label: 'In review', value: counts.inReview, filter: 'in_review' },
              { label: 'Distribution', value: counts.distribution, filter: 'distribution' },
              { label: 'Unassigned', value: counts.unassigned, filter: 'all' },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between gap-4">
                <dt>
                  <Link
                    href={`/admin/orders?filter=${item.filter}`}
                    className="text-sm text-foreground-muted hover:text-foreground transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 rounded-sm"
                  >
                    {item.label}
                  </Link>
                </dt>
                <dd className="text-sm font-semibold text-ink tabular-nums">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  )
}
