import type { Metadata } from 'next'
import Link from 'next/link'
import { Star, Quote, ArrowRight } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Testimonials',
  description: 'See what businesses say about PR Platform — real reviews from clients who\'ve used our press release distribution services.',
}

const TESTIMONIALS = [
  {
    name: 'Adebayo Ogunlesi',
    role: 'CEO',
    company: 'TechStart Lagos',
    quote: 'The transparency was the game-changer for us. We could see exactly where our press release was published, with live links to prove it. No more guessing whether the PR agency actually did the work.',
    rating: 5,
  },
  {
    name: 'Funke Adeyemi',
    role: 'PR Manager',
    company: 'FinServ Group',
    quote: 'We switched from our previous PR agency to this platform and cut our distribution costs by 60% while reaching more outlets. The dashboard makes tracking incredibly easy.',
    rating: 5,
  },
  {
    name: 'Chidi Eze',
    role: 'Founder',
    company: 'GreenEnergy Africa',
    quote: 'From submission to publication in 5 days. The team handled everything including editing our press release, and the final report was exactly what our investors needed to see.',
    rating: 5,
  },
  {
    name: 'Amara Nwosu',
    role: 'Marketing Director',
    company: 'Bloom Healthcare',
    quote: 'We needed coverage across both Nigerian and international media outlets for our Series A announcement. PR Platform delivered on all 18 outlets in the package — every single one.',
    rating: 5,
  },
  {
    name: 'Ibrahim Musa',
    role: 'Co-Founder',
    company: 'LogiTrack',
    quote: 'As a startup with no PR experience, I was intimidated by the whole process. Their writing service took my rough notes and turned them into a professional press release that got published everywhere.',
    rating: 5,
  },
  {
    name: 'Ngozi Okafor',
    role: 'Brand Manager',
    company: 'Afro Cosmetics',
    quote: 'We\'ve used PR Platform for three product launches now. The consistency and reliability is what keeps us coming back. Their editorial team also catches errors we miss every time.',
    rating: 5,
  },
  {
    name: 'Kwame Asante',
    role: 'CEO',
    company: 'PanAfrican Ventures',
    quote: 'The African media package was perfect for our expansion announcement. Coverage in Ghana, Kenya, South Africa, and Nigeria — exactly the markets we were entering.',
    rating: 5,
  },
  {
    name: 'Sade Johnson',
    role: 'Head of Communications',
    company: 'Atlas Properties',
    quote: 'The publication report is the best part. I can share a professional PDF with our board showing exactly where we were published, with clickable links. It makes reporting so much easier.',
    rating: 5,
  },
  {
    name: 'Tunde Bakare',
    role: 'Founder',
    company: 'EduBridge',
    quote: 'When one outlet in our package declined, they immediately replaced it with an equivalent one at no extra cost. That level of accountability is rare in this industry.',
    rating: 5,
  },
]

export default function TestimonialsPage() {
  return (
    <>
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-4xl lg:text-5xl font-bold text-ink tracking-tight leading-tight mb-6" style={{ fontFamily: 'var(--font-display)' }}>
            Trusted by businesses across Africa
          </h1>
          <p className="text-lg text-foreground-muted leading-relaxed">
            Real stories from real clients. See why hundreds of businesses choose PR Platform for their press release distribution.
          </p>
        </div>
      </section>

      {/* Testimonials grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 lg:pb-24">
        <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
          {TESTIMONIALS.map((t, index) => (
            <div
              key={t.name}
              className="break-inside-avoid rounded-xl border border-border bg-surface-raised p-6"
            >
              {/* Rating */}
              <div className="flex items-center gap-0.5 mb-4">
                {[...Array(t.rating)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-green text-green" />
                ))}
              </div>

              {/* Quote */}
              <blockquote className="text-sm text-foreground leading-relaxed mb-5">
                &ldquo;{t.quote}&rdquo;
              </blockquote>

              {/* Author */}
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-9 h-9 rounded-full bg-ink text-paper text-xs font-semibold">
                  {t.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">{t.name}</p>
                  <p className="text-xs text-foreground-muted">{t.role}, {t.company}</p>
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
            Join these businesses
          </h2>
          <p className="text-foreground-muted mb-6 max-w-md mx-auto">
            Start your press release distribution today and see why our clients keep coming back.
          </p>
          <Link
            href="/packages"
            className="inline-flex items-center gap-2 px-6 py-3 bg-accent text-ink text-sm font-semibold rounded-lg hover:bg-accent/90 transition-all"
          >
            Browse Packages
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </>
  )
}
