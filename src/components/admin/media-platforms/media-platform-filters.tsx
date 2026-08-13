'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Search, X } from 'lucide-react'

type StatusFilter = 'active' | 'inactive' | 'all'

type Props = {
  regions: string[]
  categories: string[]
  search: string
  region: string
  category: string
  status: StatusFilter
}

const STATUS_LABELS: Record<StatusFilter, string> = {
  active: 'Active',
  inactive: 'Inactive',
  all: 'All',
}

/** Filters live in the URL, same convention as the packages list. */
export function MediaPlatformFilters({ regions, categories, search, region, category, status }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const [term, setTerm] = useState(search)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [lastSearch, setLastSearch] = useState(search)
  if (lastSearch !== search) {
    setLastSearch(search)
    setTerm(search)
  }

  function commit(next: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(next)) {
      if (
        value === '' ||
        (key === 'region' && value === 'all') ||
        (key === 'category' && value === 'all') ||
        (key === 'status' && value === 'active')
      ) {
        params.delete(key)
      } else {
        params.set(key, value)
      }
    }
    const query = params.toString()
    startTransition(() => router.replace(query ? `${pathname}?${query}` : pathname))
  }

  function onSearchChange(value: string) {
    setTerm(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => commit({ q: value.trim() }), 300)
  }

  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    },
    []
  )

  const hasFilters = search !== '' || region !== 'all' || category !== 'all' || status !== 'active'

  return (
    <div
      className="flex flex-col lg:flex-row lg:items-end gap-4"
      data-pending={isPending ? '' : undefined}
    >
      <div className="flex-1 min-w-0">
        <label htmlFor="platform-search" className="block text-sm font-medium text-foreground mb-1.5">
          Search
        </label>
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground-muted pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="platform-search"
            type="search"
            value={term}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by outlet name"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border bg-surface-raised text-foreground placeholder:text-foreground-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          />
        </div>
      </div>

      <div>
        <label htmlFor="platform-region" className="block text-sm font-medium text-foreground mb-1.5">
          Region
        </label>
        <select
          id="platform-region"
          value={region}
          onChange={(e) => commit({ region: e.target.value })}
          className="w-full lg:w-40 px-3 py-2 text-sm rounded-lg border border-border bg-surface-raised text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <option value="all">All regions</option>
          {regions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="platform-category" className="block text-sm font-medium text-foreground mb-1.5">
          Category
        </label>
        <select
          id="platform-category"
          value={category}
          onChange={(e) => commit({ category: e.target.value })}
          className="w-full lg:w-44 px-3 py-2 text-sm rounded-lg border border-border bg-surface-raised text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="platform-status" className="block text-sm font-medium text-foreground mb-1.5">
          Status
        </label>
        <select
          id="platform-status"
          value={status}
          onChange={(e) => commit({ status: e.target.value })}
          className="w-full lg:w-36 px-3 py-2 text-sm rounded-lg border border-border bg-surface-raised text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {(Object.keys(STATUS_LABELS) as StatusFilter[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            setTerm('')
            startTransition(() => router.replace(pathname))
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-foreground-muted hover:text-foreground border border-border rounded-lg hover:bg-surface-muted transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <X className="w-4 h-4" />
          Clear
        </button>
      )}
    </div>
  )
}
