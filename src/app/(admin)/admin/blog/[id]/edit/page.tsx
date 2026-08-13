import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PageHeader } from '@/components/shell/page-header'
import { BlogForm } from '@/components/admin/blog/blog-form'
import { requirePermission } from '@/lib/auth/dal'
import { getBlogPostById } from '@/lib/dal/blog'

export const metadata: Metadata = {
  title: 'Edit Post',
  description: 'Edit a blog post.',
}

export default async function EditBlogPostPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission('blog.manage')

  const { id } = await params
  const post = await getBlogPostById(id)
  if (!post) notFound()

  return (
    <div className="space-y-8">
      <PageHeader title="Edit post" subtitle={post.title} backHref="/admin/blog" backLabel="Blog" />
      <BlogForm mode="edit" post={post} />
    </div>
  )
}
