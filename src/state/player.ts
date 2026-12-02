// The player's name and a random id for the leaderboard. Kept apart from game progress so a new
// game (or "Play Again") remembers who is playing.
const KEY = 'last-light-of-christmas:player'

export interface Player {
  id: string
  name: string
}

function makeId() {
  try {
    return crypto.randomUUID()
  } catch {
    return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
  }
}

export function getPlayer(): Player {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null') as Partial<Player> | null
    if (saved?.id) return { id: saved.id, name: saved.name ?? '' }
  } catch {
    /* fall through to a new id */
  }
  const player = { id: makeId(), name: '' }
  savePlayer(player)
  return player
}

function savePlayer(player: Player) {
  try {
    localStorage.setItem(KEY, JSON.stringify(player))
  } catch {
    /* storage unavailable */
  }
}

export function savePlayerName(name: string) {
  savePlayer({ ...getPlayer(), name })
}

/** What the leaderboard accepts: letters, digits, spaces and a little punctuation, up to 20 characters. */
export function cleanName(raw: string) {
  return raw
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N} ._'-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 20)
}
