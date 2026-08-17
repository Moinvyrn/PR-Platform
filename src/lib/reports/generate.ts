import 'server-only'
import { eq } from 'drizzle-orm'
import { renderToBuffer } from '@react-pdf/renderer'
import { db } from '@/lib/db'
import { publicationReports, users } from '@/lib/db/schema'
import { getOrderById, getOrderOutlets } from '@/lib/dal/orders'
import { uploadFile } from '@/lib/storage/files'
import { PublicationReportDocument } from './publication-report'

/**
 * Generate and store the publication report for a completed order.
 *
 * Not a `'use server'` export — every export of a `'use server'` module is
 * callable directly from the client, and this must only ever run from the
 * server-side status-change flow (mirrors `settle.ts`'s `markOrderPaid`).
 *
 * Called fire-and-forget from `changeOrderStatus` when an order reaches
 * `completed`, so a slow render or upload never blocks the status change
 * itself. Failures are logged, not thrown — the admin can still see the
 * order completed even if the PDF didn't get generated.
 */
export async function generatePublicationReport(orderId: string): Promise<void> {
  try {
    const order = await getOrderById(orderId)
    if (!order) return

    const outlets = await getOrderOutlets(orderId)

    let customerName = order.guestName ?? 'Customer'
    if (order.customerId) {
      const [customer] = await db
        .select({ fullName: users.fullName })
        .from(users)
        .where(eq(users.id, order.customerId))
        .limit(1)
      if (customer) customerName = customer.fullName
    }

    const snapshot = order.packageSnapshot as { name?: string }

    const buffer = await renderToBuffer(
      PublicationReportDocument({
        data: {
          orderNumber: order.orderNumber,
          customerName,
          businessName: order.businessName,
          packageName: snapshot.name ?? 'Package',
          publicationTitle: order.publicationTitle,
          outlets: outlets.map((o) => ({
            name: o.outletName,
            region: o.outletRegion,
            status: o.status,
            publishedUrl: o.publishedUrl,
          })),
          generatedAt: new Date(),
        },
      })
    )

    const file = new File([new Uint8Array(buffer)], `${order.orderNumber}.pdf`, {
      type: 'application/pdf',
    })

    const uploaded = await uploadFile(file, `reports/${orderId}`)
    if (!uploaded.ok) {
      console.error('[generatePublicationReport] upload failed', uploaded.error)
      return
    }

    const published = outlets.filter((o) => o.status === 'published')

    await db
      .insert(publicationReports)
      .values({
        orderId,
        pdfUrl: uploaded.url,
        campaignSummary: `Published across ${published.length} of ${outlets.length} outlets.`,
      })
      .onConflictDoUpdate({
        target: publicationReports.orderId,
        set: { pdfUrl: uploaded.url, generatedAt: new Date() },
      })
  } catch (error) {
    console.error('[generatePublicationReport]', error)
  }
}
