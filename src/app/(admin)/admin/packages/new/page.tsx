import type { Metadata } from 'next'
import { PageHeader } from '@/components/shell/page-header'
import { requirePermission } from '@/lib/auth/dal'
import { getCategories, getMediaPlatforms } from '@/lib/dal/packages'
import { PackageForm } from '@/components/admin/packages/package-form'

export const metadata: Metadata = {
  title: 'New package',
  description: 'Create a publication package.',
}

export default async function NewPackagePage() {
  await requirePermission('package.manage')

  const [categories, platforms] = await Promise.all([
    getCategories(),
    getMediaPlatforms(),
  ])

  return (
    <div className="space-y-8 max-w-4xl">
      <PageHeader
        title="New package"
        subtitle="Define pricing, delivery, features, and the outlets included."
        backHref="/admin/packages"
        backLabel="Back to packages"
      />

      <PackageForm mode="create" categories={categories} platforms={platforms} />
    </div>
  )
}
