import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { playRadio, playSfx, stopRadio } from '../../audio/sound'
import { clayAsset } from '../../components/clayAsset'
import { FeedbackLine } from '../../components/PuzzleContainer'
import { celebrate, fumble } from '../../state/celebrate'
import { useProgress } from '../../state/progress'
import byUrl from '../../assets/audio/radio-by.mp3'
import lakeUrl from '../../assets/audio/radio-lake.mp3'
import meetUrl from '../../assets/audio/radio-meet.mp3'

// Alternate Level 3: the lab radio picks up Santa's voice in three crackly fragments.
// Put them in the right order and play the message: MEET BY LAKE.
const FRAGMENTS = [
  { id: 'lake', url: lakeUrl, color: '#5BB6E8' },
  { id: 'meet', url: meetUrl, color: '#F2B630' },
  { id: 'by', url: byUrl, color: '#7FD08A' },
]
const ANSWER = ['meet', 'by', 'lake']

export function RadioPuzzle({ onSolved }: { onSolved: () => void }) {
  const [slots, setSlots] = useState<string[]>([])
  const [playing, setPlaying] = useState<string | null>(null) // fragment id, or 'message'
  const [state, setState] = useState<'idle' | 'error' | 'success'>('idle')
  const { progress } = useProgress()

  useEffect(() => stopRadio, [])

  const play = async (key: string, urls: string[], clean = false) => {
    setPlaying(key)
    const secs = await playRadio(urls, { clean }).catch(() => 0)
    setTimeout(() => setPlaying((p) => (p === key ? null : p)), secs * 1000)
    return secs
  }

  const add = (id: string) => {
    if (slots.includes(id) || slots.length >= 3 || state === 'success') return
    playSfx('key')
    setSlots([...slots, id])
    setState('idle')
  }
  const remove = (i: number) => {
    if (state === 'success') return
    playSfx('key')
    setSlots(slots.filter((_, j) => j !== i))
    setState('idle')
  }

  const playMessage = async () => {
    const urls = slots.map((id) => FRAGMENTS.find((f) => f.id === id)!.url)
    const right = slots.join() === ANSWER.join()
    const secs = await play('message', urls, right)
    setTimeout(() => {
      if (right) {
        setState('success')
        celebrate()
        setTimeout(onSolved, 2600)
      } else {
        setState('error')
        playSfx('error')
        fumble()
      }
    }, secs * 1000)
  }

  const number = (id: string) => FRAGMENTS.findIndex((f) => f.id === id) + 1

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-4 text-white">
      <div className="relative">
        <motion.img
          src={clayAsset('l3-radio')}
          alt="The lab radio"
          className="w-44 drop-shadow-[0_14px_24px_rgba(0,0,0,0.5)] sm:w-52"
          animate={playing ? { rotate: [0, -1.5, 1.5, -1, 0] } : { rotate: 0 }}
          transition={playing ? { duration: 0.35, repeat: Infinity } : {}}
        />
        {playing && <span className="pointer-events-none absolute top-[36%] right-[14%] h-6 w-16 rounded-full bg-[#FFC75A]/50 blur-md" />}
      </div>

      {progress.muted && (
        <p className="rounded-full bg-xred/90 px-4 py-1.5 text-center text-sm font-semibold">Your sound is off. Turn it on (top right) to hear the radio.</p>
      )}
      <div className="w-full">
        <p className="mb-2 text-center font-display text-sm font-semibold tracking-wide text-winter uppercase">Signal fragments · tap ▶ to listen</p>
        <div className="grid grid-cols-3 gap-2">
          {FRAGMENTS.map((f, i) => {
            const used = slots.includes(f.id)
            return (
              <div key={f.id} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white/[0.07] p-2.5 ring-1 ring-white/10">
                <button
                  type="button"
                  aria-label={`Listen to fragment ${i + 1}`}
                  onClick={() => play(f.id, [f.url])}
                  className="grid h-12 w-12 place-items-center rounded-full text-lg text-[#1b2238] shadow-[inset_0_-3px_0_rgba(0,0,0,0.2)] transition hover:scale-105"
                  style={{ background: f.color }}
                >
                  {playing === f.id ? '◼' : '▶'}
                </button>
                <span className="font-display text-sm font-semibold">Fragment {i + 1}</span>
                <button type="button" className="btn btn-sm !px-3 !py-1 !text-xs" disabled={used || slots.length >= 3 || state === 'success'} onClick={() => add(f.id)}>
                  {used ? 'Added' : 'Add ↓'}
                </button>
              </div>
            )
          })}
        </div>
      </div>

      <div className="w-full">
        <p className="mb-2 text-center font-display text-sm font-semibold tracking-wide text-winter uppercase">Message order · tap a piece to remove it</p>
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((i) => {
            const id = slots[i]
            const f = id ? FRAGMENTS.find((x) => x.id === id) : null
            return (
              <button
                key={i}
                type="button"
                onClick={() => id && remove(i)}
                className={`grid h-14 place-items-center rounded-2xl border-2 border-dashed font-display text-base font-semibold transition ${f ? 'border-transparent text-[#1b2238]' : 'border-white/20 text-white/35'}`}
                style={f ? { background: f.color } : undefined}
                aria-label={f ? `Slot ${i + 1}: fragment ${number(f.id)}. Tap to remove.` : `Slot ${i + 1}: empty`}
              >
                <AnimatePresence mode="wait">
                  <motion.span key={id ?? 'empty'} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                    {f ? `Fragment ${number(f.id)}` : `${i + 1}`}
                  </motion.span>
                </AnimatePresence>
              </button>
            )
          })}
        </div>
      </div>

      {state === 'success' ? (
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full rounded-2xl bg-evergreen p-4 text-center shadow-lg">
          <div className="text-xs font-bold tracking-[0.25em] text-white/80 uppercase">Signal clear</div>
          <div className="font-display text-3xl font-bold tracking-[0.12em]">MEET BY LAKE</div>
        </motion.div>
      ) : (
        <button type="button" className="btn btn-red px-8" disabled={slots.length < 3 || playing !== null} onClick={playMessage}>
          {playing === 'message' ? 'Playing…' : '▶ Play message'}
        </button>
      )}
      <FeedbackLine kind={state === 'error' ? 'error' : null}>That doesn't make sense yet. Try another order.</FeedbackLine>
    </div>
  )
}
