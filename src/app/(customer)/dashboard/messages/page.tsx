import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, MessageSquare } from 'lucide-react'
import { PageHeader } from '@/components/shell/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { OrderStatusBadge } from '@/components/dashboard/order-status-badge'
import { requireActor } from '@/lib/auth/dal'
import { listMessageThreadsForActor } from '@/lib/dal/customer-orders'
import type { OrderStatus } from '@/lib/dal/orders'
import { formatRelativeTime, truncate } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Messages',
  description: 'Conversations with our editorial team.',
}

export default async function MessagesPage() {
  const actor = await requireActor()
  const threads = await listMessageThreadsForActor(actor)

  return (
    <div className="space-y-8">
      <PageHeader
        title="Messages"
        subtitle="Every conversation, grouped by order."
      />

      {threads.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface-raised">
          <EmptyState
            icon={MessageSquare}
            title="No messages yet"
            description="Messages about your orders appear here. Open an order to start a conversation with our team."
            action={
              <Link
                href="/dashboard/orders"
                className="inline-flex items-center px-4 py-2 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors"
              >
                View orders
              </Link>
            }
          />
        </div>
      ) : (
        <ul className="space-y-3">
          {threads.map((thread) => {
            const snapshot = thread.packageSnapshot as { name?: string }
            return (
              <li key={thread.orderId}>
                <Link
                  href={`/dashboard/orders/${thread.orderId}`}
                  className={`block p-4 sm:p-5 rounded-xl border bg-surface-raised transition-all hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    thread.unreadCount > 0
                      ? 'border-green/40'
                      : 'border-border hover:border-green/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-3 flex-wrap mb-1">
                        <span className="font-mono text-sm text-foreground-muted">
                          {thread.orderNumber}
                        </span>
                        <OrderStatusBadge status={thread.status as OrderStatus} />
                        {thread.unreadCount > 0 && (
                          <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-coral text-white text-xs font-semibold tabular-nums">
                            {thread.unreadCount}
                          </span>
                        )}
                      </div>

                      <p className="font-semibold text-ink truncate">
                        {snapshot.name ?? 'Order'}
                      </p>
                      <p className="text-sm text-foreground-muted mt-1 line-clamp-2">
                        {truncate(thread.lastMessage ?? '', 140)}
                      </p>
                      <p className="text-xs text-foreground-muted mt-2">
                        {thread.messageCount} message
                        {thread.messageCount === 1 ? '' : 's'} ·{' '}
                        {thread.lastAt ? formatRelativeTime(thread.lastAt) : ''}
                      </p>
                    </div>

                    <ArrowRight
                      className="w-4 h-4 text-foreground-muted shrink-0 mt-1"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
