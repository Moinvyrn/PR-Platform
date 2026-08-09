import { redirect } from 'next/navigation'
import { actorCan, requireActor } from '@/lib/auth/dal'
import { homePathForRole } from '@/lib/auth/policy'
import { getNavForActor } from '@/components/shell/nav-policy'
import { AppShell } from '@/components/shell/app-shell'

/**
 * Customer Dashboard Layout
 * 
 * Server component that loads the actor and renders the app shell.
 * Authorization is handled here — not in middleware (blueprint Section 8.1).
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const actor = await requireActor()

  // Clerk sends every role here after sign-in, so staff would otherwise land on
  // the customer dashboard. Send them to their own home instead.
  if (actor.role !== 'customer' && actor.role !== 'media_partner') {
    redirect(homePathForRole(actor.role))
  }

  const navigation = getNavForActor(actor, (p) => actorCan(actor, p))

  return (
    <AppShell actor={actor} navigation={navigation}>
      {children}
    </AppShell>
  )
}
