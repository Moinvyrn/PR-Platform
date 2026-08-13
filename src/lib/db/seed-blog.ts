/**
 * Blog seed — real published posts so /admin/blog and /blog have actual
 * content to look at, instead of an empty state.
 *
 * Idempotent: upserts on the unique slug, safe to re-run.
 * Featured images are hotlinked from Unsplash (free license, verified to
 * resolve before being written here) rather than re-hosted in Blob storage —
 * simplest thing that works for seed content; swap for uploads later if
 * the client wants full control over image hosting.
 *
 * Run with:  npx tsx --env-file=.env.local src/lib/db/seed-blog.ts
 */
import { eq } from 'drizzle-orm'
import { db } from './index'
import { blogPosts, users } from './schema'

const IMG = (id: string) => `https://images.unsplash.com/${id}?q=80&w=1600&auto=format&fit=crop`

type PostSeed = {
  title: string
  slug: string
  excerpt: string
  content: string
  featuredImageUrl: string
  category: string
  tags: string[]
  seoTitle?: string
  seoDescription?: string
  daysAgo: number
}

const POSTS: PostSeed[] = [
  {
    title: 'How to Write a Press Release That Gets Published',
    slug: 'how-to-write-press-release',
    excerpt:
      'A step-by-step guide to writing press releases that media outlets actually want to publish — the structure, tone, and formatting editors look for.',
    category: 'Guides',
    tags: ['press release', 'writing', 'media relations'],
    featuredImageUrl: IMG('photo-1504711434969-e33886168f5c'),
    daysAgo: 2,
    content: `
<p>Most press releases get ignored before an editor finishes the first paragraph. Not because the news isn't worth covering, but because the release itself doesn't do the one job it exists to do: make a journalist's decision easy.</p>

<p>Here's the structure that actually works, and the habits that quietly kill a release's chances before it's even read properly.</p>

<h2>Start with the headline, not the announcement</h2>
<p>Your headline has to work as a standalone sentence a busy editor can scan in two seconds. "Company Announces New Product" tells them nothing. "Lagos Fintech Startup Cuts Cross-Border Transfer Time From 3 Days to 4 Hours" tells them exactly why it matters and to whom.</p>
<p>Write the headline last, after you know what the actual story is — not what you wish the story was.</p>

<h2>The lead paragraph carries the whole release</h2>
<p>Editors decide whether to keep reading within the first two sentences. Front-load the who, what, when, where, and why. Everything after the lead is supporting detail, not new information.</p>
<blockquote>If someone only read your first paragraph, would they understand — and care about — the whole story? If not, rewrite it before you touch anything else.</blockquote>

<h2>Structure that respects an editor's time</h2>
<ul>
<li><strong>Headline:</strong> clear, specific, under 80 characters.</li>
<li><strong>Lead paragraph:</strong> the full story in miniature.</li>
<li><strong>Body (400–800 words):</strong> supporting details, one strong direct quote, context on why it's newsworthy now.</li>
<li><strong>Boilerplate:</strong> a short, consistent "About [Company]" paragraph — the same one every time, so outlets can reuse it.</li>
<li><strong>Contact details:</strong> a real name and a real inbox someone actually checks.</li>
</ul>

<h2>The quote test</h2>
<p>A quote should say something a press release can't say in its own voice — an opinion, a prediction, a reaction. If you could delete the quotation marks and the sentence would read the same, rewrite the quote or cut it.</p>

<h2>What gets a release rejected on sight</h2>
<ul>
<li>Marketing language standing in for facts — "revolutionary," "game-changing," "world-class" without evidence to back it up.</li>
<li>Burying the actual news in the third paragraph.</li>
<li>No high-resolution images, or images with no captions or credits.</li>
<li>A release that reads like an internal memo instead of a story written for someone outside the company.</li>
</ul>

<h2>Before you submit</h2>
<p>Read it once as if you were the editor deciding whether to run it, not the founder who wrote it. If it still holds up, it's ready.</p>
`,
  },
  {
    title: 'The Nigerian Media Landscape in 2026: What Brands Need to Know',
    slug: 'nigerian-media-landscape-2026',
    excerpt:
      "An overview of Nigeria's evolving media ecosystem — from traditional outlets to digital-first publications — and how to reach your target audience effectively.",
    category: 'Industry',
    tags: ['Nigeria', 'media', 'Africa'],
    featuredImageUrl: IMG('photo-1618828665347-d870c38c95c7'),
    daysAgo: 9,
    content: `
<p>Nigeria's media environment doesn't look like it did five years ago, and brands still planning distribution around a short list of legacy dailies are leaving reach on the table.</p>

<h2>Three audiences, three different media diets</h2>
<p>Broadly, coverage today needs to account for three overlapping but distinct readerships:</p>
<ul>
<li><strong>Legacy print and their digital arms</strong> — Punch, Vanguard, Guardian Nigeria, ThisDay. Still the default for institutional credibility, government-adjacent stories, and older, higher-income readers.</li>
<li><strong>Business and finance press</strong> — BusinessDay, Nairametrics. This is where investors, founders, and finance professionals actually look first, and coverage here carries disproportionate weight for fundraising and B2B credibility.</li>
<li><strong>Digital-native and tech press</strong> — TechCabal, Techpoint, Techeconomy. Faster-moving, younger audience, and increasingly the first stop for anything startup- or product-related, often breaking stories before legacy outlets pick them up.</li>
</ul>

<h2>Regional coverage still matters</h2>
<p>A Lagos-only distribution strategy misses a meaningful share of the country. Outlets with strong readership outside Lagos — and pan-African publications covering Nigeria alongside Kenya, Ghana, and South Africa — matter more the more your business depends on customers or partners outside the commercial capital.</p>

<h2>What's changed most</h2>
<p>The biggest shift isn't which outlets exist — it's how fast the digital-native ones move, and how much of a story's actual reach now happens after publication, via social sharing and aggregation, rather than on the outlet's own site. A release that lands well on TechCabal on a Tuesday morning can be circulating well beyond its original readership by Tuesday afternoon.</p>

<blockquote>The question isn't "which outlets are biggest," it's "which outlets does the specific person I'm trying to reach actually read."</blockquote>

<h2>Practical takeaway</h2>
<p>Match the outlet mix to the audience, not the other way around. A consumer product launch and a Series A funding announcement should not be going to the same six publications. Build the distribution list around who needs to see the news, then work backward to which outlets reach them.</p>
`,
  },
  {
    title: 'PR vs. Advertising: When to Use Each (and Why PR Often Wins)',
    slug: 'pr-vs-advertising',
    excerpt:
      'Understanding the difference between earned media and paid placements, and why a strong PR strategy can deliver better ROI for growing businesses.',
    category: 'Strategy',
    tags: ['PR strategy', 'advertising', 'earned media'],
    featuredImageUrl: IMG('photo-1758873268745-dd2cf0d677b5'),
    daysAgo: 15,
    content: `
<p>Advertising and PR solve different problems, and the businesses that get the most out of either one understand which problem they actually have.</p>

<h2>The core difference</h2>
<p>Advertising is a transaction: you pay, you control the message, it runs. PR is earned: a journalist or editor decides your story is worth covering, and that third-party endorsement is exactly what makes it valuable — and exactly why you can't fully control it.</p>

<h2>Why earned coverage carries more weight</h2>
<p>Readers know an ad is paid for. They apply a discount to it automatically. A news article carries the outlet's credibility along with it — which is precisely why it's harder to get, and worth more when you do.</p>
<ul>
<li><strong>Trust transfer:</strong> the outlet's reputation lends credibility to your story in a way no ad placement can.</li>
<li><strong>Longevity:</strong> a published article stays indexed, gets cited, and keeps showing up in search long after an ad campaign ends.</li>
<li><strong>Compounding effect:</strong> one piece of coverage often gets picked up, referenced, or linked by others — advertising doesn't spread the same way.</li>
</ul>

<h2>Where advertising still wins</h2>
<p>PR can't guarantee timing, exact placement, or message control — a journalist may take your story in a direction you didn't expect, or not run it at all. If you need a message to run on a specific date, to a specific audience, worded exactly your way, that's what advertising is for. The two aren't competitors; they're built for different jobs.</p>

<blockquote>Advertising buys attention. PR earns credibility. Most growing businesses need both, just not in equal measure at every stage.</blockquote>

<h2>A practical way to decide</h2>
<p>Ask what you're actually trying to do. Launching a product and need guaranteed reach on a specific date? Lean on paid. Trying to build long-term credibility, attract investors, or establish authority in your space? That's earned media's job — and it's typically far cheaper per unit of trust generated than an equivalent ad spend.</p>
`,
  },
  {
    title: 'The Startup PR Playbook: Getting Media Coverage on a Budget',
    slug: 'startup-pr-guide',
    excerpt:
      "Practical PR strategies for startups that don't have a six-figure marketing budget. Learn how to craft your story and reach the right outlets.",
    category: 'Guides',
    tags: ['startups', 'budget PR', 'media coverage'],
    featuredImageUrl: IMG('photo-1522071820081-009f0129c71c'),
    daysAgo: 22,
    content: `
<p>A press release doesn't need a big budget behind it to land coverage. It needs an actual story, sent to the outlets and journalists who'd genuinely want it, without wasting anyone's time — including yours.</p>

<h2>Find the story inside the announcement</h2>
<p>"We launched" is not a story on its own. "We launched because we noticed X problem that no one else in the market was solving, and here's what changed as a result" is. Every founder thinks their launch is the news. Editors think the reason behind the launch is the news. Lead with that.</p>

<h2>Timing beats budget</h2>
<p>A well-timed release tied to a funding round, a relevant news cycle, or a seasonal moment will consistently outperform an expensive release sent at a random moment. Look for a genuine reason "now" matters before you send anything.</p>

<h2>Build a short list, not a long one</h2>
<p>Ten outlets that actually cover your industry beat two hundred that don't. A journalist who's covered similar startups before is far more likely to open an email from a name they don't recognize than one who's never touched the beat.</p>
<ul>
<li>Read three recent articles from a publication before pitching it — know what they actually cover, not what you assume they cover.</li>
<li>Address a specific reporter by name whenever possible, not a generic "editor@" inbox.</li>
<li>One clear ask per email. Don't bury the actual news under three paragraphs of company background.</li>
</ul>

<h2>What replaces a big budget</h2>
<p>Distribution platforms and a well-written release replace most of what a large retainer buys you: reach, formatting, and a direct line into outlets' inboxes. What they can't replace is a story worth telling — that part is still on you.</p>

<blockquote>The startups that get consistent coverage aren't the ones with the biggest budgets. They're the ones who send fewer, better-targeted releases, more often.</blockquote>

<h2>Keep going after the first placement</h2>
<p>One piece of coverage rarely changes a business on its own. Consistency does — showing up in your industry's press regularly, even in smaller outlets, builds the kind of recognition that eventually gets you into the bigger ones.</p>
`,
  },
  {
    title: 'Beyond Impressions: The PR Metrics That Actually Matter',
    slug: 'press-release-distribution-metrics',
    excerpt:
      "Stop measuring vanity metrics. Here are the KPIs that reveal whether your press release distribution is actually driving business results.",
    category: 'Strategy',
    tags: ['metrics', 'ROI', 'analytics'],
    featuredImageUrl: IMG('photo-1767424412548-1a1ac7f4b9bc'),
    daysAgo: 30,
    content: `
<p>"Potential reach of 40 million readers" is the PR industry's favorite number, and it's almost meaningless. Nobody reaches 40 million people with a single press release, and even if they did, reach alone doesn't tell you whether it did anything for the business.</p>

<h2>What to stop reporting on</h2>
<ul>
<li><strong>Potential audience size</strong> — a publication's total readership, not the number of people who actually saw your story.</li>
<li><strong>Raw impressions</strong> — a view that lasted half a second and led nowhere counts the same as one that led to a signup.</li>
<li><strong>Number of outlets covered</strong> — twenty low-relevance placements are worth less than three that reach the right audience.</li>
</ul>

<h2>What to measure instead</h2>
<h3>Referral traffic</h3>
<p>How many people actually clicked through from a specific placement to your site? This is the first honest signal that coverage did something beyond exist.</p>

<h3>Coverage quality, not just quantity</h3>
<p>Did the outlet run your framing, or did they add unflattering context? Did they link to you? A single well-placed, favorably-framed article usually outperforms ten mediocre ones.</p>

<h3>Conversions tied to a campaign window</h3>
<p>Sign-ups, demo requests, or sales that spike in the days following a placement are the clearest evidence that coverage is doing real work — track it with UTM parameters or a dedicated landing page tied to each release.</p>

<h3>Search visibility over time</h3>
<p>Coverage that gets indexed and cited compounds. Track whether your brand's search presence — and the quality of what shows up — improves in the weeks and months after sustained coverage, not just the day of.</p>

<blockquote>If a metric can't answer "so what happened because of this," it's a vanity metric, no matter how big the number looks in a report.</blockquote>

<h2>Building a report that means something</h2>
<p>A short report tying specific placements to specific outcomes — traffic, signups, search movement — is worth more to a founder or investor than a long one filled with reach estimates nobody can verify.</p>
`,
  },
  {
    title: 'How AI Search Is Changing PR Distribution Strategy',
    slug: 'ai-search-visibility',
    excerpt:
      "With AI-powered search reshaping how people discover information, your PR strategy needs to evolve. Here's what to do about it.",
    category: 'Industry',
    tags: ['AI', 'search', 'PR strategy'],
    featuredImageUrl: IMG('photo-1750365919971-7dd273e7b317'),
    daysAgo: 37,
    content: `
<p>A growing share of people researching a company never click through to a website at all — an AI assistant summarizes what it can find and answers the question directly. That shift changes what "getting covered" needs to accomplish.</p>

<h2>What AI search actually reads</h2>
<p>AI-generated answers are built from what's already indexed and considered credible: news coverage, structured data, and pages that clearly and directly answer a question. A press release that only exists to announce something, without stating plain facts an AI system can extract and cite, is easy to skip over.</p>

<h2>What still matters — arguably more</h2>
<ul>
<li><strong>Being covered by outlets AI models trust.</strong> The publications large language models weight most heavily tend to be the same ones with long-standing editorial credibility — which is exactly the coverage real PR has always aimed for.</li>
<li><strong>Clear, factual, well-structured writing.</strong> Content that states things plainly — what happened, who was involved, what changed — is easier for an AI system to extract and summarize accurately than content wrapped in marketing language.</li>
<li><strong>Consistency across mentions.</strong> The same facts about your company, stated the same way across multiple credible sources, reinforce each other in a way a single flashy placement doesn't.</li>
</ul>

<h2>What to actually change</h2>
<p>Write releases as if a machine, not just a human editor, needs to understand the facts on a single read: who, what, when, where, verifiable numbers where you have them. Skip the adjectives that carry no factual content — "industry-leading," "innovative" — since they add nothing an AI system can extract or cite.</p>

<blockquote>The releases that read clearly to a rushed human editor are, unsurprisingly, the same ones that read clearly to an AI system summarizing the story later.</blockquote>

<h2>The takeaway</h2>
<p>This isn't a reason to abandon traditional distribution — it's a reason to take the fundamentals more seriously than ever. Clear writing and credible placements were always the goal. AI search just made the cost of skipping them more visible.</p>
`,
  },
]

