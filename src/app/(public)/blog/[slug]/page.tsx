import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Calendar } from 'lucide-react'
import { getPublishedBlogPostBySlug, getRelatedBlogPosts } from '@/lib/dal/blog'
import { formatDate } from '@/lib/utils'

type Params = Promise<{ slug: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params
  const post = await getPublishedBlogPostBySlug(slug)
  if (!post) return { title: 'Post not found' }

  return {
    title: post.seoTitle ?? post.title,
    description: post.seoDescription ?? post.excerpt ?? undefined,
  }
}

function readTimeFor(content: string | null): string {
  const words = (content ?? '').trim().split(/\s+/).filter(Boolean).length
  const minutes = Math.max(1, Math.round(words / 200))
  return `${minutes} min read`
}

export default async function BlogPostPage({ params }: { params: Params }) {
  const { slug } = await params
  const post = await getPublishedBlogPostBySlug(slug)
  if (!post) notFound()

  const related = await getRelatedBlogPosts(post.id, post.category)

  return (
    <>
      <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm text-foreground-muted hover:text-foreground transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Blog
        </Link>

        <div className="flex items-center gap-2 mb-4">
          {post.category && (
            <>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-surface-muted text-xs font-medium text-foreground-muted">
                {post.category}
              </span>
              <span className="text-xs text-foreground-muted">·</span>
            </>
          )}
          <span className="text-xs text-foreground-muted">{readTimeFor(post.content)}</span>
        </div>

        <h1
          className="text-3xl lg:text-4xl font-bold text-ink tracking-tight leading-tight text-balance mb-4"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {post.title}
        </h1>

        <div className="flex items-center gap-3 text-sm text-foreground-muted mb-8">
          {post.authorName && <span>{post.authorName}</span>}
          {post.authorName && <span>·</span>}
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            {formatDate(post.publishedAt ?? post.createdAt)}
          </span>
        </div>

        {post.featuredImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- admin-supplied URL, arbitrary host
          <img
            src={post.featuredImageUrl}
            alt=""
            className="w-full rounded-xl border border-border object-cover mb-10 max-h-[420px]"
          />
        )}

        {post.content ? (
          <div className="blog-content" dangerouslySetInnerHTML={{ __html: post.content }} />
        ) : (
          <p className="text-foreground-muted">{post.excerpt}</p>
        )}

        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-10 pt-8 border-t border-border">
            {post.tags.map((tag) => (
              <span key={tag} className="inline-flex items-center px-2.5 py-1 rounded-full bg-surface-muted text-xs font-medium text-foreground-muted">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </article>

      {related.length > 0 && (
        <section className="bg-surface-raised border-t border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
            <h2 className="text-2xl font-bold text-ink tracking-tight mb-8" style={{ fontFamily: 'var(--font-display)' }}>
              Keep reading
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((r) => (
                <Link
                  key={r.id}
                  href={`/blog/${r.slug}`}
                  className="flex flex-col p-5 rounded-xl border border-border bg-surface hover:border-green/20 hover:shadow-sm transition-all duration-300"
                >
                  {r.category && (
                    <span className="inline-flex items-center self-start px-2 py-0.5 rounded-full bg-surface-muted text-xs font-medium text-foreground-muted mb-3">
                      {r.category}
                    </span>
                  )}
                  <h3 className="text-base font-semibold text-ink leading-snug hover:text-green transition-colors">
                    {r.title}
                  </h3>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  )
}
