import { config } from 'dotenv'
import { defineConfig } from 'drizzle-kit'

// drizzle-kit only auto-loads `.env`, but Next.js keeps secrets in `.env.local`.
config({ path: '.env.local' })

export default defineConfig({
  out: './drizzle',
  schema: './src/lib/db/schema/index.ts',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
})
