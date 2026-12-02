import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { playSfx } from '../audio/sound'
import { useProgress } from '../state/progress'
import { CatalystMarkColor } from './Catalyst'
import { Hotspot } from './InteractiveScene'

// Three hidden Catalyst logos, found like the golden bells: on the lab mug (Level 3), on Elina's
// sweater (Level 5) and in the Catalyst Slate browser tab (Level 7). All three are in both flows
// and can still be found when revisiting a room.
export const LOGO_TOTAL = 3
export type LogoId = 'mug' | 'shirt' | 'slate'
const FOUND = 'logo:found'

export function useFindLogo() {
  const { progress, update } = useProgress()
  return (id: LogoId) => {
    if ((progress.logos ?? []).includes(id)) return
    playSfx('pop')
    const count = new Set([...(progress.logos ?? []), id]).size
    update((p) => ({ ...p, logos: [...new Set([...(p.logos ?? []), id])] }))
    window.dispatchEvent(new CustomEvent(FOUND, { detail: count }))
  }
}

/** The logo printed on the lab mug (Level 3). Multiply lets the mug's own clay shading show through. */
const MUG = { x: 1001.9, y: 440.6, w: 16.3, h: 19 }
export function MugLogo() {
  const find = useFindLogo()
  return (
    <Hotspot label="Logo on the mug" className="catalyst-egg" sound={false} hit={[MUG.x - 6, MUG.y - 4, MUG.w + 12, MUG.h + 14]} onClick={() => find('mug')}>
      <CatalystMarkColor x={MUG.x} y={MUG.y} width={MUG.w} height={MUG.h} opacity={0.9} style={{ mixBlendMode: 'multiply' }} />
      <text
        x={MUG.x + MUG.w / 2}
        y={MUG.y + MUG.h + 5.5}
        textAnchor="middle"
        fontFamily="Nunito, sans-serif"
        fontWeight={900}
        fontSize={4.9}
        letterSpacing={0.2}
        fill="#1F2533"
        opacity={0.9}
        style={{ mixBlendMode: 'multiply' }}
      >
        Catalyst
      </text>
    </Hotspot>
  )
}

/**
 * Elina's sweater (Level 5), recoloured plain white with small florals along the hem, as a layer
 * over the room picture, with a small Catalyst logo printed on her upper right as you look at her.
 */
const SWEATER = { x: 962.5, y: 306.8, w: 263, h: 250.5 }
const SHIRT_LOGO = { x: 1135, y: 363, w: 16, h: 18.7 }
export function ElinaSweater({ image }: { image: string }) {
  const find = useFindLogo()
  const L = SHIRT_LOGO
  return (
    <g>
      <image href={image} x={SWEATER.x} y={SWEATER.y} width={SWEATER.w} height={SWEATER.h} style={{ pointerEvents: 'none' }} />
      <Hotspot label="Logo on Elina's sweater" className="catalyst-egg" sound={false} hit={[L.x - 7, L.y - 6, L.w + 14, L.h + 12]} onClick={() => find('shirt')}>
        {/* multiply: printed into the white knit, so it takes the fabric's shading */}
        <CatalystMarkColor x={L.x} y={L.y} width={L.w} height={L.h} opacity={0.92} style={{ mixBlendMode: 'multiply' }} />
      </Hotspot>
    </g>
  )
}

/** Header pill: Catalyst logos found so far. */
export function LogoCounter() {
  const { progress } = useProgress()
  const n = (progress.logos ?? []).length
  return (
    <div
      className="frost-pill pointer-events-auto flex items-center gap-1.5 rounded-full py-1.5 pr-3 pl-2.5 font-display text-sm font-semibold text-white"
      title="Hidden Catalyst logos found"
      aria-label={`${n} of ${LOGO_TOTAL} hidden Catalyst logos found`}
    >
      <CatalystMarkColor width={15} height={17} className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]" />
      {n}/{LOGO_TOTAL}
    </div>
  )
}

/** A short message when a logo is found. */
export function LogoToast() {
  const [msg, setMsg] = useState<{ n: number; id: number } | null>(null)
  useEffect(() => {
    const on = (e: Event) => setMsg({ n: (e as CustomEvent<number>).detail, id: Date.now() })
    window.addEventListener(FOUND, on)
    return () => window.removeEventListener(FOUND, on)
  }, [])
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(null), msg.n >= LOGO_TOTAL ? 4200 : 2600)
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
            <CatalystMarkColor width={28} height={32} />
            <p className="font-display text-base font-semibold text-navy">
              {msg.n >= LOGO_TOTAL ? `All ${LOGO_TOTAL} Catalyst logos found! Nice eye.` : `Catalyst logo found! ${msg.n} of ${LOGO_TOTAL}`}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
