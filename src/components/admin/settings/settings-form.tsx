'use client'

import { useActionState } from 'react'
import { updatePlatformSettings } from '@/lib/actions/settings'
import { idleActionState } from '@/lib/types/action-state'
import type { PlatformSettings } from '@/lib/dal/settings'

type Props = {
  settings: PlatformSettings
}

const checkboxClass =
  'mt-0.5 w-4 h-4 rounded border-border accent-green focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2'

const inputClass =
  'w-full px-3 py-2 text-sm rounded-lg border bg-surface-raised text-foreground placeholder:text-foreground-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2'

function Field({
  label,
  name,
  defaultValue,
  placeholder,
  error,
  inputMode,
}: {
  label: string
  name: string
  defaultValue: string
  placeholder?: string
  error?: string
  inputMode?: 'numeric'
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-medium text-foreground">{label}</span>
      <input
        type="text"
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        inputMode={inputMode}
        aria-invalid={error ? true : undefined}
        className={`${inputClass} ${error ? 'border-coral' : 'border-border'}`}
      />
      {error && (
        <span role="alert" className="block text-sm text-coral">
          {error}
        </span>
      )}
    </label>
  )
}

/**
 * Write-only credential input.
 *
 * The stored value is never sent to the browser — the server only tells us
 * whether one exists. Leaving the box empty keeps the saved key as-is, so
 * editing an unrelated setting can't silently wipe a live secret.
 */
function SecretField({
  label,
  name,
  isSet,
  placeholder,
  error,
}: {
  label: string
  name: string
  isSet: boolean
  placeholder?: string
  error?: string
}) {
  return (
    <label className="block space-y-1.5">
      <span className="flex items-center gap-2 text-sm font-medium text-foreground">
        {label}
        {isSet ? (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-green-light border border-green/20 text-green text-xs font-medium">
            Saved
          </span>
        ) : (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-surface-muted border border-border text-foreground-muted text-xs font-medium">
            Not set
          </span>
        )}
      </span>
      <input
        type="password"
        name={name}
        autoComplete="off"
        placeholder={isSet ? 'Leave blank to keep the saved key' : placeholder}
        aria-invalid={error ? true : undefined}
        className={`${inputClass} ${error ? 'border-coral' : 'border-border'}`}
      />
      <span className="block text-xs text-foreground-muted">
        {isSet
          ? 'A key is saved. Type a new one only if you want to replace it.'
          : 'Stored securely and never shown again once saved.'}
      </span>
      {error && (
        <span role="alert" className="block text-sm text-coral">
          {error}
        </span>
      )}
    </label>
  )
}

