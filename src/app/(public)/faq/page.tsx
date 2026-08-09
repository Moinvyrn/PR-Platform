'use client'

import type { Metadata } from 'next'
import { useState } from 'react'
import { ChevronDown, HelpCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import Link from 'next/link'

// ---------------------------------------------------------------------------
// FAQ — Accordion component
// ---------------------------------------------------------------------------

const FAQ_SECTIONS = [
  {
    title: 'Getting Started',
    items: [
      {
        question: 'How does PR Platform work?',
        answer: 'Choose a package, place your order, submit your press release (or request our writing service), and we handle the rest. We submit your release to verified media outlets and provide you with a publication report containing live links once distribution is complete.',
      },
      {
        question: 'Do I need an account to place an order?',
        answer: 'No, we support guest checkout. You can place an order with just your email address. However, creating an account lets you track orders, communicate with our team, and access your publication reports from a dashboard.',
      },
      {
        question: 'What if I don\'t have a press release ready?',
        answer: 'No problem! When placing your order, you can select "I need writing help" and our editorial team will craft a professional, publication-ready press release based on your brief and key messages. This service is included in some packages or available as an add-on.',
      },
    ],
  },
  {
    title: 'Packages & Pricing',
    items: [
      {
        question: 'How do I choose the right package?',
        answer: 'Our packages are organized by region (Nigerian, African, International) and use case (industry-specific, personal branding, etc.). Each package lists the specific media outlets included, delivery timeline, and pricing. If you\'re unsure, use our recommendation quiz or contact us for guidance.',
      },
      {
        question: 'Are there hidden fees?',
        answer: 'No. The price you see is the price you pay. Writing and editing services are clearly listed as included or add-on for each package. There are no surprise charges after purchase.',
      },
      {
        question: 'Can I use a discount code?',
        answer: 'Yes! Enter your discount code during checkout to receive the applicable discount. Discount codes may have usage limits and expiration dates.',
      },
      {
        question: 'What payment methods do you accept?',
        answer: 'We accept card payments via Paystack (Visa, Mastercard, Verve) and bank transfers. For bank transfers, upload your proof of payment and our team will verify it manually.',
      },
    ],
  },
  {
    title: 'Orders & Distribution',
    items: [
      {
        question: 'How long does distribution take?',
        answer: 'Delivery timelines vary by package and are clearly listed — typically 3-14 business days. The timeline begins after your press release is approved by our editorial team.',
      },
      {
        question: 'Can I track my order?',
        answer: 'Yes! Your dashboard shows real-time order status including which outlets have accepted, published, or are pending. You\'ll also receive email notifications at key milestones.',
      },
      {
        question: 'What happens if a media outlet rejects my release?',
        answer: 'If an outlet in your package declines to publish your release, we replace it with an equivalent outlet at no additional cost. This is reflected in your order tracking.',
      },
      {
        question: 'What is included in the publication report?',
        answer: 'The publication report is a PDF document containing live links to every published article, the outlet names, publication dates, and a campaign summary. It\'s downloadable from your dashboard.',
      },
    ],
  },
  {
    title: 'Refunds & Support',
    items: [
      {
        question: 'What is your refund policy?',
        answer: 'We offer refunds on a case-by-case basis. If we are unable to fulfill your order as described, you are eligible for a full or partial refund. See our Refund Policy page for complete details.',
      },
      {
        question: 'How do I contact support?',
        answer: 'You can reach us through the Contact page, or by sending a message directly from your order dashboard. We typically respond within 24 hours on business days.',
      },
    ],
  },
]

function AccordionItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="border-b border-border last:border-0">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-start justify-between gap-4 w-full py-5 text-left group"
        aria-expanded={open}
      >
        <span className="text-sm font-medium text-ink group-hover:text-gold-dark transition-colors">
          {question}
        </span>
        <ChevronDown
          className={cn(
            'w-4 h-4 text-foreground-muted shrink-0 mt-0.5 transition-transform duration-200',
            open && 'rotate-180'
          )}
        />
      </button>
      {open && (
        <div className="pb-5 pr-8 animate-in slide-in-from-top-1 duration-200">
          <p className="text-sm text-foreground-muted leading-relaxed">{answer}</p>
        </div>
      )}
    </div>
  )
}

export default function FAQPage() {
  return (
    <>
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
        <div className="max-w-3xl mx-auto text-center">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-gold/10 mx-auto mb-6">
            <HelpCircle className="w-6 h-6 text-gold-dark" />
          </div>
          <h1 className="text-4xl lg:text-5xl font-bold text-ink tracking-tight leading-tight mb-6" style={{ fontFamily: 'var(--font-display)' }}>
            Frequently Asked Questions
          </h1>
          <p className="text-lg text-foreground-muted leading-relaxed">
            Everything you need to know about our platform, packages, and process.
          </p>
        </div>
      </section>

      {/* FAQ Sections */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 lg:pb-24">
        <div className="space-y-10">
          {FAQ_SECTIONS.map((section) => (
            <div key={section.title}>
              <h2 className="text-lg font-semibold text-ink mb-2">{section.title}</h2>
              <div className="rounded-xl border border-border bg-surface-raised px-6">
                {section.items.map((item) => (
                  <AccordionItem key={item.question} question={item.question} answer={item.answer} />
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Still have questions */}
        <div className="mt-12 p-6 rounded-xl border border-border bg-surface-raised text-center">
          <p className="text-sm font-medium text-ink mb-2">Still have questions?</p>
          <p className="text-sm text-foreground-muted mb-4">
            Our team is here to help. Reach out and we&apos;ll get back to you within 24 hours.
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-4 py-2 bg-ink text-paper text-sm font-medium rounded-lg hover:bg-ink/90 transition-colors"
          >
            Contact Us
          </Link>
        </div>
      </section>
    </>
  )
}
