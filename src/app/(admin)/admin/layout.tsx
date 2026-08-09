import { actorCan, requireBackOffice } from '@/lib/auth/dal'
import { getNavForActor } from '@/components/shell/nav-policy'
import { AppShell } from '@/components/shell/app-shell'

/**
 * Admin Layout
 *
 * Admits super admins and granted editors. Each page inside still checks
 * its own specific permission.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const actor = await requireBackOffice()

  return (
    <AppShell actor={actor} navigation={getNavForActor(actor, (p) => actorCan(actor, p))}>
      {children}
    </AppShell>
  )
}
