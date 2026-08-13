'use client'

import { useActionState } from 'react'
import { toggleCategoryActive } from '@/lib/actions/media-platforms'
import { idleActionState } from '@/lib/types/action-state'

type Props = {
  category: string
  /** Whether to activate (true) or deactivate (false) every outlet in this category. */
  activate: boolean
}

export function CategoryBulkToggle({ category, activate }: Props) {
  const [state, action, pending] = useActionState(toggleCategoryActive, idleActionState)

  return (
    <form action={action} className="inline-flex items-center gap-2">
      <input type="hidden" name="category" value={category} />
      <input type="hidden" name="active" value={activate ? 'true' : 'false'} />
      <button
        type="submit"
        disabled={pending}
        className="text-xs font-medium text-foreground-muted hover:text-foreground underline underline-offset-2 disabled:opacity-50 disabled:pointer-events-none"
      >
        {pending ? 'Working…' : activate ? 'Activate all' : 'Deactivate all'}
      </button>
      {state.status === 'error' && (
        <span role="alert" className="text-xs text-coral">
          {state.formError}
        </span>
      )}
    </form>
  )
}