export function SettingsForm({ settings }: Props) {
  const [state, formAction, pending] = useActionState(updatePlatformSettings, idleActionState)

  return (
    <form action={formAction} className="space-y-8 max-w-2xl">
      <fieldset className="space-y-4 p-6 rounded-xl border border-border bg-surface-raised shadow-xs">
        <legend className="px-2 text-sm font-semibold text-ink">Payment gateways</legend>
        <p className="text-sm text-foreground-muted -mt-1">
          Only enabled methods appear at checkout. Disabling a gateway does not affect orders already placed with it.
        </p>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            name="paystackEnabled"
            defaultChecked={settings.paystackEnabled}
            className={checkboxClass}
          />
          <span>
            <span className="block text-sm font-medium text-foreground">Paystack</span>
            <span className="block text-sm text-foreground-muted">Card and bank payments via Paystack.</span>
          </span>
        </label>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            name="flutterwaveEnabled"
            defaultChecked={settings.flutterwaveEnabled}
            className={checkboxClass}
          />
          <span>
            <span className="block text-sm font-medium text-foreground">Flutterwave</span>
            <span className="block text-sm text-foreground-muted">Card and bank payments via Flutterwave.</span>
          </span>
        </label>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            name="bankTransferEnabled"
            defaultChecked={settings.bankTransferEnabled}
            className={checkboxClass}
          />
          <span>
            <span className="block text-sm font-medium text-foreground">Manual bank transfer</span>
            <span className="block text-sm text-foreground-muted">Customer pays by transfer, staff confirms manually.</span>
          </span>
        </label>

        {state.fieldErrors?.bankTransferEnabled?.[0] && (
          <p role="alert" className="text-sm text-coral">
            {state.fieldErrors.bankTransferEnabled[0]}
          </p>
        )}
      </fieldset>

      <fieldset className="space-y-4 p-6 rounded-xl border border-border bg-surface-raised shadow-xs">
        <legend className="px-2 text-sm font-semibold text-ink">Bank transfer details</legend>
        <p className="text-sm text-foreground-muted -mt-1">
          Shown to customers who choose manual bank transfer at checkout.
        </p>

        <Field
          label="Bank name"
          name="bankName"
          defaultValue={settings.bankName ?? ''}
          placeholder="e.g. Guaranty Trust Bank"
          error={state.fieldErrors?.bankName?.[0]}
        />
        <Field
          label="Account name"
          name="bankAccountName"
          defaultValue={settings.bankAccountName ?? ''}
          placeholder="The name on the account"
          error={state.fieldErrors?.bankAccountName?.[0]}
        />
        <Field
          label="Account number"
          name="bankAccountNumber"
          defaultValue={settings.bankAccountNumber ?? ''}
          placeholder="0123456789"
          inputMode="numeric"
          error={state.fieldErrors?.bankAccountNumber?.[0]}
        />
      </fieldset>

      <fieldset className="space-y-4 p-6 rounded-xl border border-border bg-surface-raised shadow-xs">
        <legend className="px-2 text-sm font-semibold text-ink">Paystack keys</legend>
        <p className="text-sm text-foreground-muted -mt-1">
          From your Paystack dashboard under <strong className="text-foreground">Settings → API Keys &amp; Webhooks</strong>.
        </p>

        <Field
          label="Public key"
          name="paystackPublicKey"
          defaultValue={settings.paystackPublicKey ?? ''}
          placeholder="pk_test_… or pk_live_…"
          error={state.fieldErrors?.paystackPublicKey?.[0]}
        />
        <SecretField
          label="Secret key"
          name="paystackSecretKey"
          isSet={settings.hasPaystackSecret}
          placeholder="sk_test_… or sk_live_…"
          error={state.fieldErrors?.paystackSecretKey?.[0]}
        />
      </fieldset>

      <fieldset className="space-y-4 p-6 rounded-xl border border-border bg-surface-raised shadow-xs">
        <legend className="px-2 text-sm font-semibold text-ink">Flutterwave keys</legend>
        <p className="text-sm text-foreground-muted -mt-1">
          From your Flutterwave dashboard under <strong className="text-foreground">Settings → API</strong>.
        </p>

        <Field
          label="Public key"
          name="flutterwavePublicKey"
          defaultValue={settings.flutterwavePublicKey ?? ''}
          placeholder="FLWPUBK_TEST-… or FLWPUBK-…"
          error={state.fieldErrors?.flutterwavePublicKey?.[0]}
        />
        <SecretField
          label="Secret key"
          name="flutterwaveSecretKey"
          isSet={settings.hasFlutterwaveSecret}
          placeholder="FLWSECK_TEST-… or FLWSECK-…"
          error={state.fieldErrors?.flutterwaveSecretKey?.[0]}
        />
        <SecretField
          label="Webhook secret hash"
          name="flutterwaveWebhookSecret"
          isSet={settings.hasFlutterwaveWebhookSecret}
          placeholder="The Secret Hash you set in Flutterwave"
          error={state.fieldErrors?.flutterwaveWebhookSecret?.[0]}
        />
      </fieldset>

      <fieldset className="space-y-4 p-6 rounded-xl border border-border bg-surface-raised shadow-xs">
        <legend className="px-2 text-sm font-semibold text-ink">WhatsApp contact</legend>

        <label className="block space-y-1.5">
          <span className="block text-sm font-medium text-foreground">WhatsApp number</span>
          <input
            type="text"
            name="whatsappNumber"
            defaultValue={settings.whatsappNumber ?? ''}
            placeholder="+2348012345678"
            className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-surface-raised text-foreground placeholder:text-foreground-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          />
          <span className="block text-sm text-foreground-muted">
            Shown as a floating chat button on every page. Leave blank to hide the button.
          </span>
          {state.fieldErrors?.whatsappNumber?.[0] && (
            <span role="alert" className="block text-sm text-coral">
              {state.fieldErrors.whatsappNumber[0]}
            </span>
          )}
        </label>
      </fieldset>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center px-4 py-2.5 bg-accent text-ink text-sm font-semibold rounded-lg shadow-sm hover:bg-accent/90 hover:shadow transition-all disabled:opacity-50 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {pending ? 'Saving…' : 'Save settings'}
        </button>

        {state.status === 'success' && (
          <span role="status" className="text-sm text-green">
            {state.message}
          </span>
        )}
        {state.status === 'error' && !state.fieldErrors && (
          <span role="alert" className="text-sm text-coral">
            {state.formError}
          </span>
        )}
      </div>
    </form>
  )
}
