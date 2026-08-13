'use client'

import { UserButton } from '@clerk/nextjs'
import { Menu, Bell } from 'lucide-react'

// ---------------------------------------------------------------------------
// Top Navbar — Blueprint Section 8.5
// ---------------------------------------------------------------------------

type TopNavbarProps = {
  title?: string
  subtitle?: string
  actorName?: string
  actorRole?: string
  onMobileMenuToggle: () => void
}

export function TopNavbar({
  title,
  actorName,
  actorRole,
  onMobileMenuToggle,
}: TopNavbarProps) {
  return (
    <header className="flex items-center h-16 px-4 lg:px-6 border-b border-border bg-chrome shrink-0">
      {/* Mobile menu trigger */}
      <button
        onClick={onMobileMenuToggle}
        className="lg:hidden flex items-center justify-center w-9 h-9 rounded-lg text-foreground-muted hover:bg-surface-muted hover:text-foreground transition-colors mr-3"
        aria-label="Open navigation menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Section title / breadcrumb area */}
      <div className="flex-1 min-w-0">
        {title && (
          <span className="text-[15px] font-semibold text-ink tracking-tight truncate">
            {title}
          </span>
        )}
      </div>

      {/* Right side: notifications + user */}
      <div className="flex items-center gap-1">
        {/* Notification bell */}
        <button
          className="relative flex items-center justify-center w-9 h-9 rounded-lg text-foreground-muted hover:bg-surface-muted hover:text-foreground transition-colors"
          aria-label="View notifications"
        >
          <Bell className="w-[18px] h-[18px]" />
        </button>

        {/* Actor info + Clerk UserButton */}
        <div className="flex items-center gap-3 ml-2 pl-3 border-l border-border">
          <div className="hidden sm:block text-right leading-tight">
            {actorName && (
              <p className="text-sm font-medium text-foreground truncate max-w-[140px]">
                {actorName}
              </p>
            )}
            {actorRole && (
              <p className="text-xs text-foreground-muted capitalize mt-0.5">
                {actorRole.replace('_', ' ')}
              </p>
            )}
          </div>
          <UserButton
            appearance={{
              elements: {
                avatarBox: 'w-8 h-8 rounded-lg',
              },
            }}
          />
        </div>
      </div>
    </header>
  )
}
