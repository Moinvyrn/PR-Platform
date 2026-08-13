import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Default is 1MB — too small for a submission with a document plus a
      // few images. Not a true "no limit" (client asked for that), but a
      // generous ceiling for a typical press kit without the added
      // complexity of client-direct-to-blob uploads.
      bodySizeLimit: '25mb',
    },
  },
  /**
   * Hosts allowed to reach the dev server.
   *
   * Next only accepts requests on the hostname it started with (localhost) and
   * rejects everything else in development. Tunnels and phones on the LAN both
   * arrive under a different host, so they are allowed here.
   *
   * Development only — this has no effect on a production build.
   */
  allowedDevOrigins: [
    '*.ngrok-free.app',
    '*.ngrok-free.dev',
    '*.ngrok.app',
    '*.ngrok.io',
    // Local network, for testing on a phone over wifi.
    '192.168.1.8',
  ],
}

export default nextConfig
