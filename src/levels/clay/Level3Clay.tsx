import { useEffect, useState } from 'react'
import { playSfx } from '../../audio/sound'
import { CatalystMarkColor } from '../../components/Catalyst'
import { ClayFigure, ClayImage, ClayLayer, ClayPip, ClayRoom, preloadClay } from '../../components/ClayScene'
import { Hotspot } from '../../components/InteractiveScene'
import { RadioPuzzle } from '../../puzzles/alt/RadioPuzzle'
import { DialogueBox } from '../../components/DialogueBox'
import { HiddenBell } from '../../components/HiddenBell'
import { ALT_PROPS, ROOMS } from '../../data/rooms'
import { InspectionModal } from '../../components/InspectionModal'
import { useObservation } from '../../components/Toast'
import { D } from '../../data/dialogues'
import { FrozenLakeMap, MorsePuzzle } from '../../puzzles/MorsePuzzle'
import { useAlt, useLevelPhase } from '../../state/progress'
import type { LevelProps } from '../types'

preloadClay([
  'l3-radio',
  'l3-room',
  'l3-computer',
  'l3-radar',
  'l3-whiteboard',
  'l3-server',
  'l3-clipboard',
  'lab-cart',
  'lab-crates',
  'pip-worried',
  'pip-pointing',
])

// Where the logo sits on the mug's front face, in scene units (the mug is part of the room picture).
const MUG = { x: 1001.9, y: 440.6, w: 16.3, h: 19 }

const L = {
  computer: { x: 692, y: 310, w: 250, h: 146 },
  radar: { x: 0, y: 280, w: 305, h: 330 },
  whiteboard: { x: 124, y: 130, w: 282, h: 192 },
  server: { x: 1188, y: 158, w: 252, h: 448 },
  clipboard: { x: 502, y: 578, w: 166, h: 84 },
}

// The monitor's glass inside the computer layer, in scene units.
const SCREEN = { x: 753, y: 352, w: 197, h: 91 }

/** A quiet lab monitoring screen: a slow wave and a blinking cursor, no message. */
function IdleScreen() {
  const { x, y, w, h } = SCREEN
  const wave = Array.from({ length: 41 }, (_, i) => {
    const px = x + 14 + (i / 40) * (w - 28)
    const py = y + h * 0.58 + Math.sin(i * 0.55) * 7 + Math.sin(i * 1.7) * 2
    return `${px.toFixed(1)},${py.toFixed(1)}`
  }).join(' ')
  return (
    <g style={{ pointerEvents: 'none' }}>
      <defs>
        <radialGradient id="idle-glass" cx="50%" cy="50%" r="65%">
          <stop offset="0%" stopColor="#3fae86" />
          <stop offset="100%" stopColor="#21795d" />
        </radialGradient>
      </defs>
      <rect x={x} y={y} width={w} height={h} rx={9} fill="url(#idle-glass)" />
      <text x={x + 14} y={y + 21} fontFamily="VT323, monospace" fontSize={15} fill="#c9f7e2" opacity={0.85}>
        ARCTIC LAB · MONITORING
      </text>
      <polyline points={wave} fill="none" stroke="#c9f7e2" strokeWidth={2} strokeLinejoin="round" opacity={0.75} />
      <text x={x + 14} y={y + h - 10} fontFamily="VT323, monospace" fontSize={13} fill="#c9f7e2" opacity={0.6}>
        ALL SYSTEMS OK
      </text>
      <rect className="idle-cursor" x={x + w - 24} y={y + h - 21} width={8} height={12} fill="#c9f7e2" />
    </g>
  )
}

