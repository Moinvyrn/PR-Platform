'use client'

import { useActionState } from 'react'
import { Mail, Phone, MapPin, Send, Loader2, CheckCircle } from 'lucide-react'
import { submitContactForm, type ContactFormField } from '@/lib/actions/support'
import { idleActionState } from '@/lib/types/action-state'

export default function ContactPage() {
  const [state, formAction, pending] = useActionState(submitContactForm, idleActionState)

  const errorFor = (f: ContactFormField) => state.fieldErrors?.[f]?.[0]
  const borderFor = (f: ContactFormField) =>
    errorFor(f) ? 'border-coral focus:border-coral focus:ring-coral' : 'border-border focus:border-green focus:ring-green'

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
              {state.status === 'success' ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-green/10 mb-4">
                    <CheckCircle className="w-7 h-7 text-green" />
                  </div>
                  <h2 className="text-lg font-semibold text-ink mb-2">Message sent!</h2>
                  <p className="text-sm text-foreground-muted max-w-sm">{state.message}</p>
                </div>
              ) : (
                <form action={formAction} className="space-y-5" noValidate>
                  {state.status === 'error' && state.formError && !state.fieldErrors && (
                    <p role="alert" className="px-4 py-3 rounded-lg border border-coral/30 bg-coral-light text-sm text-ink">
                      {state.formError}
                    </p>
                  )}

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
                        aria-invalid={errorFor('name') ? true : undefined}
                        className={`w-full px-3.5 py-2.5 rounded-lg border bg-surface text-sm text-foreground placeholder:text-foreground-muted/60 focus:outline-none focus:ring-1 transition-colors ${borderFor('name')}`}
                        placeholder="Your name"
                      />
                      {errorFor('name') && <p role="alert" className="mt-1.5 text-sm text-coral">{errorFor('name')}</p>}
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
                        aria-invalid={errorFor('email') ? true : undefined}
                        className={`w-full px-3.5 py-2.5 rounded-lg border bg-surface text-sm text-foreground placeholder:text-foreground-muted/60 focus:outline-none focus:ring-1 transition-colors ${borderFor('email')}`}
                        placeholder="you@example.com"
                      />
                      {errorFor('email') && <p role="alert" className="mt-1.5 text-sm text-coral">{errorFor('email')}</p>}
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
                      aria-invalid={errorFor('subject') ? true : undefined}
                      className={`w-full px-3.5 py-2.5 rounded-lg border bg-surface text-sm text-foreground placeholder:text-foreground-muted/60 focus:outline-none focus:ring-1 transition-colors ${borderFor('subject')}`}
                      placeholder="How can we help?"
                    />
                    {errorFor('subject') && <p role="alert" className="mt-1.5 text-sm text-coral">{errorFor('subject')}</p>}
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
                      aria-invalid={errorFor('message') ? true : undefined}
                      className={`w-full px-3.5 py-2.5 rounded-lg border bg-surface text-sm text-foreground placeholder:text-foreground-muted/60 focus:outline-none focus:ring-1 transition-colors resize-y ${borderFor('message')}`}
                      placeholder="Tell us more about your inquiry..."
                    />
                    {errorFor('message') && <p role="alert" className="mt-1.5 text-sm text-coral">{errorFor('message')}</p>}
                  </div>

                  <button
                    type="submit"
                    disabled={pending}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {pending ? (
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
                    className="text-sm font-medium text-green hover:text-green transition-colors"
                  >
                    {info.value}
                  </a>
                ) : (
                  <p className="text-sm font-medium text-ink">{info.value}</p>
                )}
              </div>
            ))}

            {/* Response time */}
            <div className="p-5 rounded-xl border border-green/20 bg-green/5">
              <p className="text-sm font-medium text-ink mb-1">Average response time</p>
              <p className="text-2xl font-bold text-green tabular-nums" style={{ fontFamily: 'var(--font-display)' }}>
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
