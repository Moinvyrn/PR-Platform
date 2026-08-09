import type { Metadata } from 'next'
import Link from 'next/link'
import { ExternalLink, Mail, Shield, User } from 'lucide-react'
import { PageHeader } from '@/components/shell/page-header'
import { requireActor } from '@/lib/auth/dal'
import { orderCountsForActor } from '@/lib/dal/customer-orders'

export const metadata: Metadata = {
  title: 'Profile',
  description: 'Your account details.',
}

const ROLE_LABELS: Record<string, string> = {
  customer: 'Customer',
  super_admin: 'Administrator',
  editor: 'Editor',
  media_partner: 'Media partner',
}

export default async function ProfilePage() {
  const actor = await requireActor()
  const counts = await orderCountsForActor(actor)

  return (
    <div className="space-y-8 max-w-3xl">
      <PageHeader title="Profile" subtitle="Your account details and activity." />

      <section
        aria-labelledby="account-heading"
        className="p-6 rounded-xl border border-border bg-surface-raised"
      >
        <h2 id="account-heading" className="text-base font-semibold text-ink mb-5">
          Account
        </h2>

        <dl className="space-y-4">
          <div className="flex items-start gap-3">
            <User className="w-4 h-4 text-foreground-muted mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <dt className="text-sm text-foreground-muted">Name</dt>
              <dd className="text-foreground font-medium">{actor.fullName}</dd>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Mail className="w-4 h-4 text-foreground-muted mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <dt className="text-sm text-foreground-muted">Email</dt>
              <dd className="text-foreground font-medium">{actor.email}</dd>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Shield className="w-4 h-4 text-foreground-muted mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <dt className="text-sm text-foreground-muted">Role</dt>
              <dd className="text-foreground font-medium">
                {ROLE_LABELS[actor.role] ?? actor.role}
              </dd>
            </div>
          </div>
        </dl>

        <p className="mt-6 pt-5 border-t border-border text-sm text-foreground-muted leading-relaxed">
          Your name, email, and password are managed by our sign-in provider. Use the
          account menu in the top bar to update them.
        </p>
      </section>

      <section
        aria-labelledby="activity-heading"
        className="p-6 rounded-xl border border-border bg-surface-raised"
      >
        <h2 id="activity-heading" className="text-base font-semibold text-ink mb-5">
          Your activity
        </h2>

        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total orders', value: counts.total },
            { label: 'Needs action', value: counts.actionRequired },
            { label: 'In progress', value: counts.inProgress },
            { label: 'Completed', value: counts.completed },
          ].map((stat) => (
            <div key={stat.label}>
              <dt className="text-sm text-foreground-muted">{stat.label}</dt>
              <dd className="text-2xl font-semibold text-ink tabular-nums mt-0.5">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>

        <Link
          href="/dashboard/orders"
          className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-gold-dark hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          View all orders
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </section>
    </div>
  )
}
