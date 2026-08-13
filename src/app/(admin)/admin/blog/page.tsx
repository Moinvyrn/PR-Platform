import type { Metadata } from 'next'
import Link from 'next/link'
import { Newspaper, Plus } from 'lucide-react'
import { PageHeader } from '@/components/shell/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { StatusBadge } from '@/components/ui/status-badge'
import { requirePermission } from '@/lib/auth/dal'
import {
  getBlogCategories,
  getBlogPostCounts,
  getBlogPosts,
  type BlogSort,
  type BlogStatusFilter,
} from '@/lib/dal/blog'
import { BlogFilters } from '@/components/admin/blog/blog-filters'
import { BlogRowActions } from '@/components/admin/blog/blog-row-actions'
import { formatDate } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Blog',
  description: 'Create, edit, and publish blog posts.',
}

const STATUSES: BlogStatusFilter[] = ['all', 'draft', 'scheduled', 'published', 'unpublished']
const SORTS: BlogSort[] = ['newest', 'oldest', 'title']

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function pick<T extends string>(value: string | string[] | undefined, allowed: readonly T[], fallback: T): T {
  const raw = Array.isArray(value) ? value[0] : value
  return allowed.includes(raw as T) ? (raw as T) : fallback
}

export default async function AdminBlogPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePermission('blog.manage')

  const params = await searchParams
  const search = (Array.isArray(params.q) ? params.q[0] : params.q) ?? ''
  const category = (Array.isArray(params.category) ? params.category[0] : params.category) ?? 'all'
  const status = pick(params.status, STATUSES, 'all')
  const sort = pick(params.sort, SORTS, 'newest')

  const [rows, categories, counts] = await Promise.all([
    getBlogPosts({ search, category, status, sort }),
    getBlogCategories(),
    getBlogPostCounts(),
  ])

  const isFiltered = search.trim() !== '' || category !== 'all' || status !== 'all'

  return (
    <div className="space-y-8">
      <PageHeader
        title="Blog"
        subtitle="Create, edit, and publish articles for the public site."
        actions={
          <Link
            href="/admin/blog/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-accent text-ink text-sm font-semibold rounded-lg shadow-sm hover:bg-accent/90 hover:shadow transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Plus className="w-4 h-4" />
            New post
          </Link>
        }
      />

      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total', value: counts.total },
          { label: 'Published', value: counts.published },
          { label: 'Scheduled', value: counts.scheduled },
          { label: 'Drafts', value: counts.draft },
        ].map((stat) => (
          <div
            key={stat.label}
            className="flex flex-col p-4 rounded-xl border border-border bg-surface-raised shadow-xs"
          >
            <dt className="text-sm text-foreground-muted">{stat.label}</dt>
            <dd className="text-[26px] leading-tight font-semibold text-ink tabular-nums mt-1">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      <BlogFilters categories={categories} search={search} category={category} status={status} sort={sort} />

      {rows.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface-raised">
          <EmptyState
            icon={Newspaper}
            title={isFiltered ? 'No posts match these filters' : 'No posts yet'}
            description={
              isFiltered
                ? 'Try a different search term, category, or status.'
                : 'Write your first post to start filling out the blog.'
            }
            action={
              isFiltered ? (
                <Link
                  href="/admin/blog"
                  className="inline-flex items-center px-4 py-2 text-sm font-medium text-foreground-muted border border-border rounded-lg hover:bg-surface-muted transition-colors"
                >
                  Clear filters
                </Link>
              ) : (
                <Link
                  href="/admin/blog/new"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  New post
                </Link>
              )
            }
          />
        </div>
      ) : (
        <>
          {/* Mobile — stacked cards */}
          <ul className="md:hidden space-y-3">
            {rows.map((post) => (
              <li key={post.id} className="p-4 rounded-xl border border-border bg-surface-raised">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="min-w-0">
                    <Link
                      href={`/admin/blog/${post.id}/edit`}
                      className="font-medium text-ink hover:text-green transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 rounded-sm"
                    >
                      {post.title}
                    </Link>
                    <p className="text-xs text-foreground-muted font-mono truncate">/{post.slug}</p>
                  </div>
                  <StatusBadge status={post.status} category="blog" />
                </div>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm mt-3">
                  <div className="flex justify-between gap-2">
                    <dt className="text-foreground-muted">Category</dt>
                    <dd className="text-foreground truncate">{post.category ?? '—'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-foreground-muted">Updated</dt>
                    <dd className="text-foreground">{formatDate(post.updatedAt)}</dd>
                  </div>
                </dl>

                <div className="flex justify-end mt-3 pt-3 border-t border-border">
                  <BlogRowActions post={post} />
                </div>
              </li>
            ))}
          </ul>

          {/* Desktop — full table */}
          <div className="hidden md:block rounded-xl border border-border bg-surface-raised shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">Blog posts, showing category, status, and last updated.</caption>
                <thead>
                  <tr className="border-b border-border bg-surface-muted/40 text-left">
                    <th scope="col" className="px-4 py-3 font-medium text-xs uppercase tracking-wide text-foreground-muted">
                      Post
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium text-xs uppercase tracking-wide text-foreground-muted">
                      Category
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium text-xs uppercase tracking-wide text-foreground-muted">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium text-xs uppercase tracking-wide text-foreground-muted">
                      Updated
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium text-foreground-muted text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((post) => (
                    <tr key={post.id} className="border-b border-border last:border-0 hover:bg-surface-muted/30 transition-colors">
                      <td className="px-4 py-3 align-top">
                        <Link
                          href={`/admin/blog/${post.id}/edit`}
                          className="font-medium text-ink hover:text-green transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 rounded-sm"
                        >
                          {post.title}
                        </Link>
                        <p className="text-xs text-foreground-muted font-mono mt-0.5">/{post.slug}</p>
                      </td>
                      <td className="px-4 py-3 align-top text-foreground-muted">
                        {post.category ?? <span className="italic">Uncategorised</span>}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <StatusBadge status={post.status} category="blog" />
                      </td>
                      <td className="px-4 py-3 align-top text-foreground-muted">{formatDate(post.updatedAt)}</td>
                      <td className="px-4 py-3 align-top text-right">
                        <BlogRowActions post={post} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
