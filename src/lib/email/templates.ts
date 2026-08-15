import 'server-only'

/**
 * Transactional email templates.
 *
 * Written as plain strings rather than React Email so they carry no runtime
 * dependency and can be rendered from anywhere on the server, including inside
 * a `db.batch` callback.
 *
 * Every template returns HTML *and* a plain-text alternative. Text matters:
 * some clients block HTML, and a text part materially improves deliverability.
 */

/**
 * Mirrors the PressCoPR tokens in `globals.css`. Duplicated as literals
 * because email clients strip CSS custom properties — every colour has to be
 * inlined. Keep in sync with the `@theme` block if the brand changes.
 */
const PALETTE = {
  ink: '#111111',
  paper: '#F7F7F5',
  accent: '#8DDB55',
  green: '#2F7D28',
  greenLight: '#E7F6DB',
  slate: '#5B6472',
  border: '#E5E5E1',
  surface: '#FFFFFF',
}

function appName(): string {
  return process.env.NEXT_PUBLIC_APP_NAME ?? 'PressCoPR'
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export type EmailBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'facts'; rows: { label: string; value: string }[] }
  | { kind: 'quote'; text: string }
  | { kind: 'steps'; items: string[] }
  | { kind: 'links'; items: { label: string; url: string }[] }

export type TemplateInput = {
  preheader: string
  heading: string
  blocks: EmailBlock[]
  cta?: { label: string; url: string }
  footerNote?: string
}

/** Wrap content in the shared branded shell. Table-based for email clients. */
export function renderEmail(input: TemplateInput): { html: string; text: string } {
  const body = input.blocks.map(renderBlockHtml).join('\n')

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(input.heading)}</title>
</head>
<body style="margin:0;padding:0;background:${PALETTE.paper};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:${PALETTE.ink};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(input.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PALETTE.paper};padding:32px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${PALETTE.surface};border:1px solid ${PALETTE.border};border-radius:12px;overflow:hidden;">

<tr><td style="padding:28px 32px 0;">
<p style="margin:0;font-size:13px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:${PALETTE.green};">${escapeHtml(appName())}</p>
</td></tr>

<tr><td style="padding:16px 32px 0;">
<h1 style="margin:0;font-size:24px;line-height:1.3;font-weight:700;color:${PALETTE.ink};">${escapeHtml(input.heading)}</h1>
</td></tr>

<tr><td style="padding:20px 32px 8px;">
${body}
</td></tr>

${
  input.cta
    ? `<tr><td style="padding:12px 32px 8px;">
<a href="${input.cta.url}" style="display:inline-block;background:${PALETTE.accent};color:${PALETTE.ink};text-decoration:none;padding:12px 24px;border-radius:8px;font-size:14px;font-weight:600;">${escapeHtml(input.cta.label)}</a>
</td></tr>`
    : ''
}

<tr><td style="padding:24px 32px 28px;border-top:1px solid ${PALETTE.border};margin-top:16px;">
<p style="margin:0;font-size:13px;line-height:1.6;color:${PALETTE.slate};">
${input.footerNote ? escapeHtml(input.footerNote) + '<br><br>' : ''}
Questions? Just reply to this email — it reaches our team directly.
</p>
</td></tr>

</table>
<p style="margin:16px 0 0;font-size:12px;color:${PALETTE.slate};">${escapeHtml(appName())}</p>
</td></tr>
</table>
</body>
</html>`

  const text = [
    input.heading,
    '='.repeat(Math.min(input.heading.length, 60)),
    '',
    ...input.blocks.map(renderBlockText),
    input.cta ? `\n${input.cta.label}: ${input.cta.url}` : '',
    '',
    input.footerNote ?? '',
    '',
    'Questions? Just reply to this email — it reaches our team directly.',
    '',
    appName(),
  ]
    .filter((l) => l !== '')
    .join('\n')

  return { html, text }
}

function renderBlockHtml(block: EmailBlock): string {
  switch (block.kind) {
    case 'paragraph':
      return `<p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:${PALETTE.ink};">${escapeHtml(block.text)}</p>`

    case 'facts':
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;border:1px solid ${PALETTE.border};border-radius:8px;">
${block.rows
  .map(
    (r, i) =>
      `<tr><td style="padding:10px 14px;font-size:14px;color:${PALETTE.slate};${i > 0 ? `border-top:1px solid ${PALETTE.border};` : ''}">${escapeHtml(r.label)}</td>
<td style="padding:10px 14px;font-size:14px;font-weight:600;text-align:right;color:${PALETTE.ink};${i > 0 ? `border-top:1px solid ${PALETTE.border};` : ''}">${escapeHtml(r.value)}</td></tr>`
  )
  .join('\n')}
</table>`

    case 'quote':
      return `<div style="margin:0 0 16px;padding:14px 16px;background:${PALETTE.paper};border-left:3px solid ${PALETTE.accent};border-radius:4px;">
<p style="margin:0;font-size:14px;line-height:1.6;color:${PALETTE.ink};white-space:pre-wrap;">${escapeHtml(block.text)}</p>
</div>`

    case 'steps':
      return `<ol style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.7;color:${PALETTE.ink};">
${block.items.map((i) => `<li style="margin-bottom:6px;">${escapeHtml(i)}</li>`).join('\n')}
</ol>`

    case 'links':
      return `<ul style="margin:0 0 16px;padding-left:20px;font-size:14px;line-height:1.7;">
${block.items
  .map(
    (i) =>
      `<li style="margin-bottom:4px;"><a href="${i.url}" style="color:${PALETTE.green};">${escapeHtml(i.label)}</a></li>`
  )
  .join('\n')}
</ul>`
  }
}

function renderBlockText(block: EmailBlock): string {
  switch (block.kind) {
    case 'paragraph':
      return block.text + '\n'
    case 'facts':
      return block.rows.map((r) => `  ${r.label}: ${r.value}`).join('\n') + '\n'
    case 'quote':
      return block.text.split('\n').map((l) => `  > ${l}`).join('\n') + '\n'
    case 'steps':
      return block.items.map((s, i) => `  ${i + 1}. ${s}`).join('\n') + '\n'
    case 'links':
      return block.items.map((l) => `  - ${l.label}: ${l.url}`).join('\n') + '\n'
  }
}

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

export function orderUrl(baseUrl: string, orderId: string): string {
  return `${baseUrl}/dashboard/orders/${orderId}`
}

export function submitUrl(baseUrl: string, orderId: string): string {
  return `${baseUrl}/dashboard/orders/${orderId}/submit`
}

export function payUrl(
  baseUrl: string,
  slug: string,
  orderNumber: string
): string {
  return `${baseUrl}/checkout/${slug}/pay?order=${orderNumber}`
}

export function formatMoney(cents: number, currency = 'NGN'): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}
