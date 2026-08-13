'use client'

import { useActionState, useEffect, useId, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createBlogPost, updateBlogPost, type BlogPostField } from '@/lib/actions/blog'
import { idleActionState } from '@/lib/types/action-state'
import { slugify } from '@/lib/utils'
import type { BlogPostDetail } from '@/lib/dal/blog'

type Props = {
  mode: 'create' | 'edit'
  post?: BlogPostDetail
}

const inputBase =
  'w-full px-3 py-2 text-sm rounded-lg border bg-surface-raised text-foreground placeholder:text-foreground-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2'

const FIELD_ORDER: BlogPostField[] = [
  'title',
  'slug',
  'excerpt',
  'content',
  'featuredImageUrl',
  'category',
  'tags',
  'seoTitle',
  'seoDescription',
  'status',
  'scheduledFor',
]

/** `scheduledFor` is stored as a UTC timestamp; the datetime-local input needs local wall-clock time. */
function toDatetimeLocal(date: Date | null): string {
  if (!date) return ''
  const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return d.toISOString().slice(0, 16)
}

export function BlogForm({ mode, post }: Props) {
  const router = useRouter()
  const action = mode === 'create' ? createBlogPost : updateBlogPost
  const [state, formAction, pending] = useActionState(action, idleActionState)

  const formRef = useRef<HTMLFormElement>(null)
  const errorSummaryRef = useRef<HTMLDivElement>(null)
  const uid = useId()

  const [title, setTitle] = useState(post?.title ?? '')
  const [slug, setSlug] = useState(post?.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(mode === 'edit')
  const [status, setStatus] = useState(post?.status ?? 'draft')
  const [imagePreview, setImagePreview] = useState<string | null>(post?.featuredImageUrl ?? null)

  useEffect(() => {
    if (state.status !== 'success') return
    router.push('/admin/blog')
    router.refresh()
  }, [state.status, router])

  useEffect(() => {
    if (state.status !== 'error') return
    const firstInvalid = FIELD_ORDER.find((f) => state.fieldErrors?.[f]?.length)
    if (firstInvalid) {
      const el = formRef.current?.querySelector<HTMLElement>(`[data-field="${firstInvalid}"]`)
      el?.focus()
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    } else {
      errorSummaryRef.current?.focus()
    }
  }, [state])

  const errorFor = (f: BlogPostField) => state.fieldErrors?.[f]?.[0]
  const borderFor = (f: BlogPostField) => (errorFor(f) ? 'border-coral' : 'border-border')

  function onTitleChange(value: string) {
    setTitle(value)
    if (!slugTouched) setSlug(slugify(value))
  }

  function onImageChange(file: File | null) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setImagePreview(reader.result as string)
    reader.readAsDataURL(file)
  }

  return (
    <form ref={formRef} action={formAction} className="space-y-6 max-w-3xl" noValidate>
      {mode === 'edit' && post && <input type="hidden" name="id" value={post.id} />}

      {state.status === 'error' && state.formError && (
        <div
          ref={errorSummaryRef}
          role="alert"
          tabIndex={-1}
          className="px-4 py-3 rounded-lg border border-coral/30 bg-coral-light text-sm text-ink"
        >
          {state.formError}
        </div>
      )}

      <fieldset className="space-y-5 p-6 rounded-xl border border-border bg-surface-raised shadow-xs">
        <legend className="px-2 text-sm font-semibold text-ink">Post details</legend>

        <div>
          <label htmlFor={`${uid}-title`} className="block text-sm font-medium text-foreground mb-1.5">
            Title <span className="text-coral" aria-hidden="true">*</span>
          </label>
          <input
            id={`${uid}-title`}
            data-field="title"
            name="title"
            type="text"
            required
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            aria-invalid={errorFor('title') ? true : undefined}
            className={`${inputBase} ${borderFor('title')}`}
          />
          <FieldError message={errorFor('title')} />
        </div>

        <div>
          <label htmlFor={`${uid}-slug`} className="block text-sm font-medium text-foreground mb-1.5">
            Slug <span className="text-coral" aria-hidden="true">*</span>
          </label>
          <div className="flex items-center gap-2">
            <span className="text-sm text-foreground-muted shrink-0">/blog/</span>
            <input
              id={`${uid}-slug`}
              data-field="slug"
              name="slug"
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlugTouched(true)
                setSlug(e.target.value)
              }}
              aria-invalid={errorFor('slug') ? true : undefined}
              className={`${inputBase} ${borderFor('slug')}`}
            />
          </div>
          <FieldError message={errorFor('slug')} />
        </div>

        <div>
          <label htmlFor={`${uid}-excerpt`} className="block text-sm font-medium text-foreground mb-1.5">
            Excerpt
          </label>
          <textarea
            id={`${uid}-excerpt`}
            data-field="excerpt"
            name="excerpt"
            rows={2}
            maxLength={300}
            defaultValue={post?.excerpt ?? ''}
            placeholder="One or two sentences shown on the blog listing"
            aria-invalid={errorFor('excerpt') ? true : undefined}
            className={`${inputBase} ${borderFor('excerpt')} resize-y`}
          />
          <FieldError message={errorFor('excerpt')} />
        </div>

        <div>
          <label htmlFor={`${uid}-content`} className="block text-sm font-medium text-foreground mb-1.5">
            Content
          </label>
          <textarea
            id={`${uid}-content`}
            data-field="content"
            name="content"
            rows={14}
            defaultValue={post?.content ?? ''}
            placeholder="Write the post — plain text or HTML"
            aria-invalid={errorFor('content') ? true : undefined}
            className={`${inputBase} ${borderFor('content')} resize-y font-mono text-[13px] leading-relaxed`}
          />
          <p className="mt-1 text-xs text-foreground-muted">Plain text or HTML — rendered as-is on the post page.</p>
          <FieldError message={errorFor('content')} />
        </div>
      </fieldset>

      <fieldset className="space-y-5 p-6 rounded-xl border border-border bg-surface-raised shadow-xs">
        <legend className="px-2 text-sm font-semibold text-ink">Featured image</legend>

        <div className="flex items-center gap-4">
          {imagePreview && (
            // eslint-disable-next-line @next/next/no-img-element -- preview of an admin-supplied URL/local file
            <img
              src={imagePreview}
              alt=""
              className="w-20 h-20 rounded-lg border border-border object-cover bg-surface-muted shrink-0"
            />
          )}
          <div className="flex-1 min-w-0">
            <input
              id={`${uid}-image`}
              data-field="featuredImageUrl"
              name="featuredImageFile"
              type="file"
              accept="image/*"
              onChange={(e) => onImageChange(e.target.files?.[0] ?? null)}
              aria-invalid={errorFor('featuredImageUrl') ? true : undefined}
              className={`${inputBase} ${borderFor('featuredImageUrl')} py-1.5 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:bg-surface-muted file:text-sm file:font-medium file:text-foreground`}
            />
            <p className="mt-1.5 text-xs text-foreground-muted">JPG, PNG, or WebP, up to 4MB.</p>
            <FieldError message={errorFor('featuredImageUrl')} />
          </div>
        </div>
      </fieldset>

      <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-5 p-6 rounded-xl border border-border bg-surface-raised shadow-xs">
        <legend className="px-2 text-sm font-semibold text-ink">Organisation</legend>

        <div>
          <label htmlFor={`${uid}-category`} className="block text-sm font-medium text-foreground mb-1.5">
            Category
          </label>
          <input
            id={`${uid}-category`}
            data-field="category"
            name="category"
            type="text"
            placeholder="e.g. Guides, Strategy, Industry"
            defaultValue={post?.category ?? ''}
            aria-invalid={errorFor('category') ? true : undefined}
            className={`${inputBase} ${borderFor('category')}`}
          />
          <FieldError message={errorFor('category')} />
        </div>

        <div>
          <label htmlFor={`${uid}-tags`} className="block text-sm font-medium text-foreground mb-1.5">
            Tags
          </label>
          <input
            id={`${uid}-tags`}
            data-field="tags"
            name="tags"
            type="text"
            placeholder="Comma-separated, e.g. PR, media, launch"
            defaultValue={(post?.tags ?? []).join(', ')}
            aria-invalid={errorFor('tags') ? true : undefined}
            className={`${inputBase} ${borderFor('tags')}`}
          />
          <FieldError message={errorFor('tags')} />
        </div>
      </fieldset>

      <fieldset className="space-y-5 p-6 rounded-xl border border-border bg-surface-raised shadow-xs">
        <legend className="px-2 text-sm font-semibold text-ink">Search appearance</legend>

        <div>
          <label htmlFor={`${uid}-seo-title`} className="block text-sm font-medium text-foreground mb-1.5">
            SEO title
          </label>
          <input
            id={`${uid}-seo-title`}
            data-field="seoTitle"
            name="seoTitle"
            type="text"
            maxLength={70}
            placeholder="Defaults to the post title if left blank"
            defaultValue={post?.seoTitle ?? ''}
            aria-invalid={errorFor('seoTitle') ? true : undefined}
            className={`${inputBase} ${borderFor('seoTitle')}`}
          />
          <FieldError message={errorFor('seoTitle')} />
        </div>

        <div>
          <label htmlFor={`${uid}-seo-description`} className="block text-sm font-medium text-foreground mb-1.5">
            SEO description
          </label>
          <textarea
            id={`${uid}-seo-description`}
            data-field="seoDescription"
            name="seoDescription"
            rows={2}
            maxLength={160}
            placeholder="Defaults to the excerpt if left blank"
            defaultValue={post?.seoDescription ?? ''}
            aria-invalid={errorFor('seoDescription') ? true : undefined}
            className={`${inputBase} ${borderFor('seoDescription')} resize-y`}
          />
          <FieldError message={errorFor('seoDescription')} />
        </div>
      </fieldset>

      <fieldset className="space-y-5 p-6 rounded-xl border border-border bg-surface-raised shadow-xs">
        <legend className="px-2 text-sm font-semibold text-ink">Publishing</legend>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor={`${uid}-status`} className="block text-sm font-medium text-foreground mb-1.5">
              Status
            </label>
            <select
              id={`${uid}-status`}
              data-field="status"
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as typeof status)}
              className={`${inputBase} ${borderFor('status')}`}
            >
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
              <option value="published">Published</option>
              <option value="unpublished">Unpublished</option>
            </select>
            <FieldError message={errorFor('status')} />
          </div>

          {status === 'scheduled' && (
            <div>
              <label htmlFor={`${uid}-scheduled`} className="block text-sm font-medium text-foreground mb-1.5">
                Publish at <span className="text-coral" aria-hidden="true">*</span>
              </label>
              <input
                id={`${uid}-scheduled`}
                data-field="scheduledFor"
                name="scheduledFor"
                type="datetime-local"
                defaultValue={toDatetimeLocal(post?.scheduledFor ?? null)}
                aria-invalid={errorFor('scheduledFor') ? true : undefined}
                className={`${inputBase} ${borderFor('scheduledFor')}`}
              />
              <FieldError message={errorFor('scheduledFor')} />
            </div>
          )}
        </div>
      </fieldset>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center px-5 py-2.5 bg-accent text-ink text-sm font-semibold rounded-lg shadow-sm hover:bg-accent/90 hover:shadow transition-all disabled:opacity-60 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {pending ? 'Saving…' : mode === 'create' ? 'Create post' : 'Save changes'}
        </button>
      </div>
    </form>
  )
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p role="alert" className="mt-1.5 text-sm text-coral">
      {message}
    </p>
  )
}
