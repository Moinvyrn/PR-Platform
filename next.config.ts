import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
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
