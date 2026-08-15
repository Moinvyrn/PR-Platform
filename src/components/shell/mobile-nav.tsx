'use client'

import { useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { X } from 'lucide-react'
import { NAV_ICONS, type NavItem } from './nav-policy'

// ---------------------------------------------------------------------------
// Mobile Navigation Drawer — Blueprint Section 8.4
// Full modal drawer, NOT reused collapsed sidebar
// ---------------------------------------------------------------------------

type MobileNavProps = {
  navigation: readonly NavItem[]
  open: boolean
  onOpenChange: (open: boolean) => void
  brandName?: string
}

export function MobileNav({
  navigation,
  open,
  onOpenChange,
  brandName = 'PressCoPR',
}: MobileNavProps) {
  const pathname = usePathname()
  const drawerRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const triggerRef = useRef<HTMLElement | null>(null)

  // Close on route change
  useEffect(() => {
    onOpenChange(false)
  }, [pathname, onOpenChange])

  // Focus trap + Escape close + body scroll lock
  useEffect(() => {
    if (!open) return

    // Store the trigger element for focus restoration
    triggerRef.current = document.activeElement as HTMLElement

    // Focus close button when opened
    requestAnimationFrame(() => {
      closeButtonRef.current?.focus()
    })

    // Lock body scroll
    const scrollY = window.scrollY
    document.body.style.position = 'fixed'
    document.body.style.top = `-${scrollY}px`
    document.body.style.width = '100%'
    document.body.style.overflow = 'hidden'

    // Escape handler
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onOpenChange(false)
      }

      // Focus trap
      if (e.key === 'Tab' && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
          'a, button, [tabindex]:not([tabindex="-1"])'
        )
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)

      // Restore body scroll
      document.body.style.position = ''
      document.body.style.top = ''
      document.body.style.width = ''
      document.body.style.overflow = ''
      window.scrollTo(0, scrollY)

      // Restore focus to trigger
      triggerRef.current?.focus()
    }
  }, [open, onOpenChange])

  function isActive(item: NavItem) {
    if (item.exact) return pathname === item.href
    return pathname.startsWith(item.href)
  }

  // Backdrop click handler — only close if click started on backdrop
  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) {
        onOpenChange(false)
      }
    },
    [onOpenChange]
  )

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Navigation menu"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-ink/40 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={handleBackdropClick}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <div
        ref={drawerRef}
        className={cn(
          'absolute left-0 top-0 bottom-0 w-72 max-w-[80vw]',
          'bg-chrome shadow-xl',
          'flex flex-col',
          'animate-in slide-in-from-left duration-200',
          'overscroll-contain'
        )}
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-border shrink-0">
          <Link
            href="/"
            onClick={() => onOpenChange(false)}
            className="flex items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Image
              src="/brand/icon-192.png"
              alt=""
              width={32}
              height={32}
              className="w-8 h-8 rounded-lg shrink-0"
            />
            <span className="font-semibold text-ink text-sm tracking-tight">
              {brandName}
            </span>
            <span className="sr-only">Back to {brandName} home</span>
          </Link>
          <button
            ref={closeButtonRef}
            onClick={() => onOpenChange(false)}
            className="flex items-center justify-center w-9 h-9 rounded-lg text-foreground-muted hover:bg-surface-muted hover:text-foreground transition-colors"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 overscroll-contain" aria-label="Main navigation">
          <ul className="space-y-1">
            {navigation.map((item) => {
              const active = isActive(item)
              const Icon = NAV_ICONS[item.icon]
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      'flex items-center gap-3 px-2.5 py-2.5 rounded-lg text-sm font-medium',
                      'transition-colors duration-150',
                      active
                        ? 'bg-ink text-paper'
                        : 'text-foreground-muted hover:bg-surface-muted hover:text-foreground'
                    )}
                  >
                    <span
                      className={cn(
                        'flex items-center justify-center w-7 h-7 rounded-md shrink-0',
                        active && 'bg-white/15'
                      )}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span>{item.label}</span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="ml-auto flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-coral text-white text-xs font-semibold tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
    </div>
  )
}
