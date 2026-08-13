import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { StaffOrderDetail } from '@/components/admin/orders/staff-order-detail'
import { requireActor } from '@/lib/auth/dal'
import { getOrderForStaff } from '@/lib/dal/admin-orders'
import { getOrderDetailForActor, getOrderMessages } from '@/lib/dal/customer-orders'
import { getPublicationReport } from '@/lib/dal/orders'

type Params = Promise<{ id: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params
  return { title: `Order ${id.slice(0, 8)}` }
}

export default async function StaffOrderDetailPage({ params }: { params: Params }) {
  const actor = await requireActor()
  const { id } = await params

  // getOrderForStaff scopes editors to their own assignments, so an editor
  // hitting another editor's order id gets a 404 rather than a peek.
  const record = await getOrderForStaff(id, actor)
  if (!record) notFound()

  const [detail, messages, report] = await Promise.all([
    getOrderDetailForActor(id, actor),
    getOrderMessages(id, actor),
    record.order.status === 'completed' ? getPublicationReport(id) : null,
  ])
  if (!detail) notFound()

  return (
    <StaffOrderDetail
      actor={{ id: actor.id, role: actor.role, grants: actor.grants }}
      backHref="/staff/orders"
      // Reassigning work is an admin action.
      canAssign={false}
      staff={[]}
      order={record.order}
      customerName={record.customerName}
      customerEmail={record.customerEmail}
      outlets={detail.outlets}
      history={detail.history}
      files={detail.files}
      report={report}
      messages={messages}
    />
  )
}
