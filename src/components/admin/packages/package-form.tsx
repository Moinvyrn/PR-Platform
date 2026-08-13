'use client'

import { useActionState, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Plus, X } from 'lucide-react'
import { createPackage, updatePackage, type PackageField } from '@/lib/actions/packages'
import { idleActionState } from '@/lib/types/action-state'
import type {
  CategoryOption,
  MediaPlatformOption,
  PackageDetail,
} from '@/lib/dal/packages'
import { slugify } from '@/lib/utils'

type Props = {
  mode: 'create' | 'edit'
  categories: CategoryOption[]
  platforms: MediaPlatformOption[]
  package?: PackageDetail
}

const CURRENCIES = ['NGN', 'USD', 'GBP', 'EUR'] as const

const inputBase =
  'w-full px-3 py-2 text-sm rounded-lg border bg-surface-raised text-foreground placeholder:text-foreground-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2'

/** Field order drives which invalid control receives focus after a failure. */
const FIELD_ORDER: PackageField[] = [
  'name',
  'slug',
  'categoryId',
  'description',
  'priceCents',
  'discountedPriceCents',
  'currency',
  'deliveryDaysMin',
  'deliveryDaysMax',
  'targetRegion',
  'industry',
  'features',
  'guaranteeText',
  'outletIds',
]

