import type { Metadata } from 'next'
import { Shield, Users, Globe, Target, Award, Handshake } from 'lucide-react'
import { AccordionGroup, AccordionItem } from '@/components/ui/accordion'

const REASONS = [
  {
    title: 'Verified outlets, not a spray-and-pray list',
    description: 'Every outlet in a package is a real, named publication — not a bulk list of unknown sites. You see exactly where your release is going before you pay.',
  },
  {
    title: 'Editorial review before anything goes out',
    description: 'Our editorial team checks every release for quality and outlet fit before submission, so what gets published reflects well on your brand.',
  },
  {
    title: 'Live status tracking, not radio silence',
    description: 'Your dashboard shows exactly which outlets have accepted, published, or are still pending — updated in real time, not "check back later."',
  },
  {
    title: 'A publication report you can actually use',
    description: 'Once distribution completes, you get a downloadable report with live links to every published article — ready to share, cite, or forward to investors.',
  },
  {
    title: 'Outlet replacement at no extra cost',
    description: "If an outlet declines your release, we substitute an equivalent one and keep you posted — your package's value stays intact.",
  },
  {
    title: 'No hidden fees',
    description: 'The price shown at checkout is the price you pay. Writing and editing add-ons are listed clearly, never bundled in as a surprise.',
  },
]

export const metadata: Metadata = {
  title: 'About Us',
  description: 'Learn about PR Platform — our mission, our team, and why we are the trusted choice for press release distribution across Africa and beyond.',
}

export default function AboutPage() {
  return (
    <>
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
        <div className="max-w-3xl">
          <h1 className="text-4xl lg:text-5xl font-bold text-ink tracking-tight leading-tight mb-6" style={{ fontFamily: 'var(--font-display)' }}>
            We connect brands to the media outlets that matter
          </h1>
          <p className="text-lg text-foreground-muted leading-relaxed">
            PR Platform was built to solve a simple problem: getting your story published shouldn&apos;t require a PR agency, personal connections, or guesswork. We built a transparent, trackable platform that handles distribution so you can focus on your message.
          </p>
        </div>
      </section>

      {/* Mission & Values */}
      <section className="bg-surface-raised border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
            <div>
              <h2 className="text-2xl font-bold text-ink tracking-tight mb-4" style={{ fontFamily: 'var(--font-display)' }}>
                Our Mission
              </h2>
              <p className="text-foreground-muted leading-relaxed mb-6">
                To democratize press release distribution by making it accessible, affordable, and transparent for businesses of every size — from startups to established enterprises.
              </p>
              <p className="text-foreground-muted leading-relaxed">
                We believe every business has a story worth telling. Our platform ensures that story reaches the right media outlets, with full visibility into every step of the process.
              </p>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-ink tracking-tight mb-6" style={{ fontFamily: 'var(--font-display)' }}>
                Our Values
              </h2>
              <div className="space-y-5">
                {[
                  { icon: Shield, title: 'Transparency', description: 'Every outlet is verified. Every status is visible. No hidden fees, no vague promises.' },
                  { icon: Target, title: 'Results-Driven', description: 'We measure success by published articles with live links, not vague "impressions."' },
                  { icon: Handshake, title: 'Client First', description: 'Your deadlines are our deadlines. We review, revise, and distribute on your timeline.' },
                ].map((value) => (
                  <div key={value.title} className="flex gap-4">
                    <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-green/10 shrink-0 mt-0.5">
                      <value.icon className="w-4.5 h-4.5 text-green" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-ink mb-1">{value.title}</h3>
                      <p className="text-sm text-foreground-muted">{value.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What we do */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold text-ink tracking-tight mb-4" style={{ fontFamily: 'var(--font-display)' }}>
            What we do
          </h2>
          <p className="text-foreground-muted max-w-lg mx-auto">
            We manage everything around press release distribution — you focus on your story.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: Globe, title: 'Media Distribution', description: 'We submit your press release to verified media outlets across Nigeria, Africa, and international markets.' },
            { icon: Users, title: 'Editorial Support', description: 'Need help writing or editing your release? Our editorial team can craft or polish your press release before distribution.' },
            { icon: Award, title: 'Publication Reports', description: 'Every completed order comes with a detailed report containing live links, outlet details, and campaign performance data.' },
          ].map((service) => (
            <div key={service.title} className="p-6 rounded-xl border border-border bg-surface-raised">
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-ink/5 mb-4">
                <service.icon className="w-5 h-5 text-ink" />
              </div>
              <h3 className="text-base font-semibold text-ink mb-2">{service.title}</h3>
              <p className="text-sm text-foreground-muted leading-relaxed">{service.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why brands choose us */}
      <section className="bg-surface-raised border-t border-border">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-ink tracking-tight mb-4" style={{ fontFamily: 'var(--font-display)' }}>
              Why brands choose us
            </h2>
            <p className="text-foreground-muted max-w-lg mx-auto">
              Six reasons distribution through PR Platform holds up to scrutiny.
            </p>
          </div>

          <AccordionGroup>
            {REASONS.map((reason, index) => (
              <AccordionItem
                key={reason.title}
                defaultOpen={index === 0}
                title={
                  <span className="flex items-baseline gap-3">
                    <span className="font-mono text-xs text-green">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    {reason.title}
                  </span>
                }
              >
                {reason.description}
              </AccordionItem>
            ))}
          </AccordionGroup>
        </div>
      </section>
    </>
  )
}
