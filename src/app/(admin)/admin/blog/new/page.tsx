import type { Metadata } from 'next'
import { PageHeader } from '@/components/shell/page-header'
import { BlogForm } from '@/components/admin/blog/blog-form'
import { requirePermission } from '@/lib/auth/dal'

export const metadata: Metadata = {
  title: 'New Post',
  description: 'Write a new blog post.',
}

export default async function NewBlogPostPage() {
  await requirePermission('blog.manage')

  return (
    <div className="space-y-8">
      <PageHeader title="New post" subtitle="Write and publish a new article." backHref="/admin/blog" backLabel="Blog" />
      <BlogForm mode="create" />
    </div>
  )
}
