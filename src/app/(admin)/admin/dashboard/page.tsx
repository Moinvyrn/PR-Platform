import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowRight,
  ArrowUpRight,
  Clock3,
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
    <div className="space-y-7">
      <PageHeader
        title="Admin Dashboard"
        subtitle="Platform overview and what needs your attention today."
        actions={
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-accent text-ink text-sm font-semibold rounded-lg shadow-sm hover:bg-accent/90 hover:shadow transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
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
            accent: true,
          },
          {
            label: 'Total orders',
            value: String(stats.totalOrders),
            hint: `${stats.activeOrders} active`,
            icon: ShoppingBag,
            accent: false,
          },
          {
            label: 'Customers',
            value: String(stats.customers),
            hint: 'registered accounts',
            icon: Users,
            accent: false,
          },
          {
            label: 'Completion rate',
            value: `${stats.completionRate}%`,
            hint: `${stats.completedOrders} completed`,
            icon: TrendingUp,
            accent: true,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="flex flex-col justify-between gap-4 p-5 rounded-xl border border-border bg-surface-raised shadow-xs hover:shadow-sm transition-shadow"
          >
            <div className="flex items-center justify-between gap-3">
              <dt className="text-sm font-medium text-foreground-muted">{stat.label}</dt>
              <div
                className={`flex items-center justify-center w-8 h-8 rounded-lg shrink-0 ${
                  stat.accent ? 'bg-green/10 text-green' : 'bg-surface-muted text-foreground-muted'
                }`}
                aria-hidden="true"
              >
                <stat.icon className="w-4 h-4" />
              </div>
            </div>
            <div>
              <dd className="text-[28px] leading-none font-semibold text-ink tabular-nums tracking-tight">
                {stat.value}
              </dd>
              <p className="text-xs text-foreground-muted mt-2">{stat.hint}</p>
            </div>
          </div>
        ))}
      </dl>

      {/* Money waiting on manual verification */}
      {stats.pendingCount > 0 && (
        <div className="flex items-center gap-4 px-5 py-4 rounded-xl border border-border bg-surface-raised shadow-xs flex-wrap">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-green/10 text-green shrink-0" aria-hidden="true">
            <Clock3 className="w-[18px] h-[18px]" />
          </div>
          <p className="text-sm text-ink flex-1 min-w-0">
            <strong className="font-semibold tabular-nums">
              {formatCurrency(stats.pendingCents)}
            </strong>{' '}
            <span className="text-foreground-muted">
              across {stats.pendingCount} payment
              {stats.pendingCount === 1 ? '' : 's'} awaiting confirmation.
            </span>
          </p>
          <Link
            href="/admin/orders?filter=awaiting_payment"
            className="inline-flex items-center gap-1 text-sm font-semibold text-green hover:text-green/80 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 rounded-sm shrink-0"
          >
            Review payments
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Needs attention */}
        <section className="lg:col-span-2 flex flex-col rounded-xl border border-border bg-surface-raised shadow-xs p-5 lg:min-h-[280px]">
          <div className="flex items-baseline justify-between gap-4 mb-4 shrink-0">
            <h2 className="text-[15px] font-semibold text-ink">Needs attention</h2>
            {counts.needsAttention > recent.length && (
              <Link
                href="/admin/orders"
                className="text-sm font-medium text-green hover:text-green/80 transition-colors"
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
              className="flex-1 py-10"
            />
          ) : (
            <ul className="-mx-2">
              {recent.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="flex items-center justify-between gap-4 px-2 py-2.5 rounded-lg hover:bg-surface-muted/60 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-ink truncate">
                        {order.packageSnapshot?.name ?? 'Order'}
                      </span>
                      <span className="block text-xs text-foreground-muted font-mono mt-0.5">
                        {order.orderNumber} ·{' '}
                        {order.customerName ?? order.guestName ?? 'Guest'} ·{' '}
                        {formatRelativeTime(order.createdAt)}
                      </span>
                    </span>
                    <span className="flex items-center gap-3 shrink-0">
                      {!order.assignedStaffId && (
                        <span className="text-xs font-medium text-orange-600">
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
        <section className="rounded-xl border border-border bg-surface-raised shadow-xs p-5">
          <h2 className="text-[15px] font-semibold text-ink mb-3">Queue</h2>
          <dl className="space-y-0.5">
            {[
              { label: 'Needs attention', value: counts.needsAttention, filter: 'needs_attention' },
              { label: 'Awaiting payment', value: counts.awaitingPayment, filter: 'awaiting_payment' },
              { label: 'In review', value: counts.inReview, filter: 'in_review' },
              { label: 'Distribution', value: counts.distribution, filter: 'distribution' },
              { label: 'Unassigned', value: counts.unassigned, filter: 'all' },
            ].map((item) => (
              <Link
                key={item.label}
                href={`/admin/orders?filter=${item.filter}`}
                className="flex items-center justify-between gap-4 -mx-2 px-2 py-2 rounded-lg hover:bg-surface-muted/60 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <dt className="text-sm text-foreground-muted">{item.label}</dt>
                <dd className="text-sm font-semibold text-ink tabular-nums">
                  {item.value}
                </dd>
              </Link>
            ))}
          </dl>
        </section>
      </div>
    </div>
  )
}
