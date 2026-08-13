import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Send,
  Upload,
} from 'lucide-react'
import { PageHeader } from '@/components/shell/page-header'
import { OrderStatusBadge } from '@/components/dashboard/order-status-badge'
import { WorkflowStepper } from '@/components/dashboard/workflow-stepper'
import { MessageThread } from '@/components/dashboard/message-thread'
import { requireActor } from '@/lib/auth/dal'
import {
  ACTION_REQUIRED_STATUSES,
  STATUS_LABELS,
  getOrderDetailForActor,
  markMessagesRead,
} from '@/lib/dal/customer-orders'
import { getPublicationReport, type OrderStatus } from '@/lib/dal/orders'
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils'

type Params = Promise<{ id: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params
  return { title: `Order ${id.slice(0, 8)}` }
}

const OUTLET_TONE: Record<string, string> = {
  pending: 'bg-surface-muted text-foreground-muted border-border',
  submitted: 'bg-green/10 text-green border-green/30',
  accepted: 'bg-green/10 text-green border-green/30',
  published: 'bg-green-light text-green border-green/30',
  rejected: 'bg-coral-light text-coral border-coral/30',
  replaced: 'bg-surface-muted text-foreground-muted border-border',
}

export default async function OrderDetailPage({ params }: { params: Params }) {
  const actor = await requireActor()
  const { id } = await params

  // Scoped: returns null both when missing and when not the actor's to see.
  const detail = await getOrderDetailForActor(id, actor)
  if (!detail) notFound()

  const { order, outlets, history, files, messages } = detail
  const isStaff = actor.role === 'super_admin' || actor.role === 'editor'

  // Opening the thread clears the unread badge.
  await markMessagesRead(id, actor.id)

  const snapshot = order.packageSnapshot as {
    name?: string
    currency?: string
    pricing?: { subtotalCents: number; discountCents: number; totalCents: number }
    deliveryDaysMin?: number | null
    deliveryDaysMax?: number | null
  }

  const status = order.status as OrderStatus
  const needsSubmission =
    status === 'submission_required' || status === 'revision_requested'
  const publishedCount = outlets.filter((o) => o.status === 'published').length
  const report = status === 'completed' ? await getPublicationReport(id) : null

  return (
    <div className="space-y-8">
      <PageHeader
        title={snapshot.name ?? 'Order'}
        subtitle={`Order ${order.orderNumber}`}
        backHref="/dashboard/orders"
        backLabel="Back to orders"
        actions={<OrderStatusBadge status={status} />}
      />

      {/* Action banner */}
      {needsSubmission && (
        <div className="flex items-start gap-4 p-5 rounded-xl border border-green/40 bg-green/10">
          <Upload className="w-6 h-6 text-green shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold text-ink mb-1">
              {status === 'revision_requested'
                ? 'Revisions requested'
                : 'We need your materials'}
            </h2>
            <p className="text-sm text-foreground leading-relaxed mb-3">
              {status === 'revision_requested'
                ? 'Our editors have asked for changes. Check the messages below, then resubmit.'
                : 'Send us your press release so our editors can begin work on your order.'}
            </p>
            <Link
              href={`/dashboard/orders/${order.id}/submit`}
              className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              {status === 'revision_requested' ? 'Resubmit materials' : 'Submit materials'}
            </Link>
          </div>
        </div>
      )}

      {status === 'pending_payment' && (
        <div className="flex items-start gap-4 p-5 rounded-xl border border-coral/30 bg-coral-light">
          <Clock className="w-6 h-6 text-coral shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="font-semibold text-ink mb-1">Awaiting payment</h2>
            <p className="text-sm text-foreground leading-relaxed">
              This order starts once payment is confirmed. If you paid by bank transfer
              we&rsquo;ll verify it shortly.
            </p>
          </div>
        </div>
      )}

      {/* Progress */}
      <section
        aria-labelledby="progress-heading"
        className="p-6 rounded-xl border border-border bg-surface-raised"
      >
        <h2 id="progress-heading" className="text-base font-semibold text-ink mb-5">
          Progress
        </h2>
        <WorkflowStepper status={status} />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-6 order-2 lg:order-1">
          {/* Outlets */}
          <section
            aria-labelledby="outlets-heading"
            className="p-6 rounded-xl border border-border bg-surface-raised"
          >
            <div className="flex items-baseline justify-between gap-4 mb-4">
              <h2 id="outlets-heading" className="text-base font-semibold text-ink">
                Outlets
              </h2>
              <div className="flex items-center gap-3">
                {outlets.length > 0 && (
                  <span className="text-sm text-foreground-muted tabular-nums">
                    {publishedCount} of {outlets.length} published
                  </span>
                )}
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
              <ul className="divide-y divide-border">
                {outlets.map((outlet) => (
                  <li
                    key={outlet.id}
                    className="flex items-center justify-between gap-4 py-2.5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Globe
                        className="w-4 h-4 text-foreground-muted shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-sm text-foreground truncate">
                        {outlet.name}
                      </span>
                      {outlet.region && (
                        <span className="text-xs text-foreground-muted shrink-0">
                          {outlet.region}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {outlet.publishedUrl && (
                        <a
                          href={outlet.publishedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-green hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                          View
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full border text-xs font-medium capitalize ${
                          OUTLET_TONE[outlet.status] ?? OUTLET_TONE.pending
                        }`}
                      >
                        {outlet.status}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Submitted materials */}
          {(order.pressReleaseBody || files.length > 0) && (
            <section
              aria-labelledby="materials-heading"
              className="p-6 rounded-xl border border-border bg-surface-raised"
            >
              <h2 id="materials-heading" className="text-base font-semibold text-ink mb-4">
                Your materials
              </h2>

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
                        <ExternalLink
                          className="w-3 h-3 text-foreground-muted ml-auto shrink-0"
                          aria-hidden="true"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              )}

              {order.pressReleaseBody && (
                <details className="group">
                  <summary className="cursor-pointer text-sm font-medium text-foreground-muted hover:text-foreground">
                    Press release text
                  </summary>
                  <pre className="mt-3 p-4 rounded-lg bg-surface-muted text-sm text-foreground whitespace-pre-wrap break-words font-sans leading-relaxed max-h-80 overflow-y-auto">
                    {order.pressReleaseBody}
                  </pre>
                </details>
              )}
            </section>
          )}

          {/* Messages */}
          <section
            aria-labelledby="messages-heading"
            className="p-6 rounded-xl border border-border bg-surface-raised"
          >
            <h2 id="messages-heading" className="text-base font-semibold text-ink mb-4">
              Messages
            </h2>
            <MessageThread
              orderId={order.id}
              messages={messages}
              currentActorId={actor.id}
              isStaff={isStaff}
            />
          </section>
        </div>

        {/* Right column */}
        <aside className="space-y-6 order-1 lg:order-2">
          <section
            aria-labelledby="details-heading"
            className="p-6 rounded-xl border border-border bg-surface-raised"
          >
            <h2 id="details-heading" className="text-base font-semibold text-ink mb-4">
              Details
            </h2>
            <dl className="space-y-3 text-sm">
              <Row label="Order" value={order.orderNumber} mono />
              <Row label="Placed" value={formatDate(order.createdAt)} />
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
              {snapshot.deliveryDaysMin != null && snapshot.deliveryDaysMax != null && (
                <Row
                  label="Delivery"
                  value={`${snapshot.deliveryDaysMin}–${snapshot.deliveryDaysMax} business days`}
                />
              )}
              {snapshot.pricing && (
                <div className="flex justify-between gap-4 pt-3 border-t border-border">
                  <dt className="font-semibold text-ink">Total</dt>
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

          {/* Timeline */}
          <section
            aria-labelledby="timeline-heading"
            className="p-6 rounded-xl border border-border bg-surface-raised"
          >
            <h2 id="timeline-heading" className="text-base font-semibold text-ink mb-4">
              Timeline
            </h2>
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

function Row({
  label,
  value,
  mono,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-foreground-muted shrink-0">{label}</dt>
      <dd className={`text-foreground text-right ${mono ? 'font-mono' : ''}`}>{value}</dd>
    </div>
  )
}
