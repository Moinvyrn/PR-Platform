import 'server-only'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { mediaPlatforms, orderOutlets, orders, users } from '@/lib/db/schema'
import { sendEmail } from './client'
import {
  formatMoney,
  orderUrl,
  payUrl,
  renderEmail,
  submitUrl,
  type EmailBlock,
} from './templates'
import { resolvePublicUrl } from '@/lib/public-url'
import type { OrderStatus } from '@/lib/dal/orders'

/**
 * Order notifications.
 *
 * The client's requirement is that every update reaches the customer by email,
 * so this maps each status the workflow can reach to a message. A status with
 * no template is skipped deliberately (see `SILENT`), not by omission.
 *
 * Everything here is fire-and-forget: `notifyOrderStatus` never throws and
 * never blocks the transition that triggered it. An order changing state is the
 * source of truth; the email is a best-effort side effect.
 */

type Recipient = { email: string; name: string }

type OrderContext = {
  id: string
  orderNumber: string
  status: OrderStatus
  packageName: string
  currency: string
  totalCents: number
  slug: string
  recipient: Recipient | null
  publicationTitle: string | null
  extraRequirements: string | null
}

/** Statuses that intentionally send nothing. */
const SILENT: OrderStatus[] = [
  // Internal staging only — the customer already heard "approved", and
  // "distribution started" follows immediately.
  'scheduled',
  // Superseded: markOrderPaid moves through this to submission_required in one
  // step, and we send the submission_required message instead.
  'payment_received',
]

/**
 * Load everything a message needs, resolving the recipient from the customer
 * account, the guest fields, or the frozen contact snapshot — in that order.
 */
async function loadContext(orderId: string): Promise<OrderContext | null> {
  const [row] = await db
    .select({
      order: orders,
      accountEmail: users.email,
      accountName: users.fullName,
    })
    .from(orders)
    .leftJoin(users, eq(orders.customerId, users.id))
    .where(eq(orders.id, orderId))
    .limit(1)

  if (!row) return null

  const snapshot = row.order.packageSnapshot as {
    name?: string
    slug?: string
    currency?: string
    pricing?: { totalCents?: number }
    contact?: { fullName?: string; email?: string }
  }

  const email =
    row.accountEmail ?? row.order.guestEmail ?? snapshot.contact?.email ?? null
  const name =
    row.accountName ?? row.order.guestName ?? snapshot.contact?.fullName ?? 'there'

  return {
    id: row.order.id,
    orderNumber: row.order.orderNumber,
    status: row.order.status as OrderStatus,
    packageName: snapshot.name ?? 'your package',
    currency: snapshot.currency ?? 'NGN',
    totalCents: snapshot.pricing?.totalCents ?? 0,
    slug: snapshot.slug ?? '',
    recipient: email ? { email, name } : null,
    publicationTitle: row.order.publicationTitle,
    extraRequirements: row.order.extraRequirements,
  }
}

function orderFacts(ctx: OrderContext): EmailBlock {
  const rows = [
    { label: 'Order number', value: ctx.orderNumber },
    { label: 'Package', value: ctx.packageName },
  ]
  if (ctx.publicationTitle) rows.push({ label: 'Story', value: ctx.publicationTitle })
  if (ctx.totalCents > 0) {
    rows.push({ label: 'Total', value: formatMoney(ctx.totalCents, ctx.currency) })
  }
  return { kind: 'facts', rows }
}

