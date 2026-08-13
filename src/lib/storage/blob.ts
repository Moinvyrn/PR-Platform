import 'server-only'
import { put } from '@vercel/blob'

/**
 * Vercel Blob storage.
 *
 * Wraps `put()` behind the same configured/unconfigured pattern as the
 * payment providers — callers get a clear error to show the user instead of
 * a crash when `BLOB_READ_WRITE_TOKEN` hasn't been set up yet.
 */

export class BlobNotConfiguredError extends Error {
  constructor() {
    super('BLOB_READ_WRITE_TOKEN is not set')
    this.name = 'BlobNotConfiguredError'
  }
}

/** Whether file uploads are usable in this environment. */
export function isBlobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN)
}

export type UploadResult =
  | { ok: true; url: string; sizeBytes: number; contentType: string | null }
  | { ok: false; error: string }

/**
 * Upload a single file under `pathPrefix` (e.g. `orders/{orderId}`), with a
 * random suffix added by Vercel Blob so same-named files never collide.
 */
export async function uploadFile(file: File, pathPrefix: string): Promise<UploadResult> {
  if (!isBlobConfigured()) {
    return {
      ok: false,
      error: 'File uploads are not configured yet. Describe what you have below instead, and we will follow up by email.',
    }
  }

  try {
    const blob = await put(`${pathPrefix}/${file.name}`, file, {
      access: 'public',
      addRandomSuffix: true,
    })

    return {
      ok: true,
      url: blob.url,
      sizeBytes: file.size,
      contentType: file.type || null,
    }
  } catch (error) {
    console.error('[blob] upload error', error)
    return { ok: false, error: 'Could not upload the file. Please try again.' }
  }
}
