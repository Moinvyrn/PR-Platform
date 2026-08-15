'use client'

import { useActionState, useEffect, useId, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  createMediaPlatform,
  updateMediaPlatform,
  type MediaPlatformField,
} from '@/lib/actions/media-platforms'
import { idleActionState } from '@/lib/types/action-state'
import type { MediaPlatformOption } from '@/lib/dal/packages'

type Props = {
  mode: 'create' | 'edit'
  platform?: MediaPlatformOption
}

const inputBase =
  'w-full px-3 py-2 text-sm rounded-lg border bg-surface-raised text-foreground placeholder:text-foreground-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2'

const FIELD_ORDER: MediaPlatformField[] = ['name', 'region', 'category', 'logoUrl']

export function MediaPlatformForm({ mode, platform }: Props) {
  const router = useRouter()
  const action = mode === 'create' ? createMediaPlatform : updateMediaPlatform
  const [state, formAction, pending] = useActionState(action, idleActionState)

  const formRef = useRef<HTMLFormElement>(null)
  const errorSummaryRef = useRef<HTMLDivElement>(null)
  const uid = useId()

  useEffect(() => {
    if (state.status !== 'success') return
    router.push('/admin/media-platforms')
    router.refresh()
  }, [state.status, router])

  useEffect(() => {
    if (state.status !== 'error') return
    const firstInvalid = FIELD_ORDER.find((f) => state.fieldErrors?.[f]?.length)
    if (firstInvalid) {
      const el = formRef.current?.querySelector<HTMLElement>(`[data-field="${firstInvalid}"]`)
      el?.focus()
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    } else {
      errorSummaryRef.current?.focus()
    }
  }, [state])

  const errorFor = (f: MediaPlatformField) => state.fieldErrors?.[f]?.[0]
  const borderFor = (f: MediaPlatformField) => (errorFor(f) ? 'border-coral' : 'border-border')

  return (
    <form ref={formRef} action={formAction} className="space-y-6 max-w-2xl" noValidate>
      {mode === 'edit' && platform && <input type="hidden" name="id" value={platform.id} />}

      {state.status === 'error' && state.formError && (
        <div
          ref={errorSummaryRef}
          role="alert"
          tabIndex={-1}
          className="px-4 py-3 rounded-lg border border-coral/30 bg-coral-light text-sm text-ink"
        >
          {state.formError}
        </div>
      )}

      <fieldset className="space-y-5 p-6 rounded-xl border border-border bg-surface-raised">
        <legend className="px-2 text-sm font-semibold text-ink">Outlet details</legend>

        <div>
          <label htmlFor={`${uid}-name`} className="block text-sm font-medium text-foreground mb-1.5">
            Name <span className="text-coral" aria-hidden="true">*</span>
          </label>
          <input
            id={`${uid}-name`}
            data-field="name"
            name="name"
            type="text"
            required
            defaultValue={platform?.name ?? ''}
            aria-invalid={errorFor('name') ? true : undefined}
            className={`${inputBase} ${borderFor('name')}`}
          />
          <FieldError message={errorFor('name')} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${uid}-region`} className="block text-sm font-medium text-foreground mb-1.5">
              Region
            </label>
            <input
              id={`${uid}-region`}
              data-field="region"
              name="region"
              type="text"
              placeholder="e.g. Nigeria, United Kingdom, International"
              defaultValue={platform?.region ?? ''}
              aria-invalid={errorFor('region') ? true : undefined}
              className={`${inputBase} ${borderFor('region')}`}
            />
            <FieldError message={errorFor('region')} />
          </div>

          <div>
            <label htmlFor={`${uid}-category`} className="block text-sm font-medium text-foreground mb-1.5">
              Category
            </label>
            <input
              id={`${uid}-category`}
              data-field="category"
              name="category"
              type="text"
              placeholder="e.g. News, Business, Technology, Crypto"
              defaultValue={platform?.category ?? ''}
              aria-invalid={errorFor('category') ? true : undefined}
              className={`${inputBase} ${borderFor('category')}`}
            />
            <FieldError message={errorFor('category')} />
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-foreground mb-1.5">Logo</span>
          <div className="flex items-center gap-3">
            {platform?.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- admin-supplied URL, arbitrary host
              <img
                src={platform.logoUrl}
                alt=""
                className="w-11 h-11 rounded-lg border border-border object-contain bg-surface-muted p-1.5 shrink-0"
              />
            )}
            <input
              id={`${uid}-logo-file`}
              data-field="logoUrl"
              name="logoFile"
              type="file"
              accept="image/*"
              aria-invalid={errorFor('logoUrl') ? true : undefined}
              className={`${inputBase} ${borderFor('logoUrl')} py-1.5 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:bg-surface-muted file:text-sm file:font-medium file:text-foreground`}
            />
          </div>
          <p className="mt-1.5 text-xs text-foreground-muted">
            PNG or SVG, up to 2MB. Shown in the homepage outlet strip once uploaded.
          </p>
          <FieldError message={errorFor('logoUrl')} />

          <details className="mt-2">
            <summary className="text-xs text-foreground-muted cursor-pointer hover:text-foreground w-fit">
              Or paste a logo URL instead
            </summary>
            <input
              name="logoUrl"
              type="url"
              placeholder="https://…"
              defaultValue={platform?.logoUrl ?? ''}
              className={`${inputBase} border-border mt-2`}
            />
          </details>
        </div>
      </fieldset>

      <fieldset className="p-6 rounded-xl border border-border bg-surface-raised shadow-xs">
        <legend className="px-2 text-sm font-semibold text-ink">Verified Media Network</legend>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            name="isVerified"
            defaultChecked={platform?.isVerified ?? false}
            className="mt-0.5 w-4 h-4 rounded border-border accent-green focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          />
          <span>
            <span className="block text-sm font-medium text-foreground">
              Part of the PressCo Verified Media Network
            </span>
            <span className="block text-sm text-foreground-muted">
              Shows a verified badge beside this outlet on public package pages. Only tick this
              where there is a confirmed relationship or publication access.
            </span>
          </span>
        </label>
      </fieldset>

      <div className="flex items-center justify-end gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center px-5 py-2.5 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors disabled:opacity-60 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {pending ? 'Saving…' : mode === 'create' ? 'Add outlet' : 'Save changes'}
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
