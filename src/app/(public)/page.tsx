import Link from 'next/link'
import { ArrowRight, Zap, Shield, BarChart3, Globe, Radio, ChevronRight, Star, Users, FileText, CheckCircle2, TrendingUp } from 'lucide-react'
import { OutletMarquee } from '@/components/marketing/outlet-marquee'
import { OutletOrbit } from '@/components/marketing/outlet-orbit'
import { AccordionGroup, AccordionItem } from '@/components/ui/accordion'

const FEATURE_REASONS = [
  {
    title: 'Instant third-party credibility',
    description:
      'A press release on your own site is a claim. The same story on Forbes, Reuters, or Vanguard is evidence — readers trust an outlet’s judgment more than a brand’s.',
  },
  {
    title: 'Backlinks that compound in search',
    description:
      'Every published article links back to you from a real news domain. That adds up over time, helping your brand surface higher for the searches that matter.',
  },
  {
    title: 'A shareable proof point',
    description:
      'A live article you can send an investor, partner, or customer carries more weight than a screenshot or a line on your website — and it stays online after the news cycle passes.',
  },
  {
    title: 'Reach beyond your own audience',
    description:
      'Your story reaches people who follow the outlet, not just people who already follow you — the whole point of earned media over just posting it yourself.',
  },
  {
    title: 'One clean record for later',
    description:
      'Every campaign ends with a report listing every live link. Months later, it’s still there — easy to reference, cite, or forward.',
  },
  {
    title: 'Momentum for what comes next',
    description:
      'A track record of real placements makes the next journalist, investor, or partner take your outreach more seriously than a brand with no coverage history.',
  },
]

// ---------------------------------------------------------------------------
// Homepage — Architecture spec Section 5
// Uses (public) layout for navbar + footer
// ---------------------------------------------------------------------------

