import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Page Header — Blueprint Section 8.6
// Renders h1 (not h2), with optional back link and actions slot
// ---------------------------------------------------------------------------

type PageHeaderProps = {
  title: string
  subtitle?: string
  backHref?: string
  backLabel?: string
  actions?: React.ReactNode
  className?: string
}

export function PageHeader({
  title,
  subtitle,
  backHref,
  backLabel = 'Back',
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn('space-y-1', className)}>
      {/* Back link */}
      {backHref && (
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-sm text-foreground-muted hover:text-foreground transition-colors mb-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{backLabel}</span>
        </Link>
      )}

      {/* Title row */}
      <div className="flex items-start justify-between gap-6 flex-wrap">
        <div className="space-y-1.5 min-w-0">
          <h1 className="text-[28px] leading-tight font-semibold text-ink tracking-tight text-balance">
            {title}
          </h1>
          {subtitle && (
            <p className="text-[15px] text-foreground-muted text-pretty">
              {subtitle}
            </p>
          )}
        </div>

        {/* Actions */}
        {actions && (
          <div className="flex items-center gap-2 shrink-0 flex-wrap pt-1">
            {actions}
          </div>
        )}
      </div>
    </div>
  )
}
