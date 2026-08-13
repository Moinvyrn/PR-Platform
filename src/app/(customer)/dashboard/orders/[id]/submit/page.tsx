import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { PageHeader } from '@/components/shell/page-header'
import { SubmissionForm } from '@/components/dashboard/submission-form'
import { requireActor } from '@/lib/auth/dal'
import { getOrderDetailForActor } from '@/lib/dal/customer-orders'

type Params = Promise<{ id: string }>

export const metadata: Metadata = {
  title: 'Submit materials',
  description: 'Send us your press release so we can begin work.',
}

const SUBMITTABLE = ['submission_required', 'revision_requested']

export default async function SubmitMaterialsPage({ params }: { params: Params }) {
  const actor = await requireActor()
  const { id } = await params

  const detail = await getOrderDetailForActor(id, actor)
  if (!detail) notFound()

  const { order } = detail

  // Nothing to submit from any other state — send them back to the order.
  if (!SUBMITTABLE.includes(order.status)) {
    redirect(`/dashboard/orders/${id}`)
  }

  const snapshot = order.packageSnapshot as { name?: string }
  const isRevision = order.status === 'revision_requested'

  return (
    <div className="space-y-8 max-w-3xl">
      <PageHeader
        title={isRevision ? 'Resubmit your materials' : 'Submit your materials'}
        subtitle={`${snapshot.name ?? 'Order'} · ${order.orderNumber}`}
        backHref={`/dashboard/orders/${id}`}
        backLabel="Back to order"
      />

      {isRevision && (
        <div className="px-4 py-3 rounded-lg border border-green/30 bg-green/10 text-sm text-ink leading-relaxed">
          Our editors asked for changes. Check the messages on your order for what they
          need, then send the updated version here.
        </div>
      )}

      <SubmissionForm
        orderId={order.id}
        submissionType={order.submissionType}
        publicationTitle={order.publicationTitle}
        additionalInstructions={order.additionalInstructions}
        extraRequirements={order.extraRequirements}
        isRevision={isRevision}
      />
    </div>
  )
}
