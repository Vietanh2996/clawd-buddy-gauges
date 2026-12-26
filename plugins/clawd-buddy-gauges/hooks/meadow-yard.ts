// What the ground itself is good for: leaves raked into a pile and jumped in, castles of sand, and the wave that takes them.
import { boxes, clamp, goTo, put, rest, rnd, set, spray, type Kid, type Meadow, type Part } from './meadow-sim'
import type { Rect } from './snow-sim'

/** the ground under the games, which these ones shift about */
export type Field = {
  heap: (x: number, reach: number, amount: number) => void
  /** takes what is above `level` away, a `share` of it, and says how much that was */
  cut: (x: number, reach: number, level: number, share?: number) => number
  peak: () => { x: number; z: number }
}
export type Pile = { x: number; phase: 'rake' | 'jump'; at: number; jumps: number; turn: number; isIn: [boolean, boolean] }
export type Castle = { id: number; x: number; parts: number; hitBy: number }
export type Wave = { id: number; way: number; at: number; reach: number }

const LEAVES = ['#c9682f', '#e8b33a', '#a34a22', '#d98a3d']
const SAND = ['#f7e6b5', '#d9b26a', '#c09650']
export const WHOLE = 8 // parts of a castle
const WAVE = 5.5 // seconds in and out

// ---------------------------------------------------------------- leaves

export const startLeaves = (s: Meadow) => {
  if (s.w < 260) return false
  // a pile somebody left is as good as their own
  const top = s.field.peak()
  const isThere = top.z > 24 && top.x > 90 && top.x < s.w - 90
  s.pile = { x: isThere ? top.x : rnd(s.w * 0.35, s.w * 0.65), phase: isThere ? 'jump' : 'rake', at: 0, jumps: 0, turn: Math.random() < 0.5 ? 0 : 1, isIn: [false, false] }
  for (const k of s.kids) set(k, 'rake')
  return true
}
/** up they go; whoever lay in it is out */
export const burst = (s: Meadow, x: number) => {
  const taken = s.field.cut(x, 26, 6, 0.4)
  s.field.heap(x - 48, 26, taken * 0.45)
  s.field.heap(x + 48, 26, taken * 0.45)
  spray(s, 26, x, 14, LEAVES, 210)
}
export const stepLeaves = (s: Meadow, dt: number) => {
  const q = s.pile
  if (!q) return
  q.at += dt
  if (q.phase === 'rake') {
    s.kids.forEach((k, i) => {
      if (k.act !== 'rake' || k.mime) return
      const side = i ? 1 : -1
      if (!q.isIn[i]) {
        if (goTo(s, k, q.x + side * 96, dt, 80)) q.isIn[i] = true
        return
      }
      if (goTo(s, k, q.x + side * 30, dt, 46)) q.isIn[i] = false
      else s.field.heap(q.x, 40, s.field.cut(k.x - side * 12, 8, 5, Math.min(1, dt * 8)) + 170 * dt)
    })
    if (s.groundAt(q.x) > 33 || q.at > 25) (q.phase = 'jump'), (q.at = 0)
    return
  }
  const k = s.kids[q.turn]!
  const other = s.kids[1 - q.turn]!
  if (other.act === 'rake' && !other.mime) {
    // out of the way, on the far side
    if (goTo(s, other, q.x + (k.x < q.x ? 1 : -1) * 74, dt)) other.way = Math.sign(q.x - other.x) || 1
  }
  if (k.mime) return
  const top = s.groundAt(q.x)
  if (k.act === 'rake') {
    const side = k.x < q.x ? -1 : 1
    if (goTo(s, k, q.x + side * 125, dt, 90)) set(k, 'dash')
  } else if (k.act === 'dash') {
    k.isMoving = true
    k.way = Math.sign(q.x - k.x) || 1
    k.x += k.way * 150 * dt
    if (Math.abs(k.x - q.x) < 52) set(k, 'leap'), (k.goal = k.x)
  } else if (k.act === 'leap') {
    const u = Math.min(1, k.at / 0.6)
    const from = s.groundAt(k.goal)
    k.x = k.goal + (q.x - k.goal) * u
    k.z = Math.max(0, from + (top - from) * u + 104 * u * (1 - u) - s.groundAt(k.x))
    if (u === 1) {
      set(k, 'buried')
      k.z = 0
      burst(s, q.x)
    }
  } else if (k.act === 'buried' && k.at > 1.3) {
    set(k, 'cheer')
    spray(s, 8, k.x, 10, LEAVES, 150)
    q.jumps += 1
    q.turn = 1 - q.turn
    if (q.jumps >= 6) {
      s.pile = null
      set(other, 'cheer')
    } else if (s.groundAt(q.x) < 17) (q.phase = 'rake'), (q.at = 0), (q.isIn = [false, false])
  }
  if (s.pile && q.at > 60) (s.pile = null), s.kids.forEach(rest)
}

