/**
 * Verify object storage end to end.
 *
 * Uploads a small file, fetches it back over the public URL, then deletes it.
 * That covers the three things that actually break in practice: wrong
 * credentials, a bucket that is not publicly readable, and a mismatched
 * R2_PUBLIC_URL — the last of which otherwise shows up much later as broken
 * images with a perfectly successful upload behind them.
 *
 * Run with:  npm run storage:check
 */
import { DeleteObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { isStorageConfigured, uploadFile } from '../storage/files'

const REQUIRED = [
  'R2_ACCOUNT_ID',
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'R2_BUCKET_NAME',
  'R2_PUBLIC_URL',
] as const

async function main() {
  console.log('\n1. Checking environment variables\n')
  let missing = false
  for (const key of REQUIRED) {
    const value = process.env[key]
    if (!value) {
      console.log(`   MISSING  ${key}`)
      missing = true
    } else {
      // Never print secrets in full.
      const shown = key.includes('SECRET') ? `${value.slice(0, 4)}…(${value.length} chars)` : value
      console.log(`   ok       ${key} = ${shown}`)
    }
  }
  if (missing || !isStorageConfigured()) {
    console.log('\nFAILED: fill in the missing values in .env.local, then re-run.\n')
    process.exit(1)
  }

  console.log('\n2. Uploading a test file\n')
  const body = `storage check ${new Date().toISOString()}`
  const file = new File([body], 'storage-check.txt', { type: 'text/plain' })
  const result = await uploadFile(file, '_healthcheck')

  if (!result.ok) {
    console.log(`   FAILED: ${result.error}`)
    console.log('\n   Usually means the access key, secret, or account ID is wrong,')
    console.log('   or the token lacks Object Read & Write on this bucket.\n')
    process.exit(1)
  }
  console.log(`   uploaded -> ${result.url}`)

  console.log('\n3. Fetching it back over the public URL\n')
  try {
    const res = await fetch(result.url, { cache: 'no-store' })
    if (!res.ok) {
      console.log(`   FAILED: HTTP ${res.status}`)
      console.log('\n   The upload worked, so credentials are fine — this is the public URL.')
      console.log('   Check that public access is enabled on the bucket and that')
      console.log('   R2_PUBLIC_URL matches the r2.dev URL (or custom domain) exactly.\n')
      process.exit(1)
    }
    const text = await res.text()
    if (text.trim() !== body) {
      console.log('   FAILED: fetched content did not match what was uploaded')
      process.exit(1)
    }
    console.log('   content matches — public read works')
  } catch (error) {
    console.log('   FAILED to fetch:', error instanceof Error ? error.message : error)
    process.exit(1)
  }

  console.log('\n4. Cleaning up\n')
  const key = result.url.replace(`${process.env.R2_PUBLIC_URL!.replace(/\/+$/, '')}/`, '')
  const client = new S3Client({
    region: 'auto',
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
  })
  await client.send(
    new DeleteObjectCommand({ Bucket: process.env.R2_BUCKET_NAME!, Key: key })
  )
  console.log(`   deleted ${key}`)

  console.log('\nStorage is working. Uploads, report downloads, and image serving are live.\n')
}

main().catch((error) => {
  console.error('\nUnexpected failure:', error)
  process.exit(1)
})
