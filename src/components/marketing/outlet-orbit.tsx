/* eslint-disable @next/next/no-img-element -- outlet logos come from
   admin-supplied URLs across arbitrary hosts, which next/image can't
   allowlist ahead of time. */
import Image from 'next/image'
import { getMediaPlatforms } from '@/lib/dal/packages'

const FEATURED_NAMES = ['Forbes', 'Reuters', 'Bloomberg', 'Vanguard', 'Punch', 'TechCabal', 'CNBC', 'BusinessDay']

/** Eight points on a circle of radius 40% (matching the dashed ring below),
 *  starting at 12 o'clock and moving clockwise. */
const ORBIT_POSITIONS = [
  { left: '50%', top: '10%' },
  { left: '78.28%', top: '21.72%' },
  { left: '90%', top: '50%' },
  { left: '78.28%', top: '78.28%' },
  { left: '50%', top: '90%' },
  { left: '21.72%', top: '78.28%' },
  { left: '10%', top: '50%' },
  { left: '21.72%', top: '21.72%' },
]

/**
 * The hero uses a rectangular "live report" card to preview the product;
 * this uses the same coded-mockup approach — real data, no stock photo —
 * but as a circular composition: your story at the centre, radiating out
 * to the real outlets it publishes to.
 */
export async function OutletOrbit() {
  const all = await getMediaPlatforms()
  const outlets = FEATURED_NAMES
    .map((name) => all.find((p) => p.isActive && p.name === name && p.logoUrl))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))

  if (outlets.length === 0) return null

  return (
    <div className="relative mx-auto w-full max-w-[380px] aspect-square">
      <div className="absolute inset-[10%] rounded-full bg-green/10 blur-2xl" aria-hidden="true" />
      <div className="absolute inset-[10%] rounded-full border-2 border-dashed border-border" aria-hidden="true" />

      {/* Centre — your story */}
      <div className="absolute inset-[26%] rounded-full bg-surface-raised border border-border shadow-xl flex flex-col items-center justify-center gap-2.5 p-4">
        <Image
          src="/brand/icon-192.png"
          alt=""
          width={40}
          height={40}
          className="w-10 h-10 rounded-xl shrink-0"
        />
        <div className="w-full space-y-1.5 px-2">
          <div className="h-1.5 rounded-full bg-surface-muted w-full" />
          <div className="h-1.5 rounded-full bg-surface-muted w-4/5 mx-auto" />
        </div>
        <span className="text-[11px] font-medium text-foreground-muted">Your story</span>
      </div>

      {/* Orbiting outlets */}
      {outlets.slice(0, 8).map((outlet, i) => (
        <div
          key={outlet.id}
          className="absolute w-14 h-14 -translate-x-1/2 -translate-y-1/2 rounded-full bg-surface-raised border border-border shadow-md flex items-center justify-center p-2.5"
          style={ORBIT_POSITIONS[i]}
          title={outlet.name}
        >
          <img src={outlet.logoUrl!} alt={outlet.name} className="w-full h-full object-contain" />
        </div>
      ))}

      {/* Decorative accent dots, matching the reference's small orbit markers */}
      <span className="absolute left-[6%] top-[36%] w-2 h-2 rounded-full bg-green" aria-hidden="true" />
      <span className="absolute right-[4%] top-[62%] w-2 h-2 rounded-full bg-accent" aria-hidden="true" />
    </div>
  )
}
