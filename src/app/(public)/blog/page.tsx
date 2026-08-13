import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Calendar } from 'lucide-react'
import { EmptyState } from '@/components/ui/empty-state'
import { getBlogCategories, getPublishedBlogPosts } from '@/lib/dal/blog'
import { formatDate } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Blog',
  description: 'Insights on press release distribution, PR strategy, media relations, and brand building from the PR Platform team.',
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export default async function BlogPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const activeCategory = (Array.isArray(params.category) ? params.category[0] : params.category) ?? 'All'

  const [posts, categories] = await Promise.all([
    getPublishedBlogPosts({ category: activeCategory === 'All' ? undefined : activeCategory }),
    getBlogCategories(),
  ])

  const tabs = ['All', ...categories]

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
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
          <div className="flex items-center gap-2 flex-wrap">
            {tabs.map((cat) => (
              <Link
                key={cat}
                href={cat === 'All' ? '/blog' : `/blog?category=${encodeURIComponent(cat)}`}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  cat === activeCategory
                    ? 'bg-ink text-paper'
                    : 'bg-surface-muted text-foreground-muted hover:text-foreground'
                }`}
              >
                {cat}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Blog grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 lg:pb-24">
        {posts.length === 0 ? (
          <EmptyState
            title={activeCategory === 'All' ? 'No posts yet' : `No posts in ${activeCategory} yet`}
            description="Check back soon — new articles are on the way."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post) => (
              <article
                key={post.id}
                className="flex flex-col rounded-xl border border-border bg-surface-raised hover:border-green/20 hover:shadow-sm transition-all duration-300 overflow-hidden"
              >
                {post.featuredImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- admin-supplied URL, arbitrary host
                  <img src={post.featuredImageUrl} alt="" className="h-40 w-full object-cover" />
                ) : (
                  <div className="h-40 bg-gradient-to-br from-surface-muted to-border/50 flex items-center justify-center">
                    <span className="text-xs font-medium text-foreground-muted/60 uppercase tracking-wider">
                      {post.category ?? 'Blog'}
                    </span>
                  </div>
                )}

                <div className="flex flex-col flex-1 p-5">
                  {post.category && (
                    <span className="inline-flex items-center self-start px-2 py-0.5 rounded-full bg-surface-muted text-xs font-medium text-foreground-muted mb-3">
                      {post.category}
                    </span>
                  )}

                  <h2 className="text-base font-semibold text-ink mb-2 leading-snug">
                    <Link href={`/blog/${post.slug}`} className="hover:text-green transition-colors">
                      {post.title}
                    </Link>
                  </h2>

                  {post.excerpt && (
                    <p className="text-sm text-foreground-muted leading-relaxed mb-4 flex-1">{post.excerpt}</p>
                  )}

                  <div className="flex items-center justify-between mt-auto">
                    <div className="flex items-center gap-1.5 text-xs text-foreground-muted">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDate(post.publishedAt ?? post.createdAt)}
                    </div>
                    <Link
                      href={`/blog/${post.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:text-green transition-colors"
                    >
                      Read
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