// ---------------------------------------------------------------- castles

const raise = (s: Meadow, x: number): Castle => {
  const c = { id: s.nextId++, x: Math.round(x / 2) * 2, parts: 0, hitBy: 0 }
  s.castles.push(c)
  return c
}
export const crumble = (s: Meadow, c: Castle, parts: number) => {
  spray(s, Math.min(14, 4 + parts * 2), c.x, 12, SAND, 110)
  c.parts -= parts
  if (c.parts > 0) return
  s.castles = s.castles.filter(o => o !== c)
  s.field.heap(c.x, 24, 90)
}
export const startCastle = (s: Meadow) => {
  // one half done, whoever began it, or a new one
  let c = s.castles.find(o => o.parts < WHOLE && o.x > 50 && o.x < s.w - 50)
  if (!c) {
    if (s.castles.length > 2) crumble(s, s.castles[0]!, WHOLE)
    for (let i = 0; i < 40 && !c; i++) {
      const x = rnd(60, s.w - 60)
      if (!s.castles.some(o => Math.abs(o.x - x) < 70)) c = raise(s, x)
    }
  }
  if (!c) return false
  s.site = { id: c.id, at: 0, next: 1.6 }
  for (const k of s.kids) set(k, 'sculpt')
  return true
}
export const stepCastle = (s: Meadow, dt: number) => {
  const q = s.site
  if (!q) return
  q.at += dt
  const c = s.castles.find(o => o.id === q.id)
  if (!c || q.at > 70) {
    // the sea has it
    s.site = null
    for (const k of s.kids) if (k.act === 'sculpt') set(k, 'sulk')
    return
  }
  let hands = 0
  s.kids.forEach((k, i) => {
    if (k.act !== 'sculpt' || k.mime) return
    const side = i ? 1 : -1
    if (!goTo(s, k, c.x + side * 36, dt, 70)) return
    k.way = -side
    hands += 1
  })
  q.next -= dt * hands * 0.6
  if (q.next > 0) return
  q.next = 1.1
  c.parts += 1
  spray(s, 3, c.x, c.parts * 3, SAND, 50)
  if (c.parts < WHOLE) return
  s.site = null
  for (const k of s.kids) if (k.act !== 'fall') set(k, 'cheer')
  // now and then that is just when it comes
  if (Math.random() < 0.5) s.waveAt = Math.min(s.waveAt, s.time + rnd(7, 16))
}

// ---------------------------------------------------------------- the sea

export const startWave = (s: Meadow) => {
  if (s.wave) return false
  const way = Math.random() < 0.5 ? 1 : -1
  // far enough for something that stands there
  const far = Math.max(0, ...s.castles.map(c => (way > 0 ? c.x : s.w - c.x)))
  s.wave = { id: s.nextId++, way, at: 0, reach: Math.min(s.w * 0.95, Math.max(s.w * rnd(0.4, 0.7), far ? far + 70 : 0)) }
  return true
}
const frontOf = (q: Wave) => q.reach * Math.sin((q.at / WAVE) * Math.PI)
/** how far this place is behind the edge of the water, or less than none */
export const under = (s: Meadow, x: number) => (s.wave ? frontOf(s.wave) - (s.wave.way > 0 ? x : s.w - x) : -1)
export const stepWave = (s: Meadow, dt: number) => {
  if (s.time > s.waveAt) {
    s.waveAt = s.time + rnd(100, 220)
    startWave(s)
  }
  const q = s.wave
  if (!q) return
  q.at += dt
  if (q.at >= WAVE) {
    s.wave = null
    return
  }
  for (const c of [...s.castles])
    if (c.hitBy !== q.id && under(s, c.x) > 10) {
      c.hitBy = q.id
      crumble(s, c, 3 + Math.floor(Math.random() * 6))
      spray(s, 6, c.x, 14, ['#a9cbea', '#ffffff'], 150)
    }
  if (s.isActive)
    for (const k of s.kids)
      if (k.act !== 'fall' && k.act !== 'kite' && k.z < 6 && q.at < WAVE * 0.45 && under(s, k.x) > 8) soak(s, k, q.way)
  if (s.hasBall && s.held !== 'ball' && under(s, s.ball.x) > 6) s.ball.vx = q.at < WAVE / 2 ? q.way * 90 : -q.way * 60
}
const soak = (s: Meadow, k: Kid, way: number) => {
  k.mime = null
  k.z = 0
  k.way = -way
  set(k, 'fall')
  spray(s, 6, k.x, 10, ['#a9cbea', '#ffffff'], 140)
}

