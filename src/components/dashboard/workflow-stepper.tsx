import { Check } from 'lucide-react'
import { WORKFLOW_STEPS, stepIndexForStatus } from '@/lib/dal/customer-orders'
import type { OrderStatus } from '@/lib/dal/orders'

/**
 * Six-stage progress indicator. Several order statuses collapse into one visible
 * stage, so the customer sees a stable journey rather than internal states.
 *
 * Six labelled steps need roughly 576px, which no phone has. Below `sm` this
 * becomes a compact progress bar naming only the current stage; the full
 * stepper returns once there is room for it.
 */
export function WorkflowStepper({ status }: { status: OrderStatus }) {
  const current = stepIndexForStatus(status)
  const halted = status === 'cancelled' || status === 'refunded'
  const total = WORKFLOW_STEPS.length
  const currentStep = WORKFLOW_STEPS[current]

  return (
    <>
      {/* Compact — phones */}
      <div className="sm:hidden">
        <div className="flex items-baseline justify-between gap-3 mb-2">
          <p className="text-sm font-semibold text-ink">
            {halted ? 'Order closed' : currentStep?.label}
          </p>
          {!halted && (
            <p className="text-xs text-foreground-muted tabular-nums shrink-0">
              Step {current + 1} of {total}
            </p>
          )}
        </div>

        <div
          className="h-2 rounded-full bg-surface-muted overflow-hidden"
          role="progressbar"
          aria-valuenow={halted ? 0 : current + 1}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-label="Order progress"
        >
          <div
            className={`h-full rounded-full transition-all ${halted ? 'bg-foreground-muted' : 'bg-green'}`}
            style={{ width: `${halted ? 100 : ((current + 1) / total) * 100}%` }}
          />
        </div>

        {!halted && current + 1 < total && (
          <p className="mt-2 text-xs text-foreground-muted">
            Next: {WORKFLOW_STEPS[current + 1].label}
          </p>
        )}
      </div>

      {/* Full stepper — small screens and up */}
      <ol
        className="hidden sm:flex items-start gap-1"
        aria-label="Order progress"
      >
        {WORKFLOW_STEPS.map((step, index) => {
          const done = !halted && index < current
          const active = !halted && index === current

          return (
            <li key={step.key} className="flex-1 min-w-0">
              <div className="flex items-center gap-1">
                <span
                  className={`flex items-center justify-center w-7 h-7 shrink-0 rounded-full text-xs font-semibold tabular-nums transition-colors ${
                    done
                      ? 'bg-green text-white'
                      : active
                        ? 'bg-ink text-paper'
                        : 'bg-surface-muted text-foreground-muted'
                  }`}
                  aria-hidden="true"
                >
                  {done ? <Check className="w-4 h-4" /> : index + 1}
                </span>
                {index < WORKFLOW_STEPS.length - 1 && (
                  <span
                    className={`h-0.5 flex-1 rounded-full ${done ? 'bg-green' : 'bg-surface-muted'}`}
                    aria-hidden="true"
                  />
                )}
              </div>
              <span
                className={`block mt-2 text-xs leading-tight pr-2 ${
                  active ? 'font-semibold text-ink' : 'text-foreground-muted'
                }`}
              >
                {step.label}
                {active && <span className="sr-only"> (current stage)</span>}
              </span>
            </li>
          )
        })}
      </ol>
    </>
  )
}
