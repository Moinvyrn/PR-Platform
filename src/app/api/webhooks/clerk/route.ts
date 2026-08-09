import { NextRequest, NextResponse } from 'next/server'

/**
 * Clerk Webhook Handler
 * 
 * Syncs user creation/updates from Clerk to the `users` table.
 * Architecture spec Section 3: "Role and permission state lives in Postgres,
 * mirrored from Clerk's publicMetadata on user sync (webhook)"
 * 
 * In production, this must verify the webhook signature.
 * For now, this is a placeholder that will be fully implemented
 * when Clerk keys are configured.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const eventType = body.type as string

    // TODO: Verify webhook signature with CLERK_WEBHOOK_SECRET
    // const { Webhook } = await import('svix')
    // const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET!)
    // wh.verify(rawBody, headers)

    switch (eventType) {
      case 'user.created':
        // TODO: Insert into users table
        // await db.insert(users).values({
        //   clerkId: body.data.id,
        //   email: body.data.email_addresses[0]?.email_address,
        //   fullName: `${body.data.first_name || ''} ${body.data.last_name || ''}`.trim(),
        //   role: 'customer',
        //   emailVerified: body.data.email_addresses[0]?.verification?.status === 'verified',
        // })
        console.log('[Clerk Webhook] user.created:', body.data.id)
        break

      case 'user.updated':
        // TODO: Update users table
        console.log('[Clerk Webhook] user.updated:', body.data.id)
        break

      case 'user.deleted':
        // TODO: Soft-delete or deactivate user
        console.log('[Clerk Webhook] user.deleted:', body.data.id)
        break

      default:
        console.log('[Clerk Webhook] Unhandled event:', eventType)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('[Clerk Webhook] Error:', error)
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    )
  }
}
