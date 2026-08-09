import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Calendar } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Blog',
  description: 'Insights on press release distribution, PR strategy, media relations, and brand building from the PR Platform team.',
}

const SAMPLE_POSTS = [
  {
    slug: 'how-to-write-press-release',
    title: 'How to Write a Press Release That Gets Published',
    excerpt: 'A step-by-step guide to writing press releases that media outlets actually want to publish. Learn the structure, tone, and formatting that editors look for.',
    category: 'Guides',
    publishedAt: '2026-08-01',
    readTime: '8 min read',
  },
  {
    slug: 'nigerian-media-landscape-2026',
    title: 'The Nigerian Media Landscape in 2026: What Brands Need to Know',
    excerpt: 'An overview of Nigeria\'s evolving media ecosystem — from traditional outlets to digital-first publications — and how to reach your target audience effectively.',
    category: 'Industry',
    publishedAt: '2026-07-25',
    readTime: '6 min read',
  },
  {
    slug: 'pr-vs-advertising',
    title: 'PR vs. Advertising: When to Use Each (and Why PR Often Wins)',
    excerpt: 'Understanding the difference between earned media and paid placements, and why a strong PR strategy can deliver better ROI for growing businesses.',
    category: 'Strategy',
    publishedAt: '2026-07-18',
    readTime: '5 min read',
  },
  {
    slug: 'startup-pr-guide',
    title: 'The Startup PR Playbook: Getting Media Coverage on a Budget',
    excerpt: 'Practical PR strategies for startups that don\'t have a six-figure marketing budget. Learn how to craft your story and reach the right outlets.',
    category: 'Guides',
    publishedAt: '2026-07-10',
    readTime: '7 min read',
  },
  {
    slug: 'press-release-distribution-metrics',
    title: 'Beyond Impressions: The PR Metrics That Actually Matter',
    excerpt: 'Stop measuring vanity metrics. Here are the KPIs that reveal whether your press release distribution is actually driving business results.',
    category: 'Strategy',
    publishedAt: '2026-07-03',
    readTime: '5 min read',
  },
  {
    slug: 'ai-search-visibility',
    title: 'How AI Search Is Changing PR Distribution Strategy',
    excerpt: 'With AI-powered search reshaping how people discover information, your PR strategy needs to evolve. Here\'s what to do about it.',
    category: 'Industry',
    publishedAt: '2026-06-28',
    readTime: '6 min read',
  },
]

const CATEGORIES = ['All', 'Guides', 'Strategy', 'Industry']

export default function BlogPage() {
  return (
    <>
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="max-w-3xl">
          <h1 className="text-4xl lg:text-5xl font-bold text-ink tracking-tight leading-tight mb-6" style={{ fontFamily: 'var(--font-display)' }}>
            Blog
          </h1>
          <p className="text-lg text-foreground-muted leading-relaxed">
            Insights on press release distribution, PR strategy, and building your brand through earned media.
          </p>
        </div>
      </section>

      {/* Category filters */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="flex items-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                cat === 'All'
                  ? 'bg-ink text-paper'
                  : 'bg-surface-muted text-foreground-muted hover:text-foreground'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Blog grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 lg:pb-24">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SAMPLE_POSTS.map((post) => (
            <article
              key={post.slug}
              className="flex flex-col rounded-xl border border-border bg-surface-raised hover:border-gold/20 hover:shadow-sm transition-all duration-300 overflow-hidden"
            >
              {/* Placeholder header bar */}
              <div className="h-40 bg-gradient-to-br from-surface-muted to-border/50 flex items-center justify-center">
                <span className="text-xs font-medium text-foreground-muted/60 uppercase tracking-wider">{post.category}</span>
              </div>

              <div className="flex flex-col flex-1 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-surface-muted text-xs font-medium text-foreground-muted">
                    {post.category}
                  </span>
                  <span className="text-xs text-foreground-muted">·</span>
                  <span className="text-xs text-foreground-muted">{post.readTime}</span>
                </div>

                <h2 className="text-base font-semibold text-ink mb-2 leading-snug">
                  <Link href={`/blog/${post.slug}`} className="hover:text-gold-dark transition-colors">
                    {post.title}
                  </Link>
                </h2>

                <p className="text-sm text-foreground-muted leading-relaxed mb-4 flex-1">
                  {post.excerpt}
                </p>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs text-foreground-muted">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(post.publishedAt).toLocaleDateString('en-NG', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </div>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:text-gold-dark transition-colors"
                  >
                    Read
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}