/** Build the message for a status, or null when that status is silent. */
async function buildMessage(
  ctx: OrderContext,
  status: OrderStatus,
  baseUrl: string,
  note?: string | null
) {
  const first = ctx.recipient?.name.split(' ')[0] ?? 'there'

  switch (status) {
    case 'pending_payment':
      return renderEmail({
        preheader: `Order ${ctx.orderNumber} received — payment outstanding`,
        heading: 'We’ve got your order',
        blocks: [
          { kind: 'paragraph', text: `Hi ${first}, thanks for your order.` },
          orderFacts(ctx),
          {
            kind: 'paragraph',
            text: 'Your order starts as soon as payment is confirmed. If you chose bank transfer, use your order number as the payment reference so we can match it.',
          },
        ],
        cta: ctx.slug
          ? { label: 'Complete payment', url: payUrl(baseUrl, ctx.slug, ctx.orderNumber) }
          : undefined,
      })

    case 'submission_required':
      return renderEmail({
        preheader: `Payment confirmed for ${ctx.orderNumber} — send your materials`,
        heading: 'Payment confirmed',
        blocks: [
          {
            kind: 'paragraph',
            text: `Hi ${first}, your payment has cleared and your order is now active.`,
          },
          orderFacts(ctx),
          {
            kind: 'paragraph',
            text: 'Next we need your press release so our editors can begin.',
          },
          {
            kind: 'steps',
            items: [
              'Open your order',
              'Paste your release, or share a document link',
              'Tell us about any images or extra files you have',
            ],
          },
        ],
        cta: { label: 'Send your materials', url: submitUrl(baseUrl, ctx.id) },
      })

    case 'submitted':
      return renderEmail({
        preheader: `Materials received for ${ctx.orderNumber}`,
        heading: 'Materials received',
        blocks: [
          {
            kind: 'paragraph',
            text: `Thanks ${first} — we have your press release and it is queued for editorial review.`,
          },
          orderFacts(ctx),
          ...(ctx.extraRequirements
            ? ([
                {
                  kind: 'paragraph',
                  text: 'You mentioned additional materials. We’ll email you separately to collect these:',
                },
                { kind: 'quote', text: ctx.extraRequirements },
              ] as EmailBlock[])
            : []),
          {
            kind: 'paragraph',
            text: 'We’ll be in touch once an editor has reviewed it.',
          },
        ],
        cta: { label: 'View your order', url: orderUrl(baseUrl, ctx.id) },
      })

    case 'under_review':
      return renderEmail({
        preheader: `An editor is reviewing ${ctx.orderNumber}`,
        heading: 'Your release is under review',
        blocks: [
          {
            kind: 'paragraph',
            text: `Hi ${first}, one of our editors has picked up your release and started reviewing it.`,
          },
          orderFacts(ctx),
          {
            kind: 'paragraph',
            text: 'We’ll let you know as soon as it is approved, or if anything needs changing.',
          },
        ],
        cta: { label: 'View your order', url: orderUrl(baseUrl, ctx.id) },
      })

    case 'revision_requested':
      return renderEmail({
        preheader: `Changes needed on ${ctx.orderNumber}`,
        heading: 'We need a few changes',
        blocks: [
          {
            kind: 'paragraph',
            text: `Hi ${first}, our editors have reviewed your release and need some changes before it can go out.`,
          },
          ...(note ? ([{ kind: 'quote', text: note }] as EmailBlock[]) : []),
          orderFacts(ctx),
          {
            kind: 'paragraph',
            text: 'Update your release and resubmit — we’ll pick it straight back up.',
          },
        ],
        cta: { label: 'Send revised materials', url: submitUrl(baseUrl, ctx.id) },
      })

    case 'approved':
      return renderEmail({
        preheader: `${ctx.orderNumber} approved for distribution`,
        heading: 'Approved for distribution',
        blocks: [
          {
            kind: 'paragraph',
            text: `Good news ${first} — your release has been approved and is queued for submission to your outlets.`,
          },
          orderFacts(ctx),
          {
            kind: 'paragraph',
            text: 'You’ll get live links as each outlet publishes.',
          },
        ],
        cta: { label: 'Track your order', url: orderUrl(baseUrl, ctx.id) },
      })

    case 'distribution_in_progress':
      return renderEmail({
        preheader: `${ctx.orderNumber} is going out to outlets`,
        heading: 'Distribution has started',
        blocks: [
          {
            kind: 'paragraph',
            text: `Hi ${first}, we’ve begun submitting your release to the outlets in your package.`,
          },
          orderFacts(ctx),
          {
            kind: 'paragraph',
            text: 'Outlets publish on their own schedules. Track live links on your order as they come in.',
          },
        ],
        cta: { label: 'Track publications', url: orderUrl(baseUrl, ctx.id) },
      })

    case 'partially_published': {
      const published = await publishedLinks(ctx.id)
      return renderEmail({
        preheader: `${ctx.orderNumber} — first outlets are live`,
        heading: 'Your release is going live',
        blocks: [
          {
            kind: 'paragraph',
            text: `Hi ${first}, some of your outlets have published. The rest are still in progress.`,
          },
          ...(published.length > 0
            ? ([{ kind: 'links', items: published }] as EmailBlock[])
            : []),
          orderFacts(ctx),
        ],
        cta: { label: 'View all publications', url: orderUrl(baseUrl, ctx.id) },
      })
    }

    case 'completed': {
      const published = await publishedLinks(ctx.id)
      return renderEmail({
        preheader: `${ctx.orderNumber} is complete`,
        heading: 'Your campaign is complete',
        blocks: [
          {
            kind: 'paragraph',
            text: `Hi ${first}, every outlet in your package has now published your release.`,
          },
          ...(published.length > 0
            ? ([{ kind: 'links', items: published }] as EmailBlock[])
            : []),
          orderFacts(ctx),
          {
            kind: 'paragraph',
            text: 'Thank you for working with us — we’d be glad to help with your next announcement.',
          },
        ],
        cta: { label: 'View your order', url: orderUrl(baseUrl, ctx.id) },
      })
    }

    case 'cancelled':
      return renderEmail({
        preheader: `${ctx.orderNumber} has been cancelled`,
        heading: 'Your order has been cancelled',
        blocks: [
          { kind: 'paragraph', text: `Hi ${first}, your order has been cancelled.` },
          ...(note ? ([{ kind: 'quote', text: note }] as EmailBlock[]) : []),
          orderFacts(ctx),
          {
            kind: 'paragraph',
            text: 'If this was not expected, reply to this email and we’ll sort it out.',
          },
        ],
      })

    case 'refunded':
      return renderEmail({
        preheader: `${ctx.orderNumber} has been refunded`,
        heading: 'Your refund is on its way',
        blocks: [
          {
            kind: 'paragraph',
            text: `Hi ${first}, we’ve processed a refund for this order.`,
          },
          ...(note ? ([{ kind: 'quote', text: note }] as EmailBlock[]) : []),
          orderFacts(ctx),
          {
            kind: 'paragraph',
            text: 'Refunds usually reach your account within 5–10 business days.',
          },
        ],
      })

    default:
      return null
  }
}

