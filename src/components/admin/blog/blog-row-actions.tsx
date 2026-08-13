'use client'

import { useActionState, useRef, useState } from 'react'
import Link from 'next/link'
import { Loader2, Pencil, Send, Trash2, Undo2 } from 'lucide-react'
import { changeBlogPostStatus, deleteBlogPost } from '@/lib/actions/blog'
import { idleActionState } from '@/lib/types/action-state'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import type { BlogPostListItem } from '@/lib/dal/blog'

type Props = {
  post: Pick<BlogPostListItem, 'id' | 'title' | 'status'>
}

const NEXT_STATUS: Record<BlogPostListItem['status'], { label: string; to: BlogPostListItem['status'] } | null> = {
  draft: { label: 'Publish', to: 'published' },
  scheduled: { label: 'Publish now', to: 'published' },
  published: { label: 'Unpublish', to: 'unpublished' },
  unpublished: { label: 'Republish', to: 'published' },
}

const iconButton =
  'inline-flex items-center justify-center w-8 h-8 rounded-lg text-foreground-muted hover:text-foreground hover:bg-surface-muted transition-colors disabled:opacity-50 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2'

export function BlogRowActions({ post }: Props) {
  const [statusState, statusAction, statusPending] = useActionState(changeBlogPostStatus, idleActionState)
  const [deleteState, deleteAction, deletePending] = useActionState(deleteBlogPost, idleActionState)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const deleteFormRef = useRef<HTMLFormElement>(null)

  const next = NEXT_STATUS[post.status]

  return (
    <div className="flex items-center justify-end gap-1">
      {statusState.status === 'error' && (
        <span role="alert" className="text-xs text-coral mr-2">
          {statusState.formError}
        </span>
      )}
      {deleteState.status === 'error' && (
        <span role="alert" className="text-xs text-coral mr-2">
          {deleteState.formError}
        </span>
      )}

      {next && (
        <form action={statusAction} className="contents">
          <input type="hidden" name="id" value={post.id} />
          <input type="hidden" name="status" value={next.to} />
          <button
            type="submit"
            disabled={statusPending}
            className={iconButton}
            title={`${next.label} "${post.title}"`}
          >
            {statusPending ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : next.to === 'published' ? (
              <Send className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Undo2 className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="sr-only">{next.label}</span>
          </button>
        </form>
      )}

      <Link href={`/admin/blog/${post.id}/edit`} className={iconButton} title={`Edit "${post.title}"`}>
        <Pencil className="w-4 h-4" aria-hidden="true" />
        <span className="sr-only">Edit {post.title}</span>
      </Link>

      <button
        type="button"
        onClick={() => setConfirmOpen(true)}
        className={`${iconButton} hover:text-coral hover:bg-coral-light`}
        title={`Delete "${post.title}"`}
      >
        <Trash2 className="w-4 h-4" aria-hidden="true" />
        <span className="sr-only">Delete {post.title}</span>
      </button>

      <form ref={deleteFormRef} action={deleteAction}>
        <input type="hidden" name="id" value={post.id} />
      </form>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        tone="danger"
        title={`Delete "${post.title}"?`}
        description="This permanently removes the post. There's no undo — if you just want it off the site, unpublish it instead."
        confirmLabel="Delete post"
        pendingLabel="Deleting…"
        pending={deletePending}
        onConfirm={() => deleteFormRef.current?.requestSubmit()}
      />
    </div>
  )
}
