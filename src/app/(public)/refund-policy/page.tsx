import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Refund Policy',
  description: 'PR Platform refund policy — learn about our refund process, eligibility, and timelines for press release distribution orders.',
}

export default function RefundPolicyPage() {
  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
      <h1 className="text-4xl font-bold text-ink tracking-tight mb-8" style={{ fontFamily: 'var(--font-display)' }}>
        Refund Policy
      </h1>

      <div className="space-y-8">
        <p className="text-foreground-muted leading-relaxed">
          We are committed to delivering the services described in your package. This policy outlines the circumstances under which refunds are available.
        </p>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">Full Refund Eligibility</h2>
          <p className="text-sm text-foreground-muted leading-relaxed mb-3">You are eligible for a full refund if:</p>
          <ul className="space-y-2 text-sm text-foreground-muted">
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" />Your order is cancelled before we begin processing (before &quot;Submitted&quot; status)</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" />We are unable to fulfill the agreed-upon number of outlets in your package</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" />A duplicate payment was processed in error</li>
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">Partial Refund Eligibility</h2>
          <p className="text-sm text-foreground-muted leading-relaxed mb-3">You may be eligible for a partial refund if:</p>
          <ul className="space-y-2 text-sm text-foreground-muted">
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-gold mt-1.5 shrink-0" />We are unable to publish on all outlets in your package (refund proportional to unfulfilled outlets)</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-gold mt-1.5 shrink-0" />Significant delays beyond the stated delivery timeline (assessed case-by-case)</li>
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">Non-Refundable Situations</h2>
          <ul className="space-y-2 text-sm text-foreground-muted">
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-coral mt-1.5 shrink-0" />The press release was published as agreed, and you are dissatisfied with the outlet quality (outlets are listed before purchase)</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-coral mt-1.5 shrink-0" />Your press release was rejected by outlets due to content that violates our editorial guidelines</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-coral mt-1.5 shrink-0" />You failed to submit materials or respond to review feedback within 30 days of purchase</li>
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">How to Request a Refund</h2>
          <p className="text-sm text-foreground-muted leading-relaxed">
            To request a refund, contact us through the message feature on your order dashboard or email us at <a href="mailto:support@prplatform.com" className="text-gold-dark hover:underline">support@prplatform.com</a> with your order number and reason for the request. Refund requests are reviewed within 3-5 business days. Approved refunds are processed to the original payment method within 7-10 business days.
          </p>
        </div>

        <div className="pt-4 border-t border-border">
          <p className="text-xs text-foreground-muted">Last updated: August 2026</p>
        </div>
      </div>
    </section>
  )
}
