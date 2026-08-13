'use client'

import { useCallback, useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, X } from 'lucide-react'

type ConfirmTone = 'danger' | 'default'

type ConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  confirmLabel?: string
  pendingLabel?: string
  cancelLabel?: string
  closeLabel?: string
  tone?: ConfirmTone
  pending?: boolean
  onConfirm: () => void
  /** Optional extra body content, e.g. a required note field. */
  children?: React.ReactNode
}

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])'

/**
 * Confirmation dialog implementing the blueprint Section 11.4 overlay contract:
 * portal, role="dialog" + aria-modal, labelled title/description, initial focus,
 * Tab/Shift+Tab trap, Escape to close, true-backdrop-click only, background
 * inert, body scroll lock that restores the prior style, focus restoration,
 * overscroll containment, safe-area insets, and reduced-motion support.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  pendingLabel,
  cancelLabel = 'Cancel',
  closeLabel = 'Close dialog',
  tone = 'default',
  pending = false,
  onConfirm,
  children,
}: ConfirmDialogProps) {
  const titleId = useId()
  const descriptionId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  // Tracks whether the pointer press *started* on the backdrop, so a drag that
  // began inside the panel never closes the dialog.
  const backdropPressRef = useRef(false)

  const close = useCallback(() => {
    if (!pending) onOpenChange(false)
  }, [onOpenChange, pending])

  // Remember the opener and restore focus to it on close.
  useEffect(() => {
    if (open) {
      openerRef.current = document.activeElement as HTMLElement | null
      return
    }
    openerRef.current?.focus?.()
    openerRef.current = null
  }, [open])

  // Move focus to the primary action once the panel is mounted.
  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => confirmRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [open])

  // Lock body scroll, preserving whatever the previous inline value was.
  useEffect(() => {
    if (!open) return
    const { overflow, paddingRight } = document.body.style
    const scrollbar = window.innerWidth - document.documentElement.clientWidth

    document.body.style.overflow = 'hidden'
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`

    return () => {
      document.body.style.overflow = overflow
      document.body.style.paddingRight = paddingRight
    }
  }, [open])

  // Escape to dismiss, plus a Tab/Shift+Tab focus trap.
  useEffect(() => {
    if (!open) return

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        close()
        return
      }
      if (event.key !== 'Tab') return

      const panel = panelRef.current
      if (!panel) return

      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE)
      ).filter((el) => el.offsetParent !== null || el === document.activeElement)
      if (focusable.length === 0) {
        event.preventDefault()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement

      if (event.shiftKey && (active === first || !panel.contains(active))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    return () => document.removeEventListener('keydown', onKeyDown, true)
  }, [open, close])

  // `open` is false during SSR, so the portal only ever runs on the client.
  if (!open || typeof document === 'undefined') return null

  const confirmClasses =
    tone === 'danger'
      ? 'bg-coral text-white hover:bg-coral/90 focus-visible:outline-coral'
      : 'bg-accent text-ink hover:bg-accent/90 focus-visible:outline-accent'

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overlay-enter"
      style={{
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
        paddingTop: 'max(1rem, env(safe-area-inset-top))',
      }}
      onMouseDown={(event) => {
        backdropPressRef.current = event.target === event.currentTarget
      }}
      onMouseUp={(event) => {
        if (backdropPressRef.current && event.target === event.currentTarget) close()
        backdropPressRef.current = false
      }}
    >
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" aria-hidden="true" />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className="relative w-full max-w-md overflow-y-auto overscroll-contain rounded-xl border border-border bg-surface-raised shadow-lg dialog-enter"
        style={{ maxHeight: 'calc(100dvh - 2rem)' }}
      >
        <div className="flex items-start gap-4 p-6">
          {tone === 'danger' && (
            <div
              className="flex items-center justify-center w-10 h-10 rounded-lg bg-coral/10 shrink-0"
              aria-hidden="true"
            >
              <AlertTriangle className="w-5 h-5 text-coral" />
            </div>
          )}

          <div className="flex-1 min-w-0">
            <h2 id={titleId} className="text-base font-semibold text-ink pr-6">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="mt-2 text-sm text-foreground-muted leading-relaxed">
                {description}
              </p>
            )}
            {children}
          </div>

          <button
            type="button"
            onClick={close}
            disabled={pending}
            aria-label={closeLabel}
            className="absolute top-4 right-4 p-1 rounded-md text-foreground-muted hover:text-foreground hover:bg-surface-muted disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border bg-surface-muted/40">
          <button
            type="button"
            onClick={close}
            disabled={pending}
            className="px-4 py-2 text-sm font-medium text-foreground-muted rounded-lg hover:bg-surface-muted hover:text-foreground disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {cancelLabel}
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            disabled={pending}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${confirmClasses}`}
          >
            {pending ? (pendingLabel ?? 'Working…') : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
