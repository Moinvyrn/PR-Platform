'use client'

import { useRef, useState, useTransition } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Search, X } from 'lucide-react'
import type { QueueFilter } from '@/lib/dal/admin-orders'

type Staff = { id: string; fullName: string; role: string }

type Props = {
  staff: Staff[]
  search: string
  assignee: string
  filter: QueueFilter
  canAssign: boolean
}

/** Queue filters. State lives in the URL so views are shareable and reloadable. */
export function QueueFilters({ staff, search, assignee, canAssign }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [, startTransition] = useTransition()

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
      if (value === '') params.delete(key)
      else params.set(key, value)
    }
    const query = params.toString()
    startTransition(() => router.replace(query ? `${pathname}?${query}` : pathname))
  }

  function onSearchChange(value: string) {
    setTerm(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => commit({ q: value.trim() }), 300)
  }

  const hasFilters = search !== '' || assignee !== ''

  return (
    <div className="flex flex-col sm:flex-row sm:items-end gap-3">
      <div className="flex-1 min-w-0">
        <label htmlFor="queue-search" className="block text-sm font-medium text-foreground mb-1.5">
          Search
        </label>
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground-muted pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="queue-search"
            type="search"
            value={term}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Order number, story title, customer, or business"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border bg-surface-raised text-foreground placeholder:text-foreground-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          />
        </div>
      </div>

      {canAssign && (
        <div>
          <label htmlFor="queue-assignee" className="block text-sm font-medium text-foreground mb-1.5">
            Assigned to
          </label>
          <select
            id="queue-assignee"
            value={assignee}
            onChange={(e) => commit({ assignee: e.target.value })}
            className="w-full sm:w-52 px-3 py-2 text-sm rounded-lg border border-border bg-surface-raised text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <option value="">Anyone</option>
            <option value="unassigned">Unassigned</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName}
              </option>
            ))}
          </select>
        </div>
      )}

      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            setTerm('')
            const params = new URLSearchParams(searchParams.toString())
            params.delete('q')
            params.delete('assignee')
            const query = params.toString()
            startTransition(() =>
              router.replace(query ? `${pathname}?${query}` : pathname)
            )
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-foreground-muted hover:text-foreground border border-border rounded-lg hover:bg-surface-muted transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <X className="w-4 h-4" aria-hidden="true" />
          Clear
        </button>
      )}
    </div>
  )
}
