'use client'

import { useActionState, useEffect, useId, useRef, useState } from 'react'
import { Building2, CreditCard, Landmark, Loader2, Tag, Wallet, X } from 'lucide-react'
import { createOrder, type CheckoutField } from '@/lib/actions/orders'
import { checkDiscount, type DiscountPreview } from '@/lib/actions/discounts'
import { idleActionState } from '@/lib/types/action-state'
import { formatCurrency } from '@/lib/utils'
import type { PlatformSettings } from '@/lib/dal/settings'

type Props = {
  packageSlug: string
  packageName: string
  subtotalCents: number
  currency: string
  priceCentsUsd?: number | null
  actor: { fullName: string; email: string } | null
  settings: PlatformSettings
}

const PAYMENT_METHODS = [
  {
    value: 'paystack' as const,
    enabled: (s: PlatformSettings) => s.paystackEnabled,
    icon: CreditCard,
    label: 'Card or bank (Paystack)',
    hint: 'Pay instantly. Your order starts as soon as payment clears.',
  },
  {
    value: 'flutterwave' as const,
    enabled: (s: PlatformSettings) => s.flutterwaveEnabled,
    icon: Wallet,
    label: 'Card or bank (Flutterwave)',
    hint: 'Pay instantly. Your order starts as soon as payment clears.',
  },
  {
    value: 'bank_transfer' as const,
    enabled: (s: PlatformSettings) => s.bankTransferEnabled,
    icon: Landmark,
    label: 'Manual bank transfer',
    hint: 'We send account details. Your order starts once we confirm receipt.',
  },
]

const inputBase =
  'w-full px-3 py-2 text-sm rounded-lg border bg-surface-raised text-foreground placeholder:text-foreground-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2'

const FIELD_ORDER: CheckoutField[] = [
  'fullName',
  'email',
  'phone',
  'businessName',
  'publicationTitle',
  'submissionType',
  'preferredPublicationDate',
  'additionalInstructions',
  'discountCode',
  'paymentMethod',
]

const SUBMISSION_OPTIONS = [
  {
    value: 'has_release',
    label: 'I have a press release ready',
    hint: 'You will upload it after payment.',
  },
  {
    value: 'needs_writing',
    label: 'Write it for me',
    hint: 'Our editors draft it from your brief.',
  },
  {
    value: 'needs_editing',
    label: 'I have a draft that needs editing',
    hint: 'We polish what you already have.',
  },
] as const

