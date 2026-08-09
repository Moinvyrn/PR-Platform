import type { OrderStatus } from '@/lib/dal/orders'
import { STATUS_LABELS } from '@/lib/dal/customer-orders'
import { cn } from '@/lib/utils'

/** Visual tone per status — no raw status strings appear in page components. */
const TONE: Record<OrderStatus, string> = {
  pending_payment: 'bg-coral-light border-coral/30 text-coral',
  payment_received: 'bg-green-light border-green/30 text-green',
  submission_required: 'bg-gold/10 border-gold/30 text-gold-dark',
  submitted: 'bg-surface-muted border-border text-foreground-muted',
  under_review: 'bg-surface-muted border-border text-foreground-muted',
  revision_requested: 'bg-coral-light border-coral/30 text-coral',
  approved: 'bg-green-light border-green/30 text-green',
  scheduled: 'bg-gold/10 border-gold/30 text-gold-dark',
  distribution_in_progress: 'bg-gold/10 border-gold/30 text-gold-dark',
  partially_published: 'bg-gold/10 border-gold/30 text-gold-dark',
  completed: 'bg-green-light border-green/30 text-green',
  cancelled: 'bg-surface-muted border-border text-foreground-muted',
  refunded: 'bg-surface-muted border-border text-foreground-muted',
}

export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-medium whitespace-nowrap',
        TONE[status],
        className
      )}
    >
      {STATUS_LABELS[status]}
    </span>
  )
}
