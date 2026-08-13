'use client'

import { useActionState, useEffect, useId, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { FileText, Link2, Loader2, Paperclip, X } from 'lucide-react'
import { submitMaterials, type SubmissionField } from '@/lib/actions/submissions'
import { idleActionState } from '@/lib/types/action-state'

type Props = {
  orderId: string
  submissionType: 'has_release' | 'needs_writing' | 'needs_editing' | null
  publicationTitle: string | null
  additionalInstructions: string | null
  extraRequirements: string | null
  isRevision: boolean
}

const inputBase =
  'w-full px-3 py-2 text-sm rounded-lg border bg-surface-raised text-foreground placeholder:text-foreground-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2'

const FIELD_ORDER: SubmissionField[] = [
  'publicationTitle',
  'pressReleaseBody',
  'googleDocUrl',
  'preferredPublicationDate',
  'additionalInstructions',
  'extraRequirements',
]

export function SubmissionForm({
  orderId,
  submissionType,
  publicationTitle,
  additionalInstructions,
  extraRequirements,
  isRevision,
}: Props) {
  const router = useRouter()
  const [state, action, pending] = useActionState(submitMaterials, idleActionState)
  const formRef = useRef<HTMLFormElement>(null)
  const summaryRef = useRef<HTMLDivElement>(null)
  const uid = useId()

  const [mode, setMode] = useState<'text' | 'link'>('text')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])

  function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    setSelectedFiles((prev) => {
      const next = [...prev, ...Array.from(files)]
      // A file input's FileList is replaced (not merged) on every selection,
      // so accumulating across multiple picks needs a rebuilt DataTransfer.
      const transfer = new DataTransfer()
      next.forEach((f) => transfer.items.add(f))
      if (fileInputRef.current) fileInputRef.current.files = transfer.files
      return next
    })
  }

  function removeFile(index: number) {
    setSelectedFiles((prev) => {
      const next = prev.filter((_, i) => i !== index)
      // Keep the underlying <input> in sync so the removed file is not submitted.
      const transfer = new DataTransfer()
      next.forEach((f) => transfer.items.add(f))
      if (fileInputRef.current) fileInputRef.current.files = transfer.files
      return next
    })
  }

  useEffect(() => {
    if (state.status !== 'success') return
    router.push(`/dashboard/orders/${orderId}`)
    router.refresh()
  }, [state.status, router, orderId])

  useEffect(() => {
    if (state.status !== 'error') return
    const first = FIELD_ORDER.find((f) => state.fieldErrors?.[f]?.length)
    if (first) {
      const el = formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)
      el?.focus()
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    } else {
      summaryRef.current?.focus()
    }
  }, [state])

  const errorFor = (f: SubmissionField) => state.fieldErrors?.[f]?.[0]
  const borderFor = (f: SubmissionField) => (errorFor(f) ? 'border-coral' : 'border-border')

  const needsWriting = submissionType === 'needs_writing'

  return (
    <form ref={formRef} action={action} className="space-y-6" noValidate>
      <input type="hidden" name="orderId" value={orderId} />

      {state.status === 'error' && state.formError && (
        <div
          ref={summaryRef}
          role="alert"
          tabIndex={-1}
          className="px-4 py-3 rounded-lg border border-coral/30 bg-coral-light text-sm text-ink"
        >
          {state.formError}
        </div>
      )}

      <fieldset className="space-y-5 p-6 rounded-xl border border-border bg-surface-raised">
        <legend className="px-2 text-sm font-semibold text-ink">
          {needsWriting ? 'Your brief' : 'Your press release'}
        </legend>

        <div>
          <label
            htmlFor={`${uid}-title`}
            className="block text-sm font-medium text-foreground mb-1.5"
          >
            Story title or headline
          </label>
          <input
            id={`${uid}-title`}
            data-field="publicationTitle"
            name="publicationTitle"
            type="text"
            defaultValue={publicationTitle ?? ''}
            placeholder="e.g. Fintech startup raises $2M seed round"
            aria-invalid={errorFor('publicationTitle') ? true : undefined}
            className={`${inputBase} ${borderFor('publicationTitle')}`}
          />
          <FieldError message={errorFor('publicationTitle')} />
        </div>

        {/* Text vs link toggle */}
        <div>
          <span className="block text-sm font-medium text-foreground mb-2">
            How would you like to send it?
          </span>
          <div className="flex gap-2 mb-4">
            <button
              type="button"
              onClick={() => setMode('text')}
              aria-pressed={mode === 'text'}
              className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                mode === 'text'
                  ? 'border-green/50 bg-green/5 text-ink'
                  : 'border-border text-foreground-muted hover:bg-surface-muted'
              }`}
            >
              <FileText className="w-4 h-4" aria-hidden="true" />
              Paste text
            </button>
            <button
              type="button"
              onClick={() => setMode('link')}
              aria-pressed={mode === 'link'}
              className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                mode === 'link'
                  ? 'border-green/50 bg-green/5 text-ink'
                  : 'border-border text-foreground-muted hover:bg-surface-muted'
              }`}
            >
              <Link2 className="w-4 h-4" aria-hidden="true" />
              Share a link
            </button>
          </div>

          {/* Both inputs stay mounted so switching never loses typed content. */}
          <div className={mode === 'text' ? '' : 'hidden'}>
            <label htmlFor={`${uid}-body`} className="sr-only">
              {needsWriting ? 'Brief' : 'Press release text'}
            </label>
            <textarea
              id={`${uid}-body`}
              data-field="pressReleaseBody"
              name="pressReleaseBody"
              rows={14}
              maxLength={50000}
              placeholder={
                needsWriting
                  ? 'Tell us what to write about — key facts, quotes, dates, links, and who to mention…'
                  : 'Paste your full press release here…'
              }
              aria-invalid={errorFor('pressReleaseBody') ? true : undefined}
              className={`${inputBase} ${borderFor('pressReleaseBody')} resize-y font-sans leading-relaxed`}
            />
            <FieldError message={errorFor('pressReleaseBody')} />
          </div>

          <div className={mode === 'link' ? '' : 'hidden'}>
            <label htmlFor={`${uid}-link`} className="sr-only">
              Document link
            </label>
            <input
              id={`${uid}-link`}
              data-field="googleDocUrl"
              name="googleDocUrl"
              type="url"
              placeholder="https://docs.google.com/document/d/…"
              aria-invalid={errorFor('googleDocUrl') ? true : undefined}
              aria-describedby={`${uid}-link-hint`}
              className={`${inputBase} ${borderFor('googleDocUrl')}`}
            />
            <p id={`${uid}-link-hint`} className="mt-1.5 text-xs text-foreground-muted">
              Google Docs, Dropbox, or any shareable link. Make sure anyone with the
              link can view it.
            </p>
            <FieldError message={errorFor('googleDocUrl')} />
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-5 p-6 rounded-xl border border-border bg-surface-raised">
        <legend className="px-2 text-sm font-semibold text-ink">Preferences</legend>

        <div>
          <label
            htmlFor={`${uid}-date`}
            className="block text-sm font-medium text-foreground mb-1.5"
          >
            Preferred publication date
          </label>
          <input
            id={`${uid}-date`}
            data-field="preferredPublicationDate"
            name="preferredPublicationDate"
            type="date"
            aria-invalid={errorFor('preferredPublicationDate') ? true : undefined}
            className={`${inputBase} ${borderFor('preferredPublicationDate')} max-w-xs`}
          />
          <FieldError message={errorFor('preferredPublicationDate')} />
        </div>

        <div>
          <label
            htmlFor={`${uid}-notes`}
            className="block text-sm font-medium text-foreground mb-1.5"
          >
            Notes for our editors
          </label>
          <textarea
            id={`${uid}-notes`}
            data-field="additionalInstructions"
            name="additionalInstructions"
            rows={3}
            maxLength={2000}
            defaultValue={additionalInstructions ?? ''}
            placeholder="Embargo dates, tone, key messages, links to include…"
            aria-invalid={errorFor('additionalInstructions') ? true : undefined}
            className={`${inputBase} ${borderFor('additionalInstructions')} resize-y`}
          />
          <FieldError message={errorFor('additionalInstructions')} />
        </div>
      </fieldset>

      {/* Catch-all for anything this form cannot accept. Kept as its own
          section so it reads as an invitation, not a footnote. */}
      <fieldset className="space-y-3 p-6 rounded-xl border border-green/40 bg-green/5">
        <legend className="px-2 text-sm font-semibold text-ink">
          Anything else to send us?
        </legend>

        <p className="text-sm text-foreground leading-relaxed">
          Have images, a logo, video, charts, or anything else that should go
          with your release? Attach the files below.
        </p>

        <div data-field="files">
          <label
            htmlFor={`${uid}-files`}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-dashed border-border bg-surface-raised text-sm font-medium text-foreground-muted hover:bg-surface-muted hover:text-foreground cursor-pointer transition-colors"
          >
            <Paperclip className="w-4 h-4" aria-hidden="true" />
            Attach files
          </label>
          <input
            ref={fileInputRef}
            id={`${uid}-files`}
            name="files"
            type="file"
            multiple
            onChange={(e) => addFiles(e.target.files)}
            className="sr-only"
          />

          {selectedFiles.length > 0 && (
            <ul className="mt-2 space-y-1.5">
              {selectedFiles.map((file, index) => (
                <li
                  key={`${file.name}-${index}`}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-border bg-surface-raised text-sm"
                >
                  <span className="truncate text-foreground">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    className="shrink-0 inline-flex items-center justify-center w-6 h-6 rounded-md text-foreground-muted hover:text-coral hover:bg-coral-light transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="sr-only">Remove {file.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <label htmlFor={`${uid}-extra`} className="sr-only">
          Anything you couldn&rsquo;t attach, or extra notes
        </label>
        <textarea
          id={`${uid}-extra`}
          data-field="extraRequirements"
          name="extraRequirements"
          rows={4}
          maxLength={5000}
          defaultValue={extraRequirements ?? ''}
          placeholder="e.g. There's also a launch video too large to attach here — I'll email a link separately."
          aria-invalid={errorFor('extraRequirements') ? true : undefined}
          aria-describedby={`${uid}-extra-hint`}
          className={`${inputBase} ${borderFor('extraRequirements')} resize-y bg-surface-raised`}
        />
        <p id={`${uid}-extra-hint`} className="text-xs text-foreground-muted">
          Optional. For anything you couldn&rsquo;t attach above, or notes about what you sent.
        </p>
        <FieldError message={errorFor('extraRequirements')} />
      </fieldset>

      <div className="flex items-center justify-end gap-3">
        <Link
          href={`/dashboard/orders/${orderId}`}
          className="px-4 py-2.5 text-sm font-medium text-foreground-muted border border-border rounded-lg hover:bg-surface-muted hover:text-foreground transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors disabled:opacity-60 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {pending && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
          {pending
            ? 'Submitting…'
            : isRevision
              ? 'Resubmit for review'
              : 'Submit for review'}
        </button>
      </div>
    </form>
  )
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p role="alert" className="mt-1.5 text-sm text-coral">
      {message}
    </p>
  )
}
