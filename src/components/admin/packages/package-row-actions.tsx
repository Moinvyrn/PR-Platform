'use client'

import { useActionState, useRef, useState } from 'react'
import Link from 'next/link'
import {
  Archive,
  Eye,
  EyeOff,
  Pencil,
  RotateCcw,
  Star,
  StarOff,
} from 'lucide-react'
import {
  archivePackage,
  restorePackage,
  togglePackageFlag,
} from '@/lib/actions/packages'
import { idleActionState } from '@/lib/types/action-state'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'

type Props = {
  id: string
  name: string
  isActive: boolean
  isFeatured: boolean
  isArchived: boolean
}

const iconButton =
  'inline-flex items-center justify-center w-8 h-8 rounded-lg text-foreground-muted hover:text-foreground hover:bg-surface-muted transition-colors disabled:opacity-50 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2'

export function PackageRowActions({ id, name, isActive, isFeatured, isArchived }: Props) {
  const [flagState, flagAction, flagPending] = useActionState(togglePackageFlag, idleActionState)
  const [archiveState, archiveAction, archivePending] = useActionState(archivePackage, idleActionState)
  const [restoreState, restoreAction, restorePending] = useActionState(restorePackage, idleActionState)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const archiveFormRef = useRef<HTMLFormElement>(null)

  // Close the dialog once the archive action reports back. Adjusting state
  // during render avoids a cascading-render sync effect.
  const [lastArchiveStatus, setLastArchiveStatus] = useState(archiveState.status)
  if (lastArchiveStatus !== archiveState.status) {
    setLastArchiveStatus(archiveState.status)
    if (archiveState.status !== 'idle') setConfirmOpen(false)
  }

  const error =
    flagState.status === 'error'
      ? flagState.formError
      : archiveState.status === 'error'
        ? archiveState.formError
        : restoreState.status === 'error'
          ? restoreState.formError
          : undefined

  if (isArchived) {
    return (
      <div className="flex items-center justify-end gap-1">
        {error && (
          <span role="alert" className="text-xs text-coral mr-2">
            {error}
          </span>
        )}
        <form action={restoreAction}>
          <input type="hidden" name="id" value={id} />
          <button
            type="submit"
            disabled={restorePending}
            className={iconButton}
            title={`Restore ${name}`}
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span className="sr-only">
              {restorePending ? `Restoring ${name}` : `Restore ${name}`}
            </span>
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-end gap-1">
      {error && (
        <span role="alert" className="text-xs text-coral mr-2">
          {error}
        </span>
      )}

      <form action={flagAction} className="contents">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="flag" value="isFeatured" />
        <button
          type="submit"
          disabled={flagPending}
          className={iconButton}
          title={isFeatured ? `Remove popular badge from ${name}` : `Mark ${name} popular`}
        >
          {isFeatured ? (
            <Star className="w-4 h-4 text-green fill-green" aria-hidden="true" />
          ) : (
            <StarOff className="w-4 h-4" aria-hidden="true" />
          )}
          <span className="sr-only">
            {isFeatured ? `Remove popular badge from ${name}` : `Mark ${name} popular`}
          </span>
        </button>
      </form>

      <form action={flagAction} className="contents">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="flag" value="isActive" />
        <button
          type="submit"
          disabled={flagPending}
          className={iconButton}
          title={isActive ? `Hide ${name} from the public site` : `Show ${name} on the public site`}
        >
          {isActive ? (
            <Eye className="w-4 h-4" aria-hidden="true" />
          ) : (
            <EyeOff className="w-4 h-4" aria-hidden="true" />
          )}
          <span className="sr-only">
            {isActive ? `Hide ${name} from the public site` : `Show ${name} on the public site`}
          </span>
        </button>
      </form>

      <Link
        href={`/admin/packages/${id}/edit`}
        className={iconButton}
        title={`Edit ${name}`}
      >
        <Pencil className="w-4 h-4" aria-hidden="true" />
        <span className="sr-only">Edit {name}</span>
      </Link>

      <button
        type="button"
        onClick={() => setConfirmOpen(true)}
        disabled={archivePending}
        className={`${iconButton} hover:text-coral`}
        title={`Archive ${name}`}
      >
        <Archive className="w-4 h-4" aria-hidden="true" />
        <span className="sr-only">Archive {name}</span>
      </button>

      {/* Submitted by the dialog rather than a direct click (blueprint 11.5:
          never delete on the first click). */}
      <form ref={archiveFormRef} action={archiveAction} className="hidden">
        <input type="hidden" name="id" value={id} />
      </form>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        tone="danger"
        title={`Archive "${name}"?`}
        description={`It will be removed from the public catalogue immediately. Existing orders keep their purchased details, and you can restore it later from the Archived filter.`}
        confirmLabel="Archive package"
        pendingLabel="Archiving…"
        pending={archivePending}
        onConfirm={() => archiveFormRef.current?.requestSubmit()}
      />
    </div>
  )
}
