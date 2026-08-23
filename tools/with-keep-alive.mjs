/**
 * Run the Next.js CLI with tools/keep-alive.cjs preloaded.
 *
 * `next dev` starts the actual HTTP server in a child process, so the preload
 * goes through NODE_OPTIONS — that is inherited — rather than a --require flag
 * on this process, which would not be.
 *
 * Usage: node tools/with-keep-alive.mjs dev
 */

import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const nextBin = require.resolve('next/dist/bin/next')

// A relative path avoids quoting trouble: the project lives under directories
// with spaces in their names, and NODE_OPTIONS is re-parsed as a command line.
const preload = '--require ./tools/keep-alive.cjs'

const child = spawn(process.execPath, [nextBin, ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_OPTIONS: [process.env.NODE_OPTIONS, preload].filter(Boolean).join(' '),
  },
})

child.on('exit', (code, signal) => process.exit(signal ? 1 : (code ?? 0)))
