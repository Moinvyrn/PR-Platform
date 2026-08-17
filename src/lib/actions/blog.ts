'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { auditLogs, blogPosts } from '@/lib/db/schema'
import { requirePermission } from '@/lib/auth/dal'
import { blogSlugExists, getBlogPostById } from '@/lib/dal/blog'
import { uploadFile } from '@/lib/storage/files'
import {
  type ActionState,
  fieldErrorState,
  formErrorState,
  successState,
} from '@/lib/types/action-state'

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

export type BlogPostField =
  | 'title'
  | 'slug'
  | 'excerpt'
  | 'content'
  | 'featuredImageUrl'
  | 'category'
  | 'tags'
  | 'seoTitle'
  | 'seoDescription'
  | 'status'
  | 'scheduledFor'

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const BLOG_STATUSES = ['draft', 'scheduled', 'published', 'unpublished'] as const

const optionalText = z
  .string()
  .trim()
  .transform((v) => (v.length === 0 ? null : v))
  .nullable()

const blogPostSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Title must be at least 2 characters.')
      .max(200, 'Title must be 200 characters or fewer.'),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .min(2, 'Slug must be at least 2 characters.')
      .max(160, 'Slug must be 160 characters or fewer.')
      .regex(SLUG_PATTERN, 'Use lowercase letters, numbers, and single hyphens only.'),
    excerpt: optionalText.refine((v) => v === null || v.length <= 300, 'Excerpt must be 300 characters or fewer.'),
    content: optionalText,
    category: optionalText,
    tags: z
      .array(z.string().trim().min(1).max(30))
      .max(10, 'At most 10 tags.'),
    seoTitle: optionalText.refine((v) => v === null || v.length <= 70, 'SEO title must be 70 characters or fewer.'),
    seoDescription: optionalText.refine((v) => v === null || v.length <= 160, 'SEO description must be 160 characters or fewer.'),
    status: z.enum(BLOG_STATUSES),
    scheduledFor: z
      .string()
      .trim()
      .transform((v) => (v.length === 0 ? null : v))
      .nullable(),
  })
  .refine((data) => data.status !== 'scheduled' || data.scheduledFor !== null, {
    message: 'Pick a date and time to schedule this post for.',
    path: ['scheduledFor'],
  })

/** FormData → plain object, collecting the comma-separated tags field. */
function readBlogPostForm(formData: FormData) {
  return {
    title: String(formData.get('title') ?? ''),
    slug: String(formData.get('slug') ?? ''),
    excerpt: String(formData.get('excerpt') ?? ''),
    content: String(formData.get('content') ?? ''),
    category: String(formData.get('category') ?? ''),
    tags: String(formData.get('tags') ?? '')
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0),
    seoTitle: String(formData.get('seoTitle') ?? ''),
    seoDescription: String(formData.get('seoDescription') ?? ''),
    status: String(formData.get('status') ?? 'draft'),
    scheduledFor: String(formData.get('scheduledFor') ?? ''),
  }
}

/** Featured image comes from either an uploaded file or the existing URL — file wins if given. */
async function resolveFeaturedImageUrl(
  formData: FormData,
  existingUrl: string | null
): Promise<{ url: string | null } | { error: string }> {
  const file = formData.get('featuredImageFile')
  if (!(file instanceof File) || file.size === 0) return { url: existingUrl }

  if (!file.type.startsWith('image/')) {
    return { error: 'Featured image must be an image file.' }
  }
  if (file.size > 4 * 1024 * 1024) {
    return { error: 'Featured image must be 4MB or smaller.' }
  }

  const result = await uploadFile(file, 'blog/featured-images')
  if (!result.ok) return { error: result.error }
  return { url: result.url }
}

// ---------------------------------------------------------------------------
// Audit + revalidation helpers
// ---------------------------------------------------------------------------

function auditInsert(actorId: string, action: string, targetId: string, metadata: Record<string, unknown>) {
  return db.insert(auditLogs).values({
    actorId,
    action,
    targetType: 'blog_post',
    targetId,
    metadata,
  })
}

function revalidateBlog(slug?: string) {
  revalidatePath('/admin/blog')
  revalidatePath('/blog')
  if (slug) revalidatePath(`/blog/${slug}`)
}

// ---------------------------------------------------------------------------
// Create
// ---------------------------------------------------------------------------

export async function createBlogPost(
  _previous: ActionState<BlogPostField>,
  formData: FormData
): Promise<ActionState<BlogPostField>> {
  const actor = await requirePermission('blog.manage')

  const image = await resolveFeaturedImageUrl(formData, null)
  if ('error' in image) {
    return fieldErrorState<BlogPostField>({ featuredImageUrl: [image.error] })
  }

  const parsed = blogPostSchema.safeParse(readBlogPostForm(formData))
  if (!parsed.success) {
    return fieldErrorState<BlogPostField>(
      z.flattenError(parsed.error).fieldErrors as Partial<Record<BlogPostField, readonly string[]>>
    )
  }
  const data = parsed.data

  if (await blogSlugExists(data.slug)) {
    return fieldErrorState<BlogPostField>(
      { slug: ['That slug is already in use.'] },
      'This slug belongs to another post.'
    )
  }

  const postId = randomUUID()

  try {
    await db.batch([
      db.insert(blogPosts).values({
        id: postId,
        title: data.title,
        slug: data.slug,
        excerpt: data.excerpt,
        content: data.content,
        featuredImageUrl: image.url,
        category: data.category,
        tags: data.tags,
        seoTitle: data.seoTitle,
        seoDescription: data.seoDescription,
        status: data.status,
        scheduledFor: data.scheduledFor ? new Date(data.scheduledFor) : null,
        authorId: actor.id,
        publishedAt: data.status === 'published' ? new Date() : null,
      }),
      auditInsert(actor.id, 'blog_post.created', postId, { title: data.title, slug: data.slug, status: data.status }),
    ] as never)
  } catch (error) {
    console.error('[createBlogPost]', error)
    return formErrorState<BlogPostField>('Could not create the post. Please try again.')
  }

  revalidateBlog(data.slug)
  return successState<BlogPostField>(`"${data.title}" created.`)
}

