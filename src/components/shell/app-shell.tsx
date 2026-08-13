'use client'

import { useState, useCallback } from 'react'
import { type SessionActor } from '@/lib/auth/dal'
import { type NavItem } from './nav-policy'
import { Sidebar } from './sidebar'
import { MobileNav } from './mobile-nav'
import { TopNavbar } from './top-navbar'

// ---------------------------------------------------------------------------
// App Shell — Blueprint Section 8.3
//
// viewport-height flex container
// ├── sidebar (desktop: expandable/collapsible)
// └── min-width-zero content column
//     ├── top navbar
//     └── vertically scrolling main
//         └── full-width page padding
// ---------------------------------------------------------------------------

type AppShellProps = {
  actor: SessionActor
  navigation: readonly NavItem[]
  children: React.ReactNode
}

export function AppShell({ actor, navigation, children }: AppShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const handleMobileMenuToggle = useCallback(() => {
    setMobileNavOpen((prev) => !prev)
  }, [])

  const handleMobileNavChange = useCallback((open: boolean) => {
    setMobileNavOpen(open)
  }, [])

  return (
    <div className="flex h-dvh overflow-hidden bg-surface">
      {/* Skip to main content — accessibility */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Desktop sidebar */}
      <Sidebar navigation={navigation} />

      {/* Mobile navigation drawer */}
      <MobileNav
        navigation={navigation}
        open={mobileNavOpen}
        onOpenChange={handleMobileNavChange}
      />

      {/* Content column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top navbar */}
        <TopNavbar
          actorName={actor.fullName}
          actorRole={actor.role}
          onMobileMenuToggle={handleMobileMenuToggle}
        />

        {/* Main content — only scrolling region */}
        <main
          id="main-content"
          className="flex-1 overflow-y-auto"
        >
          <div className="px-4 lg:px-8 py-6 lg:py-8 max-w-[1680px] mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
