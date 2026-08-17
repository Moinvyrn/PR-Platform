import 'server-only'
import { randomUUID } from 'node:crypto'
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

/**
 * Object storage for user-uploaded files: order attachments, outlet logos,
 * blog featured images, and generated publication reports.
 *
 * Backed by Cloudflare R2 over its S3-compatible API. R2 was chosen over
 * Vercel Blob because Blob's free allowance is 1 GB, and this platform's core
 * flow is customers uploading press kits — at the 25 MB per-submission ceiling
 * in `next.config.ts`, 1 GB is only ~40 orders. Worse, Vercel stops *serving*
 * existing files once the cap is hit, so filling it would take down report
 * downloads and attachments on a live site rather than just blocking uploads.
 * R2 gives 10 GB free with no egress charges.
 *
 * Same two rules as the payment providers:
 *
 *  1. **Unconfigured is a working mode, not an error.** Without credentials,
 *     callers get a clear message to show the user instead of a crash, so the
 *     rest of the app can be exercised before a bucket exists.
 *  2. **Uploads never throw.** Failures are logged and returned as a result.
 */

export class StorageNotConfiguredError extends Error {
  constructor() {
    super('R2 storage credentials are not set')
    this.name = 'StorageNotConfiguredError'
  }
}

type R2Config = {
  accountId: string
  accessKeyId: string
  secretAccessKey: string
  bucket: string
  publicUrl: string
}

function readConfig(): R2Config | null {
  const accountId = process.env.R2_ACCOUNT_ID
  const accessKeyId = process.env.R2_ACCESS_KEY_ID
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY
  const bucket = process.env.R2_BUCKET_NAME
  const publicUrl = process.env.R2_PUBLIC_URL

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicUrl) return null

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucket,
    // Trailing slashes would produce `//key` in the returned URL.
    publicUrl: publicUrl.replace(/\/+$/, ''),
  }
}

/** Whether file uploads are usable in this environment. */
export function isStorageConfigured(): boolean {
  return readConfig() !== null
}

let client: S3Client | null = null

function getClient(config: R2Config): S3Client {
  if (!client) {
    client = new S3Client({
      // R2 ignores region but the SDK requires one.
      region: 'auto',
      endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    })
  }
  return client
}

export type UploadResult =
  | { ok: true; url: string; sizeBytes: number; contentType: string | null }
  | { ok: false; error: string }

/** Filenames reach us from user input, so strip anything path-like or odd. */
function safeName(name: string): string {
  const cleaned = name
    .replace(/[^\w.\- ]+/g, '')
    .replace(/\s+/g, '-')
    .replace(/^[.-]+/, '')
    .slice(0, 120)
  return cleaned.length > 0 ? cleaned : 'file'
}

/**
 * Upload a single file under `pathPrefix` (e.g. `orders/{orderId}`).
 *
 * A random segment is added to the key so two files with the same name never
 * overwrite each other — the behaviour Vercel Blob's `addRandomSuffix` gave us.
 */
export async function uploadFile(file: File, pathPrefix: string): Promise<UploadResult> {
  const config = readConfig()
  if (!config) {
    return {
      ok: false,
      error:
        'File uploads are not configured yet. Describe what you have below instead, and we will follow up by email.',
    }
  }

  const key = `${pathPrefix.replace(/^\/+|\/+$/g, '')}/${randomUUID().slice(0, 8)}-${safeName(file.name)}`

  try {
    const body = Buffer.from(await file.arrayBuffer())

    await getClient(config).send(
      new PutObjectCommand({
        Bucket: config.bucket,
        Key: key,
        Body: body,
        ContentType: file.type || 'application/octet-stream',
      })
    )

    return {
      ok: true,
      url: `${config.publicUrl}/${key}`,
      sizeBytes: file.size,
      contentType: file.type || null,
    }
  } catch (error) {
    console.error('[storage] upload error', key, error)
    return { ok: false, error: 'Could not upload the file. Please try again.' }
  }
}
