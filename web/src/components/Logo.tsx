import { cn } from '../lib/cn'
import { Star } from './Icon'

const sizes = {
  // "BAR" 12px / 8px tracking over "NOVELA" 34px.
  sm: { bar: 12, tracking: 8, novela: 34 },
  // Sign in: ~22px over 88px.
  lg: { bar: 22, tracking: 14, novela: 88 },
}

/** "B A R" stacked over "NOVELA", with the 4-point star cut out of the O. */
export function Logo({ size = 'sm', className }: { size?: keyof typeof sizes; className?: string }) {
  const s = sizes[size]
  return (
    <span className={cn('type-display inline-flex flex-col items-center leading-none', className)} aria-label="Bar Novela" role="img">
      {/* Tracking adds space after the last letter; pad the left to keep it centered. */}
      <span aria-hidden="true" style={{ fontSize: s.bar, letterSpacing: s.tracking, paddingLeft: s.tracking }}>
        BAR
      </span>
      <span aria-hidden="true" style={{ fontSize: s.novela, marginTop: size === 'sm' ? 2 : 6 }}>
        N
        <span className="relative inline-block">
          O
          <Star
            size={Math.round(s.novela * 0.26)}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-bg"
          />
        </span>
        VELA
      </span>
    </span>
  )
}
