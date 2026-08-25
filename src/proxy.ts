import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

/**
 * Route protection via Clerk proxy (Next.js 16 renamed middleware to proxy).
 * 
 * Architecture spec Section 5 route groups:
 * - (public)  → open to everyone
 * - (auth)    → sign-in/sign-up pages
 * - (checkout) → partially open (guest checkout supported)
 * - (customer) → requires authentication
 * - (admin)   → requires authentication + admin role (checked in layout)
 * - (editor)  → requires authentication + editor role (checked in layout)
 * 
 * Note: This proxy only handles authentication (is there a session?).
 * Authorization (does this role have permission?) is handled by the DAL
 * in each layout/page — proxy is NOT the authorization boundary
 * (blueprint Section 8.1).
 */

const isPublicRoute = createRouteMatcher([
  '/',
  '/about(.*)',
  '/how-it-works(.*)',
  '/packages(.*)',
  '/services(.*)',
  '/offers(.*)',
  '/press-release-writing(.*)',
  '/pr-agencies(.*)',
  '/testimonials(.*)',
  '/faq(.*)',
  '/editorial-guidelines(.*)',
  '/refund-policy(.*)',
  '/privacy-policy(.*)',
  '/terms(.*)',
  '/contact(.*)',
  '/blog(.*)',
  // Guest checkout is supported, so the whole checkout flow stays public.
  // Order records are still scoped server-side by the orders DAL.
  '/checkout(.*)',
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/api/webhooks(.*)',
])

export default clerkMiddleware(async (auth, request) => {
  if (!isPublicRoute(request)) {
    await auth.protect()
  }
})

export const config = {
  matcher: [
    // Skip Next.js internals and static files. `txt` and `xml` cover
    // robots.txt and sitemap.xml — without them the proxy treats a
    // crawler as a signed-out visitor and redirects it to sign-in.
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|txt|xml)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
}
