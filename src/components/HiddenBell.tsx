import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useId, useState, type MouseEvent } from 'react'
import { playSfx } from '../audio/sound'
import { useProgress } from '../state/progress'
import { SCENE_SCALE } from './ClayScene'

/** How many golden bells are hidden across the game. Finding them all unlocks Santa's postcard. */
export const BELL_TOTAL = 5

const FOUND = 'bell:found'

/** A small golden jingle bell with a red bow, drawn in a 100×100 box (bottom of the bell ≈ y 92). */
export function BellArt({ size }: { size?: number }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden overflow="visible">
      <defs>
        <radialGradient id={`gold-${id}`} cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#FFF1B0" />
          <stop offset="0.35" stopColor="#F5C443" />
          <stop offset="0.75" stopColor="#C98A1E" />
          <stop offset="1" stopColor="#8A5A0E" />
        </radialGradient>
        <linearGradient id={`bow-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#EF4B47" />
          <stop offset="1" stopColor="#B4231F" />
        </linearGradient>
      </defs>
      <ellipse cx="50" cy="93" rx="25" ry="5" fill="#1a1208" opacity="0.28" />
      <circle cx="50" cy="28" r="5.5" fill="none" stroke="#B57E1A" strokeWidth="3.5" />
      <circle cx="50" cy="61" r="30" fill={`url(#gold-${id})`} />
      <path d="M21.5 57 Q50 68 78.5 57" fill="none" stroke="#9A6512" strokeWidth="3" opacity="0.55" />
      <circle cx="50" cy="75" r="5.2" fill="#4A2E06" />
      <path d="M50 75 V88" stroke="#4A2E06" strokeWidth="4.2" strokeLinecap="round" />
      <ellipse cx="39" cy="47" rx="9" ry="5.5" fill="#fff" opacity="0.55" transform="rotate(-28 39 47)" />
      {/* red bow */}
      <path d="M50 30 C40 16 26 18 30 30 C33 38 44 34 50 30 Z" fill={`url(#bow-${id})`} />
      <path d="M50 30 C60 16 74 18 70 30 C67 38 56 34 50 30 Z" fill={`url(#bow-${id})`} />
      <path d="M47 32 L40 46 L45 44 L47 48 Z M53 32 L60 46 L55 44 L53 48 Z" fill="#B4231F" />
      <circle cx="50" cy="30.5" r="5" fill="#C42A26" />
    </svg>
  )
}

/**
 * A hidden golden bell placed in a room, at (x, y) = where its base touches the surface, in room-render
 * units (1536 wide, like the ClayLayer boxes). Drawn over the room picture; `dim` darkens it for night
 * scenes so it sits in the room's light. Clicking collects it; found bells stay gone for this playthrough.
 */
export function HiddenBell({ id, x, y, size = 38, dim = 1 }: { id: string; x: number; y: number; size?: number; dim?: number }) {
  const { progress, update } = useProgress()
  const [taking, setTaking] = useState(false)
  const found = (progress.eggs ?? []).includes(id)
  if (found && !taking) return null
  const k = SCENE_SCALE
  const s = size * k
  const collect = (e?: MouseEvent) => {
    e?.stopPropagation()
    if (taking || found) return
    setTaking(true)
    playSfx('pop')
    const count = new Set([...(progress.eggs ?? []), id]).size
    update((p) => ({ ...p, eggs: [...new Set([...(p.eggs ?? []), id])] }))
    window.dispatchEvent(new CustomEvent(FOUND, { detail: count }))
    window.setTimeout(() => setTaking(false), 520)
  }
  return (
    <svg
      x={x * k - s / 2}
      y={y * k - s * 0.93}
      width={s}
      height={s}
      viewBox="0 0 100 100"
      overflow="visible"
      role="button"
      tabIndex={0}
      aria-label="A hidden golden bell"
      onClick={collect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          collect()
        }
      }}
      style={{ filter: dim < 1 ? `brightness(${dim}) saturate(0.85)` : undefined }}
    >
      <g className={taking ? 'bell-taken' : 'bell-idle'}>
        {/* a slightly larger invisible circle, so a small bell is still easy to click once spotted */}
        <circle cx="50" cy="58" r="46" fill="transparent" />
        <BellArt />
        {!taking && <path className="bell-glint" d="M33 40 l3 -9 l3 9 l9 3 l-9 3 l-3 9 l-3 -9 l-9 -3 Z" fill="#fff" />}
      </g>
    </svg>
  )
}

/** The frosted "bells found" counter shown with the level controls. */
export function BellCounter() {
  const { progress } = useProgress()
  const n = (progress.eggs ?? []).length
  return (
    <div
      className="frost-pill pointer-events-auto flex items-center gap-1 rounded-full py-1.5 pr-3 pl-2 font-display text-sm font-semibold text-white"
      title="Hidden golden bells found"
      aria-label={`${n} of ${BELL_TOTAL} hidden golden bells found`}
    >
      <BellArt size={22} />
      {n}/{BELL_TOTAL}
    </div>
  )
}

/** A short message when a bell is found (and a bigger one for the last bell). */
export function BellToast() {
  const [msg, setMsg] = useState<{ n: number; id: number } | null>(null)
  useEffect(() => {
    const on = (e: Event) => setMsg({ n: (e as CustomEvent<number>).detail, id: Date.now() })
    window.addEventListener(FOUND, on)
    return () => window.removeEventListener(FOUND, on)
  }, [])
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(null), msg.n >= BELL_TOTAL ? 4200 : 2600)
    return () => clearTimeout(t)
  }, [msg])
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[4.75rem] z-[60] flex justify-center px-4" aria-live="polite">
      <AnimatePresence>
        {msg && (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: -12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            className="speech-panel flex items-center gap-3 rounded-full py-2 pr-5 pl-3"
          >
            <BellArt size={34} />
            <p className="font-display text-base font-semibold text-navy">
              {msg.n >= BELL_TOTAL
                ? 'All 5 golden bells found! A secret gift is waiting at the end.'
                : `Golden bell found! ${msg.n} of ${BELL_TOTAL}`}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
