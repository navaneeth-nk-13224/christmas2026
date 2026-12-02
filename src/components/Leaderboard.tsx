import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { playSfx } from '../audio/sound'
import { fetchBoard, formatTime, type Board } from '../data/leaderboard'
import { getPlayer } from '../state/player'
import { useProgress } from '../state/progress'
import { InspectionModal } from './InspectionModal'

export function TrophyIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path
        d="M7 4h10v4.5a5 5 0 0 1-10 0V4Z M7 6H4.5v1.2A3.3 3.3 0 0 0 7.6 10.5 M17 6h2.5v1.2a3.3 3.3 0 0 1-3.1 3.3 M12 13.5V17 M8.5 20h7 M9.5 17h5v3h-5z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

const MEDALS = ['#F2B630', '#B9C2CF', '#D08A4E']

function Row({ rank, name, timeMs, you }: { rank: number; name: string; timeMs: number; you?: boolean }) {
  const medal = MEDALS[rank - 1]
  return (
    <li
      className={`flex items-center gap-3 rounded-2xl px-3 py-2 font-display ${you ? 'bg-gold/25 ring-2 ring-gold/70' : rank % 2 ? 'bg-navy/[0.04]' : ''}`}
    >
      <span
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold"
        style={medal ? { background: medal, color: '#3a2a10' } : { background: 'rgb(30 42 70 / 0.08)', color: 'rgb(30 42 70 / 0.7)' }}
      >
        {rank}
      </span>
      <span className="min-w-0 flex-1 truncate text-left text-lg font-semibold">
        {name}
        {you && <span className="ml-2 text-sm font-medium text-navy/60">(you)</span>}
      </span>
      <span className="text-lg font-semibold tabular-nums">{formatTime(timeMs)}</span>
    </li>
  )
}

/** The fastest times to save Christmas, from Catalyst Data Store. */
export function LeaderboardModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { progress } = useProgress()
  const [board, setBoard] = useState<Board | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!open) return
    let live = true
    setFailed(false)
    fetchBoard(getPlayer().id)
      .then((b) => live && setBoard(b))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [open, progress.submitted])

  const you = board?.you
  const youInTop = !!you && you.rank <= (board?.top.length ?? 0)
  const playing = progress.timed && progress.finalMs == null && progress.started

  return (
    <InspectionModal open={open} onClose={onClose} title="Leaderboard" size="md">
      <p className="-mt-1 mb-3 text-center text-sm text-navy/65">The fastest times to find Santa and save Christmas</p>
      {!board && !failed && (
        <div className="grid h-40 place-items-center">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-navy/15 border-t-xred" />
        </div>
      )}
      {failed && !board && (
        <p className="grid h-40 place-items-center text-center font-display text-lg text-navy/70">
          Couldn’t reach the leaderboard. Please try again in a moment.
        </p>
      )}
      {board && board.top.length === 0 && (
        <p className="grid h-40 place-items-center text-center font-display text-lg text-navy/70">
          No one has saved Christmas yet. Be the first!
        </p>
      )}
      {board && board.top.length > 0 && (
        <ol className="flex flex-col gap-1">
          {board.top.map((e, i) => (
            <Row key={i} rank={i + 1} name={e.name} timeMs={e.timeMs} you={youInTop && you!.rank === i + 1 && you!.timeMs === e.timeMs} />
          ))}
          {you && !youInTop && (
            <>
              <li aria-hidden className="py-0.5 text-center text-navy/40">
                ⋯
              </li>
              <Row rank={you.rank} name={you.name} timeMs={you.timeMs} you />
            </>
          )}
        </ol>
      )}
      <p className="mt-4 text-center text-xs text-navy/55">
        {playing
          ? `Your clock: ${formatTime(progress.playMs)}. It runs from Start Investigation until Santa is safe, and pauses on the main menu.`
          : 'The clock runs from Start Investigation until Santa is safe, and pauses on the main menu.'}
      </p>
    </InspectionModal>
  )
}

/** Opens the leaderboard: icon and word on the title screen, icon only during the game. */
export function LeaderboardButton({ labelled = false }: { labelled?: boolean }) {
  const [open, setOpen] = useState(false)
  const show = () => {
    playSfx('click')
    setOpen(true)
  }
  return (
    <>
      {labelled ? (
        <button
          type="button"
          onClick={show}
          className="frost-pill pointer-events-auto flex h-[2.6rem] items-center gap-2 rounded-full pr-4 pl-3 font-display text-sm font-semibold tracking-wide text-white transition hover:bg-white/15"
        >
          <TrophyIcon />
          Leaderboard
        </button>
      ) : (
        <button type="button" onClick={show} className="icon-btn icon-btn-glass pointer-events-auto" aria-label="Leaderboard" title="Leaderboard">
          <TrophyIcon />
        </button>
      )}
      {/* Portalled: a frosted (backdrop-filter) parent would otherwise trap the fixed overlay. */}
      {createPortal(<LeaderboardModal open={open} onClose={() => setOpen(false)} />, document.body)}
    </>
  )
}