export default function HomePage() {
  return (
    <>
      {/* ================================================================ */}
      {/* Hero Section — left-aligned copy, right-aligned live report preview */}
      {/* ================================================================ */}
      <section className="relative overflow-hidden bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-28">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-20 items-center">
            {/* Left — copy */}
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-green/10 border border-green/20 text-green text-xs font-medium mb-6 lg:mb-8">
                <Zap className="w-3.5 h-3.5" />
                Trusted by 500+ businesses
              </div>

              <h1
                className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold text-ink tracking-tight leading-[1.08] mb-5 lg:mb-6 text-balance"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Amplify your story.{' '}
                <span className="text-green">Reach every outlet.</span>
              </h1>

              <p className="text-lg text-foreground-muted leading-relaxed mb-7 lg:mb-10 max-w-lg">
                Professional press release distribution to verified media outlets across Nigeria, Africa, and the world. Submit your release, we handle the rest.
              </p>

              <div className="flex flex-col sm:flex-row items-start gap-4">
                <Link
                  href="/packages"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-accent text-ink text-sm font-semibold rounded-lg hover:bg-accent/90 transition-all hover:shadow-lg"
                >
                  Browse Packages
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/how-it-works"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-surface-raised text-foreground text-sm font-semibold rounded-lg border border-border hover:border-foreground-muted transition-all"
                >
                  How It Works
                </Link>
              </div>
            </div>

            {/* Right — live report preview card */}
            <div className="relative">
              <div className="absolute -inset-6 bg-green/10 blur-3xl rounded-full" aria-hidden="true" />
              <div className="relative rounded-2xl border border-border bg-surface-raised shadow-xl overflow-hidden">
                <div className="flex items-center gap-1.5 px-4 py-3 border-b border-border bg-surface-muted/60">
                  <span className="w-2.5 h-2.5 rounded-full bg-coral/60" />
                  <span className="w-2.5 h-2.5 rounded-full bg-accent/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-green/60" />
                  <span className="ml-3 text-xs font-mono text-foreground-muted truncate">
                    prplatform.com/dashboard/orders/PRP-2026-0431
                  </span>
                </div>
                <div className="p-6 pb-10">
                  <p className="text-xs uppercase tracking-wide text-foreground-muted mb-1">
                    Publication report
                  </p>
                  <p
                    className="text-2xl font-bold text-ink mb-4"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    12 / 12 outlets live
                  </p>
                  <div className="space-y-2.5">
                    {['Forbes', 'Reuters'].map((name) => (
                      <div
                        key={name}
                        className="flex items-center justify-between px-3 py-2 rounded-lg bg-surface-muted/60"
                      >
                        <span className="text-sm text-foreground">{name}</span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-green">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Published
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-5 -left-5 hidden sm:flex items-center gap-3 px-4 py-3 rounded-xl border border-border bg-surface-raised shadow-lg">
                <div className="w-8 h-8 rounded-lg bg-green/10 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4 text-green" />
                </div>
                <div>
                  <p className="text-sm font-bold text-ink leading-none">2,000+</p>
                  <p className="text-[11px] text-foreground-muted mt-0.5">Releases published</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <OutletMarquee />

      {/* ================================================================ */}
      {/* How It Works — 4 steps */}
      {/* ================================================================ */}
      <section className="bg-surface-raised border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
          <div className="text-center mb-16">
            <h2
              className="text-3xl font-bold text-ink tracking-tight mb-4"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Four steps to publication
            </h2>
            <p className="text-foreground-muted max-w-lg mx-auto">
              From order to publication report — a streamlined process designed for speed and transparency.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Choose a Package', description: 'Browse packages tailored to your industry, region, and budget.', icon: Globe },
              { step: '02', title: 'Submit Your Release', description: 'Upload your press release or request our writing service.', icon: FileText },
              { step: '03', title: 'We Distribute', description: 'Our team submits to verified media outlets in your package.', icon: Radio },
              { step: '04', title: 'Get Your Report', description: 'Download a publication report with live links to every article.', icon: BarChart3 },
            ].map((item) => (
              <div key={item.step} className="flex flex-col items-start p-6 rounded-xl border border-border bg-surface hover:border-green/30 hover:shadow-md transition-all duration-300">
                <span className="text-xs font-mono font-semibold text-green mb-4">{item.step}</span>
                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-ink/5 mb-4">
                  <item.icon className="w-5 h-5 text-ink" />
                </div>
                <h3 className="text-base font-semibold text-ink mb-2">{item.title}</h3>
                <p className="text-sm text-foreground-muted leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* Why getting featured matters */}
      {/* ================================================================ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
        <div className="grid lg:grid-cols-2 gap-14 lg:gap-20 items-center">
          <OutletOrbit />

          <div>
            <h2
              className="text-3xl lg:text-4xl font-bold text-ink tracking-tight mb-4 text-balance"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Why getting featured matters
            </h2>
            <p className="text-foreground-muted leading-relaxed mb-8 max-w-lg">
              It&rsquo;s not just a mention. Here&rsquo;s what a real placement on a real outlet actually does for your brand.
            </p>

            <AccordionGroup>
              {FEATURE_REASONS.map((reason, index) => (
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

            <Link
              href="/packages"
              className="inline-flex items-center gap-2 mt-8 px-6 py-3 bg-accent text-ink text-sm font-semibold rounded-lg hover:bg-accent/90 transition-all hover:shadow-lg"
            >
              Browse Packages
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* Quick stats */}
      {/* ================================================================ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { value: '500+', label: 'Businesses served', icon: Users },
            { value: '2,000+', label: 'Releases published', icon: FileText },
            { value: '150+', label: 'Media outlets', icon: Globe },
            { value: '98%', label: 'Client satisfaction', icon: Star },
          ].map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col gap-4 p-6 rounded-xl border border-border bg-surface-raised shadow-xs hover:shadow-sm transition-shadow"
            >
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-green/10">
                <stat.icon className="w-5 h-5 text-green" />
              </div>
              <div>
                <p
                  className="text-3xl font-bold text-ink tabular-nums leading-none"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {stat.value}
                </p>
                <p className="text-sm text-foreground-muted mt-2">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ================================================================ */}
      {/* Trust signals */}
      {/* ================================================================ */}
      <section className="bg-surface-raised border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-ink tracking-tight mb-4" style={{ fontFamily: 'var(--font-display)' }}>
              Why brands trust us
            </h2>
            <p className="text-foreground-muted max-w-lg mx-auto">
              We take the complexity out of press release distribution so you can focus on your story.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Shield, title: 'Verified Outlets Only', description: 'Every media platform in our network is verified. No fake sites, no link farms — only real publications with real audiences.' },
              { icon: BarChart3, title: 'Transparent Tracking', description: 'Watch your order move through every stage. See exactly which outlets have published your release with live links.' },
              { icon: Globe, title: 'Global Reach', description: 'From Nigerian media to international outlets — packages for every region, industry, and budget. Start local or go global.' },
            ].map((item) => (
              <div key={item.title} className="flex flex-col items-start p-6 rounded-xl border border-border bg-surface">
                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-green/10 mb-4">
                  <item.icon className="w-5 h-5 text-green" />
                </div>
                <h3 className="text-base font-semibold text-ink mb-2">{item.title}</h3>
                <p className="text-sm text-foreground-muted leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* Testimonials preview */}
      {/* ================================================================ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold text-ink tracking-tight mb-4" style={{ fontFamily: 'var(--font-display)' }}>
            What our clients say
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { name: 'Adebayo O.', role: 'CEO, TechStart Lagos', quote: 'The transparency was the game-changer. We could see exactly where our press release was published, with live links to prove it.' },
            { name: 'Funke A.', role: 'PR Manager, FinServ Group', quote: 'We switched from our previous PR agency to this platform and cut our distribution costs by 60% while reaching more outlets.' },
            { name: 'Chidi E.', role: 'Founder, GreenEnergy Africa', quote: 'From submission to publication in 5 days. The team handled everything, and the final report was exactly what our investors needed.' },
          ].map((testimonial) => (
            <div key={testimonial.name} className="flex flex-col p-6 rounded-xl border border-border bg-surface-raised">
              <div className="flex items-center gap-0.5 mb-4">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-green text-green" />
                ))}
              </div>
              <blockquote className="text-sm text-foreground leading-relaxed mb-4 flex-1">
                &ldquo;{testimonial.quote}&rdquo;
              </blockquote>
              <div>
                <p className="text-sm font-semibold text-ink">{testimonial.name}</p>
                <p className="text-xs text-foreground-muted">{testimonial.role}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center mt-10">
          <Link
            href="/testimonials"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-muted hover:text-foreground transition-colors"
          >
            View all testimonials
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* ================================================================ */}
      {/* CTA Section */}
      {/* ================================================================ */}
      <section className="bg-ink">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
          <div className="max-w-2xl mx-auto text-center">
            <h2
              className="text-3xl font-bold text-paper tracking-tight mb-4"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Ready to amplify your story?
            </h2>
            <p className="text-slate-light mb-8">
              Join hundreds of businesses who trust us with their press release distribution.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/packages"
                className="inline-flex items-center gap-2 px-6 py-3 bg-paper text-ink text-sm font-semibold rounded-lg hover:bg-paper/90 transition-all hover:shadow-lg"
              >
                Browse Packages
                <ChevronRight className="w-4 h-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 px-6 py-3 border border-paper/20 text-paper text-sm font-semibold rounded-lg hover:bg-paper/10 transition-all"
              >
                Talk to Us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
