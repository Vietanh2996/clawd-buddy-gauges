// The games of the other seasons are played on the same field: for one of them the small Clawds leave it, and come back
// where the game ends.
import { createMeadow, cueIn as cueGame, drawMeadow, isBusy as isGameBusy, pointerDown, pointerUp, resize, setMood as setGameMood, show as showGame, spray, step as stepMeadow } from './meadow-sim'
import { press, startWave, under } from './meadow-yard'
import type { Game } from './season'
import { cueIn, type Cue } from './snow-mood'
import { letGo, turn } from './snow-kids'
import { around, cut, depthAt, heap, type Area, type Rect, type Sim } from './snow-sim'

export const gamesOf = (s: Sim) => {
  if (s.games) return s.games
  const m = (s.games = createMeadow(s.w, s.h))
  m.groundAt = x => depthAt(s, Math.min(s.w - 1, Math.max(0, x)))
  m.field = {
    heap: (x, reach, amount) => heap(s, x, reach, amount),
    cut: (x, reach, level, share = 1) => {
      let sum = 0
      around(s, x, reach, i => (sum += cut(s, i, level, share)))
      return sum
    },
    peak: () => {
      let x = 0
      for (let i = 0; i < s.w; i++) if (s.depth[i]! > s.depth[x]!) x = i
      return { x, z: s.depth[x]! }
    },
  }
  if (s.season === 'summer') {
    m.waveAt = 60 + Math.random() * 90
    if (s.w >= 260) m.bucket = 60
  }
  return m
}

export const startGame = (s: Sim, what: Game): boolean => {
  if (s.truck || s.visitors.length || s.away || s.kids.length < 2 || s.kids.some(k => k.act === 'rolled')) return false
  const m = gamesOf(s)
  s.kids.forEach((k, i) => (m.kids[i]!.x = k.x))
  if (!showGame(m, what)) return false
  for (const k of s.kids) {
    letGo(s, k)
    k.hits = k.hill = null
    k.todo = []
    k.isTeam = false
    k.z = 0
    turn(k, 'rest')
  }
  s.away = s.kids
  s.kids = []
  return true
}
export const endGame = (s: Sim) => {
  if (!s.away) return
  const m = s.games
  s.away.forEach((k, i) => {
    k.x = m?.kids[i]?.x ?? k.x
    k.wait = 3 + Math.random() * 6
    turn(k, 'rest')
  })
  s.kids = s.away
  s.away = null
  if (m) m.isActive = false
}

export const waveNow = (s: Sim) => {
  if (s.season === 'summer') startWave(gamesOf(s))
}
export const stepGames = (s: Sim, dt: number) => {
  if (s.season === 'winter') return
  const m = gamesOf(s)
  if (m.mood !== s.mood) setGameMood(m, s.mood)
  m.isNight = s.isNight
  m.hand = s.hand && { x: s.hand.x, z: s.hand.z - m.groundAt(s.hand.x) }
  // a hand through the grass stirs the petals up
  if (s.season === 'spring' && m.hand && Math.abs(m.hand.z) < 14 && Math.abs(m.speed.x) > 90 && Math.random() < dt * 16) spray(m, 1, m.hand.x, 3, ['#f2b8cb', '#fbe3ec'], 130)
  stepMeadow(m, dt, true, m.texts)
  // the sea smooths the sand, and has the ones who sit there too
  if (m.wave) {
    for (let i = 0; i < s.w; i += 1) if (under(m, i) > 0) s.depth[i]! += (s.want[i]! - s.depth[i]!) * Math.min(1, 3 * dt)
    for (const k of s.kids) if ((k.act === 'rest' || k.act === 'walk') && m.wave.at < 2.4 && under(m, k.x) > 8) turn(k, 'fall')
  }
  if (s.away && !m.isActive) endGame(s)
}

/** both the field and the game take note */
export const tell = (s: Sim, cue: Cue) => {
  cueIn(s, cue)
  if (s.away && s.games) cueGame(s.games, cue)
}
export const grabGame = (s: Sim, x: number, z: number) => {
  const m = gamesOf(s)
  const up = z - m.groundAt(x)
  return pointerDown(m, x, up) || press(m, s.season, x, up)
}
export const dropGame = (s: Sim) => {
  if (s.games?.held) pointerUp(s.games)
}
export const isGameOn = (s: Sim) => s.away !== null || (s.games !== null && isGameBusy(s.games))
export const drawGames = (s: Sim, texts: Area[]): Rect[] => {
  const m = s.games
  if (!m) return []
  // where the chat has words, over the ground there, for what flies to keep clear of
  m.texts = texts.map(t => ({ ...t, z: t.z - m.groundAt(t.x + t.w / 2) }))
  return drawMeadow(m, s.season === 'spring' || s.season === 'summer')
}
export const resizeGames = (s: Sim, w: number, h: number) => {
  endGame(s)
  if (s.games) resize(s.games, w, h)
}
