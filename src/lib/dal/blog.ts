import 'server-only'
import { and, asc, desc, eq, ilike, isNotNull, lte, ne, notInArray, or, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { blogPosts, users } from '@/lib/db/schema'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type BlogPostListItem = {
  id: string
  title: string
  slug: string
  excerpt: string | null
  featuredImageUrl: string | null
  category: string | null
  tags: string[]
  status: 'draft' | 'scheduled' | 'published' | 'unpublished'
  scheduledFor: Date | null
  publishedAt: Date | null
  authorId: string
  authorName: string | null
  createdAt: Date
  updatedAt: Date
}

export type BlogPostDetail = BlogPostListItem & {
  content: string | null
  seoTitle: string | null
  seoDescription: string | null
}

export type BlogStatusFilter = 'draft' | 'scheduled' | 'published' | 'unpublished' | 'all'
export type BlogSort = 'newest' | 'oldest' | 'title'

export type GetBlogPostsOptions = {
  search?: string
  category?: string
  status?: BlogStatusFilter
  sort?: BlogSort
}

// ---------------------------------------------------------------------------
// Shared column selection
// ---------------------------------------------------------------------------

/**
 * List views never need `content`/`seoTitle`/`seoDescription` — those can be
 * large HTML blobs, and pulling them for every row on a listing page is pure
 * waste. Detail lookups use the full column set below instead.
 */
const blogListColumns = {
  id: blogPosts.id,
  title: blogPosts.title,
  slug: blogPosts.slug,
  excerpt: blogPosts.excerpt,
  featuredImageUrl: blogPosts.featuredImageUrl,
  category: blogPosts.category,
  tags: blogPosts.tags,
  status: blogPosts.status,
  scheduledFor: blogPosts.scheduledFor,
  publishedAt: blogPosts.publishedAt,
  authorId: blogPosts.authorId,
  authorName: users.fullName,
  createdAt: blogPosts.createdAt,
  updatedAt: blogPosts.updatedAt,
}

const blogDetailColumns = {
  ...blogListColumns,
  content: blogPosts.content,
  seoTitle: blogPosts.seoTitle,
  seoDescription: blogPosts.seoDescription,
}

function normalizeRow<T extends { tags: string[] | null }>(row: T) {
  return { ...row, tags: row.tags ?? [] }
}

/**
 * A scheduled post counts as effectively published once its time has passed —
 * there's no cron in this serverless setup to flip the status row, so the
 * public-facing queries check the clock directly instead.
 */
const publiclyVisible = or(
  eq(blogPosts.status, 'published'),
  and(eq(blogPosts.status, 'scheduled'), lte(blogPosts.scheduledFor, new Date()))
)

// ---------------------------------------------------------------------------
// Admin reads
// ---------------------------------------------------------------------------

/** List posts for the admin table — any status, newest first by default. */
export async function getBlogPosts(options: GetBlogPostsOptions = {}): Promise<BlogPostListItem[]> {
  const { search, category, status = 'all', sort = 'newest' } = options

  const conditions = []

  if (status !== 'all') conditions.push(eq(blogPosts.status, status))
  if (category && category !== 'all') conditions.push(eq(blogPosts.category, category))
  if (search?.trim()) {
    const term = `%${search.trim()}%`
    conditions.push(or(ilike(blogPosts.title, term), ilike(blogPosts.slug, term))!)
  }

  const orderBy = {
    newest: [desc(blogPosts.createdAt)],
    oldest: [asc(blogPosts.createdAt)],
    title: [asc(blogPosts.title)],
  }[sort]

  const rows = await db
    .select(blogListColumns)
    .from(blogPosts)
    .leftJoin(users, eq(blogPosts.authorId, users.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(...orderBy)

  return rows.map(normalizeRow)
}

/** Single post lookup for the admin edit form — any status. */
export async function getBlogPostById(id: string): Promise<BlogPostDetail | null> {
  const [row] = await db
    .select(blogDetailColumns)
    .from(blogPosts)
    .leftJoin(users, eq(blogPosts.authorId, users.id))
    .where(eq(blogPosts.id, id))
    .limit(1)

  return row ? normalizeRow(row) : null
}

/** Distinct categories in use, for the admin filter dropdown. */
export async function getBlogCategories(): Promise<string[]> {
  const rows = await db
    .selectDistinct({ category: blogPosts.category })
    .from(blogPosts)
    .where(isNotNull(blogPosts.category))
    .orderBy(asc(blogPosts.category))

  return rows.map((r) => r.category).filter((c): c is string => Boolean(c))
}

/** Counts for the admin list header. */
export async function getBlogPostCounts() {
  const [row] = await db
    .select({
      total: sql<number>`count(*)::int`,
      draft: sql<number>`count(*) filter (where ${blogPosts.status} = 'draft')::int`,
      scheduled: sql<number>`count(*) filter (where ${blogPosts.status} = 'scheduled')::int`,
      published: sql<number>`count(*) filter (where ${blogPosts.status} = 'published')::int`,
      unpublished: sql<number>`count(*) filter (where ${blogPosts.status} = 'unpublished')::int`,
    })
    .from(blogPosts)

  return row ?? { total: 0, draft: 0, scheduled: 0, published: 0, unpublished: 0 }
}

/** True when `slug` is already taken by a different post. */
export async function blogSlugExists(slug: string, excludeId?: string): Promise<boolean> {
  const rows = await db.select({ id: blogPosts.id }).from(blogPosts).where(eq(blogPosts.slug, slug)).limit(2)
  return rows.some((r) => r.id !== excludeId)
}

// ---------------------------------------------------------------------------
// Public reads
// ---------------------------------------------------------------------------

/** Published (or past-due scheduled) posts, newest first — for the public listing. */
export async function getPublishedBlogPosts(options: { category?: string } = {}): Promise<BlogPostListItem[]> {
  const conditions = [publiclyVisible]
  if (options.category && options.category !== 'All') {
    conditions.push(eq(blogPosts.category, options.category))
  }

  const rows = await db
    .select(blogListColumns)
    .from(blogPosts)
    .leftJoin(users, eq(blogPosts.authorId, users.id))
    .where(and(...conditions))
    .orderBy(desc(blogPosts.publishedAt), desc(blogPosts.scheduledFor), desc(blogPosts.createdAt))

  return rows.map(normalizeRow)
}

/** Public-facing single-post lookup — never returns a draft or unpublished post. */
export async function getPublishedBlogPostBySlug(slug: string): Promise<BlogPostDetail | null> {
  const [row] = await db
    .select(blogDetailColumns)
    .from(blogPosts)
    .leftJoin(users, eq(blogPosts.authorId, users.id))
    .where(and(eq(blogPosts.slug, slug), publiclyVisible))
    .limit(1)

  return row ? normalizeRow(row) : null
}

/** A few other published posts, for a "keep reading" strip on the detail page. */
export async function getRelatedBlogPosts(excludeId: string, category: string | null, limit = 3): Promise<BlogPostListItem[]> {
  const conditions = [publiclyVisible, ne(blogPosts.id, excludeId)]
  if (category) conditions.push(eq(blogPosts.category, category))

  const rows = await db
    .select(blogListColumns)
    .from(blogPosts)
    .leftJoin(users, eq(blogPosts.authorId, users.id))
    .where(and(...conditions))
    .orderBy(desc(blogPosts.publishedAt), desc(blogPosts.createdAt))
    .limit(limit)

  if (rows.length < limit && category) {
    // Not enough posts in the same category — top up with anything else published.
    const excludeIds = [excludeId, ...rows.map((r) => r.id)]
    const more = await db
      .select(blogListColumns)
      .from(blogPosts)
      .leftJoin(users, eq(blogPosts.authorId, users.id))
      .where(and(publiclyVisible, notInArray(blogPosts.id, excludeIds)))
      .orderBy(desc(blogPosts.publishedAt), desc(blogPosts.createdAt))
      .limit(limit - rows.length)
    return [...rows, ...more].map(normalizeRow)
  }

  return rows.map(normalizeRow)
}
