import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import * as schema from './schema'

/**
 * Create a Drizzle client connected to Neon PostgreSQL.
 * Cached on globalThis in development to avoid duplicate connections
 * during hot module replacement.
 */
function createClient() {
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is required')
  }

  const sql = neon(databaseUrl)
  return drizzle(sql, { schema })
}

// Cache the client in development to survive HMR
const globalForDb = globalThis as unknown as {
  db: ReturnType<typeof createClient> | undefined
}

export const db = globalForDb.db ?? createClient()

if (process.env.NODE_ENV !== 'production') {
  globalForDb.db = db
}

export type Database = typeof db
