import { motion } from 'framer-motion'
import { SoundButtons } from '../components/AudioManager'
import { ClayFigure, ClayRoom } from '../components/ClayScene'
import { BellCounter, HiddenBell } from '../components/HiddenBell'
import { levelMeta } from '../data/levels'
import { ROOMS } from '../data/rooms'
import { useProgress } from '../state/progress'

/**
 * Revisiting a solved level: the empty room only, with no dialogue, puzzle or hint, so the player
 * can look around for its hidden golden bell. Reached from the progress lights.
 */
export default function RevisitRoom({ level, onBack }: { level: number; onBack: () => void }) {
  const { progress } = useProgress()
  const cfg = ROOMS[level]
  const meta = levelMeta(level)
  const bellFound = cfg.bell ? (progress.eggs ?? []).includes(cfg.bell.id) : false
  const note = !cfg.bell
    ? 'This room has no hidden bell. Try another one!'
    : bellFound
      ? 'You found this room’s golden bell already.'
      : 'Free roam: the puzzle here is solved. Can you spot the hidden golden bell?'
  return (
    <div className="relative h-full bg-navy-deep">
      <header className="game-header pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-2 px-3 pt-[max(0.6rem,env(safe-area-inset-top))] text-white sm:px-5">
        <div className="frost-pill pointer-events-auto flex min-w-0 items-center gap-3 rounded-full py-1 pr-4 pl-1">
          <button type="button" className="icon-btn icon-btn-glass" aria-label="Back" onClick={onBack}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
              <path d="M12.5 4 L6.5 10 L12.5 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div className="min-w-0 truncate font-display text-base font-semibold tracking-wide text-white [text-shadow:0_1px_6px_rgba(10,16,30,0.45)] sm:text-lg">
            <span className="font-normal text-white/70">Revisiting · </span>
            {meta.title}
          </div>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <BellCounter />
          <SoundButtons dark />
        </div>
      </header>
      <main className="relative h-full">
        <ClayRoom room={cfg.room} label={cfg.label} bg={cfg.bg}>
          {cfg.bell && <HiddenBell {...cfg.bell} />}
          {cfg.decor?.map((d) => (
            <ClayFigure key={d.name} name={d.name} x={d.x} y={d.y} h={d.h} aspect={d.aspect} />
          ))}
        </ClayRoom>
        <motion.p
          key={note}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="frost-pill pointer-events-none absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-20 -translate-x-1/2 rounded-full px-5 py-2 text-center font-display text-sm font-semibold whitespace-nowrap text-white"
        >
          {note}
        </motion.p>
      </main>
    </div>
  )
}
