import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Editorial Guidelines',
  description: 'PR Platform editorial guidelines for press release submissions. Learn our standards for content quality, formatting, and acceptable topics.',
}

export default function EditorialGuidelinesPage() {
  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
      <h1 className="text-4xl font-bold text-ink tracking-tight mb-8" style={{ fontFamily: 'var(--font-display)' }}>
        Editorial Guidelines
      </h1>

      <div className="prose-custom space-y-8">
        <div>
          <p className="text-foreground-muted leading-relaxed">
            These guidelines ensure that every press release distributed through our platform meets the quality standards expected by verified media outlets. Following these guidelines increases your chances of publication and reduces review time.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">Content Standards</h2>
          <ul className="space-y-2 text-sm text-foreground-muted">
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" />Press releases must be factual and verifiable. Claims should be supported by data or quotes from authorized spokespersons.</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" />Content must be original and not previously published elsewhere. Duplicate content will be flagged during review.</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" />Releases should be newsworthy — product launches, company milestones, partnerships, funding rounds, events, or expert commentary.</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" />Promotional or overtly sales-focused content will be returned for revision to match editorial tone.</li>
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">Formatting Requirements</h2>
          <ul className="space-y-2 text-sm text-foreground-muted">
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" />Headline: Clear, concise, and under 80 characters. Avoid ALL CAPS or excessive punctuation.</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" />Body: 400-800 words recommended. Include a strong lead paragraph, supporting details, at least one direct quote, and a boilerplate.</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" />Images: High-resolution (minimum 1200x800px), relevant to the content. Include captions and credits where applicable.</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" />Links: Include one website link. Additional links may be accepted depending on the outlet.</li>
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">Prohibited Content</h2>
          <ul className="space-y-2 text-sm text-foreground-muted">
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-coral mt-1.5 shrink-0" />Content promoting illegal activities or substances</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-coral mt-1.5 shrink-0" />Defamatory, misleading, or unverifiable claims</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-coral mt-1.5 shrink-0" />Hate speech, discrimination, or content targeting individuals/groups</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-coral mt-1.5 shrink-0" />Content violating intellectual property or copyright</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-coral mt-1.5 shrink-0" />Cryptocurrency, gambling, or adult content (unless industry-specific outlet)</li>
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">Review Process</h2>
          <p className="text-sm text-foreground-muted leading-relaxed">
            Every press release goes through our editorial review before distribution. Reviews are typically completed within 1-2 business days. If your release needs revisions, we&apos;ll provide specific, actionable feedback. Once approved, distribution begins immediately.
          </p>
        </div>

        <div className="pt-4 border-t border-border">
          <p className="text-xs text-foreground-muted">Last updated: August 2026</p>
        </div>
      </div>
    </section>
  )
}
