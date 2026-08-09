import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'PR Platform terms of service — the agreement governing your use of our press release distribution platform.',
}

export default function TermsPage() {
  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
      <h1 className="text-4xl font-bold text-ink tracking-tight mb-8" style={{ fontFamily: 'var(--font-display)' }}>
        Terms of Service
      </h1>

      <div className="space-y-8">
        <p className="text-foreground-muted leading-relaxed">
          By using PR Platform (&quot;the Platform&quot;), you agree to these Terms of Service. Please read them carefully before placing an order.
        </p>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">1. Service Description</h2>
          <p className="text-sm text-foreground-muted leading-relaxed">
            PR Platform provides press release distribution services to media outlets as described in each package. We submit your press release to the outlets listed in your selected package and provide a publication report upon completion. We do not guarantee editorial coverage — outlets retain independent editorial discretion over what they publish.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">2. Orders & Payment</h2>
          <p className="text-sm text-foreground-muted leading-relaxed">
            By placing an order, you agree to pay the listed price for your selected package. Payments are processed securely via Paystack or bank transfer. Orders are confirmed upon successful payment verification. Prices are listed in Nigerian Naira (NGN) unless otherwise specified.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">3. Content Responsibility</h2>
          <p className="text-sm text-foreground-muted leading-relaxed">
            You are responsible for the accuracy and legality of the press release content you submit. Content must comply with our Editorial Guidelines. We reserve the right to reject content that violates our guidelines, applicable laws, or media outlet standards.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">4. Delivery Timeline</h2>
          <p className="text-sm text-foreground-muted leading-relaxed">
            Delivery timelines are estimates and begin after your press release is approved by our editorial team. Timelines may vary based on outlet availability, editorial calendar, and submission volume. We will communicate any significant delays.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">5. Outlet Replacement</h2>
          <p className="text-sm text-foreground-muted leading-relaxed">
            If a media outlet in your package declines to publish your press release, we will replace it with an equivalent outlet at no additional cost. The replacement outlet will be of similar reach and quality.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">6. Intellectual Property</h2>
          <p className="text-sm text-foreground-muted leading-relaxed">
            You retain full ownership of your press release content. By submitting content for distribution, you grant us a limited license to share it with media outlets for publication purposes. If you use our writing service, you receive full ownership of the written content upon payment.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">7. Limitation of Liability</h2>
          <p className="text-sm text-foreground-muted leading-relaxed">
            PR Platform&apos;s liability is limited to the amount paid for the specific order in question. We are not liable for indirect, incidental, or consequential damages arising from the use of our services.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">8. Modifications</h2>
          <p className="text-sm text-foreground-muted leading-relaxed">
            We may update these Terms from time to time. Continued use of the Platform after changes constitutes acceptance of the updated Terms.
          </p>
        </div>

        <div className="pt-4 border-t border-border">
          <p className="text-xs text-foreground-muted">Last updated: August 2026</p>
        </div>
      </div>
    </section>
  )
}
