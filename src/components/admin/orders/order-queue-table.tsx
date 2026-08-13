import Link from 'next/link'
import { ChevronRight, Paperclip, UserCircle2 } from 'lucide-react'
import { OrderStatusBadge } from '@/components/dashboard/order-status-badge'
import type { AdminOrderRow } from '@/lib/dal/admin-orders'
import { formatCurrency, formatRelativeTime } from '@/lib/utils'

/**
 * Order queue.
 *
 * A seven-column table is unreadable on a phone, so the same data renders two
 * ways: stacked cards below `md`, the full table from `md` up. Only one is in
 * the accessibility tree at a time via `hidden`, so screen readers never hear
 * the orders twice.
 */
export function OrderQueueTable({
  rows,
  basePath,
}: {
  rows: AdminOrderRow[]
  basePath: string
}) {
  return (
    <>
      {/* Mobile — stacked cards */}
      <ul className="md:hidden space-y-3">
        {rows.map((order) => {
          const customer =
            order.customerName ?? order.guestName ?? order.guestEmail ?? 'Guest'

          return (
            <li key={order.id}>
              <Link
                href={`${basePath}/${order.id}`}
                className="block p-4 rounded-xl border border-border bg-surface-raised hover:border-green/30 hover:shadow-sm transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <span className="font-mono text-xs text-foreground-muted">
                    {order.orderNumber}
                  </span>
                  <OrderStatusBadge status={order.status} />
                </div>

                <p className="flex items-center gap-1.5 font-medium text-ink">
                  {order.hasExtraRequirements && (
                    <Paperclip
                      className="w-3.5 h-3.5 text-green shrink-0"
                      aria-label="Customer has extra materials to send"
                    />
                  )}
                  <span className="truncate">
                    {order.packageSnapshot?.name ?? '—'}
                  </span>
                </p>

                {order.publicationTitle && (
                  <p className="text-sm text-foreground-muted truncate mt-0.5">
                    {order.publicationTitle}
                  </p>
                )}

                <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-3 text-sm">
                  <div className="col-span-2 flex justify-between gap-3">
                    <dt className="text-foreground-muted shrink-0">Customer</dt>
                    <dd className="text-foreground truncate">{customer}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-foreground-muted">Outlets</dt>
                    <dd className="text-foreground tabular-nums">
                      {order.outletCount > 0
                        ? `${order.publishedCount}/${order.outletCount}`
                        : '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-foreground-muted">Value</dt>
                    <dd className="font-medium text-ink tabular-nums">
                      {order.packageSnapshot?.pricing
                        ? formatCurrency(
                            order.packageSnapshot.pricing.totalCents,
                            order.packageSnapshot.currency ?? 'NGN'
                          )
                        : '—'}
                    </dd>
                  </div>
                </dl>

                <div className="flex items-center justify-between gap-3 mt-3 pt-3 border-t border-border">
                  {order.assignedStaffName ? (
                    <span className="inline-flex items-center gap-1.5 text-xs text-foreground-muted min-w-0">
                      <UserCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{order.assignedStaffName}</span>
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-orange-600">
                      Unassigned
                    </span>
                  )}
                  <span className="flex items-center gap-1 text-xs text-foreground-muted shrink-0">
                    {formatRelativeTime(order.createdAt)}
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>

      {/* Desktop — full table */}
      <div className="hidden md:block rounded-xl border border-border bg-surface-raised shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">
              Orders, showing customer, package, status, assignee, and progress.
            </caption>
            <thead>
              <tr className="border-b border-border bg-surface-muted/40 text-left">
                <th scope="col" className="px-4 py-3 font-medium text-xs uppercase tracking-wide text-foreground-muted">Order</th>
                <th scope="col" className="px-4 py-3 font-medium text-xs uppercase tracking-wide text-foreground-muted">Customer</th>
                <th scope="col" className="px-4 py-3 font-medium text-xs uppercase tracking-wide text-foreground-muted">Package</th>
                <th scope="col" className="px-4 py-3 font-medium text-xs uppercase tracking-wide text-foreground-muted">Status</th>
                <th scope="col" className="px-4 py-3 font-medium text-xs uppercase tracking-wide text-foreground-muted hidden lg:table-cell">Assigned</th>
                <th scope="col" className="px-4 py-3 font-medium text-xs uppercase tracking-wide text-foreground-muted text-right hidden lg:table-cell">Outlets</th>
                <th scope="col" className="px-4 py-3 font-medium text-xs uppercase tracking-wide text-foreground-muted text-right">Value</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((order) => {
                const customer =
                  order.customerName ?? order.guestName ?? order.guestEmail ?? 'Guest'
                const email = order.customerEmail ?? order.guestEmail

                return (
                  <tr
                    key={order.id}
                    className="border-b border-border last:border-0 hover:bg-surface-muted/30 transition-colors"
                  >
                    <td className="px-4 py-3 align-top">
                      <Link
                        href={`${basePath}/${order.id}`}
                        className="font-mono text-xs font-medium text-ink hover:text-green transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 rounded-sm"
                      >
                        {order.orderNumber}
                      </Link>
                      <p className="text-xs text-foreground-muted mt-0.5">
                        {formatRelativeTime(order.createdAt)}
                      </p>
                    </td>

                    <td className="px-4 py-3 align-top">
                      <p className="text-foreground truncate max-w-40">{customer}</p>
                      {email && (
                        <p className="text-xs text-foreground-muted truncate max-w-40">
                          {email}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3 align-top">
                      <p className="flex items-center gap-1.5 text-foreground max-w-44">
                        {order.hasExtraRequirements && (
                          <Paperclip
                            className="w-3.5 h-3.5 text-green shrink-0"
                            aria-label="Customer has extra materials to send"
                          />
                        )}
                        <span className="truncate">
                          {order.packageSnapshot?.name ?? '—'}
                        </span>
                      </p>
                      {order.publicationTitle && (
                        <p className="text-xs text-foreground-muted truncate max-w-44">
                          {order.publicationTitle}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3 align-top">
                      <OrderStatusBadge status={order.status} />
                    </td>

                    <td className="px-4 py-3 align-top hidden lg:table-cell">
                      {order.assignedStaffName ? (
                        <span className="inline-flex items-center gap-1.5 text-foreground-muted">
                          <UserCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span className="truncate max-w-32">{order.assignedStaffName}</span>
                        </span>
                      ) : (
                        <span className="text-xs text-orange-600 font-medium">Unassigned</span>
                      )}
                    </td>

                    <td className="px-4 py-3 align-top text-right tabular-nums text-foreground-muted hidden lg:table-cell">
                      {order.outletCount > 0
                        ? `${order.publishedCount}/${order.outletCount}`
                        : '—'}
                    </td>

                    <td className="px-4 py-3 align-top text-right tabular-nums font-medium text-ink whitespace-nowrap">
                      {order.packageSnapshot?.pricing
                        ? formatCurrency(
                            order.packageSnapshot.pricing.totalCents,
                            order.packageSnapshot.currency ?? 'NGN'
                          )
                        : '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
