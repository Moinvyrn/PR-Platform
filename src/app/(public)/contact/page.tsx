'use client'

import { useState } from 'react'
import { Mail, Phone, MapPin, Send, Loader2, CheckCircle } from 'lucide-react'

export default function ContactPage() {
  const [formState, setFormState] = useState<'idle' | 'submitting' | 'success'>('idle')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setFormState('submitting')
    // Simulate submission — will be wired to server action in Phase 4
    await new Promise((resolve) => setTimeout(resolve, 1500))
    setFormState('success')
  }

  return (
    <>
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
        <div className="max-w-3xl">
          <h1 className="text-4xl lg:text-5xl font-bold text-ink tracking-tight leading-tight mb-6" style={{ fontFamily: 'var(--font-display)' }}>
            Get in touch
          </h1>
          <p className="text-lg text-foreground-muted leading-relaxed">
            Have a question about our packages, need help with an order, or want to discuss a custom solution? We&apos;d love to hear from you.
          </p>
        </div>
      </section>

      {/* Form + Contact info */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Contact form */}
          <div className="lg:col-span-2">
            <div className="rounded-xl border border-border bg-surface-raised p-6 lg:p-8">
              {formState === 'success' ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-green/10 mb-4">
                    <CheckCircle className="w-7 h-7 text-green" />
                  </div>
                  <h2 className="text-lg font-semibold text-ink mb-2">Message sent!</h2>
                  <p className="text-sm text-foreground-muted max-w-sm">
                    Thank you for reaching out. We typically respond within 24 hours on business days.
                  </p>
                  <button
                    onClick={() => setFormState('idle')}
                    className="mt-6 text-sm font-medium text-gold-dark hover:text-gold transition-colors"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="contact-name" className="block text-sm font-medium text-ink mb-1.5">
                        Full Name <span className="text-coral">*</span>
                      </label>
                      <input
                        type="text"
                        id="contact-name"
                        name="name"
                        required
                        className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-surface text-sm text-foreground placeholder:text-foreground-muted/60 focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold transition-colors"
                        placeholder="Your name"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="block text-sm font-medium text-ink mb-1.5">
                        Email <span className="text-coral">*</span>
                      </label>
                      <input
                        type="email"
                        id="contact-email"
                        name="email"
                        required
                        className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-surface text-sm text-foreground placeholder:text-foreground-muted/60 focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold transition-colors"
                        placeholder="you@example.com"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-subject" className="block text-sm font-medium text-ink mb-1.5">
                      Subject <span className="text-coral">*</span>
                    </label>
                    <input
                      type="text"
                      id="contact-subject"
                      name="subject"
                      required
                      className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-surface text-sm text-foreground placeholder:text-foreground-muted/60 focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold transition-colors"
                      placeholder="How can we help?"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="block text-sm font-medium text-ink mb-1.5">
                      Message <span className="text-coral">*</span>
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      required
                      rows={5}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-surface text-sm text-foreground placeholder:text-foreground-muted/60 focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold transition-colors resize-y"
                      placeholder="Tell us more about your inquiry..."
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={formState === 'submitting'}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-ink text-paper text-sm font-medium rounded-lg hover:bg-ink/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {formState === 'submitting' ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        Send Message
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Contact info sidebar */}
          <div className="space-y-6">
            {[
              {
                icon: Mail,
                title: 'Email',
                description: 'For general inquiries and support',
                value: 'hello@prplatform.com',
                href: 'mailto:hello@prplatform.com',
              },
              {
                icon: Phone,
                title: 'Phone',
                description: 'Mon-Fri, 9am-5pm WAT',
                value: '+234 (0) 812 345 6789',
                href: 'tel:+2348123456789',
              },
              {
                icon: MapPin,
                title: 'Office',
                description: 'By appointment only',
                value: 'Lagos, Nigeria',
                href: null,
              },
            ].map((info) => (
              <div key={info.title} className="p-5 rounded-xl border border-border bg-surface-raised">
                <div className="flex items-center gap-3 mb-2">
                  <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-ink/5">
                    <info.icon className="w-4 h-4 text-ink" />
                  </div>
                  <h3 className="text-sm font-semibold text-ink">{info.title}</h3>
                </div>
                <p className="text-xs text-foreground-muted mb-1">{info.description}</p>
                {info.href ? (
                  <a
                    href={info.href}
                    className="text-sm font-medium text-gold-dark hover:text-gold transition-colors"
                  >
                    {info.value}
                  </a>
                ) : (
                  <p className="text-sm font-medium text-ink">{info.value}</p>
                )}
              </div>
            ))}

            {/* Response time */}
            <div className="p-5 rounded-xl border border-gold/20 bg-gold/5">
              <p className="text-sm font-medium text-ink mb-1">Average response time</p>
              <p className="text-2xl font-bold text-gold-dark tabular-nums" style={{ fontFamily: 'var(--font-display)' }}>
                &lt; 24 hours
              </p>
              <p className="text-xs text-foreground-muted mt-1">During business days (Mon-Fri)</p>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
