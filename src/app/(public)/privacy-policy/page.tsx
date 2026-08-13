import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'PR Platform privacy policy — how we collect, use, store, and protect your personal information.',
}

export default function PrivacyPolicyPage() {
  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
      <h1 className="text-4xl font-bold text-ink tracking-tight mb-8" style={{ fontFamily: 'var(--font-display)' }}>
        Privacy Policy
      </h1>

      <div className="space-y-8">
        <p className="text-foreground-muted leading-relaxed">
          This Privacy Policy explains how PR Platform (&quot;we,&quot; &quot;us,&quot; or &quot;our&quot;) collects, uses, and protects your personal information when you use our website and services.
        </p>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">Information We Collect</h2>
          <p className="text-sm text-foreground-muted leading-relaxed mb-3">We collect information in the following ways:</p>
          <ul className="space-y-2 text-sm text-foreground-muted">
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" /><strong className="text-foreground">Account information:</strong> Name, email address, phone number, and business information when you create an account or place an order.</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" /><strong className="text-foreground">Order data:</strong> Press release content, uploaded files, payment information (processed securely via Paystack — we do not store card details), and order history.</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" /><strong className="text-foreground">Usage data:</strong> Browser type, IP address, pages visited, and interaction patterns collected through cookies and analytics tools.</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" /><strong className="text-foreground">Communications:</strong> Messages sent through our contact form, order messaging system, or email.</li>
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">How We Use Your Information</h2>
          <ul className="space-y-2 text-sm text-foreground-muted">
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" />To process and fulfill your orders</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" />To communicate with you about your orders and account</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" />To send transactional emails (order confirmations, status updates, reports)</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" />To improve our platform and services</li>
            <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0" />To comply with legal obligations</li>
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">Data Security</h2>
          <p className="text-sm text-foreground-muted leading-relaxed">
            We implement industry-standard security measures to protect your data. All data transmission is encrypted via TLS/SSL. Payment processing is handled by Paystack, a PCI-DSS compliant payment processor. We do not store credit card details on our servers.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">Your Rights</h2>
          <p className="text-sm text-foreground-muted leading-relaxed">
            You have the right to access, correct, or delete your personal information. You can update your account details from your dashboard or contact us at <a href="mailto:privacy@prplatform.com" className="text-green hover:underline">privacy@prplatform.com</a> to request data deletion.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-ink mb-3">Contact</h2>
          <p className="text-sm text-foreground-muted leading-relaxed">
            For privacy-related inquiries, contact us at <a href="mailto:privacy@prplatform.com" className="text-green hover:underline">privacy@prplatform.com</a>.
          </p>
        </div>

        <div className="pt-4 border-t border-border">
          <p className="text-xs text-foreground-muted">Last updated: August 2026</p>
        </div>
      </div>
    </section>
  )
}
