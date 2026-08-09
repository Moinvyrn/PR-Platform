import { PublicNavbar } from '@/components/marketing/public-navbar'
import { PublicFooter } from '@/components/marketing/public-footer'

/**
 * Public layout — wraps all public-facing pages with consistent
 * navbar and footer. No authentication required.
 */
export default function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <PublicNavbar />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </div>
  )
}
