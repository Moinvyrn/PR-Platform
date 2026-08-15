'use server'

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { auditLogs, supportTickets } from '@/lib/db/schema'
import { requirePermission, getCurrentActor } from '@/lib/auth/dal'
import { getSupportTicketById } from '@/lib/dal/support'
import { notifyNewSupportTicket } from '@/lib/email/notifications'
import {
  type ActionState,
  fieldErrorState,
  formErrorState,
  successState,
} from '@/lib/types/action-state'

// ---------------------------------------------------------------------------
// Public — contact form submission
// ---------------------------------------------------------------------------

export type ContactFormField = 'name' | 'email' | 'subject' | 'message'

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(120, 'Name must be 120 characters or fewer.'),
  email: z.string().trim().email('Enter a valid email address.').max(200),
  subject: z.string().trim().min(3, 'Add a subject.').max(200, 'Subject must be 200 characters or fewer.'),
  message: z
    .string()
    .trim()
    .min(10, 'Add a bit more detail — at least 10 characters.')
    .max(5000, 'Message must be 5000 characters or fewer.'),
})

/**
 * Anyone can submit this — signed in or not — so it deliberately does not
 * require an actor. A signed-in customer's account gets linked automatically
 * so staff can see their order history alongside the message; a guest is
 * recorded by name and email only.
 */
export async function submitContactForm(
  _previous: ActionState<ContactFormField>,
  formData: FormData
): Promise<ActionState<ContactFormField>> {
  const parsed = contactSchema.safeParse({
    name: String(formData.get('name') ?? ''),
    email: String(formData.get('email') ?? ''),
    subject: String(formData.get('subject') ?? ''),
    message: String(formData.get('message') ?? ''),
  })

  if (!parsed.success) {
    return fieldErrorState<ContactFormField>(
      z.flattenError(parsed.error).fieldErrors as Partial<Record<ContactFormField, readonly string[]>>
    )
  }
  const data = parsed.data

  const actor = await getCurrentActor()

  try {
    await db.insert(supportTickets).values({
      customerId: actor?.id ?? null,
      guestName: data.name,
      guestEmail: data.email,
      subject: data.subject,
      message: data.message,
      status: 'open',
    })
  } catch (error) {
    console.error('[submitContactForm]', error)
    return formErrorState<ContactFormField>('Could not send your message. Please try again.')
  }

  // Best-effort: staff shouldn't have to poll the admin inbox to notice an
  // enquiry. Never allowed to fail the submission the customer just made.
  await notifyNewSupportTicket({
    name: data.name,
    email: data.email,
    subject: data.subject,
    message: data.message,
  })

  revalidatePath('/admin/support')
  return successState<ContactFormField>(
    "Thank you for reaching out. We typically respond within 24 hours on business days."
  )
}

// ---------------------------------------------------------------------------
// Admin — ticket management
// ---------------------------------------------------------------------------

const TICKET_STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const

export async function changeTicketStatus(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission('support.manage')

  const id = String(formData.get('id') ?? '')
  const status = String(formData.get('status') ?? '')

  if (!z.string().uuid().safeParse(id).success) {
    return formErrorState('Invalid ticket reference.')
  }
  if (!TICKET_STATUSES.includes(status as (typeof TICKET_STATUSES)[number])) {
    return formErrorState('Unknown status.')
  }

  const existing = await getSupportTicketById(id)
  if (!existing) return formErrorState('That message no longer exists.')

  try {
    await db.batch([
      db
        .update(supportTickets)
        .set({ status: status as (typeof TICKET_STATUSES)[number] })
        .where(eq(supportTickets.id, id)),
      db.insert(auditLogs).values({
        actorId: actor.id,
        action: 'support_ticket.status_changed',
        targetType: 'support_ticket',
        targetId: id,
        metadata: { subject: existing.subject, status },
      }),
    ] as never)
  } catch (error) {
    console.error('[changeTicketStatus]', error)
    return formErrorState('Could not update this message. Please try again.')
  }

  revalidatePath('/admin/support')

  const labels: Record<string, string> = {
    open: 'reopened.',
    in_progress: 'marked in progress.',
    resolved: 'marked resolved.',
    closed: 'closed.',
  }
  return successState(`"${existing.subject}" ${labels[status]}`)
}

/**
 * Claim a ticket for the current staff member, or unassign it.
 */
export async function assignTicketToSelf(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission('support.manage')

  const id = String(formData.get('id') ?? '')
  const unassign = formData.get('unassign') === 'true'
  if (!z.string().uuid().safeParse(id).success) {
    return formErrorState('Invalid ticket reference.')
  }

  const existing = await getSupportTicketById(id)
  if (!existing) return formErrorState('That message no longer exists.')

  try {
    await db.batch([
      db
        .update(supportTickets)
        .set({ assignedTo: unassign ? null : actor.id })
        .where(eq(supportTickets.id, id)),
      db.insert(auditLogs).values({
        actorId: actor.id,
        action: unassign ? 'support_ticket.unassigned' : 'support_ticket.assigned',
        targetType: 'support_ticket',
        targetId: id,
        metadata: { subject: existing.subject },
      }),
    ] as never)
  } catch (error) {
    console.error('[assignTicketToSelf]', error)
    return formErrorState('Could not update this message. Please try again.')
  }

  revalidatePath('/admin/support')
  return successState(unassign ? 'Unassigned.' : 'Assigned to you.')
}
