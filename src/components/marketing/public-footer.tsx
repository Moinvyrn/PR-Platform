import Link from 'next/link'
import { Radio } from 'lucide-react'

// ---------------------------------------------------------------------------
// Public Footer — consistent across all public pages
// ---------------------------------------------------------------------------

const FOOTER_LINKS = {
  Platform: [
    { href: '/packages', label: 'Packages' },
    { href: '/how-it-works', label: 'How It Works' },
    { href: '/services', label: 'Services' },
    { href: '/testimonials', label: 'Testimonials' },
  ],
  Resources: [
    { href: '/blog', label: 'Blog' },
    { href: '/faq', label: 'FAQ' },
    { href: '/editorial-guidelines', label: 'Editorial Guidelines' },
    { href: '/contact', label: 'Contact' },
  ],
  Legal: [
    { href: '/privacy-policy', label: 'Privacy Policy' },
    { href: '/terms', label: 'Terms of Service' },
    { href: '/refund-policy', label: 'Refund Policy' },
  ],
}

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-surface-raised">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand column */}
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2 mb-4">
              <div className="flex items-center justify-center w-7 h-7 rounded-md bg-ink text-paper">
                <Radio className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold text-ink text-sm">PR Platform</span>
            </Link>
            <p className="text-sm text-foreground-muted leading-relaxed max-w-xs">
              Professional press release distribution to verified media outlets across Nigeria, Africa, and the world.
            </p>
          </div>

          {/* Link columns */}
          {Object.entries(FOOTER_LINKS).map(([category, links]) => (
            <div key={category}>
              <h4 className="text-sm font-semibold text-ink mb-4">{category}</h4>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-foreground-muted hover:text-foreground transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-foreground-muted">
            © {new Date().getFullYear()} PR Platform. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/privacy-policy" className="text-xs text-foreground-muted hover:text-foreground transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="text-xs text-foreground-muted hover:text-foreground transition-colors">
              Terms
            </Link>
            <Link href="/contact" className="text-xs text-foreground-muted hover:text-foreground transition-colors">
              Contact
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