/** Live article links for an order, newest naming first. */
async function publishedLinks(orderId: string) {
  const rows = await db
    .select({ name: mediaPlatforms.name, url: orderOutlets.publishedUrl })
    .from(orderOutlets)
    .innerJoin(mediaPlatforms, eq(orderOutlets.mediaPlatformId, mediaPlatforms.id))
    .where(eq(orderOutlets.orderId, orderId))
    .orderBy(mediaPlatforms.name)

  return rows
    .filter((r): r is { name: string; url: string } => Boolean(r.url))
    .map((r) => ({ label: r.name, url: r.url }))
}

/**
 * Notify the customer that their order reached `status`.
 *
 * Safe to call from anywhere: it resolves rather than throws, so a failed send
 * can never undo a status change that has already been committed.
 */
export async function notifyOrderStatus(
  orderId: string,
  status: OrderStatus,
  note?: string | null
): Promise<void> {
  try {
    if (SILENT.includes(status)) return

    const ctx = await loadContext(orderId)
    if (!ctx) {
      console.warn(`[email] order ${orderId} not found; nothing sent`)
      return
    }
    if (!ctx.recipient) {
      console.warn(`[email] order ${ctx.orderNumber} has no contact address`)
      return
    }

    // Resolved per request, so tunnel URLs that change still produce
    // working links without touching configuration.
    const baseUrl = await resolvePublicUrl()

    const message = await buildMessage(ctx, status, baseUrl, note)
    if (!message) return

    await sendEmail({
      to: ctx.recipient.email,
      subject: subjectFor(status, ctx),
      html: message.html,
      text: message.text,
    })
  } catch (error) {
    // Never let notification failure surface to the caller.
    console.error('[email] notifyOrderStatus failed', orderId, status, error)
  }
}

