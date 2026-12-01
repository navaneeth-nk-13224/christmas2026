import { AnimatePresence } from 'framer-motion'
import { lazy, Suspense, useCallback, useEffect, useState, type ComponentType } from 'react'
import { AudioManager } from './components/AudioManager'
import { DesktopOnly } from './components/DesktopOnly'
import { GameLayout } from './components/GameLayout'
import { LevelTransition } from './components/LevelTransition'
import { levelMeta } from './data/levels'
import type { LevelProps } from './levels/types'
import { StartScreen } from './screens/StartScreen'
import { ProgressProvider, useProgress } from './state/progress'

// Each level is its own chunk, fetched only when needed (and prefetched one level ahead).
const LEVEL_LOADERS: Record<number, () => Promise<{ default: ComponentType<LevelProps> }>> = {
  1: () => import('./levels/Level1Workshop'),
  2: () => import('./levels/Level2PostOffice'),
  3: () => import('./levels/Level3Laboratory'),
  4: () => import('./levels/Level4FrozenLake'),
  5: () => import('./levels/Level5FamilyHome'),
  6: () => import('./levels/Level6ToyFactory'),
  7: () => import('./levels/Level7TruckTracking'),
  8: () => import('./levels/Level8Warehouse'),
}
const LEVELS = Object.fromEntries(Object.entries(LEVEL_LOADERS).map(([k, load]) => [k, lazy(load)])) as Record<number, ComponentType<LevelProps>>

// Soft clay 3D versions of every level.
const CLAY_LOADERS: Partial<Record<number, () => Promise<{ default: ComponentType<LevelProps> }>>> = {
  1: () => import('./levels/clay/Level1Clay'),
  2: () => import('./levels/clay/Level2Clay'),
  3: () => import('./levels/clay/Level3Clay'),
  4: () => import('./levels/clay/Level4Clay'),
  5: () => import('./levels/clay/Level5Clay'),
  6: () => import('./levels/clay/Level6Clay'),
  7: () => import('./levels/clay/Level7Clay'),
  8: () => import('./levels/clay/Level8Clay'),
}
const CLAY_LEVELS = Object.fromEntries(Object.entries(CLAY_LOADERS).map(([k, load]) => [k, lazy(load!)])) as Partial<
  Record<number, ComponentType<LevelProps>>
>
const loaderFor = (level: number, clay: boolean) => (clay && CLAY_LOADERS[level]) || LEVEL_LOADERS[level]

const Ending = lazy(() => import('./screens/Ending'))
const ClayEnding = lazy(() => import('./screens/clay/ClayEnding'))
const ClayTransition = lazy(() => import('./components/ClayTransition'))
const FinalScreen = lazy(() => import('./screens/FinalScreen'))
const Storybook = lazy(() => import('./components/Storybook'))
const Credits = lazy(() => import('./screens/Credits'))

type Screen =
  | { name: 'menu' }
  | { name: 'level' }
  | { name: 'transition'; level: number }
  | { name: 'ending' }
  | { name: 'final' }
  | { name: 'story' }
  | { name: 'credits' }

function Loading() {
  return (
    <div className="grid h-full place-items-center bg-navy-deep">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-white/20 border-t-gold" />
    </div>
  )
}

function Game() {
  const { progress, update, completeLevel, resetGame } = useProgress()
  const [screen, setScreen] = useState<Screen>({ name: 'menu' })
  const level = Math.min(progress.currentLevel, 8)
  const clay = progress.artStyle === 'clay'

  useEffect(() => {
    // Theme hook for the clay UI styles in index.css.
    document.documentElement.dataset.art = progress.artStyle
  }, [progress.artStyle])

  useEffect(() => {
    // Warm up the next chunk so the journey doesn't wait on the network.
    if (screen.name === 'level' && level < 8) void loaderFor(level + 1, clay)()
    if (screen.name === 'level' && level === 8) void import('./screens/Ending')
  }, [screen.name, level, clay])

  const finishLevel = useCallback(() => {
    const done = level
    completeLevel(done)
    if (done === 8) {
      update((p) => ({ ...p, storyUnlocked: true }))
      setScreen({ name: 'ending' })
    } else if (clay && done === 6) {
      // 3D: the security room is just across the factory floor, so no journey screen.
      setScreen({ name: 'level' })
    } else {
      setScreen({ name: 'transition', level: done + 1 })
    }
  }, [level, completeLevel, update, clay])

  const continueGame = () => {
    if (progress.gameComplete) setScreen({ name: 'final' })
    else if (progress.currentLevel > 8) setScreen({ name: 'ending' })
    else setScreen({ name: 'level' })
  }

  const startNew = () => {
    resetGame()
    update((p) => ({ ...p, started: true }))
    setScreen({ name: 'level' })
  }

  const CurrentLevel = (clay && CLAY_LEVELS[level]) || LEVELS[level]
  const EndingScreen = clay ? ClayEnding : Ending

  return (
    <div className="h-full">
      <AudioManager />
      <Suspense fallback={<Loading />}>
        {screen.name === 'menu' && (
          <StartScreen
            hasSave={progress.started}
            storyUnlocked={progress.gameComplete /* only once this playthrough is solved */}
            onStart={startNew}
            onContinue={continueGame}
            onStory={() => setScreen({ name: 'story' })}
            onCredits={() => setScreen({ name: 'credits' })}
            artStyle={progress.artStyle}
            onArtStyle={(artStyle) => update((p) => ({ ...p, artStyle }))}
          />
        )}
        {(screen.name === 'level' || screen.name === 'transition') && (
          <GameLayout level={level} onHome={() => setScreen({ name: 'menu' })}>
            <Suspense fallback={<Loading />}>
              {/* key: a fresh component per level so no state leaks between levels */}
              <CurrentLevel key={`${level}-${progress.artStyle}`} onComplete={finishLevel} />
            </Suspense>
          </GameLayout>
        )}
        <AnimatePresence>
          {screen.name === 'transition' &&
            (clay ? (
              <Suspense key={`c${screen.level}`} fallback={null}>
                <ClayTransition arrival={levelMeta(screen.level).arrival!} onDone={() => setScreen({ name: 'level' })} />
              </Suspense>
            ) : (
              <LevelTransition key={screen.level} arrival={levelMeta(screen.level).arrival!} onDone={() => setScreen({ name: 'level' })} />
            ))}
        </AnimatePresence>
        {screen.name === 'ending' && (
          <EndingScreen
            onDone={() => {
              update((p) => ({ ...p, gameComplete: true, storyUnlocked: true }))
              setScreen({ name: 'final' })
            }}
          />
        )}
        {screen.name === 'final' && (
          <FinalScreen
            clay={clay}
            onStory={() => setScreen({ name: 'story' })}
            onPlayAgain={() => {
              resetGame()
              setScreen({ name: 'menu' })
            }}
          />
        )}
        {screen.name === 'story' && <Storybook clay={clay} onBack={() => setScreen({ name: 'final' })} />}
        {screen.name === 'credits' && <Credits onBack={() => setScreen({ name: 'menu' })} />}
      </Suspense>
    </div>
  )
}

export default function App() {
  return (
    <DesktopOnly>
      <ProgressProvider>
        <Game />
      </ProgressProvider>
    </DesktopOnly>
  )
}
