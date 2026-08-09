import { actorCan, requireRole } from '@/lib/auth/dal'
import { getNavForActor } from '@/components/shell/nav-policy'
import { AppShell } from '@/components/shell/app-shell'

/**
 * Editor/Staff Layout
 *
 * Requires editor role (or super_admin). Checked server-side via DAL.
 */
export default async function EditorLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const actor = await requireRole('editor')

  return (
    <AppShell actor={actor} navigation={getNavForActor(actor, (p) => actorCan(actor, p))}>
      {children}
    </AppShell>
  )
}
