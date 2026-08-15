'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { db } from '@/lib/db'
import { orderMessages } from '@/lib/db/schema'
import { requireActor } from '@/lib/auth/dal'
import { getOrderDetailForActor } from '@/lib/dal/customer-orders'
import { notifyOrderReply } from '@/lib/email/notifications'
import {
  type ActionState,
  fieldErrorState,
  formErrorState,
  successState,
} from '@/lib/types/action-state'

export type MessageField = 'body'

const messageSchema = z.object({
  orderId: z.string().uuid(),
  body: z
    .string()
    .trim()
    .min(1, 'Write a message before sending.')
    .max(5000, 'Keep messages under 5000 characters.'),
  isInternalNote: z.boolean(),
})

/**
 * Post a message on an order thread.
 *
 * Access is re-checked through the scoped DAL, so a customer can only post to
 * their own orders and an editor only to orders assigned to them.
 *
 * `isInternalNote` is forced to false for non-staff: a customer cannot create a
 * staff-only note, and the read path already hides existing ones from them.
 */
export async function sendOrderMessage(
  _previous: ActionState<MessageField>,
  formData: FormData
): Promise<ActionState<MessageField>> {
  const actor = await requireActor()
  const isStaff = actor.role === 'super_admin' || actor.role === 'editor'

  const parsed = messageSchema.safeParse({
    orderId: String(formData.get('orderId') ?? ''),
    body: String(formData.get('body') ?? ''),
    isInternalNote: isStaff && formData.get('isInternalNote') === 'on',
  })

  if (!parsed.success) {
    return fieldErrorState<MessageField>(
      z.flattenError(parsed.error).fieldErrors as Partial<
        Record<MessageField, readonly string[]>
      >
    )
  }
  const data = parsed.data

  const detail = await getOrderDetailForActor(data.orderId, actor)
  if (!detail) return formErrorState<MessageField>('That order could not be found.')

  try {
    await db.insert(orderMessages).values({
      orderId: data.orderId,
      senderId: actor.id,
      body: data.body,
      isInternalNote: data.isInternalNote,
    })
  } catch (error) {
    console.error('[sendOrderMessage]', error)
    return formErrorState<MessageField>('Could not send your message. Please try again.')
  }

  revalidatePath(`/dashboard/orders/${data.orderId}`)
  revalidatePath('/dashboard/messages')
  revalidatePath(`/admin/orders/${data.orderId}`)

  // Only staff replies reach the customer's inbox. A customer messaging us
  // shouldn't email themselves, and internal notes must never leave.
  if (isStaff && !data.isInternalNote) {
    await notifyOrderReply(data.orderId, data.body)
  }

  return successState<MessageField>('Message sent.')
}
