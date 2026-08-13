import type { Metadata } from 'next'
import Link from 'next/link'
import { PenTool, CheckCircle, ArrowRight, FileText, Sparkles, Clock } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Press Release Writing',
  description: 'Professional press release writing service. Our editorial team crafts publication-ready releases based on your brief.',
}

export default function PressReleaseWritingPage() {
  return (
    <>
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-green/10 border border-green/20 text-green text-xs font-medium mb-6">
              <PenTool className="w-3.5 h-3.5" />
              Writing Service
            </div>
            <h1 className="text-4xl lg:text-5xl font-bold text-ink tracking-tight leading-tight mb-6" style={{ fontFamily: 'var(--font-display)' }}>
              We write. Media publishes.
            </h1>
            <p className="text-lg text-foreground-muted leading-relaxed mb-8">
              Don&apos;t have a press release ready? Our experienced editorial team will craft a professional, publication-ready release from your brief — included in select packages or available as an add-on.
            </p>
            <Link
              href="/packages"
              className="inline-flex items-center gap-2 px-6 py-3 bg-accent text-ink text-sm font-semibold rounded-lg hover:bg-accent/90 transition-all"
            >
              View Packages
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* How it works steps */}
          <div className="space-y-4">
            {[
              { step: '01', icon: FileText, title: 'Share your brief', description: 'Tell us about your announcement, key messages, quotes, and any specific angles you want covered.' },
              { step: '02', icon: PenTool, title: 'We draft your release', description: 'Our writers craft a professional press release following AP style and outlet-specific formatting guidelines.' },
              { step: '03', icon: Sparkles, title: 'Review & approve', description: 'You review the draft. We incorporate your feedback until it\'s perfect. Then it goes straight to distribution.' },
              { step: '04', icon: Clock, title: 'Fast turnaround', description: 'First draft delivered within 2-3 business days. Revisions are typically completed within 24 hours.' },
            ].map((item) => (
              <div key={item.step} className="flex gap-4 p-4 rounded-xl border border-border bg-surface-raised">
                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-ink text-paper text-xs font-mono font-bold shrink-0">
                  {item.step}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-ink mb-0.5">{item.title}</h3>
                  <p className="text-sm text-foreground-muted">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* What's included */}
      <section className="bg-surface-raised border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
          <h2 className="text-2xl font-bold text-ink tracking-tight mb-10 text-center" style={{ fontFamily: 'var(--font-display)' }}>
            What&apos;s included in our writing service
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {[
              'AP-style formatting',
              'Compelling headline & subheading',
              'Boilerplate paragraph',
              'Proper quote integration',
              'SEO-friendly structure',
              'Up to 2 rounds of revisions',
              'Fact-checking and proofreading',
              'Media-ready formatting',
              'Fast 2-3 day turnaround',
            ].map((feature) => (
              <div key={feature} className="flex items-center gap-3 p-3">
                <CheckCircle className="w-4.5 h-4.5 text-green shrink-0" />
                <span className="text-sm text-foreground">{feature}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
