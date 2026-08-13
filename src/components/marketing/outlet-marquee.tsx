/* eslint-disable @next/next/no-img-element -- outlet logos come from
   admin-supplied URLs across arbitrary hosts, which next/image can't
   allowlist ahead of time. */
import { getMediaPlatforms } from '@/lib/dal/packages'

export async function OutletMarquee() {
  const all = await getMediaPlatforms()
  const outlets = all.filter((p) => p.isActive && p.logoUrl)

  if (outlets.length === 0) return null

  // Scroll duration scales with the logo count so the pace — pixels per
  // second — stays roughly constant however many outlets have logos today.
  const durationSeconds = Math.round(outlets.length * 2)

  return (
    <div className="border-y border-border bg-surface-raised py-12 overflow-hidden">
      <p className="text-center text-xs font-medium uppercase tracking-wide text-foreground-muted mb-8">
        As featured in
      </p>
      <div
        className="group relative"
        style={{
          maskImage: 'linear-gradient(to right, transparent, black 6%, black 94%, transparent)',
          WebkitMaskImage:
            'linear-gradient(to right, transparent, black 6%, black 94%, transparent)',
        }}
      >
        <div
          className="flex w-max gap-16 animate-marquee group-hover:[animation-play-state:paused]"
          style={{ animationDuration: `${durationSeconds}s` }}
        >
          {[outlets, outlets].map((track, trackIndex) => (
            <div key={trackIndex} className="flex shrink-0 items-center gap-16" aria-hidden={trackIndex === 1}>
              {track.map((outlet, i) => (
                <img
                  key={`${outlet.id}-${i}`}
                  src={outlet.logoUrl!}
                  alt={outlet.name}
                  title={outlet.name}
                  className="shrink-0 h-14 w-auto max-w-[180px] object-contain"
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