// ---------------------------------------------------------------------------
// Update
// ---------------------------------------------------------------------------

export async function updateBlogPost(
  _previous: ActionState<BlogPostField>,
  formData: FormData
): Promise<ActionState<BlogPostField>> {
  const actor = await requirePermission('blog.manage')

  const id = String(formData.get('id') ?? '')
  if (!z.string().uuid().safeParse(id).success) {
    return formErrorState<BlogPostField>('Invalid post reference.')
  }

  const existing = await getBlogPostById(id)
  if (!existing) return formErrorState<BlogPostField>('That post no longer exists.')

  const image = await resolveFeaturedImageUrl(formData, existing.featuredImageUrl)
  if ('error' in image) {
    return fieldErrorState<BlogPostField>({ featuredImageUrl: [image.error] })
  }

  const parsed = blogPostSchema.safeParse(readBlogPostForm(formData))
  if (!parsed.success) {
    return fieldErrorState<BlogPostField>(
      z.flattenError(parsed.error).fieldErrors as Partial<Record<BlogPostField, readonly string[]>>
    )
  }
  const data = parsed.data

  if (await blogSlugExists(data.slug, id)) {
    return fieldErrorState<BlogPostField>(
      { slug: ['That slug is already in use.'] },
      'This slug belongs to another post.'
    )
  }

  // First transition into "published" stamps the date; later edits don't move it.
  const publishedAt =
    data.status === 'published' ? (existing.publishedAt ?? new Date()) : existing.publishedAt

  try {
    await db.batch([
      db
        .update(blogPosts)
        .set({
          title: data.title,
          slug: data.slug,
          excerpt: data.excerpt,
          content: data.content,
          featuredImageUrl: image.url,
          category: data.category,
          tags: data.tags,
          seoTitle: data.seoTitle,
          seoDescription: data.seoDescription,
          status: data.status,
          scheduledFor: data.scheduledFor ? new Date(data.scheduledFor) : null,
          publishedAt,
        })
        .where(eq(blogPosts.id, id)),
      auditInsert(actor.id, 'blog_post.updated', id, { title: data.title, slug: data.slug, status: data.status }),
    ] as never)
  } catch (error) {
    console.error('[updateBlogPost]', error)
    return formErrorState<BlogPostField>('Could not save the post. Please try again.')
  }

  revalidateBlog(data.slug)
  if (existing.slug !== data.slug) revalidateBlog(existing.slug)

  return successState<BlogPostField>(`"${data.title}" saved.`)
}

// ---------------------------------------------------------------------------
// Quick status change — from the list view
// ---------------------------------------------------------------------------

export async function changeBlogPostStatus(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const actor = await requirePermission('blog.manage')

  const id = String(formData.get('id') ?? '')
  const status = String(formData.get('status') ?? '')

  if (!z.string().uuid().safeParse(id).success) {
    return formErrorState('Invalid post reference.')
  }
  if (!BLOG_STATUSES.includes(status as (typeof BLOG_STATUSES)[number])) {
    return formErrorState('Unknown status.')
  }

  const existing = await getBlogPostById(id)
  if (!existing) return formErrorState('That post no longer exists.')

  const publishedAt = status === 'published' ? (existing.publishedAt ?? new Date()) : existing.publishedAt

  try {
    await db.batch([
      db
        .update(blogPosts)
        .set({ status: status as (typeof BLOG_STATUSES)[number], publishedAt })
        .where(eq(blogPosts.id, id)),
      auditInsert(actor.id, 'blog_post.status_changed', id, { title: existing.title, status }),
    ] as never)
  } catch (error) {
    console.error('[changeBlogPostStatus]', error)
    return formErrorState('Could not update the post. Please try again.')
  }

  revalidateBlog(existing.slug)

  const labels: Record<string, string> = {
    draft: 'moved back to draft.',
    scheduled: 'scheduled.',
    published: 'published.',
    unpublished: 'unpublished.',
  }
  return successState(`"${existing.title}" ${labels[status]}`)
}

// ---------------------------------------------------------------------------
// Delete
// ---------------------------------------------------------------------------

export async function deleteBlogPost(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission('blog.manage')

  const id = String(formData.get('id') ?? '')
  if (!z.string().uuid().safeParse(id).success) {
    return formErrorState('Invalid post reference.')
  }

  const existing = await getBlogPostById(id)
  if (!existing) return formErrorState('That post no longer exists.')

  try {
    await db.batch([
      db.delete(blogPosts).where(eq(blogPosts.id, id)),
      auditInsert(actor.id, 'blog_post.deleted', id, { title: existing.title, slug: existing.slug }),
    ] as never)
  } catch (error) {
    console.error('[deleteBlogPost]', error)
    return formErrorState('Could not delete the post. Please try again.')
  }

  revalidateBlog(existing.slug)
  return successState(`"${existing.title}" deleted.`)
}
