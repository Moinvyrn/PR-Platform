/**
 * Outlet logo backfill — sets `logoUrl` for outlets whose real-world domain
 * I'm confident about, using Google's public favicon service (fetches each
 * outlet's own icon live from their actual site — no scraping, no third-party
 * logo mirror, and it's the standard no-auth-required replacement now that
 * Clearbit's free Logo API has been discontinued).
 *
 * Deliberately NOT exhaustive: outlets whose domain I wasn't confident about
 * are left untouched rather than guessed at — a wrong domain would silently
 * attach the wrong brand's icon, which is worse than no logo. Those are
 * printed at the end for manual entry via Admin → Media Platforms.
 *
 * Run with:  npx tsx --env-file=.env.local src/lib/db/seed-outlet-logos.ts
 */
import { eq, isNull } from 'drizzle-orm'
import { db } from './index'
import { mediaPlatforms } from './schema'

const favicon = (domain: string) => `https://www.google.com/s2/favicons?domain=${domain}&sz=128`

/** Outlet name → real domain, high-confidence entries only. */
const DOMAINS: Record<string, string> = {
  // Nigeria
  Punch: 'punchng.com',
  Vanguard: 'vanguardngr.com',
  'Guardian Nigeria': 'guardian.ng',
  'The Guardian Nigeria': 'guardian.ng',
  'The Nation': 'thenationonlineng.net',
  Leadership: 'leadership.ng',
  ThisDay: 'thisdaylive.com',
  BusinessDay: 'businessday.ng',
  Nairametrics: 'nairametrics.com',
  'Daily Trust': 'dailytrust.com',
  'Premium Times': 'premiumtimesng.com',
  'Legit.ng': 'legit.ng',
  'The Sun Nigeria': 'sunnewsonline.com',
  TechCabal: 'techcabal.com',
  'Techpoint Africa': 'techpoint.africa',
  Techpoint: 'techpoint.africa',
  'Linda Ikeji': 'lindaikejisblog.com',
  'Bella Naija': 'bellanaija.com',
  'Pulse Nigeria': 'pulse.ng',
  'Pulse.ng': 'pulse.ng',
  Naijaloaded: 'naijaloaded.com.ng',
  NotJustOk: 'notjustok.com',
  Tooxclusive: 'tooxclusive.com',

  // Africa
  'CNBC Africa': 'cnbcafrica.com',
  Techeconomy: 'techeconomy.ng',
  'Disrupt Africa': 'disrupt-africa.com',
  'She Leads Africa': 'sheleadsafrica.org',
  'Marie Claire': 'marieclaire.com',
  'Guardian Woman': 'guardian.ng',

  // Ghana
  GhanaWeb: 'ghanaweb.com',
  MyJoyOnline: 'myjoyonline.com',

  // Kenya
  'Nation Africa': 'nation.africa',
  'The Standard': 'standardmedia.co.ke',

  // South Africa
  IOL: 'iol.co.za',
  'Mail & Guardian': 'mg.co.za',

  // United Kingdom
  'The Independent': 'independent.co.uk',
  'City AM': 'cityam.com',

  // United States
  'USA Today': 'usatoday.com',
  'AP News': 'apnews.com',
  MarketWatch: 'marketwatch.com',
  'Market Watch': 'marketwatch.com',
  Benzinga: 'benzinga.com',
  VentureBeat: 'venturebeat.com',
  'Street Insider': 'streetinsider.com',

  // International
  Forbes: 'forbes.com',
  Reuters: 'reuters.com',
  Bloomberg: 'bloomberg.com',
  'Business Insider': 'businessinsider.com',
  CNBC: 'cnbc.com',
  CBS: 'cbsnews.com',
  NBC: 'nbcnews.com',
  'Fox News': 'foxnews.com',
  'Google News': 'news.google.com',
  'Yahoo Finance': 'finance.yahoo.com',
  Entrepreneur: 'entrepreneur.com',
  'Digital Journal': 'digitaljournal.com',
  'International Business Times': 'ibtimes.com',
  Hackernoon: 'hackernoon.com',
  TechBullion: 'techbullion.com',
  'Tech Times': 'techtimes.com',
  'The Next Web': 'thenextweb.com',
}

async function main() {
  const outlets = await db
    .select({ id: mediaPlatforms.id, name: mediaPlatforms.name })
    .from(mediaPlatforms)
    .where(isNull(mediaPlatforms.logoUrl))

  const skipped: string[] = []
  let updated = 0

  for (const outlet of outlets) {
    const domain = DOMAINS[outlet.name]
    if (!domain) {
      skipped.push(outlet.name)
      continue
    }

    await db.update(mediaPlatforms).set({ logoUrl: favicon(domain) }).where(eq(mediaPlatforms.id, outlet.id))
    updated++
    console.log(`  ✓ ${outlet.name} -> ${domain}`)
  }

  console.log(`\nUpdated ${updated} outlets.`)
  if (skipped.length > 0) {
    console.log(`\n${skipped.length} outlets skipped (domain not confidently known — add manually via Admin → Media Platforms):`)
    for (const name of skipped) console.log(`  - ${name}`)
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
