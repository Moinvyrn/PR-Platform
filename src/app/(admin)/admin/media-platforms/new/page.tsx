import type { Metadata } from 'next'
import { PageHeader } from '@/components/shell/page-header'
import { requirePermission } from '@/lib/auth/dal'
import { MediaPlatformForm } from '@/components/admin/media-platforms/media-platform-form'

export const metadata: Metadata = {
  title: 'Add outlet',
  description: 'Add a media outlet to the roster.',
}

export default async function NewMediaPlatformPage() {
  await requirePermission('media_platform.manage')

  return (
    <div className="space-y-8 max-w-4xl">
      <PageHeader
        title="Add outlet"
        subtitle="New outlets can be attached to packages right away."
        backHref="/admin/media-platforms"
        backLabel="Back to media platforms"
      />

      <MediaPlatformForm mode="create" />
    </div>
  )
}
