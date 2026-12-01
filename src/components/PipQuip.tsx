import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { Portrait } from '../art/characters'
import { usePuzzleEvent } from '../state/celebrate'

const LINES = [
  'Not quite! Even Rudolph takes a wrong turn sometimes.',
  'Close… ish. Let’s try that again!',
  'My elf ears say that’s not it.',
  'Nope! But I love the confidence.',
  'Brrr, that answer’s a bit frosty. One more go?',
  'The reindeer are shaking their heads at that one.',
  'Oops! Even Santa checks his list twice.',
  'Good try! Real detectives never give up.',
  'Hmm, that’s not on Santa’s list.',
  'Wrong chimney! Let’s look again.',
  'Almost! My hat says try once more.',
  'That one melted like a snowman in July!',
]

/** On a wrong answer Pip pops up with a light-hearted line, so mistakes feel playful. */
export function PipQuip() {
  const [quip, setQuip] = useState<{ text: string; id: number } | null>(null)
  const last = useRef(-1)
  usePuzzleEvent('wrong', () => {
    let i = Math.floor(Math.random() * LINES.length)
    if (i === last.current) i = (i + 1) % LINES.length
    last.current = i
    setQuip({ text: LINES[i], id: Date.now() })
  })
  useEffect(() => {
    if (!quip) return
    const t = setTimeout(() => setQuip(null), 2800)
    return () => clearTimeout(t)
  }, [quip])

  return (
    <div className="pointer-events-none fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-[60]" aria-live="polite">
      <AnimatePresence>
        {quip && (
          <motion.div
            key={quip.id}
            initial={{ opacity: 0, y: 24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ type: 'spring', stiffness: 380, damping: 24 }}
            className="speech-panel flex max-w-sm items-center gap-3 rounded-[1.4rem] p-2.5 pr-5"
          >
            <div className="shrink-0 rounded-full bg-gradient-to-b from-gold/70 to-gold/20 p-[3px]">
              <Portrait who="pip" size={44} mood="surprised" />
            </div>
            <p className="font-display text-base leading-snug text-navy">{quip.text}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
