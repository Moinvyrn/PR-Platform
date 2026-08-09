import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PageHeader } from '@/components/shell/page-header'
import { requirePermission } from '@/lib/auth/dal'
import { getCategories, getMediaPlatforms, getPackageById } from '@/lib/dal/packages'
import { PackageForm } from '@/components/admin/packages/package-form'

type Params = Promise<{ id: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params
  const pkg = await getPackageById(id)
  return {
    title: pkg ? `Edit ${pkg.name}` : 'Package not found',
  }
}

export default async function EditPackagePage({ params }: { params: Params }) {
  await requirePermission('package.manage')

  const { id } = await params
  const [pkg, categories, platforms] = await Promise.all([
    getPackageById(id),
    getCategories(),
    getMediaPlatforms(),
  ])

  if (!pkg) notFound()

  return (
    <div className="space-y-8 max-w-4xl">
      <PageHeader
        title={`Edit ${pkg.name}`}
        subtitle={
          pkg.deletedAt
            ? 'This package is archived and hidden from the public site.'
            : 'Changes go live on the public site as soon as you save.'
        }
        backHref="/admin/packages"
        backLabel="Back to packages"
      />

      <PackageForm
        mode="edit"
        categories={categories}
        platforms={platforms}
        package={pkg}
      />
    </div>
  )
}