/** Level 3 in soft clay: the computer screen stays dark until the signal starts. */
export default function Level3Clay({ onComplete }: LevelProps) {
  const [phase, setPhase] = useLevelPhase<'intro' | 'signal' | 'explore' | 'done'>(3, 'intro')
  const [open, setOpen] = useState(false)
  const [note, observe] = useObservation()
  const [signalDialog, setSignalDialog] = useState(false)
  const signal = phase !== 'intro'
  // Alternate puzzle: the message comes over the desk radio instead of the computer.
  const alt = useAlt(3)
  const RADIO = ALT_PROPS[3][0]

  useEffect(() => {
    if (phase !== 'signal') return
    playSfx('beep')
    const t = setTimeout(() => setSignalDialog(true), 900)
    return () => clearTimeout(t)
  }, [phase])

  return (
    <div className="relative h-full">
      <ClayRoom room="l3-room" label="Arctic research laboratory" bg="#27365a" fx={signal && !alt ? ['l3-signal'] : []}>
        <ClayLayer
          label="Laboratory computer"
          name="l3-computer"
          box={L.computer}
          onClick={() => (signal && !alt ? setOpen(true) : observe('Just the lab’s monitoring screen. All quiet.'))}
        />
        {/* No signal on the computer (before it starts, or all level long when the radio has the message):
            an idle monitoring screen over the Morse dots. */}
        {(!signal || alt) && <IdleScreen />}
        {alt && (
          <Hotspot label="Radio" className="clay-baked" onClick={() => (signal ? setOpen(true) : observe('An old radio. It’s quiet.'))}>
            {signal && phase !== 'done' && (
              <circle className="radio-glow" cx={RADIO.x + RADIO.w / 2} cy={RADIO.y + RADIO.h / 2} r={RADIO.w * 0.8} fill="#FFC75A" />
            )}
            <g style={{ filter: 'drop-shadow(0 5px 5px rgba(5,10,30,0.45))' }}>
              <ClayImage name="l3-radio" x={RADIO.x} y={RADIO.y} w={RADIO.w} h={RADIO.h} />
            </g>
          </Hotspot>
        )}
        <ClayLayer label="Weather radar" name="l3-radar" box={L.radar} onClick={() => observe('A weather radar. Snow is on the way.')} />
        <ClayLayer
          label="Whiteboard"
          name="l3-whiteboard"
          box={L.whiteboard}
          onClick={() => observe('Charts of delivery routes. Some are crossed out.')}
        />
        <ClayLayer label="Server rack" name="l3-server" box={L.server} onClick={() => observe('The servers are humming quietly.')} />
        {/* hidden golden bell: in the dark corner behind the server rack */}
        <HiddenBell {...ROOMS[3].bell!} />
        <ClayLayer label="Clipboard" name="l3-clipboard" box={L.clipboard} onClick={() => observe('Notes about missing deliveries.')} />
        {/* A Catalyst print on the coffee mug by the computer. Multiply lets the mug's own clay shading show through. */}
        <CatalystMarkColor
          x={MUG.x}
          y={MUG.y}
          width={MUG.w}
          height={MUG.h}
          opacity={0.9}
          style={{ mixBlendMode: 'multiply', pointerEvents: 'none' }}
        />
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
          style={{ mixBlendMode: 'multiply', pointerEvents: 'none' }}
        >
          Catalyst
        </text>
        {/* foreground: a sample cart and storage crates (scenery only) */}
        <ClayFigure name="lab-crates" x={1150} y={880} h={205} aspect={350 / 407} />
        <ClayFigure name="lab-cart" x={1385} y={885} h={290} aspect={503 / 430} />
        <ClayPip mood={signal ? 'surprised' : 'worried'} pose={signal ? 'point' : 'idle'} x={190} y={834} h={400} />
      </ClayRoom>
      {note}
      {phase === 'intro' && <DialogueBox lines={D.l3Intro} onDone={() => setPhase('signal')} />}
      {phase === 'signal' && signalDialog && <DialogueBox lines={alt ? D.l3AltSignal : D.l3Signal} onDone={() => setPhase('explore')} />}
      {phase === 'done' && !open && <DialogueBox lines={D.l3Done} onDone={onComplete} finalLabel="Let’s go ›" />}
      <InspectionModal
        open={open}
        onClose={() => setOpen(false)}
        title={alt ? 'The lab radio' : 'Laboratory computer'}
        tone="dark"
        size={alt ? 'md' : 'lg'}
        done={phase === 'done'}
      >
        {alt ? (
          phase === 'done' ? (
            <div className="rounded-2xl bg-evergreen p-5 text-center text-white">
              <div className="text-xs font-bold tracking-[0.25em] text-white/80 uppercase">Signal clear</div>
              <div className="font-display text-3xl font-bold tracking-[0.12em]">MEET BY LAKE</div>
            </div>
          ) : (
            <RadioPuzzle onSolved={() => setPhase('done')} />
          )
        ) : phase === 'done' ? (
          <div className="overflow-hidden rounded-xl border-4 border-[#2B3442]">
            <FrozenLakeMap reveal />
          </div>
        ) : (
          <MorsePuzzle onSolved={() => setPhase('done')} />
        )}
      </InspectionModal>
    </div>
  )
}
