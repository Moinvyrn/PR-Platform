import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Mail,
  Paperclip,
  Phone,
  User,
} from 'lucide-react'
import { PageHeader } from '@/components/shell/page-header'
import { OrderStatusBadge } from '@/components/dashboard/order-status-badge'
import { WorkflowStepper } from '@/components/dashboard/workflow-stepper'
import { MessageThread } from '@/components/dashboard/message-thread'
import { StatusActions } from '@/components/admin/orders/status-actions'
import { AssignControl } from '@/components/admin/orders/assign-control'
import { OutletRow } from '@/components/admin/orders/outlet-row'
import { STATUS_LABELS } from '@/lib/dal/customer-orders'
import type { OrderStatus } from '@/lib/dal/orders'
import { transitionsFrom } from '@/lib/workflow/transitions'
import { actorHasPermission, type Role, type StaffPermission } from '@/lib/auth/policy'
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils'

type Props = {
  actor: { id: string; role: Role; grants: StaffPermission[] }
  backHref: string
  canAssign: boolean
  staff: { id: string; fullName: string; role: string }[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  order: any
  customerName: string | null
  customerEmail: string | null
  outlets: {
    id: string
    name: string
    region: string | null
    status: string
    publishedUrl: string | null
    notes: string | null
  }[]
  history: {
    id: string
    fromStatus: string | null
    toStatus: string
    note: string | null
    createdAt: Date
  }[]
  files: { id: string; fileName: string; fileUrl: string }[]
  report?: { pdfUrl: string } | null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  messages: any[]
}

/**
 * Staff-facing order view, shared by /admin/orders/[id] and /staff/orders/[id].
 *
 * Which controls appear is driven by the actor's permissions, so the editor
 * portal and the admin portal cannot drift apart.
 */
export function StaffOrderDetail({
  actor,
  backHref,
  canAssign,
  staff,
  order,
  customerName,
  customerEmail,
  outlets,
  history,
  files,
  report,
  messages,
}: Props) {
  const status = order.status as OrderStatus
  const snapshot = order.packageSnapshot as {
    name?: string
    currency?: string
    pricing?: { subtotalCents: number; discountCents: number; totalCents: number }
    contact?: { fullName?: string; email?: string; phone?: string }
  }

  // Only offer moves this actor is actually allowed to make.
  const transitions = transitionsFrom(status).filter((t) =>
    actorHasPermission(actor.role, actor.grants, t.permission)
  )

  const publishedCount = outlets.filter((o) => o.status === 'published').length
  const contact = snapshot.contact

  return (
    <div className="space-y-8">
      <PageHeader
        title={snapshot.name ?? 'Order'}
        subtitle={order.orderNumber}
        backHref={backHref}
        backLabel="Back to orders"
        actions={<OrderStatusBadge status={status} />}
      />

      <section className="p-6 rounded-xl border border-border bg-surface-raised">
        <WorkflowStepper status={status} />
      </section>

      {/* Extra materials the form could not accept — surfaced up top so it is
          never missed, since acting on it means emailing the customer. */}
      {order.extraRequirements && (
        <section
          aria-labelledby="extra-heading"
          className="flex items-start gap-4 p-5 rounded-xl border border-green/40 bg-green/10"
        >
          <Paperclip
            className="w-6 h-6 text-green shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <h2 id="extra-heading" className="font-semibold text-ink mb-1">
              Customer has extra materials to send
            </h2>
            <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
              {order.extraRequirements}
            </p>
            <p className="mt-3 text-sm text-foreground-muted">
              Reply on this order, or email{' '}
              <a
                href={`mailto:${customerEmail ?? order.guestEmail ?? ''}?subject=${encodeURIComponent(
                  `Your order ${order.orderNumber} — additional materials`
                )}`}
                className="text-green hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {customerEmail ?? order.guestEmail ?? 'the customer'}
              </a>{' '}
              to collect the files.
            </p>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6 order-2 lg:order-1">
          {/* Submitted materials — the thing staff actually need to read */}
          <section className="p-6 rounded-xl border border-border bg-surface-raised">
            <h2 className="text-base font-semibold text-ink mb-4">
              Submitted materials
            </h2>

            {!order.pressReleaseBody && files.length === 0 ? (
              <p className="text-sm text-foreground-muted">
                Nothing submitted yet. The customer still needs to send their release.
              </p>
            ) : (
              <>
                {files.length > 0 && (
                  <ul className="space-y-2 mb-4">
                    {files.map((file) => (
                      <li key={file.id}>
                        <a
                          href={file.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border text-sm text-foreground hover:bg-surface-muted transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                          <FileText className="w-4 h-4 text-foreground-muted" aria-hidden="true" />
                          <span className="truncate">{file.fileName}</span>
                          <ExternalLink className="w-3 h-3 text-foreground-muted ml-auto shrink-0" aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}

                {order.pressReleaseBody && (
                  <pre className="p-4 rounded-lg bg-surface-muted text-sm text-foreground whitespace-pre-wrap break-words font-sans leading-relaxed max-h-96 overflow-y-auto">
                    {order.pressReleaseBody}
                  </pre>
                )}
              </>
            )}

            {order.additionalInstructions && (
              <div className="mt-4 pt-4 border-t border-border">
                <h3 className="text-sm font-medium text-foreground mb-1">
                  Customer notes
                </h3>
                <p className="text-sm text-foreground-muted leading-relaxed whitespace-pre-wrap">
                  {order.additionalInstructions}
                </p>
              </div>
            )}
          </section>

          {/* Outlet fulfilment */}
          <section className="p-6 rounded-xl border border-border bg-surface-raised">
            <div className="flex items-baseline justify-between gap-4 mb-2">
              <h2 className="text-base font-semibold text-ink">Outlet fulfilment</h2>
              <div className="flex items-center gap-3">
                <span className="text-sm text-foreground-muted tabular-nums">
                  {publishedCount} of {outlets.length} published
                </span>
                {report && (
                  <a
                    href={report.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-green hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Download report
                  </a>
                )}
              </div>
            </div>

            {outlets.length === 0 ? (
              <p className="text-sm text-foreground-muted">
                This package has no direct media placements.
              </p>
            ) : (
              <ul>
                {outlets.map((outlet) => (
                  <OutletRow key={outlet.id} orderId={order.id} outlet={outlet} />
                ))}
              </ul>
            )}
          </section>

          {/* Messages */}
          <section className="p-6 rounded-xl border border-border bg-surface-raised">
            <h2 className="text-base font-semibold text-ink mb-4">Messages</h2>
            <MessageThread
              orderId={order.id}
              messages={messages}
              currentActorId={actor.id}
              isStaff
            />
          </section>
        </div>

        {/* Sidebar */}
        {/* Actions first on mobile — burying them under the release text meant
            scrolling past a wall of copy to approve anything. */}
        <aside className="space-y-6 order-1 lg:order-2">
          <section className="p-6 rounded-xl border border-border bg-surface-raised">
            <h2 className="text-base font-semibold text-ink mb-4">Actions</h2>
            <StatusActions orderId={order.id} transitions={transitions} />
          </section>

          {canAssign && (
            <section className="p-6 rounded-xl border border-border bg-surface-raised">
              <AssignControl
                orderId={order.id}
                staff={staff}
                assignedStaffId={order.assignedStaffId}
              />
            </section>
          )}

          <section className="p-6 rounded-xl border border-border bg-surface-raised">
            <h2 className="text-base font-semibold text-ink mb-4">Customer</h2>
            <dl className="space-y-3 text-sm">
              <div className="flex items-start gap-2">
                <User className="w-4 h-4 text-foreground-muted mt-0.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="sr-only">Name</dt>
                  <dd className="text-foreground truncate">
                    {customerName ?? order.guestName ?? contact?.fullName ?? 'Guest'}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Mail className="w-4 h-4 text-foreground-muted mt-0.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="sr-only">Email</dt>
                  <dd className="text-foreground truncate">
                    {customerEmail ?? order.guestEmail ?? contact?.email ?? '—'}
                  </dd>
                </div>
              </div>
              {(order.guestPhone || contact?.phone) && (
                <div className="flex items-start gap-2">
                  <Phone className="w-4 h-4 text-foreground-muted mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <dt className="sr-only">Phone</dt>
                    <dd className="text-foreground">
                      {order.guestPhone ?? contact?.phone}
                    </dd>
                  </div>
                </div>
              )}
              {!order.customerId && (
                <p className="text-xs text-green font-medium">Guest checkout</p>
              )}
            </dl>
          </section>

          <section className="p-6 rounded-xl border border-border bg-surface-raised">
            <h2 className="text-base font-semibold text-ink mb-4">Order</h2>
            <dl className="space-y-3 text-sm">
              <Row label="Placed" value={formatDate(order.createdAt)} />
              {order.submittedAt && (
                <Row label="Submitted" value={formatDate(order.submittedAt)} />
              )}
              {order.submissionType && (
                <Row
                  label="Type"
                  value={order.submissionType.replace(/_/g, ' ')}
                />
              )}
              {order.publicationTitle && (
                <Row label="Story" value={order.publicationTitle} />
              )}
              {order.businessName && <Row label="Business" value={order.businessName} />}
              {order.preferredPublicationDate && (
                <Row
                  label="Preferred date"
                  value={formatDate(order.preferredPublicationDate)}
                />
              )}
              {snapshot.pricing && (
                <div className="flex justify-between gap-4 pt-3 border-t border-border">
                  <dt className="font-semibold text-ink">Value</dt>
                  <dd className="font-bold text-ink tabular-nums">
                    {formatCurrency(
                      snapshot.pricing.totalCents,
                      snapshot.currency ?? 'NGN'
                    )}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          <section className="p-6 rounded-xl border border-border bg-surface-raised">
            <h2 className="text-base font-semibold text-ink mb-4">Timeline</h2>
            <ol className="space-y-4">
              {history.map((entry, index) => (
                <li key={entry.id} className="flex gap-3">
                  <span className="flex flex-col items-center shrink-0" aria-hidden="true">
                    <CheckCircle2
                      className={`w-4 h-4 ${index === 0 ? 'text-green' : 'text-foreground-muted'}`}
                    />
                    {index < history.length - 1 && (
                      <span className="w-px flex-1 bg-border mt-1" />
                    )}
                  </span>
                  <div className="min-w-0 pb-1">
                    <p className="text-sm font-medium text-foreground">
                      {STATUS_LABELS[entry.toStatus as OrderStatus] ?? entry.toStatus}
                    </p>
                    {entry.note && (
                      <p className="text-sm text-foreground-muted mt-0.5">{entry.note}</p>
                    )}
                    <p className="text-xs text-foreground-muted mt-0.5">
                      {formatDateTime(entry.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-foreground-muted shrink-0">{label}</dt>
      <dd className="text-foreground text-right capitalize">{value}</dd>
    </div>
  )
}
