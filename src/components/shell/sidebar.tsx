'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  PanelLeftClose,
  PanelLeft,
  Radio,
} from 'lucide-react'
import { NAV_ICONS, type NavItem } from './nav-policy'

// ---------------------------------------------------------------------------
// Sidebar — Architecture spec Section 6 + Blueprint Section 8.4
// ---------------------------------------------------------------------------

const STORAGE_KEY = 'pr-platform:v1:sidebar'

type SidebarProps = {
  navigation: readonly NavItem[]
  brandName?: string
}

export function Sidebar({ navigation, brandName = 'PR Platform' }: SidebarProps) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)

  // Restore sidebar state from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'collapsed') setCollapsed(true)
  }, [])

  function toggleCollapse() {
    const next = !collapsed
    setCollapsed(next)
    localStorage.setItem(STORAGE_KEY, next ? 'collapsed' : 'expanded')
  }

  function isActive(item: NavItem) {
    if (item.exact) return pathname === item.href
    return pathname.startsWith(item.href)
  }

  return (
    <aside
      className={cn(
        'hidden lg:flex flex-col border-r border-border bg-chrome',
        'transition-[width] duration-200 ease-in-out',
        collapsed ? 'w-[4.5rem]' : 'w-64'
      )}
    >
      {/* Brand — links back to the public site */}
      <Link
        href="/"
        title={collapsed ? `${brandName} — back to site` : undefined}
        className={cn(
          'flex items-center h-16 px-4 border-b border-border shrink-0',
          'hover:bg-surface-muted transition-colors',
          'focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2',
          collapsed ? 'justify-center' : 'gap-2.5'
        )}
      >
        {/* Broadcast ripple motif — the signature icon */}
        <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-ink text-paper shrink-0 shadow-sm">
          <Radio className="w-4 h-4" aria-hidden="true" />
        </div>
        {!collapsed && (
          <span className="font-semibold text-ink text-[15px] tracking-tight truncate">
            {brandName}
          </span>
        )}
        <span className="sr-only">Back to {brandName} home</span>
      </Link>

      {/* Navigation items */}
      <nav className="flex-1 overflow-y-auto py-5 px-3" aria-label="Main navigation">
        <ul className="space-y-0.5">
          {navigation.map((item) => {
            const active = isActive(item)
            const Icon = NAV_ICONS[item.icon]
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    'group flex items-center gap-2.5 rounded-lg text-sm transition-colors duration-150',
                    collapsed ? 'justify-center p-2' : 'px-2 py-2',
                    active
                      ? 'bg-ink text-paper font-medium'
                      : 'text-foreground-muted font-medium hover:bg-surface-muted hover:text-foreground'
                  )}
                  title={collapsed ? item.label : undefined}
                >
                  <span
                    className={cn(
                      'flex items-center justify-center w-7 h-7 rounded-md shrink-0 transition-colors duration-150',
                      active ? 'bg-white/15' : 'group-hover:bg-surface-raised'
                    )}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  {!collapsed && (
                    <span className="truncate">{item.label}</span>
                  )}
                  {!collapsed && item.badge !== undefined && item.badge > 0 && (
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

      {/* Collapse toggle */}
      <div className="border-t border-border p-3 shrink-0">
        <button
          onClick={toggleCollapse}
          className={cn(
            'flex items-center gap-2.5 w-full rounded-lg text-sm font-medium',
            'text-foreground-muted hover:bg-surface-muted hover:text-foreground',
            'transition-colors duration-150',
            collapsed ? 'justify-center p-2' : 'px-2 py-2'
          )}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <span className="flex items-center justify-center w-7 h-7 rounded-md shrink-0">
            {collapsed ? (
              <PanelLeft className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </span>
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  )
}
