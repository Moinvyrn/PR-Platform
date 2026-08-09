import { cn } from '@/lib/utils'
import { FileX, type LucideIcon } from 'lucide-react'

// ---------------------------------------------------------------------------
// Empty State — Blueprint Section 10.4
// Explains what happened and the next action, never generic
// ---------------------------------------------------------------------------

type EmptyStateProps = {
  icon?: LucideIcon
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}

export function EmptyState({
  icon: Icon = FileX,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center py-16 px-6 text-center',
        className
      )}
    >
      <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-surface-muted mb-4">
        <Icon className="w-7 h-7 text-foreground-muted" />
      </div>
      <h3 className="text-base font-semibold text-foreground mb-1">
        {title}
      </h3>
      {description && (
        <p className="text-sm text-foreground-muted max-w-sm mb-4">
          {description}
        </p>
      )}
      {action && <div>{action}</div>}
    </div>
  )
}
