'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { Eye, EyeOff, Pencil } from 'lucide-react'
import { toggleMediaPlatformActive } from '@/lib/actions/media-platforms'
import { idleActionState } from '@/lib/types/action-state'

type Props = {
  id: string
  name: string
  isActive: boolean
}

const iconButton =
  'inline-flex items-center justify-center w-8 h-8 rounded-lg text-foreground-muted hover:text-foreground hover:bg-surface-muted transition-colors disabled:opacity-50 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2'

export function MediaPlatformRowActions({ id, name, isActive }: Props) {
  const [state, action, pending] = useActionState(toggleMediaPlatformActive, idleActionState)

  return (
    <div className="flex items-center justify-end gap-1">
      {state.status === 'error' && (
        <span role="alert" className="text-xs text-coral mr-2">
          {state.formError}
        </span>
      )}

      <form action={action} className="contents">
        <input type="hidden" name="id" value={id} />
        <button
          type="submit"
          disabled={pending}
          className={iconButton}
          title={isActive ? `Deactivate ${name}` : `Activate ${name}`}
        >
          {isActive ? (
            <Eye className="w-4 h-4" aria-hidden="true" />
          ) : (
            <EyeOff className="w-4 h-4" aria-hidden="true" />
          )}
          <span className="sr-only">{isActive ? `Deactivate ${name}` : `Activate ${name}`}</span>
        </button>
      </form>

      <Link
        href={`/admin/media-platforms/${id}/edit`}
        className={iconButton}
        title={`Edit ${name}`}
      >
        <Pencil className="w-4 h-4" aria-hidden="true" />
        <span className="sr-only">Edit {name}</span>
      </Link>
    </div>
  )
}
