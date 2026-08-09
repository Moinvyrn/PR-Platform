import Link from 'next/link'
import { ArrowRight, Zap, Shield, BarChart3, Globe, Radio, ChevronRight, Star, Users, FileText } from 'lucide-react'

// ---------------------------------------------------------------------------
// Homepage — Architecture spec Section 5
// Uses (public) layout for navbar + footer
// ---------------------------------------------------------------------------

export default function HomePage() {
  return (
    <>
      {/* ================================================================ */}
      {/* Hero Section — Broadcast ripple motif */}
      {/* ================================================================ */}
      <section className="relative overflow-hidden">
        {/* Ripple background motif */}
        <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none">
          {/* Scales with the viewport so the motif still reads on a phone —
              at a fixed 800px it was almost entirely cropped. */}
          <div className="relative aspect-square w-[140vw] max-w-[800px]">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="absolute inset-0 rounded-full border-2 border-ink"
                style={{ transform: `scale(${0.15 + i * 0.17})` }}
              />
            ))}
          </div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
          <div className="max-w-3xl mx-auto text-center">
            {/* Signal badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gold/10 border border-gold/20 text-gold-dark text-xs font-medium mb-8">
              <Zap className="w-3.5 h-3.5" />
              Trusted by 500+ businesses
            </div>

            <h1
              className="text-4xl sm:text-5xl lg:text-6xl font-bold text-ink tracking-tight leading-[1.1] mb-6"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Amplify your story.{' '}
              <span className="text-gold">Reach every outlet.</span>
            </h1>

            <p className="text-lg sm:text-xl text-foreground-muted leading-relaxed mb-10 max-w-2xl mx-auto">
              Professional press release distribution to verified media outlets across Nigeria, Africa, and the world. Submit your release, we handle the rest.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/packages"
                className="inline-flex items-center gap-2 px-6 py-3 bg-ink text-paper text-sm font-semibold rounded-lg hover:bg-ink/90 transition-all hover:shadow-lg w-full sm:w-auto justify-center"
              >
                Browse Packages
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/how-it-works"
                className="inline-flex items-center gap-2 px-6 py-3 bg-surface-raised text-foreground text-sm font-semibold rounded-lg border border-border hover:border-foreground-muted transition-all w-full sm:w-auto justify-center"
              >
                How It Works
              </Link>
            </div>
          </div>
        </div>
      </section>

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
              <div key={item.step} className="flex flex-col items-start p-6 rounded-xl border border-border bg-surface hover:border-gold/30 hover:shadow-md transition-all duration-300">
                <span className="text-xs font-mono font-semibold text-gold mb-4">{item.step}</span>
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
      {/* Stats bar */}
      {/* ================================================================ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          {[
            { value: '500+', label: 'Businesses Served' },
            { value: '2,000+', label: 'Releases Published' },
            { value: '150+', label: 'Media Outlets' },
            { value: '98%', label: 'Client Satisfaction' },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="text-3xl lg:text-4xl font-bold text-ink tabular-nums mb-1" style={{ fontFamily: 'var(--font-display)' }}>
                {stat.value}
              </p>
              <p className="text-sm text-foreground-muted">{stat.label}</p>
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
                  <Star key={i} className="w-4 h-4 fill-gold text-gold" />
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
                className="inline-flex items-center gap-2 px-6 py-3 bg-gold text-ink text-sm font-semibold rounded-lg hover:bg-gold-light transition-all hover:shadow-lg"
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
