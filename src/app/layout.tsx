import type { Metadata } from 'next'
import { Inter, IBM_Plex_Mono } from 'next/font/google'
import { ClerkProvider } from '@clerk/nextjs'
import { FloatingWhatsAppButton } from '@/components/marketing/floating-whatsapp-button'
import './globals.css'

// ---------------------------------------------------------------------------
// Fonts — Architecture spec Section 6
// Display: Newsreader (serif) — editorial weight for headlines
// Body/UI: Inter — all interface text
// Data: IBM Plex Mono — order numbers, timestamps, refs
// ---------------------------------------------------------------------------

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
})

// ---------------------------------------------------------------------------
// Metadata
// ---------------------------------------------------------------------------

export const metadata: Metadata = {
  title: {
    default: 'PressCoPR — Get Seen. Get Published. Get Trusted.',
    template: '%s | PressCoPR',
  },
  description:
    'PressCoPR is a modern public relations and media distribution platform helping brands, businesses, public figures and organisations get their stories published across credible local and international media.',
  keywords: [
    'press release distribution',
    'PR platform',
    'media publication',
    'press release writing',
    'Nigerian media',
    'African media',
    'international media',
  ],
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  openGraph: {
    type: 'website',
    locale: 'en_NG',
    siteName: 'PressCoPR',
  },
}

// ---------------------------------------------------------------------------
// Root Layout
// ---------------------------------------------------------------------------

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html
        lang="en"
        className={`${inter.variable} ${ibmPlexMono.variable} h-full antialiased`}
      >
        <head>
          {/* Newsreader from Google Fonts CDN — editorial display font */}
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
          <link
            href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,200..800;1,6..72,200..800&display=swap"
            rel="stylesheet"
          />
        </head>
        {/*
          Browser extensions (Grammarly, ColorZilla, password managers) inject
          attributes into <body> before React hydrates, which React reports as a
          hydration mismatch even though the markup we render is identical.
          This suppresses the warning for this element's own attributes only —
          mismatches inside the tree are still reported.
        */}
        <body className="min-h-full flex flex-col font-sans" suppressHydrationWarning>
          {children}
          <FloatingWhatsAppButton />
        </body>
      </html>
    </ClerkProvider>
  )
}