export function CheckoutForm({
  packageSlug,
  packageName,
  subtotalCents,
  currency,
  priceCentsUsd,
  actor,
  settings,
}: Props) {
  const [state, formAction, pending] = useActionState(createOrder, idleActionState)
  const formRef = useRef<HTMLFormElement>(null)
  const summaryRef = useRef<HTMLDivElement>(null)
  const uid = useId()

  const enabledMethods = PAYMENT_METHODS.filter((m) => m.enabled(settings))

  // Discount is previewed via its own action so the customer sees the real
  // total before committing. The order action re-validates it server-side.
  const [discountInput, setDiscountInput] = useState('')
  const [discount, setDiscount] = useState<DiscountPreview | null>(null)
  const [checkingDiscount, setCheckingDiscount] = useState(false)

  const discountCents = discount?.ok ? discount.discountCents : 0
  const totalCents = subtotalCents - discountCents

  useEffect(() => {
    if (state.status !== 'error') return
    const firstInvalid = FIELD_ORDER.find((f) => state.fieldErrors?.[f]?.length)
    if (firstInvalid) {
      const el = formRef.current?.querySelector<HTMLElement>(`[data-field="${firstInvalid}"]`)
      el?.focus()
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    } else {
      summaryRef.current?.focus()
    }
  }, [state])

  async function onApplyDiscount() {
    const code = discountInput.trim()
    if (code === '') return
    setCheckingDiscount(true)
    try {
      setDiscount(await checkDiscount(code, subtotalCents))
    } finally {
      setCheckingDiscount(false)
    }
  }

  const errorFor = (f: CheckoutField) => state.fieldErrors?.[f]?.[0]
  const borderFor = (f: CheckoutField) => (errorFor(f) ? 'border-coral' : 'border-border')
  const describedBy = (f: CheckoutField, hintId?: string) => {
    const ids = [hintId, errorFor(f) ? `${uid}-${f}-error` : undefined].filter(Boolean)
    return ids.length > 0 ? ids.join(' ') : undefined
  }

  return (
    <form ref={formRef} action={formAction} className="space-y-8" noValidate>
      <input type="hidden" name="packageSlug" value={packageSlug} />
      {discount?.ok && <input type="hidden" name="discountCode" value={discount.code} />}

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

      {/* ------------------------------------------------------------- */}
      <fieldset className="space-y-5 p-6 rounded-xl border border-border bg-surface-raised">
        <legend className="px-2 text-sm font-semibold text-ink">Your details</legend>

        {actor && (
          <p className="text-sm text-foreground-muted -mt-1">
            Ordering as <strong className="text-foreground">{actor.email}</strong>. This
            order will appear in your dashboard.
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${uid}-name`} className="block text-sm font-medium text-foreground mb-1.5">
              Full name <span className="text-coral" aria-hidden="true">*</span>
            </label>
            <input
              id={`${uid}-name`}
              data-field="fullName"
              name="fullName"
              type="text"
              required
              autoComplete="name"
              defaultValue={actor?.fullName ?? ''}
              aria-invalid={errorFor('fullName') ? true : undefined}
              aria-describedby={describedBy('fullName')}
              className={`${inputBase} ${borderFor('fullName')}`}
            />
            <FieldError id={`${uid}-fullName-error`} message={errorFor('fullName')} />
          </div>

          <div>
            <label htmlFor={`${uid}-email`} className="block text-sm font-medium text-foreground mb-1.5">
              Email <span className="text-coral" aria-hidden="true">*</span>
            </label>
            <input
              id={`${uid}-email`}
              data-field="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              defaultValue={actor?.email ?? ''}
              aria-invalid={errorFor('email') ? true : undefined}
              aria-describedby={describedBy('email', `${uid}-email-hint`)}
              className={`${inputBase} ${borderFor('email')}`}
            />
            <p id={`${uid}-email-hint`} className="mt-1 text-xs text-foreground-muted">
              Order updates and your publication report go here.
            </p>
            <FieldError id={`${uid}-email-error`} message={errorFor('email')} />
          </div>

          <div>
            <label htmlFor={`${uid}-phone`} className="block text-sm font-medium text-foreground mb-1.5">
              Phone <span className="text-coral" aria-hidden="true">*</span>
            </label>
            <input
              id={`${uid}-phone`}
              data-field="phone"
              name="phone"
              type="tel"
              required
              autoComplete="tel"
              placeholder="+234 800 000 0000"
              aria-invalid={errorFor('phone') ? true : undefined}
              aria-describedby={describedBy('phone')}
              className={`${inputBase} ${borderFor('phone')}`}
            />
            <FieldError id={`${uid}-phone-error`} message={errorFor('phone')} />
          </div>

          <div>
            <label htmlFor={`${uid}-business`} className="block text-sm font-medium text-foreground mb-1.5">
              Business name
            </label>
            <div className="relative">
              <Building2
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground-muted pointer-events-none"
                aria-hidden="true"
              />
              <input
                id={`${uid}-business`}
                data-field="businessName"
                name="businessName"
                type="text"
                autoComplete="organization"
                aria-invalid={errorFor('businessName') ? true : undefined}
                aria-describedby={describedBy('businessName')}
                className={`${inputBase} ${borderFor('businessName')} pl-9`}
              />
            </div>
            <FieldError id={`${uid}-businessName-error`} message={errorFor('businessName')} />
          </div>
        </div>
      </fieldset>

      {/* ------------------------------------------------------------- */}
      <fieldset className="space-y-5 p-6 rounded-xl border border-border bg-surface-raised">
        <legend className="px-2 text-sm font-semibold text-ink">About your release</legend>

        <div>
          <span className="block text-sm font-medium text-foreground mb-2">
            How will you supply the release?{' '}
            <span className="text-coral" aria-hidden="true">*</span>
          </span>
          <div className="space-y-2" data-field="submissionType" tabIndex={-1}>
            {SUBMISSION_OPTIONS.map((option, index) => (
              <label
                key={option.value}
                className="flex items-start gap-3 p-3 rounded-lg border border-border cursor-pointer hover:bg-surface-muted transition-colors has-[:checked]:border-green/50 has-[:checked]:bg-green/5"
              >
                <input
                  type="radio"
                  name="submissionType"
                  value={option.value}
                  defaultChecked={index === 0}
                  className="mt-0.5 w-4 h-4 accent-green focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                />
                <span>
                  <span className="block text-sm font-medium text-foreground">
                    {option.label}
                  </span>
                  <span className="block text-sm text-foreground-muted">{option.hint}</span>
                </span>
              </label>
            ))}
          </div>
          <FieldError id={`${uid}-submissionType-error`} message={errorFor('submissionType')} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${uid}-title`} className="block text-sm font-medium text-foreground mb-1.5">
              Story title or topic
            </label>
            <input
              id={`${uid}-title`}
              data-field="publicationTitle"
              name="publicationTitle"
              type="text"
              placeholder="e.g. Fintech startup raises $2M seed round"
              aria-invalid={errorFor('publicationTitle') ? true : undefined}
              aria-describedby={describedBy('publicationTitle')}
              className={`${inputBase} ${borderFor('publicationTitle')}`}
            />
            <FieldError id={`${uid}-publicationTitle-error`} message={errorFor('publicationTitle')} />
          </div>

          <div>
            <label htmlFor={`${uid}-date`} className="block text-sm font-medium text-foreground mb-1.5">
              Preferred publication date
            </label>
            <input
              id={`${uid}-date`}
              data-field="preferredPublicationDate"
              name="preferredPublicationDate"
              type="date"
              aria-invalid={errorFor('preferredPublicationDate') ? true : undefined}
              aria-describedby={describedBy('preferredPublicationDate', `${uid}-date-hint`)}
              className={`${inputBase} ${borderFor('preferredPublicationDate')}`}
            />
            <p id={`${uid}-date-hint`} className="mt-1 text-xs text-foreground-muted">
              Optional — we aim for this where outlets allow.
            </p>
            <FieldError
              id={`${uid}-preferredPublicationDate-error`}
              message={errorFor('preferredPublicationDate')}
            />
          </div>
        </div>

        <div>
          <label htmlFor={`${uid}-instructions`} className="block text-sm font-medium text-foreground mb-1.5">
            Anything else we should know?
          </label>
          <textarea
            id={`${uid}-instructions`}
            data-field="additionalInstructions"
            name="additionalInstructions"
            rows={3}
            maxLength={2000}
            placeholder="Target audience, embargo dates, key messages…"
            aria-invalid={errorFor('additionalInstructions') ? true : undefined}
            aria-describedby={describedBy('additionalInstructions')}
            className={`${inputBase} ${borderFor('additionalInstructions')} resize-y`}
          />
          <FieldError
            id={`${uid}-additionalInstructions-error`}
            message={errorFor('additionalInstructions')}
          />
        </div>

        {/* Catch-all for anything this form cannot accept. */}
        <div className="p-4 rounded-lg border border-green/40 bg-green/5">
          <label
            htmlFor={`${uid}-extra`}
            className="block text-sm font-medium text-foreground mb-1"
          >
            Do you have images or other files to send?
          </label>
          <p className="text-sm text-foreground-muted mb-2 leading-relaxed">
            Tell us what you have — photos, logos, video, data — and we&rsquo;ll
            email you to collect it.
          </p>
          <textarea
            id={`${uid}-extra`}
            data-field="extraRequirements"
            name="extraRequirements"
            rows={3}
            maxLength={5000}
            placeholder="e.g. 3 product photos and our logo in SVG"
            aria-invalid={errorFor('extraRequirements') ? true : undefined}
            aria-describedby={describedBy('extraRequirements')}
            className={`${inputBase} ${borderFor('extraRequirements')} resize-y`}
          />
          <FieldError
            id={`${uid}-extraRequirements-error`}
            message={errorFor('extraRequirements')}
          />
        </div>
      </fieldset>

      {/* ------------------------------------------------------------- */}
      <fieldset className="space-y-4 p-6 rounded-xl border border-border bg-surface-raised">
        <legend className="px-2 text-sm font-semibold text-ink">Discount code</legend>

        {discount?.ok ? (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg border border-green/30 bg-green-light/50">
            <span className="flex items-center gap-2 text-sm text-ink">
              <Tag className="w-4 h-4 text-green" aria-hidden="true" />
              <strong className="font-mono">{discount.code}</strong> applied —{' '}
              {formatCurrency(discount.discountCents, currency)} off
            </span>
            <button
              type="button"
              onClick={() => {
                setDiscount(null)
                setDiscountInput('')
              }}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-foreground-muted hover:text-coral hover:bg-coral-light transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span className="sr-only">Remove discount code</span>
            </button>
          </div>
        ) : (
          <>
            <div className="flex gap-2">
              <input
                id={`${uid}-discount`}
                data-field="discountCode"
                type="text"
                value={discountInput}
                onChange={(e) => setDiscountInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  // Enter must apply the code, not submit the whole order.
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    void onApplyDiscount()
                  }
                }}
                placeholder="FIRST15"
                aria-label="Discount code"
                aria-invalid={discount && !discount.ok ? true : undefined}
                aria-describedby={discount && !discount.ok ? `${uid}-discount-error` : undefined}
                className={`${inputBase} ${
                  discount && !discount.ok ? 'border-coral' : 'border-border'
                } font-mono uppercase flex-1`}
              />
              <button
                type="button"
                onClick={onApplyDiscount}
                disabled={checkingDiscount || discountInput.trim() === ''}
                className="px-4 py-2 text-sm font-medium text-foreground border border-border rounded-lg hover:bg-surface-muted transition-colors disabled:opacity-50 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {checkingDiscount ? 'Checking…' : 'Apply'}
              </button>
            </div>
            {discount && !discount.ok && (
              <p id={`${uid}-discount-error`} role="alert" className="text-sm text-coral">
                {discount.reason}
              </p>
            )}
            <FieldError id={`${uid}-discountCode-error`} message={errorFor('discountCode')} />
          </>
        )}
      </fieldset>

      {/* ------------------------------------------------------------- */}
      <fieldset className="space-y-4 p-6 rounded-xl border border-border bg-surface-raised">
        <legend className="px-2 text-sm font-semibold text-ink">Payment method</legend>

        {enabledMethods.length === 0 ? (
          <p className="text-sm text-coral">
            No payment method is available right now. Please contact us to complete your order.
          </p>
        ) : (
          <div className="space-y-2" data-field="paymentMethod" tabIndex={-1}>
            {enabledMethods.map((method, index) => (
              <label
                key={method.value}
                className="flex items-start gap-3 p-4 rounded-lg border border-border cursor-pointer hover:bg-surface-muted transition-colors has-[:checked]:border-green/50 has-[:checked]:bg-green/5"
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value={method.value}
                  defaultChecked={index === 0}
                  className="mt-0.5 w-4 h-4 accent-green focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                />
                <span className="flex-1">
                  <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <method.icon className="w-4 h-4" aria-hidden="true" />
                    {method.label}
                  </span>
                  <span className="block text-sm text-foreground-muted mt-0.5">
                    {method.hint}
                  </span>
                </span>
              </label>
            ))}
          </div>
        )}
        <FieldError id={`${uid}-paymentMethod-error`} message={errorFor('paymentMethod')} />
      </fieldset>

      {/* ------------------------------------------------------------- */}
      <div className="p-6 rounded-xl border border-border bg-surface-muted/40">
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-foreground-muted">{packageName}</dt>
            <dd className="tabular-nums text-foreground">
              {formatCurrency(subtotalCents, currency)}
            </dd>
          </div>
          {discountCents > 0 && (
            <div className="flex justify-between gap-4">
              <dt className="text-green">Discount</dt>
              <dd className="tabular-nums text-green">
                −{formatCurrency(discountCents, currency)}
              </dd>
            </div>
          )}
          <div className="flex justify-between gap-4 pt-2 border-t border-border">
            <dt className="font-semibold text-ink">Total</dt>
            <dd className="text-xl font-bold text-ink tabular-nums">
              {formatCurrency(totalCents, currency)}
            </dd>
          </div>
          {priceCentsUsd && (
            <div className="flex justify-between gap-4">
              <dt className="text-foreground-muted">≈ USD equivalent</dt>
              <dd className="tabular-nums text-foreground-muted">
                {formatCurrency(priceCentsUsd, 'USD', 'en-US')}
              </dd>
            </div>
          )}
        </dl>

        <button
          type="submit"
          disabled={pending || enabledMethods.length === 0}
          className="mt-5 w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors disabled:opacity-60 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {pending && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
          {pending ? 'Creating your order…' : `Continue to payment`}
        </button>

        <p className="mt-3 text-xs text-center text-foreground-muted">
          You&rsquo;ll confirm payment on the next step. No charge is made yet.
        </p>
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
