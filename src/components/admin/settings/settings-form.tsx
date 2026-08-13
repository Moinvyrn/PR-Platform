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
