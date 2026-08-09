import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { StaffOrderDetail } from '@/components/admin/orders/staff-order-detail'
import { requirePermission } from '@/lib/auth/dal'
import { getOrderForStaff, listAssignableStaff } from '@/lib/dal/admin-orders'
import {
  getOrderMessages,
  getOrderDetailForActor,
} from '@/lib/dal/customer-orders'

type Params = Promise<{ id: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params
  return { title: `Order ${id.slice(0, 8)}` }
}

export default async function AdminOrderDetailPage({ params }: { params: Params }) {
  const actor = await requirePermission('order.manage')
  const { id } = await params

  const record = await getOrderForStaff(id, actor)
  if (!record) notFound()

  // Reuse the customer detail loader for the related collections; it applies the
  // same scoping and returns internal notes for staff.
  const [detail, staff, messages] = await Promise.all([
    getOrderDetailForActor(id, actor),
    listAssignableStaff(),
    getOrderMessages(id, actor),
  ])
  if (!detail) notFound()

  return (
    <StaffOrderDetail
      actor={{ id: actor.id, role: actor.role, grants: actor.grants }}
      backHref="/admin/orders"
      canAssign
      staff={staff}
      order={record.order}
      customerName={record.customerName}
      customerEmail={record.customerEmail}
      outlets={detail.outlets}
      history={detail.history}
      files={detail.files}
      messages={messages}
    />
  )
}
