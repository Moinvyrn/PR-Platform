import type { Metadata } from 'next'
import { PageHeader } from '@/components/shell/page-header'
import { requirePermission } from '@/lib/auth/dal'
import { getPlatformSettings } from '@/lib/dal/settings'
import { getExchangeRateInfo } from '@/lib/currency/exchange-rate'
import { SettingsForm } from '@/components/admin/settings/settings-form'
import { formatDateTime } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Settings',
  description: 'Platform-wide configuration: payment gateways and contact options.',
}

export default async function AdminSettingsPage() {
  await requirePermission('settings.manage')

  const [settings, exchangeRate] = await Promise.all([
    getPlatformSettings(),
    getExchangeRateInfo(),
  ])

  return (
    <div className="space-y-8">
      <PageHeader
        title="Settings"
        subtitle="Control which payment methods customers can use and how they reach support."
      />

      <SettingsForm settings={settings} />

      <section className="max-w-2xl p-6 rounded-xl border border-border bg-surface-raised shadow-xs">
        <h2 className="text-sm font-semibold text-ink mb-2">Exchange rate</h2>
        <p className="text-sm text-foreground-muted leading-relaxed">
          {exchangeRate.rate ? (
            <>
              Packages priced in NGN show a USD equivalent everywhere, computed live
              from{' '}
              <strong className="text-foreground tabular-nums">
                ₦{exchangeRate.rate.toLocaleString('en-NG', { maximumFractionDigits: 2 })} = $1
              </strong>
              . Last refreshed {formatDateTime(exchangeRate.updatedAt!)}, and refreshes
              automatically at most once every 12 hours.
            </>
          ) : (
            'No exchange rate has been fetched yet — the USD equivalent will start showing once one loads successfully.'
          )}
        </p>
      </section>
    </div>
  )
}
