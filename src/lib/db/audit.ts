/**
 * Dev utility — print the audit trail.
 *
 * There is no admin UI for audit logs yet, so this is how you verify that
 * staff actions are being recorded.
 *
 *   npm run db:audit              # 20 most recent entries
 *   npm run db:audit -- --limit 50
 *   npm run db:audit -- --action package.archived
 */
import { desc, eq } from 'drizzle-orm'
import { db } from './index'
import { auditLogs, users } from './schema'

function arg(flag: string) {
  const i = process.argv.indexOf(flag)
  return i !== -1 ? process.argv[i + 1] : undefined
}

async function main() {
  const limit = Number(arg('--limit') ?? 20)
  const action = arg('--action')

  const rows = await db
    .select({
      action: auditLogs.action,
      targetType: auditLogs.targetType,
      targetId: auditLogs.targetId,
      metadata: auditLogs.metadata,
      createdAt: auditLogs.createdAt,
      actorEmail: users.email,
    })
    .from(auditLogs)
    .leftJoin(users, eq(auditLogs.actorId, users.id))
    .where(action ? eq(auditLogs.action, action) : undefined)
    .orderBy(desc(auditLogs.createdAt))
    .limit(Number.isFinite(limit) ? limit : 20)

  if (rows.length === 0) {
    console.log('\nNo audit entries yet.\n')
    return
  }

  console.log(`\nAudit trail — ${rows.length} most recent${action ? ` (action=${action})` : ''}:\n`)

  for (const r of rows) {
    const when = r.createdAt.toLocaleString('en-NG')
    const who = r.actorEmail ?? 'unknown actor'
    const name =
      r.metadata && typeof r.metadata === 'object' && 'name' in r.metadata
        ? ` "${(r.metadata as { name?: string }).name}"`
        : ''

    console.log(`  ${when}  ${r.action.padEnd(28)}${name}`)
    console.log(`  ${' '.repeat(when.length)}  by ${who}`)

    // Show the before/after diff recorded by package.updated.
    if (r.metadata && typeof r.metadata === 'object' && 'changes' in r.metadata) {
      const changes = (r.metadata as { changes?: Record<string, { from: unknown; to: unknown }> })
        .changes
      for (const [field, delta] of Object.entries(changes ?? {})) {
        console.log(
          `  ${' '.repeat(when.length)}    ${field}: ${JSON.stringify(delta.from)} → ${JSON.stringify(delta.to)}`
        )
      }
    }
    console.log()
  }
}

main()
  .catch((err) => {
    console.error('\nFailed to read audit log:', err.message ?? err)
    process.exit(1)
  })
  .then(() => process.exit(0))
