'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useAuth } from '@clerk/nextjs'
import { ArrowRight, Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Public Navbar — sticky, glassmorphism, responsive
// ---------------------------------------------------------------------------

const NAV_LINKS = [
  { href: '/packages', label: 'Packages' },
  { href: '/how-it-works', label: 'How It Works' },
  { href: '/services', label: 'Services' },
  { href: '/about', label: 'About' },
  { href: '/blog', label: 'Blog' },
  { href: '/contact', label: 'Contact' },
]

export function PublicNavbar() {
  const pathname = usePathname()
  const { isSignedIn } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 bg-surface/80 backdrop-blur-md border-b border-border">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            {/* Square mark, not the full lockup — the lockup's tagline is
                illegible at navbar height. The full version sits in the footer. */}
            <Image
              src="/brand/icon-192.png"
              alt=""
              width={32}
              height={32}
              className="w-8 h-8 rounded-lg"
              priority
            />
            <span className="font-semibold text-ink tracking-tight">PressCoPR</span>
          </Link>

          {/* Desktop navigation — needs lg: (not md:), 6 links + auth actions
              don't fit at 768px tablet width without wrapping mid-label. */}
          <div className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const isActive = pathname === link.href || pathname.startsWith(link.href + '/')
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                    isActive
                      ? 'text-foreground bg-surface-muted'
                      : 'text-foreground-muted hover:text-foreground hover:bg-surface-muted/50'
                  )}
                >
                  {link.label}
                </Link>
              )
            })}
          </div>

          {/* Auth actions */}
          <div className="hidden lg:flex items-center gap-3">
            {isSignedIn ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors"
              >
                Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className="text-sm font-medium text-foreground-muted hover:text-foreground transition-colors px-3 py-2"
                >
                  Sign In
                </Link>
                <Link
                  href="/packages"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden flex items-center justify-center w-9 h-9 rounded-lg text-foreground-muted hover:bg-surface-muted transition-colors"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile navigation */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-border py-4 space-y-1 animate-in slide-in-from-top-2 duration-200">
            {NAV_LINKS.map((link) => {
              const isActive = pathname === link.href || pathname.startsWith(link.href + '/')
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'block px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                    isActive
                      ? 'text-foreground bg-surface-muted'
                      : 'text-foreground-muted hover:text-foreground hover:bg-surface-muted/50'
                  )}
                >
                  {link.label}
                </Link>
              )
            })}
            <div className="pt-3 mt-3 border-t border-border space-y-2 px-3">
              {isSignedIn ? (
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-accent text-ink text-sm font-medium rounded-lg"
                >
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/sign-in"
                    onClick={() => setMobileOpen(false)}
                    className="block text-center w-full px-4 py-2.5 text-sm font-medium text-foreground border border-border rounded-lg hover:bg-surface-muted transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/packages"
                    onClick={() => setMobileOpen(false)}
                    className="block text-center w-full px-4 py-2.5 bg-accent text-ink text-sm font-medium rounded-lg"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  )
}
