'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

type AccordionItemProps = {
  title: React.ReactNode
  children: React.ReactNode
  defaultOpen?: boolean
}

/** A single expand/collapse row. Generalised from the FAQ page's original
 *  inline implementation so other sections (e.g. a numbered benefits list)
 *  can reuse the same interaction without duplicating it. */
export function AccordionItem({ title, children, defaultOpen = false }: AccordionItemProps) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div className="border-b border-border last:border-0">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-start justify-between gap-4 w-full py-5 text-left group"
        aria-expanded={open}
      >
        <span className="text-sm font-medium text-ink group-hover:text-green transition-colors">
          {title}
        </span>
        <ChevronDown
          className={cn(
            'w-4 h-4 text-foreground-muted shrink-0 mt-0.5 transition-transform duration-200',
            open && 'rotate-180'
          )}
        />
      </button>
      {open && (
        <div className="pb-5 pr-8 animate-in slide-in-from-top-1 duration-200">
          {typeof children === 'string' ? (
            <p className="text-sm text-foreground-muted leading-relaxed">{children}</p>
          ) : (
            children
          )}
        </div>
      )}
    </div>
  )
}

/** The bordered card that groups a set of AccordionItems, matching the FAQ page's styling. */
export function AccordionGroup({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('rounded-xl border border-border bg-surface-raised px-6', className)}>
      {children}
    </div>
  )
}
