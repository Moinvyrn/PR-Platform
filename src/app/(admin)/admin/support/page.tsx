import type { Metadata } from 'next'
import Link from 'next/link'
import { Inbox, Mail, UserCircle2 } from 'lucide-react'
import { PageHeader } from '@/components/shell/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { StatusBadge } from '@/components/ui/status-badge'
import { TicketActions } from '@/components/admin/support/ticket-actions'
import { requirePermission } from '@/lib/auth/dal'
import { getSupportTicketCounts, getSupportTickets, type TicketStatusFilter } from '@/lib/dal/support'
import { formatRelativeTime } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Support',
  description: 'Messages submitted through the contact form.',
}

const STATUSES: TicketStatusFilter[] = ['all', 'open', 'in_progress', 'resolved', 'closed']
const STATUS_LABELS: Record<TicketStatusFilter, string> = {
  all: 'All',
  open: 'Open',
  in_progress: 'In progress',
  resolved: 'Resolved',
  closed: 'Closed',
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function pick<T extends string>(value: string | string[] | undefined, allowed: readonly T[], fallback: T): T {
  const raw = Array.isArray(value) ? value[0] : value
  return allowed.includes(raw as T) ? (raw as T) : fallback
}

export default async function AdminSupportPage({ searchParams }: { searchParams: SearchParams }) {
  const actor = await requirePermission('support.manage')

  const params = await searchParams
  const search = (Array.isArray(params.q) ? params.q[0] : params.q) ?? ''
  const status = pick(params.status, STATUSES, 'open')

  const [tickets, counts] = await Promise.all([
    getSupportTickets({ search, status }),
    getSupportTicketCounts(),
  ])

  const countFor: Record<TicketStatusFilter, number> = {
    all: counts.total,
    open: counts.open,
    in_progress: counts.inProgress,
    resolved: counts.resolved,
    closed: counts.closed,
  }

  const buildHref = (key: TicketStatusFilter) => {
    const p = new URLSearchParams()
    if (key !== 'open') p.set('status', key)
    if (search) p.set('q', search)
    const q = p.toString()
    return q ? `/admin/support?${q}` : '/admin/support'
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Support"
        subtitle="Messages submitted through the contact form."
      />

      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Open', value: counts.open },
          { label: 'In progress', value: counts.inProgress },
          { label: 'Resolved', value: counts.resolved },
          { label: 'Total', value: counts.total },
        ].map((stat) => (
          <div key={stat.label} className="flex flex-col p-4 rounded-xl border border-border bg-surface-raised shadow-xs">
            <dt className="text-sm text-foreground-muted">{stat.label}</dt>
            <dd className="text-[26px] leading-tight font-semibold text-ink tabular-nums mt-1">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <nav aria-label="Filter messages">
        <ul className="flex items-center gap-2 overflow-x-auto pb-1">
          {STATUSES.map((s) => {
            const active = s === status
            return (
              <li key={s} className="shrink-0">
                <Link
                  href={buildHref(s)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    active ? 'bg-ink text-paper' : 'bg-surface-muted text-foreground-muted hover:text-foreground'
                  }`}
                >
                  {STATUS_LABELS[s]}
                  <span className="tabular-nums opacity-70">{countFor[s]}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {tickets.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface-raised">
          <EmptyState
            icon={Inbox}
            title={status === 'open' ? 'Nothing waiting on you' : 'No messages here'}
            description="Messages submitted through the public contact form will show up here."
          />
        </div>
      ) : (
        <ul className="space-y-3">
          {tickets.map((ticket) => (
            <li key={ticket.id} className="rounded-xl border border-border bg-surface-raised shadow-xs overflow-hidden">
              <div className="p-5">
                <div className="flex items-start justify-between gap-4 flex-wrap mb-3">
                  <div className="min-w-0">
                    <p className="font-medium text-ink">{ticket.subject}</p>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-foreground-muted mt-1">
                      <span className="inline-flex items-center gap-1">
                        <UserCircle2 className="w-3.5 h-3.5" />
                        {ticket.customerName ?? ticket.guestName ?? 'Unknown'}
                        {ticket.customerId && (
                          <span className="text-green font-medium">(customer)</span>
                        )}
                      </span>
                      {ticket.guestEmail && (
                        <a
                          href={`mailto:${ticket.guestEmail}`}
                          className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          {ticket.guestEmail}
                        </a>
                      )}
                      <span>{formatRelativeTime(ticket.createdAt)}</span>
                      {ticket.assignedToName && (
                        <span>Assigned to {ticket.assignedToName}</span>
                      )}
                    </p>
                  </div>
                  <StatusBadge status={ticket.status} category="ticket" />
                </div>

                <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{ticket.message}</p>
              </div>

              <div className="px-5 py-3 border-t border-border bg-surface-muted/40">
                <TicketActions ticket={ticket} currentActorId={actor.id} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
