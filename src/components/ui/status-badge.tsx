import { cn } from '@/lib/utils'
import {
  ORDER_STATUS_DISPLAY,
  PAYMENT_STATUS_DISPLAY,
  OUTLET_STATUS_DISPLAY,
  BLOG_STATUS_DISPLAY,
  TICKET_STATUS_DISPLAY,
  ROLE_DISPLAY,
} from '@/lib/design-tokens'

// ---------------------------------------------------------------------------
// Status Badge — Blueprint Section 10.3
// Typed mapping from domain state to label + full static Tailwind classes
// ---------------------------------------------------------------------------

type StatusCategory =
  | 'order'
  | 'payment'
  | 'outlet'
  | 'blog'
  | 'ticket'
  | 'role'

type StatusBadgeProps = {
  status: string
  category: StatusCategory
  showDot?: boolean
  size?: 'sm' | 'md'
  className?: string
}

const STATUS_MAPS = {
  order: ORDER_STATUS_DISPLAY,
  payment: PAYMENT_STATUS_DISPLAY,
  outlet: OUTLET_STATUS_DISPLAY,
  blog: BLOG_STATUS_DISPLAY,
  ticket: TICKET_STATUS_DISPLAY,
  role: ROLE_DISPLAY,
} as const

export function StatusBadge({
  status,
  category,
  showDot = false,
  size = 'sm',
  className,
}: StatusBadgeProps) {
  const map = STATUS_MAPS[category] as Record<string, { label: string; className: string; dotColor?: string }>
  const config = map[status]

  // Safe neutral fallback for unknown states
  if (!config) {
    if (process.env.NODE_ENV === 'development') {
      console.warn(`StatusBadge: unknown ${category} status "${status}"`)
    }
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 border rounded-full font-medium',
          'border-slate-200 bg-slate-100 text-slate-600',
          size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm',
          className
        )}
      >
        {status.replace(/_/g, ' ')}
      </span>
    )
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 border rounded-full font-medium',
        config.className,
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm',
        className
      )}
    >
      {showDot && 'dotColor' in config && (
        <span
          className={cn('w-1.5 h-1.5 rounded-full shrink-0', (config as { dotColor: string }).dotColor)}
          aria-hidden="true"
        />
      )}
      {config.label}
    </span>
  )
}
