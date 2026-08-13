import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Building2, CheckCircle, Globe, Users, Award } from 'lucide-react'

export const metadata: Metadata = {
  title: 'For PR Agencies',
  description: 'Partner with PR Platform — white-label distribution, volume pricing, and dedicated account management for PR agencies.',
}

export default function PrAgenciesPage() {
  return (
    <>
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-ink/5 border border-border text-foreground-muted text-xs font-medium mb-6">
              <Building2 className="w-3.5 h-3.5" />
              For Agencies
            </div>
            <h1 className="text-4xl lg:text-5xl font-bold text-ink tracking-tight leading-tight mb-6" style={{ fontFamily: 'var(--font-display)' }}>
              Scale your PR distribution without scaling your team
            </h1>
            <p className="text-lg text-foreground-muted leading-relaxed mb-8">
              Partner with us to handle media distribution for your clients. Volume pricing, white-label reporting, and dedicated account management — so you can focus on strategy.
            </p>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-6 py-3 bg-accent text-ink text-sm font-semibold rounded-lg hover:bg-accent/90 transition-all"
            >
              Talk to Partnerships
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Benefits */}
          <div className="space-y-4">
            {[
              { icon: Globe, title: 'Volume Pricing', description: 'Tiered pricing that scales with your order volume. The more you distribute, the more you save.' },
              { icon: Award, title: 'White-Label Reports', description: 'Publication reports branded with your agency\'s logo and contact details — ready for client delivery.' },
              { icon: Users, title: 'Dedicated Account Manager', description: 'A single point of contact for all your orders, priority review, and escalation handling.' },
              { icon: CheckCircle, title: 'Priority Processing', description: 'Agency orders are prioritized in our editorial queue for faster turnaround times.' },
            ].map((benefit) => (
              <div key={benefit.title} className="flex gap-4 p-4 rounded-xl border border-border bg-surface-raised">
                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-green/10 shrink-0">
                  <benefit.icon className="w-5 h-5 text-green" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-ink mb-0.5">{benefit.title}</h3>
                  <p className="text-sm text-foreground-muted">{benefit.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