async function main() {
  const [author] = await db
    .select({ id: users.id, fullName: users.fullName })
    .from(users)
    .where(eq(users.role, 'super_admin'))
    .limit(1)

  if (!author) {
    throw new Error('No super_admin user found — sign in as the admin at least once before seeding blog posts.')
  }

  console.log(`Seeding ${POSTS.length} posts as author "${author.fullName}"...`)

  for (const post of POSTS) {
    const publishedAt = new Date(Date.now() - post.daysAgo * 24 * 60 * 60 * 1000)

    await db
      .insert(blogPosts)
      .values({
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        content: post.content.trim(),
        featuredImageUrl: post.featuredImageUrl,
        category: post.category,
        tags: post.tags,
        seoTitle: post.seoTitle ?? null,
        seoDescription: post.seoDescription ?? post.excerpt,
        status: 'published',
        authorId: author.id,
        publishedAt,
        createdAt: publishedAt,
      })
      .onConflictDoUpdate({
        target: blogPosts.slug,
        set: {
          title: post.title,
          excerpt: post.excerpt,
          content: post.content.trim(),
          featuredImageUrl: post.featuredImageUrl,
          category: post.category,
          tags: post.tags,
          seoDescription: post.seoDescription ?? post.excerpt,
        },
      })

    console.log(`  ✓ ${post.title}`)
  }

  console.log('Done.')
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
