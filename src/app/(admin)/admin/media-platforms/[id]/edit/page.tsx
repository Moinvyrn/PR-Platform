import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PageHeader } from '@/components/shell/page-header'
import { requirePermission } from '@/lib/auth/dal'
import { getMediaPlatformById } from '@/lib/dal/packages'
import { MediaPlatformForm } from '@/components/admin/media-platforms/media-platform-form'

type Params = Promise<{ id: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params
  const platform = await getMediaPlatformById(id)
  return { title: platform ? `Edit ${platform.name}` : 'Outlet not found' }
}

export default async function EditMediaPlatformPage({ params }: { params: Params }) {
  await requirePermission('media_platform.manage')

  const { id } = await params
  const platform = await getMediaPlatformById(id)
  if (!platform) notFound()

  return (
    <div className="space-y-8 max-w-4xl">
      <PageHeader
        title={`Edit ${platform.name}`}
        subtitle={
          platform.isActive
            ? 'This outlet is active and available to attach to packages.'
            : 'This outlet is inactive — hidden from the public site.'
        }
        backHref="/admin/media-platforms"
        backLabel="Back to media platforms"
      />

      <MediaPlatformForm mode="edit" platform={platform} />
    </div>
  )
}
