/**
 * Raise the HTTP keep-alive timeout of every server this process creates.
 *
 * Node closes an idle keep-alive connection after 5 seconds and does not warn
 * the peer first. ngrok pools its connections to the local server and reuses
 * them, so a request written into a connection Node has just decided to close
 * is answered with a TCP reset and no response at all. ngrok reports that to
 * the browser as ERR_NGROK_3004, "the server returned an invalid or incomplete
 * HTTP response".
 *
 * Browsers silently retry a GET that dies this way, which is why pages always
 * seemed to load. A POST is not retried, so the failure only ever surfaced on
 * form submissions — signing in, applying a discount, placing an order.
 *
 * The fix is the same one a load balancer needs: keep the connection open for
 * longer than anything upstream will hold it, so the client is always the side
 * that closes. 75 seconds clears ngrok's idle window comfortably.
 *
 * `next start` takes --keepAliveTimeout for this. `next dev` has no such flag,
 * so it is preloaded through NODE_OPTIONS instead — see tools/with-keep-alive.mjs.
 */

const http = require('node:http')

const KEEP_ALIVE_MS = Number(process.env.KEEP_ALIVE_TIMEOUT_MS) || 75_000

// headersTimeout must stay above keepAliveTimeout, or Node kills the very
// connections we are trying to hold open.
const HEADERS_MS = KEEP_ALIVE_MS + 10_000

const createServer = http.createServer
http.createServer = function patchedCreateServer(...args) {
  const server = createServer.apply(this, args)
  server.keepAliveTimeout = KEEP_ALIVE_MS
  server.headersTimeout = HEADERS_MS
  return server
}