export function PackageForm({ mode, categories, platforms, package: pkg }: Props) {
  const router = useRouter()
  const action = mode === 'create' ? createPackage : updatePackage
  const [state, formAction, pending] = useActionState(action, idleActionState)

  const formRef = useRef<HTMLFormElement>(null)
  const errorSummaryRef = useRef<HTMLDivElement>(null)
  const uid = useId()

  // Slug auto-fills from the name until the user edits it directly.
  const [name, setName] = useState(pkg?.name ?? '')
  const [slug, setSlug] = useState(pkg?.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(mode === 'edit')

  const [features, setFeatures] = useState<string[]>(
    pkg?.features?.length ? pkg.features : ['']
  )
  const [selectedOutlets, setSelectedOutlets] = useState<Set<string>>(
    new Set(pkg?.outlets.map((o) => o.id) ?? [])
  )
  const [outletQuery, setOutletQuery] = useState('')

  // Warn before discarding a materially dirty form (blueprint 11.2).
  const [dirty, setDirty] = useState(false)
  useEffect(() => {
    if (!dirty || state.status === 'success') return
    const handler = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty, state.status])

  // On success: one pathway — return to the list. The unload guard above
  // already stands down on success, so no extra state reset is needed here.
  useEffect(() => {
    if (state.status !== 'success') return
    router.push('/admin/packages')
    router.refresh()
  }, [state.status, router])

  // On failure: surface the summary and focus the first invalid control.
  useEffect(() => {
    if (state.status !== 'error') return

    const firstInvalid = FIELD_ORDER.find((f) => state.fieldErrors?.[f]?.length)
    if (firstInvalid) {
      const el = formRef.current?.querySelector<HTMLElement>(
        `[data-field="${firstInvalid}"]`
      )
      el?.focus()
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    } else {
      errorSummaryRef.current?.focus()
    }
  }, [state])

  const errorFor = (field: PackageField) => state.fieldErrors?.[field]?.[0]
  const describedBy = (field: PackageField, hintId?: string) => {
    const ids = [hintId, errorFor(field) ? `${uid}-${field}-error` : undefined].filter(Boolean)
    return ids.length > 0 ? ids.join(' ') : undefined
  }
  const borderFor = (field: PackageField) =>
    errorFor(field) ? 'border-coral' : 'border-border'

  const groupedPlatforms = useMemo(() => {
    const q = outletQuery.trim().toLowerCase()
    const filtered = q
      ? platforms.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            (p.region ?? '').toLowerCase().includes(q) ||
            (p.category ?? '').toLowerCase().includes(q)
        )
      : platforms

    const groups = new Map<string, MediaPlatformOption[]>()
    for (const p of filtered) {
      const key = p.region ?? 'Other'
      const list = groups.get(key)
      if (list) list.push(p)
      else groups.set(key, [p])
    }
    return [...groups.entries()]
  }, [platforms, outletQuery])

  function toggleOutlet(id: string) {
    setDirty(true)
    setSelectedOutlets((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      onChange={() => setDirty(true)}
      className="space-y-8"
      noValidate
    >
      {mode === 'edit' && <input type="hidden" name="id" value={pkg!.id} />}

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

      {/* ---------------------------------------------------------------- */}
      <fieldset className="space-y-5 p-6 rounded-xl border border-border bg-surface-raised">
        <legend className="px-2 text-sm font-semibold text-ink">Basics</legend>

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
            autoComplete="off"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              if (!slugTouched) setSlug(slugify(e.target.value))
            }}
            aria-invalid={errorFor('name') ? true : undefined}
            aria-describedby={describedBy('name')}
            className={`${inputBase} ${borderFor('name')}`}
          />
          <FieldError id={`${uid}-name-error`} message={errorFor('name')} />
        </div>

        <div>
          <label htmlFor={`${uid}-slug`} className="block text-sm font-medium text-foreground mb-1.5">
            Slug <span className="text-coral" aria-hidden="true">*</span>
          </label>
          <input
            id={`${uid}-slug`}
            data-field="slug"
            name="slug"
            type="text"
            required
            autoComplete="off"
            spellCheck={false}
            value={slug}
            onChange={(e) => {
              setSlugTouched(true)
              setSlug(e.target.value)
            }}
            aria-invalid={errorFor('slug') ? true : undefined}
            aria-describedby={describedBy('slug', `${uid}-slug-hint`)}
            className={`${inputBase} ${borderFor('slug')} font-mono`}
          />
          <p id={`${uid}-slug-hint`} className="mt-1 text-xs text-foreground-muted">
            The public URL: /packages/{slug || 'your-slug'}
          </p>
          <FieldError id={`${uid}-slug-error`} message={errorFor('slug')} />
        </div>

        <div>
          <label htmlFor={`${uid}-category`} className="block text-sm font-medium text-foreground mb-1.5">
            Category <span className="text-coral" aria-hidden="true">*</span>
          </label>
          <select
            id={`${uid}-category`}
            data-field="categoryId"
            name="categoryId"
            required
            defaultValue={pkg?.categoryId ?? ''}
            aria-invalid={errorFor('categoryId') ? true : undefined}
            aria-describedby={describedBy('categoryId')}
            className={`${inputBase} ${borderFor('categoryId')}`}
          >
            <option value="" disabled>
              Select a category
            </option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <FieldError id={`${uid}-categoryId-error`} message={errorFor('categoryId')} />
        </div>

        <div>
          <label htmlFor={`${uid}-description`} className="block text-sm font-medium text-foreground mb-1.5">
            Description
          </label>
          <textarea
            id={`${uid}-description`}
            data-field="description"
            name="description"
            rows={3}
            defaultValue={pkg?.description ?? ''}
            aria-invalid={errorFor('description') ? true : undefined}
            aria-describedby={describedBy('description')}
            className={`${inputBase} ${borderFor('description')} resize-y`}
          />
          <FieldError id={`${uid}-description-error`} message={errorFor('description')} />
        </div>
      </fieldset>

      {/* ---------------------------------------------------------------- */}
      <fieldset className="space-y-5 p-6 rounded-xl border border-border bg-surface-raised">
        <legend className="px-2 text-sm font-semibold text-ink">Pricing</legend>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor={`${uid}-price`} className="block text-sm font-medium text-foreground mb-1.5">
              Price <span className="text-coral" aria-hidden="true">*</span>
            </label>
            <input
              id={`${uid}-price`}
              data-field="priceCents"
              name="price"
              type="number"
              min="0"
              step="0.01"
              required
              inputMode="decimal"
              defaultValue={pkg ? pkg.priceCents / 100 : ''}
              aria-invalid={errorFor('priceCents') ? true : undefined}
              aria-describedby={describedBy('priceCents', `${uid}-price-hint`)}
              className={`${inputBase} ${borderFor('priceCents')} tabular-nums`}
            />
            <p id={`${uid}-price-hint`} className="mt-1 text-xs text-foreground-muted">
              In major units (e.g. 75000 = ₦75,000)
            </p>
            <FieldError id={`${uid}-priceCents-error`} message={errorFor('priceCents')} />
          </div>

          <div>
            <label htmlFor={`${uid}-discounted`} className="block text-sm font-medium text-foreground mb-1.5">
              Discounted price
            </label>
            <input
              id={`${uid}-discounted`}
              data-field="discountedPriceCents"
              name="discountedPrice"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              defaultValue={pkg?.discountedPriceCents ? pkg.discountedPriceCents / 100 : ''}
              aria-invalid={errorFor('discountedPriceCents') ? true : undefined}
              aria-describedby={describedBy('discountedPriceCents', `${uid}-discounted-hint`)}
              className={`${inputBase} ${borderFor('discountedPriceCents')} tabular-nums`}
            />
            <p id={`${uid}-discounted-hint`} className="mt-1 text-xs text-foreground-muted">
              Leave blank for no discount
            </p>
            <FieldError
              id={`${uid}-discountedPriceCents-error`}
              message={errorFor('discountedPriceCents')}
            />
          </div>

          <div>
            <label htmlFor={`${uid}-currency`} className="block text-sm font-medium text-foreground mb-1.5">
              Currency
            </label>
            <select
              id={`${uid}-currency`}
              data-field="currency"
              name="currency"
              defaultValue={pkg?.currency ?? 'NGN'}
              aria-invalid={errorFor('currency') ? true : undefined}
              aria-describedby={describedBy('currency')}
              className={`${inputBase} ${borderFor('currency')}`}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <FieldError id={`${uid}-currency-error`} message={errorFor('currency')} />
          </div>
        </div>
        <p className="text-xs text-foreground-muted">
          A USD-equivalent price is shown automatically everywhere, converted from
          this price using the current exchange rate — no need to set it separately.
        </p>
      </fieldset>

      {/* ---------------------------------------------------------------- */}
      <fieldset className="space-y-5 p-6 rounded-xl border border-border bg-surface-raised">
        <legend className="px-2 text-sm font-semibold text-ink">Delivery &amp; targeting</legend>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor={`${uid}-days-min`} className="block text-sm font-medium text-foreground mb-1.5">
              Min delivery days
            </label>
            <input
              id={`${uid}-days-min`}
              data-field="deliveryDaysMin"
              name="deliveryDaysMin"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              defaultValue={pkg?.deliveryDaysMin ?? ''}
              aria-invalid={errorFor('deliveryDaysMin') ? true : undefined}
              aria-describedby={describedBy('deliveryDaysMin')}
              className={`${inputBase} ${borderFor('deliveryDaysMin')} tabular-nums`}
            />
            <FieldError id={`${uid}-deliveryDaysMin-error`} message={errorFor('deliveryDaysMin')} />
          </div>

          <div>
            <label htmlFor={`${uid}-days-max`} className="block text-sm font-medium text-foreground mb-1.5">
              Max delivery days
            </label>
            <input
              id={`${uid}-days-max`}
              data-field="deliveryDaysMax"
              name="deliveryDaysMax"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              defaultValue={pkg?.deliveryDaysMax ?? ''}
              aria-invalid={errorFor('deliveryDaysMax') ? true : undefined}
              aria-describedby={describedBy('deliveryDaysMax')}
              className={`${inputBase} ${borderFor('deliveryDaysMax')} tabular-nums`}
            />
            <FieldError id={`${uid}-deliveryDaysMax-error`} message={errorFor('deliveryDaysMax')} />
          </div>

          <div>
            <label htmlFor={`${uid}-region`} className="block text-sm font-medium text-foreground mb-1.5">
              Target region
            </label>
            <input
              id={`${uid}-region`}
              data-field="targetRegion"
              name="targetRegion"
              type="text"
              autoComplete="off"
              placeholder="Nigeria"
              defaultValue={pkg?.targetRegion ?? ''}
              aria-invalid={errorFor('targetRegion') ? true : undefined}
              aria-describedby={describedBy('targetRegion')}
              className={`${inputBase} ${borderFor('targetRegion')}`}
            />
            <FieldError id={`${uid}-targetRegion-error`} message={errorFor('targetRegion')} />
          </div>

          <div>
            <label htmlFor={`${uid}-industry`} className="block text-sm font-medium text-foreground mb-1.5">
              Industry
            </label>
            <input
              id={`${uid}-industry`}
              data-field="industry"
              name="industry"
              type="text"
              autoComplete="off"
              placeholder="Technology"
              defaultValue={pkg?.industry ?? ''}
              aria-invalid={errorFor('industry') ? true : undefined}
              aria-describedby={describedBy('industry')}
              className={`${inputBase} ${borderFor('industry')}`}
            />
            <FieldError id={`${uid}-industry-error`} message={errorFor('industry')} />
          </div>
        </div>
      </fieldset>

      {/* ---------------------------------------------------------------- */}
      <fieldset className="space-y-4 p-6 rounded-xl border border-border bg-surface-raised">
        <legend className="px-2 text-sm font-semibold text-ink">Features</legend>
        <p className="text-sm text-foreground-muted -mt-1">
          Bullet points shown on the package card. Empty rows are ignored.
        </p>

        <ul className="space-y-2">
          {features.map((feature, index) => (
            <li key={index} className="flex items-center gap-2">
              <input
                type="text"
                name="features"
                value={feature}
                aria-label={`Feature ${index + 1}`}
                data-field={index === 0 ? 'features' : undefined}
                onChange={(e) => {
                  setDirty(true)
                  setFeatures((prev) =>
                    prev.map((f, i) => (i === index ? e.target.value : f))
                  )
                }}
                className={`${inputBase} ${borderFor('features')}`}
              />
              <button
                type="button"
                onClick={() => {
                  setDirty(true)
                  setFeatures((prev) =>
                    prev.length === 1 ? [''] : prev.filter((_, i) => i !== index)
                  )
                }}
                className="inline-flex items-center justify-center w-9 h-9 shrink-0 rounded-lg text-foreground-muted hover:text-coral hover:bg-coral-light transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span className="sr-only">Remove feature {index + 1}</span>
              </button>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={() => setFeatures((prev) => [...prev, ''])}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-foreground-muted border border-border rounded-lg hover:bg-surface-muted hover:text-foreground transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add feature
        </button>

        <FieldError id={`${uid}-features-error`} message={errorFor('features')} />

        <div className="pt-2">
          <label htmlFor={`${uid}-guarantee`} className="block text-sm font-medium text-foreground mb-1.5">
            Guarantee text
          </label>
          <input
            id={`${uid}-guarantee`}
            data-field="guaranteeText"
            name="guaranteeText"
            type="text"
            defaultValue={pkg?.guaranteeText ?? ''}
            placeholder="Guaranteed placement on all listed outlets or your money back."
            aria-invalid={errorFor('guaranteeText') ? true : undefined}
            aria-describedby={describedBy('guaranteeText')}
            className={`${inputBase} ${borderFor('guaranteeText')}`}
          />
          <FieldError id={`${uid}-guaranteeText-error`} message={errorFor('guaranteeText')} />
        </div>
      </fieldset>

      {/* ---------------------------------------------------------------- */}
      <fieldset className="space-y-4 p-6 rounded-xl border border-border bg-surface-raised">
        <legend className="px-2 text-sm font-semibold text-ink">
          Media outlets
          <span className="ml-2 font-normal text-foreground-muted">
            ({selectedOutlets.size} selected)
          </span>
        </legend>

        {[...selectedOutlets].map((id) => (
          <input key={id} type="hidden" name="outletIds" value={id} />
        ))}

        <div>
          <label htmlFor={`${uid}-outlet-search`} className="sr-only">
            Filter outlets
          </label>
          <input
            id={`${uid}-outlet-search`}
            type="search"
            value={outletQuery}
            onChange={(e) => setOutletQuery(e.target.value)}
            placeholder="Filter by name, region, or category"
            className={`${inputBase} border-border`}
          />
        </div>

        <FieldError id={`${uid}-outletIds-error`} message={errorFor('outletIds')} />

        <div
          className="max-h-96 overflow-y-auto overscroll-contain space-y-4 pr-1"
          data-field="outletIds"
          tabIndex={-1}
        >
          {groupedPlatforms.length === 0 ? (
            <p className="text-sm text-foreground-muted py-4">
              No outlets match “{outletQuery}”.
            </p>
          ) : (
            groupedPlatforms.map(([region, list]) => (
              <div key={region}>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground-muted mb-2">
                  {region}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                  {list.map((p) => {
                    const checked = selectedOutlets.has(p.id)
                    return (
                      <label
                        key={p.id}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm cursor-pointer transition-colors ${
                          checked
                            ? 'border-green/40 bg-green/5 text-ink'
                            : 'border-border text-foreground-muted hover:bg-surface-muted'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleOutlet(p.id)}
                          className="w-4 h-4 rounded border-border accent-green focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                        />
                        <span className="min-w-0 truncate">
                          {p.name}
                          {!p.isActive && (
                            <span className="text-foreground-muted"> (inactive)</span>
                          )}
                        </span>
                      </label>
                    )
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </fieldset>

      {/* ---------------------------------------------------------------- */}
      <fieldset className="space-y-4 p-6 rounded-xl border border-border bg-surface-raised">
        <legend className="px-2 text-sm font-semibold text-ink">Visibility</legend>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={pkg ? pkg.isActive : true}
            className="mt-0.5 w-4 h-4 rounded border-border accent-green focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          />
          <span>
            <span className="block text-sm font-medium text-foreground">
              Show on the public site
            </span>
            <span className="block text-sm text-foreground-muted">
              Uncheck to keep this package hidden while you prepare it.
            </span>
          </span>
        </label>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            name="isFeatured"
            defaultChecked={pkg?.isFeatured ?? false}
            className="mt-0.5 w-4 h-4 rounded border-border accent-green focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          />
          <span>
            <span className="block text-sm font-medium text-foreground">
              Mark as popular
            </span>
            <span className="block text-sm text-foreground-muted">
              Adds the “Popular” badge and highlights the card.
            </span>
          </span>
        </label>
      </fieldset>

      {/* ---------------------------------------------------------------- */}
      <div className="flex items-center justify-end gap-3 pb-4">
        <Link
          href="/admin/packages"
          className="px-4 py-2.5 text-sm font-medium text-foreground-muted border border-border rounded-lg hover:bg-surface-muted hover:text-foreground transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="px-5 py-2.5 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors disabled:opacity-60 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {pending
            ? mode === 'create'
              ? 'Creating…'
              : 'Saving…'
            : mode === 'create'
              ? 'Create package'
              : 'Save changes'}
        </button>
      </div>
    </form>
  )
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="mt-1.5 text-sm text-coral">
      {message}
    </p>
  )
}
