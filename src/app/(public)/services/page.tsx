import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Globe, FileText, PenTool, TrendingUp, Users, Megaphone, Building, Sparkles, Search } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Services',
  description: 'Explore PR Platform services — press release distribution, writing, editing, personal branding, social media promotion, and more.',
}

export default function ServicesPage() {
  const services = [
    {
      icon: Globe,
      title: 'Press Release Distribution',
      description: 'Get your press release published on verified media outlets across Nigeria, Africa, and international markets. Choose from region-specific packages tailored to your audience.',
      href: '/packages',
      cta: 'View packages',
    },
    {
      icon: PenTool,
      title: 'Press Release Writing',
      description: 'Don\'t have a press release ready? Our experienced editorial team will craft a professional, publication-ready press release based on your brief and key messages.',
      href: '/press-release-writing',
      cta: 'Learn more',
    },
    {
      icon: FileText,
      title: 'Press Release Editing',
      description: 'Already have a draft? Our editors will refine your press release for clarity, tone, and outlet-readiness — ensuring it meets editorial standards before distribution.',
      href: '/packages',
      cta: 'Get started',
    },
    {
      icon: Users,
      title: 'Personal Branding',
      description: 'Build your personal brand through strategic press coverage. Ideal for founders, executives, and professionals looking to establish thought leadership.',
      href: '/packages',
      cta: 'Explore options',
    },
    {
      icon: Megaphone,
      title: 'Social Media Promotion',
      description: 'Amplify your press release with targeted social media promotion. Extend your reach beyond traditional media outlets to digital audiences.',
      href: '/packages',
      cta: 'View packages',
    },
    {
      icon: TrendingUp,
      title: 'Monthly PR Retainers',
      description: 'Ongoing PR coverage for businesses that need consistent media presence. Monthly packages with dedicated account management and regular distribution.',
      href: '/packages',
      cta: 'Learn more',
    },
    {
      icon: Building,
      title: 'Google Business Profile',
      description: 'Optimize your online presence with Google Business Profile management. Improve local visibility and search rankings for your business.',
      href: '/packages',
      cta: 'Get started',
    },
    {
      icon: Search,
      title: 'AI Search Visibility',
      description: 'Ensure your brand appears in AI-powered search results. Strategic content placement designed for the new era of AI-first information discovery.',
      href: '/packages',
      cta: 'Explore options',
    },
  ]

  return (
    <>
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
        <div className="max-w-3xl">
          <h1 className="text-4xl lg:text-5xl font-bold text-ink tracking-tight leading-tight mb-6" style={{ fontFamily: 'var(--font-display)' }}>
            Services
          </h1>
          <p className="text-lg text-foreground-muted leading-relaxed">
            Everything you need to get your story published — from writing to distribution to reporting.
          </p>
        </div>
      </section>

      {/* Services grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 lg:pb-24">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {services.map((service) => (
            <div key={service.title} className="flex flex-col p-6 rounded-xl border border-border bg-surface-raised hover:border-gold/20 hover:shadow-sm transition-all duration-300">
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-ink/5 mb-4">
                <service.icon className="w-5 h-5 text-ink" />
              </div>
              <h2 className="text-lg font-semibold text-ink mb-2">{service.title}</h2>
              <p className="text-sm text-foreground-muted leading-relaxed mb-4 flex-1">{service.description}</p>
              <Link
                href={service.href}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-gold-dark transition-colors"
              >
                {service.cta}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
