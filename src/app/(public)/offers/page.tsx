import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Tag, Clock, CheckCircle, Zap } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Offers',
  description: 'Current deals and promotional offers on PR Platform press release distribution packages.',
}

export default function OffersPage() {
  return (
    <>
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-coral/10 border border-coral/20 text-coral text-xs font-medium mb-6">
            <Tag className="w-3.5 h-3.5" />
            Limited Time
          </div>
          <h1 className="text-4xl lg:text-5xl font-bold text-ink tracking-tight leading-tight mb-6" style={{ fontFamily: 'var(--font-display)' }}>
            Current Offers
          </h1>
          <p className="text-lg text-foreground-muted leading-relaxed">
            Save on press release distribution with our current promotions and bundle deals.
          </p>
        </div>
      </section>

      {/* Offers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 lg:pb-24">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            {
              title: 'First Order Discount',
              discount: '15% OFF',
              description: 'New to PR Platform? Get 15% off your first press release distribution package. Use code at checkout.',
              code: 'FIRST15',
              conditions: ['Valid for new customers only', 'Applies to all packages', 'Cannot be combined with other offers'],
              validUntil: 'December 31, 2026',
            },
            {
              title: 'Bundle & Save',
              discount: '20% OFF',
              description: 'Order 3 or more packages and save 20% on your total. Perfect for multi-market campaigns or recurring distributions.',
              code: 'BUNDLE20',
              conditions: ['Minimum 3 packages in one order', 'Applies to any package combination', 'Valid for all customers'],
              validUntil: 'Ongoing',
            },
            {
              title: 'Startup Special',
              discount: '₦50,000 OFF',
              description: 'Early-stage startups get ₦50,000 off the Nigerian Pro package. Show the world what you\'re building.',
              code: 'STARTUP50K',
              conditions: ['Valid for startups under 2 years old', 'Applies to Nigerian Pro package only', 'One use per company'],
              validUntil: 'September 30, 2026',
            },
            {
              title: 'Referral Reward',
              discount: '₦25,000 Credit',
              description: 'Refer a friend to PR Platform and you both get ₦25,000 credit towards your next order. No limit on referrals.',
              code: 'Ask us for your referral link',
              conditions: ['Referred friend must complete a paid order', 'Credit applied to your account balance', 'No limit on referral count'],
              validUntil: 'Ongoing',
            },
          ].map((offer) => (
            <div key={offer.title} className="flex flex-col p-6 rounded-xl border border-gold/20 bg-surface-raised hover:shadow-md transition-all duration-300">
              <div className="flex items-start justify-between gap-4 mb-4">
                <h2 className="text-lg font-semibold text-ink">{offer.title}</h2>
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-gold/10 text-gold-dark text-sm font-bold whitespace-nowrap">
                  {offer.discount}
                </span>
              </div>

              <p className="text-sm text-foreground-muted leading-relaxed mb-4 flex-1">{offer.description}</p>

              {/* Code */}
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-muted mb-4">
                <span className="text-xs text-foreground-muted">Code:</span>
                <code className="text-sm font-mono font-semibold text-ink">{offer.code}</code>
              </div>

              {/* Conditions */}
              <ul className="space-y-1.5 mb-4">
                {offer.conditions.map((c) => (
                  <li key={c} className="flex items-center gap-2 text-xs text-foreground-muted">
                    <CheckCircle className="w-3.5 h-3.5 text-green shrink-0" />
                    {c}
                  </li>
                ))}
              </ul>

              {/* Valid until */}
              <div className="flex items-center gap-1.5 text-xs text-foreground-muted">
                <Clock className="w-3.5 h-3.5" />
                Valid until: {offer.validUntil}
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
