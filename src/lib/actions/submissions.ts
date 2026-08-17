'use server'

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { orderFiles, orderStatusHistory, orders } from '@/lib/db/schema'
import { requireActor } from '@/lib/auth/dal'
import { getOrderDetailForActor } from '@/lib/dal/customer-orders'
import { notifyOrderStatus } from '@/lib/email/notifications'
import { isStorageConfigured, uploadFile } from '@/lib/storage/files'
import {
  type ActionState,
  fieldErrorState,
  formErrorState,
  successState,
} from '@/lib/types/action-state'

export type SubmissionField =
  | 'pressReleaseBody'
  | 'googleDocUrl'
  | 'publicationTitle'
  | 'preferredPublicationDate'
  | 'additionalInstructions'
  | 'extraRequirements'

/** Statuses from which a customer may (re)submit materials. */
const SUBMITTABLE = ['submission_required', 'revision_requested'] as const

const submissionSchema = z
  .object({
    orderId: z.string().uuid(),
    publicationTitle: z
      .string()
      .trim()
      .max(200, 'Title is too long.')
      .transform((v) => (v.length === 0 ? null : v))
      .nullable(),
    pressReleaseBody: z
      .string()
      .trim()
      .max(50_000, 'That is too long — attach a document instead.')
      .transform((v) => (v.length === 0 ? null : v))
      .nullable(),
    googleDocUrl: z
      .string()
      .trim()
      .transform((v) => (v.length === 0 ? null : v))
      .nullable()
      .refine(
        (v) => v === null || /^https?:\/\/\S+$/i.test(v),
        'Enter a valid link starting with http:// or https://'
      ),
    preferredPublicationDate: z
      .string()
      .trim()
      .transform((v) => (v.length === 0 ? null : v))
      .nullable()
      .refine((v) => v === null || !Number.isNaN(Date.parse(v)), 'Enter a valid date.'),
    additionalInstructions: z
      .string()
      .trim()
      .max(2000, 'Keep instructions under 2000 characters.')
      .transform((v) => (v.length === 0 ? null : v))
      .nullable(),
    // Deliberately generous: this is the catch-all for anything the form
    // cannot accept, so customers should not be cut short describing it.
    extraRequirements: z
      .string()
      .trim()
      .max(5000, 'Keep this under 5000 characters.')
      .transform((v) => (v.length === 0 ? null : v))
      .nullable(),
  })
  .refine((d) => d.pressReleaseBody !== null || d.googleDocUrl !== null, {
    message: 'Paste your release text or provide a document link.',
    path: ['pressReleaseBody'],
  })

/**
 * Submit press release materials for an order.
 *
 * Ownership is re-checked through the scoped DAL, so a customer cannot submit
 * against someone else's order id. The status transition is guarded on the
 * order still being in a submittable state, so a double submit is rejected
 * rather than rewinding a review that already started.
 */
export async function submitMaterials(
  _previous: ActionState<SubmissionField>,
  formData: FormData
): Promise<ActionState<SubmissionField>> {
  const actor = await requireActor()

  const parsed = submissionSchema.safeParse({
    orderId: String(formData.get('orderId') ?? ''),
    publicationTitle: String(formData.get('publicationTitle') ?? ''),
    pressReleaseBody: String(formData.get('pressReleaseBody') ?? ''),
    googleDocUrl: String(formData.get('googleDocUrl') ?? ''),
    preferredPublicationDate: String(formData.get('preferredPublicationDate') ?? ''),
    additionalInstructions: String(formData.get('additionalInstructions') ?? ''),
    extraRequirements: String(formData.get('extraRequirements') ?? ''),
  })

  if (!parsed.success) {
    return fieldErrorState<SubmissionField>(
      z.flattenError(parsed.error).fieldErrors as Partial<
        Record<SubmissionField, readonly string[]>
      >
    )
  }
  const data = parsed.data

  // Scoped read — returns null for both "missing" and "not yours".
  const detail = await getOrderDetailForActor(data.orderId, actor)
  if (!detail) return formErrorState<SubmissionField>('That order could not be found.')

  const { order } = detail
  if (!SUBMITTABLE.includes(order.status as (typeof SUBMITTABLE)[number])) {
    return formErrorState<SubmissionField>(
      order.status === 'pending_payment'
        ? 'Complete payment before sending your materials.'
        : 'This order has already been submitted for review.'
    )
  }

  // Browsers still send an empty File (name: "", size: 0) for an untouched
  // <input type="file">, so filter those out before treating this as "files
  // were attached."
  const files = formData.getAll('files').filter(
    (f): f is File => f instanceof File && f.size > 0
  )

  if (files.length > 0 && !isStorageConfigured()) {
    return formErrorState<SubmissionField>(
      'File uploads are not turned on yet. Remove your attachments and describe them in the box below instead, or contact us.'
    )
  }

  const uploaded: { fileName: string; fileUrl: string; mimeType: string | null; sizeBytes: number }[] = []
  for (const file of files) {
    const result = await uploadFile(file, `orders/${data.orderId}`)
    if (!result.ok) return formErrorState<SubmissionField>(result.error)
    uploaded.push({
      fileName: file.name,
      fileUrl: result.url,
      mimeType: result.contentType,
      sizeBytes: result.sizeBytes,
    })
  }

  const now = new Date()

  const statements = [
    db
      .update(orders)
      .set({
        pressReleaseBody: data.pressReleaseBody,
        publicationTitle: data.publicationTitle ?? order.publicationTitle,
        preferredPublicationDate: data.preferredPublicationDate
          ? new Date(data.preferredPublicationDate)
          : order.preferredPublicationDate,
        additionalInstructions:
          data.additionalInstructions ?? order.additionalInstructions,
        extraRequirements: data.extraRequirements ?? order.extraRequirements,
        status: 'submitted',
        submittedAt: now,
      })
      .where(eq(orders.id, data.orderId)),

    db.insert(orderStatusHistory).values({
      orderId: data.orderId,
      fromStatus: order.status,
      toStatus: 'submitted',
      changedBy: actor.id,
      note:
        order.status === 'revision_requested'
          ? 'Revised materials submitted'
          : 'Materials submitted',
      createdAt: now,
    }),

    // A document link is recorded as an order file so staff see one place for
    // everything attached to the order.
    ...(data.googleDocUrl
      ? [
          db.insert(orderFiles).values({
            orderId: data.orderId,
            uploadedBy: actor.id,
            fileType: 'google_doc_link',
            fileUrl: data.googleDocUrl,
            fileName: 'Document link',
            googleDocUrl: data.googleDocUrl,
          }),
        ]
      : []),

    ...(uploaded.length > 0
      ? [
          db.insert(orderFiles).values(
            uploaded.map((f) => ({
              orderId: data.orderId,
              uploadedBy: actor.id,
              fileType: (f.mimeType?.startsWith('image/') ? 'image' : 'supporting') as
                | 'image'
                | 'supporting',
              fileUrl: f.fileUrl,
              fileName: f.fileName,
              mimeType: f.mimeType,
              sizeBytes: f.sizeBytes,
            }))
          ),
        ]
      : []),
  ] as const

  try {
    await db.batch(statements as never)
  } catch (error) {
    console.error('[submitMaterials]', error)
    return formErrorState<SubmissionField>(
      'Could not submit your materials. Please try again.'
    )
  }

  await notifyOrderStatus(data.orderId, 'submitted')

  revalidatePath('/dashboard/orders')
  revalidatePath(`/dashboard/orders/${data.orderId}`)
  revalidatePath('/dashboard')

  return successState<SubmissionField>('Materials submitted — our editors will review them.')
}
