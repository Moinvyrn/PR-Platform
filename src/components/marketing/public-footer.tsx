import Link from 'next/link'
import Image from 'next/image'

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
            {/* Full lockup here — at this size the tagline is actually readable. */}
            <Link href="/" className="inline-block mb-4">
              <Image
                src="/brand/wordmark.png"
                alt="PressCoPR — Get Seen. Get Published. Get Trusted."
                width={1294}
                height={311}
                className="w-auto h-12"
              />
            </Link>
            <p className="text-sm text-foreground-muted leading-relaxed max-w-xs">
              A modern public relations and media distribution platform helping brands, businesses, public figures and organisations get their stories published across credible local and international media.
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
            © {new Date().getFullYear()} PressCoPR. All rights reserved.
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
