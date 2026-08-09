import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Merge Tailwind classes with clsx for conditional class composition.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ---------------------------------------------------------------------------
// Currency formatting
// ---------------------------------------------------------------------------

const currencyFormatters = new Map<string, Intl.NumberFormat>()

/**
 * Format an amount in minor units (cents/kobo) to a readable currency string.
 * Uses cached Intl.NumberFormat instances for performance.
 */
export function formatCurrency(
  amountCents: number,
  currency: string = 'NGN',
  locale: string = 'en-NG'
): string {
  const key = `${locale}:${currency}`
  let formatter = currencyFormatters.get(key)
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })
    currencyFormatters.set(key, formatter)
  }
  return formatter.format(amountCents / 100)
}

// ---------------------------------------------------------------------------
// Date formatting
// ---------------------------------------------------------------------------

const dateFormatter = new Intl.DateTimeFormat('en-NG', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
})

const dateTimeFormatter = new Intl.DateTimeFormat('en-NG', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

const relativeFormatter = new Intl.RelativeTimeFormat('en', {
  numeric: 'auto',
})

/**
 * Format a date to a short readable string (e.g., "Aug 8, 2026").
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return dateFormatter.format(d)
}

/**
 * Format a date to include time (e.g., "Aug 8, 2026, 3:45 PM").
 */
export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return dateTimeFormatter.format(d)
}

/**
 * Format a date as a relative time string (e.g., "2 days ago", "in 3 hours").
 */
export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const now = new Date()
  const diffMs = d.getTime() - now.getTime()
  const diffSecs = Math.round(diffMs / 1000)
  const diffMins = Math.round(diffSecs / 60)
  const diffHours = Math.round(diffMins / 60)
  const diffDays = Math.round(diffHours / 24)

  if (Math.abs(diffSecs) < 60) return relativeFormatter.format(diffSecs, 'second')
  if (Math.abs(diffMins) < 60) return relativeFormatter.format(diffMins, 'minute')
  if (Math.abs(diffHours) < 24) return relativeFormatter.format(diffHours, 'hour')
  if (Math.abs(diffDays) < 30) return relativeFormatter.format(diffDays, 'day')
  return formatDate(d)
}

// ---------------------------------------------------------------------------
// Order number generation
// ---------------------------------------------------------------------------

/**
 * Generate a human-readable order number (e.g., PRP-2026-000123).
 */
export function generateOrderNumber(): string {
  const year = new Date().getFullYear()
  const random = Math.floor(Math.random() * 999999)
    .toString()
    .padStart(6, '0')
  return `PRP-${year}-${random}`
}

// ---------------------------------------------------------------------------
// Misc
// ---------------------------------------------------------------------------

/**
 * Slugify a string for URL-safe usage.
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Truncate text to a maximum length with ellipsis.
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength - 1) + '…'
}