/** a press on the ground: leaves fly, sand goes up a piece at a time, and a castle that is done comes down */
export const press = (s: Meadow, season: string, x: number, z: number): boolean => {
  if (x < 12 || x > s.w - 12) return false
  if (season === 'autumn') {
    if (s.groundAt(x) < 20 || z < -44 || z > 8) return false
    burst(s, x)
    for (const k of s.kids) if (k.act === 'buried' && Math.abs(k.x - x) < 40) k.at = 9
    return true
  }
  if (season !== 'summer' || under(s, x) > 0) return false
  const c = s.castles.find(o => Math.abs(o.x - x) < 26)
  if (c ? z < -12 || z > 46 : z < -12 || z > 10) return false
  if (c && c.parts >= WHOLE) return crumble(s, c, WHOLE), true
  if (!c && (s.castles.length > 3 || s.castles.some(o => Math.abs(o.x - x) < 52))) return false
  ;(c ?? raise(s, clamp(x, 26, s.w - 26))).parts += 1
  spray(s, 4, x, 8, SAND, 70)
  return true
}

// ---------------------------------------------------------------- how it looks

const [LIGHT, WALL, SHADE] = SAND as [string, string, string]
const DARK = '#7a5a2e'
const PIECES: Part[][] = [
  [[-11, -4, 22, 5, WALL], [-11, 0, 22, 1, SHADE]],
  [[-9, -8, 18, 4, WALL], [-9, -8, 18, 1, LIGHT]],
  [[-12, -12, 6, 12, WALL], [-12, -12, 1, 12, LIGHT], [-7, -12, 1, 12, SHADE]],
  [[6, -12, 6, 12, WALL], [6, -12, 1, 12, LIGHT], [11, -12, 1, 12, SHADE]],
  [[-13, -14, 2, 2, LIGHT], [-10, -14, 2, 2, LIGHT], [-7, -14, 2, 2, LIGHT], [5, -14, 2, 2, LIGHT], [8, -14, 2, 2, LIGHT], [11, -14, 2, 2, LIGHT], [-10, -9, 2, 3, DARK], [8, -9, 2, 3, DARK]],
  [[-4, -16, 8, 9, WALL], [-4, -16, 1, 9, LIGHT], [3, -16, 1, 9, SHADE], [-2, -5, 4, 5, DARK], [-1, -6, 2, 1, DARK]],
  [[-5, -18, 2, 2, LIGHT], [-1, -18, 2, 2, LIGHT], [3, -18, 2, 2, LIGHT], [-1, -13, 2, 3, DARK]],
  [[0, -24, 1, 7, '#7a5a45'], [1, -24, 5, 3, '#e0524a']],
]
export const drawYard = (s: Meadow): Rect[] => s.castles.map(c => put(s, `castle${c.id}`, c.x, 0, boxes(PIECES.slice(0, c.parts).flat())))
/** over everything that stands in it */
export const drawWave = (s: Meadow): Rect[] => {
  const q = s.wave
  if (!q) return []
  const front = frontOf(q)
  const out: Rect[] = []
  const add = (from: number, to: number, z: number, h: number, color: string) => {
    const [a, b] = q.way > 0 ? [from, to] : [s.w - to, s.w - from]
    const x = Math.round(a / 2) * 2
    const w = Math.round(b / 2) * 2 - x
    if (w > 0) out.push({ key: `wave${out.length}`, x, y: s.h - z - h, w, h, color })
  }
  for (let i = 0; i < 7; i++) {
    const to = front - i * (i + 2) * 3 - 3 * Math.sin(s.time * 5 + i)
    if (to <= 0) break
    add(0, to, i ? 10 + i * 2 : 4, i ? 2 : 8, i % 3 === 2 ? '#8fb6dd' : '#6a9bcc')
    add(Math.max(0, to - 6), to, 10 + i * 2, 2, '#ffffff')
  }
  return out
}