/**
 * Tell the customer a staff member replied on their order thread.
 *
 * Only fires staff -> customer. A customer posting a message does not email
 * themselves, and internal staff notes never leave the building — the caller
 * is responsible for not calling this for those cases.
 *
 * Same contract as `notifyOrderStatus`: resolves rather than throws.
 */
export async function notifyOrderReply(orderId: string, body: string): Promise<void> {
  try {
    const ctx = await loadContext(orderId)
    if (!ctx?.recipient) return

    const baseUrl = await resolvePublicUrl()
    const first = ctx.recipient.name.split(' ')[0] ?? 'there'

    // A reply can be long, and the full text lives on the order page anyway.
    const excerpt = body.length > 300 ? `${body.slice(0, 300).trimEnd()}…` : body

    const message = renderEmail({
      preheader: `New reply on order ${ctx.orderNumber}`,
      heading: 'You have a new message',
      blocks: [
        { kind: 'paragraph', text: `Hi ${first}, our team replied on your order.` },
        { kind: 'quote', text: excerpt },
        orderFacts(ctx),
      ],
      cta: { label: 'View and reply', url: orderUrl(baseUrl, ctx.id) },
    })

    await sendEmail({
      to: ctx.recipient.email,
      subject: `New message on order ${ctx.orderNumber}`,
      html: message.html,
      text: message.text,
    })
  } catch (error) {
    console.error('[email] notifyOrderReply failed', orderId, error)
  }
}

/**
 * Alert staff that someone submitted the public contact form.
 *
 * Without this the message only exists in Admin -> Support, so an enquiry
 * could sit unread indefinitely. Goes to every super_admin, with the sender's
 * address as reply-to so staff can respond directly from their inbox.
 */
export async function notifyNewSupportTicket(input: {
  name: string
  email: string
  subject: string
  message: string
}): Promise<void> {
  try {
    const admins = await db
      .select({ email: users.email })
      .from(users)
      .where(eq(users.role, 'super_admin'))

    if (admins.length === 0) {
      console.warn('[email] no super_admin to notify about contact form submission')
      return
    }

    const baseUrl = await resolvePublicUrl()

    const rendered = renderEmail({
      preheader: `New enquiry from ${input.name}`,
      heading: 'New contact form message',
      blocks: [
        {
          kind: 'facts',
          rows: [
            { label: 'From', value: input.name },
            { label: 'Email', value: input.email },
            { label: 'Subject', value: input.subject },
          ],
        },
        { kind: 'quote', text: input.message },
      ],
      cta: { label: 'Open in admin', url: `${baseUrl}/admin/support` },
      footerNote: 'Reply to this email to respond to the sender directly.',
    })

    await Promise.all(
      admins.map((admin) =>
        sendEmail({
          to: admin.email,
          subject: `New enquiry: ${input.subject}`,
          html: rendered.html,
          text: rendered.text,
          replyTo: input.email,
        })
      )
    )
  } catch (error) {
    console.error('[email] notifyNewSupportTicket failed', error)
  }
}

function subjectFor(status: OrderStatus, ctx: OrderContext): string {
  const ref = ctx.orderNumber

  const subjects: Partial<Record<OrderStatus, string>> = {
    pending_payment: `Order received — ${ref}`,
    submission_required: `Payment confirmed — send your materials (${ref})`,
    submitted: `We’ve got your materials — ${ref}`,
    under_review: `Your release is under review — ${ref}`,
    revision_requested: `Changes needed on your release — ${ref}`,
    approved: `Approved for distribution — ${ref}`,
    distribution_in_progress: `Distribution has started — ${ref}`,
    partially_published: `Your release is going live — ${ref}`,
    completed: `Your campaign is complete — ${ref}`,
    cancelled: `Order cancelled — ${ref}`,
    refunded: `Refund processed — ${ref}`,
  }

  return subjects[status] ?? `Update on your order — ${ref}`
}
