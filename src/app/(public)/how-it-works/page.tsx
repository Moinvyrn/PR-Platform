import type { Metadata } from 'next'
import Link from 'next/link'
import { Globe, FileText, Radio, BarChart3, CreditCard, Upload, Eye, ArrowRight } from 'lucide-react'

export const metadata: Metadata = {
  title: 'How It Works',
  description: 'Learn how PR Platform works — from choosing a package to receiving your publication report. A streamlined, transparent process.',
}

export default function HowItWorksPage() {
  const steps = [
    {
      number: '01',
      title: 'Browse & Choose Your Package',
      description: 'Explore our packages organized by region, industry, and budget. Each package lists the specific media outlets your release will be submitted to, delivery timeframe, and pricing — no hidden fees.',
      icon: Globe,
      details: ['Filter by Nigerian, African, or international media', 'See exact outlets included in each package', 'Compare features and delivery timelines'],
    },
    {
      number: '02',
      title: 'Place Your Order',
      description: 'Provide your business details, choose whether you have a press release ready or need our writing/editing service, and complete payment via Paystack or bank transfer.',
      icon: CreditCard,
      details: ['Secure payment via Paystack', 'Bank transfer option available', 'Guest checkout supported — no account required'],
    },
    {
      number: '03',
      title: 'Submit Your Materials',
      description: 'Upload your press release, supporting images, logos, and any additional instructions. If you selected our writing service, our editorial team will craft your release.',
      icon: Upload,
      details: ['Upload press releases, images, and logos', 'Provide Google Docs links if preferred', 'Add special instructions for the editorial team'],
    },
    {
      number: '04',
      title: 'Editorial Review',
      description: 'Our team reviews your press release for quality and outlet fit. If revisions are needed, we\'ll send you specific feedback. Once approved, your release is cleared for distribution.',
      icon: Eye,
      details: ['Quality and formatting review', 'Clear feedback if revisions needed', 'Fast approval turnaround'],
    },
    {
      number: '05',
      title: 'Distribution',
      description: 'We manually submit your press release to every media outlet in your package. You can track which outlets have accepted and published your release in real time.',
      icon: Radio,
      details: ['Manual submission to each verified outlet', 'Real-time status tracking per outlet', 'Outlet replacement if an outlet declines'],
    },
    {
      number: '06',
      title: 'Publication Report',
      description: 'Once all outlets have published, you receive a detailed PDF report containing live links to every published article, outlet details, and campaign summary.',
      icon: BarChart3,
      details: ['PDF report with live publication links', 'Campaign performance summary', 'Downloadable from your dashboard anytime'],
    },
  ]

  return (
    <>
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-4xl lg:text-5xl font-bold text-ink tracking-tight leading-tight mb-6" style={{ fontFamily: 'var(--font-display)' }}>
            How it works
          </h1>
          <p className="text-lg text-foreground-muted leading-relaxed">
            From choosing a package to downloading your publication report — a clear, trackable process with no surprises.
          </p>
        </div>
      </section>

      {/* Steps */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 lg:pb-24">
        <div className="space-y-12">
          {steps.map((step, index) => (
            <div key={step.number} className="relative">
              {/* Connector line */}
              {index < steps.length - 1 && (
                <div className="absolute left-6 top-16 bottom-0 w-px bg-border hidden lg:block" />
              )}

              <div className="flex gap-6 lg:gap-10">
                {/* Step indicator */}
                <div className="hidden lg:flex flex-col items-center shrink-0">
                  <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-ink text-paper text-sm font-mono font-bold">
                    {step.number}
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 p-6 rounded-xl border border-border bg-surface-raised hover:border-gold/20 transition-colors">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="lg:hidden flex items-center justify-center w-10 h-10 rounded-lg bg-ink text-paper text-xs font-mono font-bold shrink-0">
                      {step.number}
                    </div>
                    <div className="flex-1">
                      <h2 className="text-lg font-semibold text-ink mb-2">{step.title}</h2>
                      <p className="text-sm text-foreground-muted leading-relaxed">{step.description}</p>
                    </div>
                    <div className="hidden sm:flex items-center justify-center w-10 h-10 rounded-lg bg-surface-muted shrink-0">
                      <step.icon className="w-5 h-5 text-foreground-muted" />
                    </div>
                  </div>

                  <ul className="space-y-2 ml-0 lg:ml-0">
                    {step.details.map((detail) => (
                      <li key={detail} className="flex items-start gap-2 text-sm text-foreground-muted">
                        <span className="w-1.5 h-1.5 rounded-full bg-gold mt-1.5 shrink-0" />
                        {detail}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-surface-raised border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
          <h2 className="text-2xl font-bold text-ink tracking-tight mb-4" style={{ fontFamily: 'var(--font-display)' }}>
            Ready to get started?
          </h2>
          <p className="text-foreground-muted mb-6">Browse our packages and place your first order today.</p>
          <Link
            href="/packages"
            className="inline-flex items-center gap-2 px-6 py-3 bg-ink text-paper text-sm font-semibold rounded-lg hover:bg-ink/90 transition-all"
          >
            Browse Packages
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </>
  )
}
