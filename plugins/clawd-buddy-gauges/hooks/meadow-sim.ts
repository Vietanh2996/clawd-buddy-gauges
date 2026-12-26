// The games of spring, summer and autumn: football, a kite, flowers. Heights go up from the ground under each thing; time is
// in seconds.
import { drawWave, drawYard, startCastle, startLeaves, stepCastle, stepLeaves, stepWave, crumble, type Castle, type Field, type Pile, type Wave } from './meadow-yard'
import { drawBucket, drawFight, letFly, reach, startCrab, startSplash, stepCrab, stepDuel, stepShots, type Crab, type Duel, type Shot } from './meadow-splash'
import { clearBees, drawPuddles, drawSpring, endRain, pokeBees, startBees, startRain, stepBees, stepRain, toolOf, tossHive, type Bee, type Hive, type Queen, type Rain } from './meadow-spring'
import type { Game } from './season'
import type { Cue, Mood } from './snow-mood'
import { POSES, signOf, type Pose } from './snow-kids'
import type { Area, Rect } from './snow-sim'

type Act = 'rest' | 'stroll' | 'play' | 'kick' | 'dive' | 'cheer' | 'sulk' | 'fall' | 'kite' | 'watch' | 'dig' | 'water' | 'rake' | 'dash' | 'leap' | 'buried' | 'sculpt' | 'duel' | 'lob' | 'flinch' | 'fight' | 'caught' | 'tossed' | 'shelter' | 'puddle' | 'net' | 'mist'
type Mime = { what: 'hooray' | 'slip' | 'wave'; at: number }
export type Kid = {
  id: number; x: number; z: number; way: number; act: Act; at: number; goal: number; wait: number
  isMoving: boolean
  mime: Mime | null
  due: { what: Mime['what']; until: number } | null
}
export type Ball = { x: number; z: number; vx: number; vz: number; angle: number; isThrown: boolean }
/** one against one: `own` is where each one's goal stands, `goals` what each has scored; the ball is for `turn` to play */
export type Match = { own: [number, number]; up: number; at: number; turn: number; goals: [number, number]; saves: number; pause: number; isShot: boolean; isSave: boolean; since: number; isOver: boolean }
export type Kite = { x: number; z: number; vx: number; vz: number; by: number; wind: number; at: number; state: 'rise' | 'fly' | 'gust' | 'reel' | 'loose'; hasGust: boolean }
export type Flower = { x: number; grow: number; kind: number; isWet: boolean }
type Bit = { x: number; z: number; vx: number; vz: number; left: number; color: string }

export type Meadow = {
  w: number; h: number; time: number
  groundAt: (x: number) => number
  isActive: boolean // a game is on, and they are in it
  hasBall: boolean
  kids: Kid[]
  ball: Ball
  match: Match | null
  kite: Kite | null
  beds: number[] | null // where they still have to dig; null when not gardening
  flowers: Flower[]
  bits: Bit[]
  field: Field
  pile: Pile | null // of leaves, while they are at it
  castles: Castle[]
  site: { id: number; at: number; next: number } | null // the one they are building
  wave: Wave | null
  waveAt: number
  duel: Duel | null
  crab: Crab | null
  shots: Shot[]
  bucket: number | null // where the person's balloons are
  texts: Area[] // the chat's words
  rain: Rain | null
  queen: Queen | null
  bees: Bee[]
  hive: Hive | null
  nextId: number
  hand: { x: number; z: number } | null
  last: { x: number; z: number } | null
  speed: { x: number; z: number }
  held: 'ball' | 'kite' | 'balloon' | 'hive' | null
  mood: Mood
  askAt: number
  slipAt: number
  isNight: boolean
}

const P = 2 // Clawd's art pixel
const RUB = 1.3
const R = 6
const GOAL = 30
const LINE = 100 // of the kite
const MOST = 9 // flowers
const PETALS = ['#E0524A', '#F5C26B', '#C58BD6']

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
export const rnd = (lo: number, hi: number) => lo + Math.random() * (hi - lo)

const createKid = (w: number, id: number): Kid => ({ id, x: w * (id ? 0.3 : 0.7), z: 0, way: id ? 1 : -1, act: 'rest', at: 0, goal: 0, wait: rnd(4, 9), isMoving: false, mime: null, due: null })
export const createMeadow = (w: number, h: number): Meadow => ({
  w, h, time: 0, groundAt: () => 6, isActive: false, hasBall: false,
  kids: [createKid(w, 0), createKid(w, 1)],
  ball: { x: w * 0.5, z: 0, vx: 0, vz: 0, angle: 0, isThrown: false },
  match: null, kite: null, beds: null, flowers: [], bits: [],
  field: { heap: () => {}, cut: () => 0, peak: () => ({ x: 0, z: 0 }) }, pile: null, castles: [], site: null, wave: null, waveAt: Infinity, duel: null, crab: null, shots: [], bucket: null, texts: [], rain: null, queen: null, bees: [], hive: null, nextId: 1,
  hand: null, last: null, speed: { x: 0, z: 0 }, held: null,
  mood: 'idle', askAt: 0, slipAt: 0, isNight: false,
})

export const set = (k: Kid, act: Act) => {
  k.act = act
  k.at = 0
  k.isMoving = false
}
export const rest = (k: Kid) => {
  set(k, 'rest')
  k.z = 0
  k.wait = rnd(4, 10)
}
export const spray = (s: Meadow, n: number, x: number, z: number, colors: string[], up = 130) => {
  for (let i = 0; i < n && s.bits.length < 60; i++) s.bits.push({ x: x + rnd(-6, 6), z: z + rnd(0, 6), vx: rnd(-60, 60), vz: rnd(up * 0.3, up), left: rnd(0.5, 1.1), color: colors[i % colors.length]! })
}
/** true once it is there */
export const goTo = (s: Meadow, k: Kid, x: number, dt: number, speed = 62): boolean => {
  const to = clamp(x, 14, s.w - 14)
  const off = to - k.x
  k.isMoving = Math.abs(off) > 2
  if (!k.isMoving) return true
  k.way = Math.sign(off)
  k.x += k.way * Math.min(Math.abs(off), speed * dt)
  return false
}

// ---------------------------------------------------------------- the ball

const ENOUGH = 3 // goals
const startMatch = (s: Meadow) => {
  if (s.w < 280) return false
  s.hasBall = true
  const half = Math.min(s.w - 80, 460) / 2
  const mid = clamp(s.ball.x, 40 + half, s.w - 40 - half)
  // each has the goal on its own side
  const side = s.kids[0]!.x < s.kids[1]!.x ? 1 : -1
  s.match = { own: [mid - side * half, mid + side * half], up: 0, at: 0, turn: Math.random() < 0.5 ? 0 : 1, goals: [0, 0], saves: 0, pause: 0, isShot: false, isSave: false, since: 0, isOver: false }
  for (const k of s.kids) set(k, 'play')
  return true
}
// which way a goal looks: at the other one
const faceOf = (m: Match, i: number) => Math.sign(m.own[1 - i]! - m.own[i]!)

const stepMatch = (s: Meadow, dt: number) => {
  const m = s.match
  if (!m) return
  const { ball: b } = s
  m.at += dt
  m.since += dt
  if (m.isOver) {
    if (m.since > 2.4) m.up -= dt * 2
    if (m.up <= 0) s.match = null
    return
  }
  m.up = Math.min(1, m.up + dt * 1.5)
  for (const i of [0, 1]) {
    const face = faceOf(m, i)
    const past = (m.own[i]! - b.x) * face
    if (m.pause > 0 || past < 2 || past > 26 || b.z > GOAL || b.vx * face > -30 || s.held === 'ball') continue
    // in! whoever it was, the person too: it counts for the one who plays that way
    b.vx *= 0.1
    b.isThrown = m.isShot = false
    spray(s, 12, b.x, 14, ['#F5C26B', '#6A9BCC', '#E0524A'], 190)
    m.goals[1 - i]! += 1
    set(s.kids[1 - i]!, 'cheer')
    set(s.kids[i]!, 'sulk')
    m.pause = 2
    m.turn = i
  }
  if (m.isShot) {
    const keeper = s.kids[m.turn]!
    const face = faceOf(m, m.turn)
    const gap = (b.x - keeper.x) * face
    if (keeper.act === 'play' && gap < 12 && gap > -14) {
      if (m.isSave) {
        m.saves += 1
        m.isShot = false
        m.pause = 1.2
        b.vx = face * Math.abs(b.vx) * 0.35
        b.vz = 130
      }
      set(keeper, 'dive')
    }
    if (m.since > 3) m.isShot = false
  }
  if (m.pause > 0) {
    m.pause -= dt
    return
  }
  if (Math.max(...m.goals) >= ENOUGH || (m.at > 70 && !m.isShot)) {
    m.isOver = true
    m.since = 0
    for (const i of [0, 1]) set(s.kids[i]!, m.goals[i]! >= m.goals[1 - i]! ? 'cheer' : 'sulk')
    return
  }
  for (const k of s.kids) {
    if (k.act !== 'play' || k.mime) continue
    const foe = s.kids[1 - k.id]!
    if (s.held === 'ball' || k.id !== m.turn || m.isShot) {
      if (goTo(s, k, m.own[k.id]! + faceOf(m, k.id) * 22, dt, 80)) k.way = Math.sign(b.x - k.x) || k.way
      continue
    }
    // up the field with it, then a shot; from beside or behind the goal it has to come round first
    const face = faceOf(m, foe.id)
    const far = (b.x - m.own[foe.id]!) * face
    const isShot = far > 40 && far < 190
    const target = isShot ? m.own[foe.id]! - face * 10 : far <= 40 ? m.own[foe.id]! + face * 110 : b.x - face * Math.min(90, far - 130)
    const dir = Math.sign(target - b.x) || 1
    if (!goTo(s, k, clamp(b.x - dir * 11, 4, s.w - 4), dt, 95) || b.z > 6 || Math.abs(b.vx) > 70) continue
    k.way = dir
    set(k, 'kick')
    b.isThrown = false
    b.vx = isShot ? dir * 420 : clamp((target - b.x) * RUB, -420, 420)
    b.vz = isShot ? rnd(60, 200) : 60
    m.isShot = isShot
    m.isSave = Math.random() < 0.5
    // a shot is the other one's to stop; and now and then it comes out and takes the ball away
    if (isShot || (far > 40 && Math.random() < 0.3)) m.turn = foe.id
    m.since = 0
  }
}

const stepBall = (s: Meadow, dt: number) => {
  const { ball: b } = s
  if (s.held === 'ball' && s.hand) {
    b.x = clamp(s.hand.x, R, s.w - R)
    b.z = clamp(s.hand.z - R, 0, s.h - 2 * R)
    b.vx = b.vz = 0
    return
  }
  b.x += b.vx * dt
  b.z += b.vz * dt
  b.angle += (b.vx / R) * dt
  if (b.x < R || b.x > s.w - R) (b.x = clamp(b.x, R, s.w - R)), (b.vx *= -0.6)
  if (b.z > 0 || b.vz > 0) b.vz -= 900 * dt
  if (b.z <= 0) {
    b.z = 0
    b.vz = b.vz < -70 ? -b.vz * 0.5 : 0
    b.vx *= Math.exp(-RUB * dt)
    if (Math.abs(b.vx) < 6) b.vx = 0
  }
  if (Math.abs(b.vx) + Math.abs(b.vz) < 60) b.isThrown = false
  const c = b.z < 34 && Math.abs(b.vx) > 90 && s.castles.find(o => Math.abs(o.x - b.x) < 26 && (o.x - b.x) * b.vx > 0)
  if (c) (b.vx *= -0.4), crumble(s, c, 2)
  // thrown at one of them
  if (b.isThrown && Math.hypot(b.vx, b.vz) > 220)
    for (const k of s.kids)
      if (k.act !== 'fall' && Math.abs(b.x - k.x) < 14 && b.z < k.z + 22) {
        k.mime = null
        k.way = -Math.sign(b.vx) || k.way
        if (k.act === 'kite') loosen(s)
        set(k, 'fall')
        k.z = 0
        spray(s, 5, k.x, 8, ['#8CC26A', '#6FAE5A'])
        b.vx *= -0.4
        b.vz = 120
        b.isThrown = false
        break
      }
}

// ---------------------------------------------------------------- the kite

const startKite = (s: Meadow) => {
  const wind = Math.random() < 0.5 ? 1 : -1
  const by = Math.random() < 0.5 ? 0 : 1
  const k = s.kids[by]!
  k.goal = clamp(k.x, s.w * 0.35, s.w * 0.65)
  s.kite = { x: k.goal + wind * 16, z: 0, vx: 0, vz: 0, by, wind, at: -1, state: 'rise', hasGust: Math.random() < 0.4 }
  set(k, 'kite')
  set(s.kids[1 - by]!, 'watch')
  return true
}
/** the string is gone */
export const loosen = (s: Meadow) => {
  const q = s.kite
  if (!q || q.state === 'loose') return
  q.state = 'loose'
  q.at = 0
  if (s.held === 'kite') s.held = null
}
const stepKite = (s: Meadow, dt: number, texts: Area[]) => {
  const q = s.kite
  if (!q) return
  const k = s.kids[q.by]!
  const other = s.kids[1 - q.by]!
  if (q.state === 'loose') {
    q.at += dt
    q.vx += (q.wind * 70 - q.vx) * dt
    q.vz += (50 - q.vz) * dt
    q.x += q.vx * dt
    q.z += q.vz * dt
    if (q.z > s.h + 20 || q.x < -30 || q.x > s.w + 30) {
      s.kite = null
      for (const o of s.kids) if (o.act === 'watch' || o.act === 'kite') rest(o)
    }
    return
  }
  // first to where there is room to run
  if (q.at < 0) {
    if (goTo(s, k, k.goal, dt)) (q.at = 0), (k.goal = k.x - q.wind * Math.min(90, s.w * 0.2))
    q.x = k.x + q.wind * 16
    return
  }
  q.at += dt
  if (other.act === 'watch' && !other.mime) {
    if (goTo(s, other, k.x + q.wind * 52, dt)) other.way = Math.sign(q.x - other.x) || 1
    other.z = other.isMoving ? 0 : Math.max(0, 9 * Math.sin(q.at * 8)) * (q.at % 5 < 0.8 ? 1 : 0)
  }
  if (s.held === 'kite' && s.hand) {
    q.x = s.hand.x
    q.z = clamp(s.hand.z, 6, s.h - 12)
    q.vx = q.vz = 0
    // it hangs on
    const off = q.x - k.x
    const slack = Math.sqrt(Math.max(0, LINE ** 2 - Math.max(0, q.z - 14) ** 2))
    if (Math.abs(off) > slack) k.x = clamp(k.x + Math.sign(off) * Math.min(150 * dt, Math.abs(off) - slack), 14, s.w - 14)
    k.z += (Math.max(0, q.z - 88) - k.z) * Math.min(1, 6 * dt)
    k.way = Math.sign(off) || 1
    k.isMoving = Math.abs(off) > slack || k.z > 2
    return
  }
  let x = k.x + q.wind * 64 + 16 * Math.sin(s.time * 0.9)
  let z = Math.min(s.h - 24, 80) + 8 * Math.sin(s.time * 1.7)
  if (q.state === 'rise') {
    const isThere = goTo(s, k, k.goal, dt, 88)
    z = 14 + Math.min(1, q.at / 2) * (z - 14)
    if (isThere && q.at > 2) (q.state = 'fly'), (q.at = 0)
  } else if (q.state === 'fly') {
    k.way = q.wind
    k.z = Math.max(0, k.z - 60 * dt)
    if (q.at > (q.hasGust ? 9 : 16)) (q.state = q.hasGust ? 'gust' : 'reel'), (q.at = 0)
  } else if (q.state === 'gust') {
    // up it goes, and one of them with it
    k.isMoving = true
    k.z = Math.min(30, q.at * 26)
    k.x = clamp(k.x + q.wind * 42 * dt, 14, s.w - 14)
    z = s.h - 16
    if (q.at > 2.6) {
      loosen(s)
      k.z = 0
      set(k, 'fall')
      spray(s, 6, k.x, 4, ['#8CC26A', '#6FAE5A'])
      return
    }
  } else {
    const u = Math.min(1, q.at / 2.5)
    x = k.x + q.wind * (64 - 52 * u)
    z = 80 - 64 * u
    if (u === 1) {
      s.kite = null
      set(k, 'cheer')
      if (other.act === 'watch') rest(other)
      return
    }
  }
  // below the chat's words, where there are some
  for (const t of texts) if (x > t.x - 12 && x < t.x + t.w + 12 && z > t.z - 14 && z < t.z + t.h + 14) z = Math.max(44, t.z - 14)
  q.vx += ((x - q.x) * 14 - q.vx * 5) * dt
  q.vz += ((z - q.z) * 14 - q.vz * 5) * dt
  q.x = clamp(q.x + q.vx * dt, 8, s.w - 8)
  q.z = clamp(q.z + q.vz * dt, 0, s.h - 10)
}

// ---------------------------------------------------------------- the flowers

const startGarden = (s: Meadow) => {
  const beds: number[] = []
  // the oldest that bloomed make room
  while (s.flowers.length > MOST - 3) {
    const old = s.flowers.find(f => f.grow >= 1) ?? s.flowers[0]!
    s.flowers = s.flowers.filter(f => f !== old)
    spray(s, 4, old.x, 16, [PETALS[old.kind]!])
  }
  for (let i = 0; i < 80 && beds.length < 3; i++) {
    const x = Math.round(rnd(40, s.w - 40) / P) * P
    if (![...s.flowers.map(f => f.x), ...beds].some(o => Math.abs(o - x) < 24)) beds.push(x)
  }
  if (!beds.length) return false
  s.beds = beds
  set(s.kids[0]!, 'dig')
  set(s.kids[1]!, 'water')
  return true
}
const stepGarden = (s: Meadow, dt: number) => {
  for (const f of s.flowers) if (f.isWet) f.grow = Math.min(1, f.grow + dt / (s.mood === 'work' ? 45 : 240))
  if (!s.beds) return
  const [digger, waterer] = s.kids as [Kid, Kid]
  const dry = s.flowers.find(f => !f.isWet)
  if (digger.act === 'dig' && !digger.mime && s.beds.length) {
    if (!goTo(s, digger, s.beds[0]! - 10, dt)) digger.at = 0
    else {
      digger.way = 1
      if (digger.at > 1.8) {
        s.flowers.push({ x: s.beds.shift()!, grow: 0.05, kind: Math.floor(Math.random() * PETALS.length), isWet: false })
        digger.at = 0
      }
    }
  } else digger.isMoving = false
  if (waterer.act === 'water' && !waterer.mime && dry) {
    if (!goTo(s, waterer, dry.x + 14, dt)) waterer.at = 0
    else {
      waterer.way = -1
      if (waterer.at > 1.8) (dry.isWet = true), (dry.grow = Math.max(dry.grow, 0.22)), (waterer.at = 0)
    }
  } else waterer.isMoving = false
  if ((!s.beds.length && s.flowers.every(f => f.isWet)) || !s.kids.some(k => k.act === 'dig' || k.act === 'water')) {
    s.beds = null
    for (const k of s.kids) if (k.act === 'dig' || k.act === 'water') set(k, 'cheer')
  }
}
const tend = (s: Meadow, f: Flower) => {
  if (f.grow >= 1) {
    s.flowers = s.flowers.filter(o => o !== f)
    return spray(s, 9, f.x, 18, [PETALS[f.kind]!, '#FFFFFF'], 170)
  }
  f.isWet = true
  f.grow = Math.min(1, f.grow + 0.2)
  spray(s, 7, f.x, 20, ['#6A9BCC', '#A9CBEA'], 40)
}

// ---------------------------------------------------------------- what Claude is at

const CAN: Act[] = ['rest', 'stroll', 'play', 'watch', 'dig', 'water', 'rake', 'sculpt', 'duel', 'shelter', 'cheer', 'sulk']
const TAKES = { hooray: 2.4, slip: 2.4, wave: 4.5 }
export const setMood = (s: Meadow, mood: Mood) => {
  if (s.mood === mood) return
  s.mood = mood
  if (mood !== 'ask') for (const k of s.kids) {
    if (k.due?.what === 'wave') k.due = null
    if (k.mime?.what === 'wave') k.mime = null
  }
}
export const cueIn = (s: Meadow, cue: Cue) => {
  const due = (k: Kid, what: Mime['what'], seconds: number) => (k.due = { what, until: s.time + seconds })
  if (cue === 'done') for (const k of s.kids) due(k, 'hooray', 20)
  if (cue === 'ask') {
    s.askAt = s.time + 30
    for (const k of s.kids) due(k, 'wave', 20)
  }
  if (cue === 'fail' && s.time > s.slipAt) {
    s.slipAt = s.time + 20
    const k = s.kids.filter(o => CAN.includes(o.act))
    if (k.length) due(k[Math.floor(Math.random() * k.length)]!, 'slip', 5)
  }
}
const stepMime = (s: Meadow, k: Kid, dt: number) => {
  if (k.due && s.time > k.due.until) k.due = null
  if (k.due && !k.mime && CAN.includes(k.act)) (k.mime = { what: k.due.what, at: 0 }), (k.due = null), (k.isMoving = false)
  if (!k.mime) return
  k.mime.at += dt
  const { what, at } = k.mime
  k.z = what === 'hooray' ? Math.abs(11 * Math.sin(at * 7)) : what === 'slip' && at < 0.4 ? 13 * Math.sin((at / 0.4) * Math.PI) : 0
  if (at > TAKES[what]) (k.mime = null), (k.z = 0)
}

// ---------------------------------------------------------------- all of it

const free = (s: Meadow) => {
  s.match = s.beds = s.pile = s.site = s.duel = s.crab = null
  endRain(s)
  clearBees(s)
  loosen(s)
  for (const k of s.kids) (k.mime = null), rest(k)
}
const start = (s: Meadow, what: Game) => (what === 'ball' ? startMatch(s) : what === 'kite' ? startKite(s) : what === 'castle' ? startCastle(s) : what === 'leaves' ? startLeaves(s) : what === 'splash' ? startSplash(s) : what === 'crab' ? startCrab(s) : what === 'rain' ? startRain(s) : what === 'bees' ? startBees(s) : startGarden(s))
/** this one now, whatever they are at */
export const show = (s: Meadow, what: Game) => {
  free(s)
  s.kite = null
  if (s.held === 'kite') s.held = null
  s.isActive = start(s, what)
  return s.isActive
}
const LASTS: Partial<Record<Act, number>> = { kick: 0.3, dive: 0.9, cheer: 1.9, sulk: 1.9, fall: 1.7, lob: 0.35, flinch: 0.6 }
const stepKid = (s: Meadow, k: Kid, dt: number) => {
  stepMime(s, k, dt)
  if (k.mime) return
  k.at += dt
  if (k.act === 'cheer') k.z = Math.max(0, 9 * Math.sin(k.at * 9))
  const lasts = LASTS[k.act]
  if (lasts !== undefined && k.at > lasts) {
    // back to what it was at
    k.z = 0
    if (s.match && !s.match.isOver) set(k, 'play')
    else if (s.beds) set(k, k.id ? 'water' : 'dig')
    else if (s.pile) set(k, 'rake')
    else if (s.site) set(k, 'sculpt')
    else if (s.duel) set(k, 'duel')
    else if (s.crab && s.crab.state !== 'leave' && s.crab.state !== 'dig') set(k, 'fight')
    else if (s.rain?.isOn) set(k, 'puddle'), (k.goal = 1)
    else if (s.queen && s.queen.state !== 'leave' && s.queen.state !== 'fallen') set(k, k.id ? 'mist' : 'net')
    else rest(k)
  }
  if (k.act === 'rest' && k.at > k.wait && s.kite) (k.goal = clamp(k.x + rnd(-160, 160), 20, s.w - 20)), set(k, 'stroll')
  if (k.act === 'stroll' && goTo(s, k, k.goal, dt, 44)) rest(k)
}

export const step = (s: Meadow, dt: number, isMoving = true, texts: Area[] = []) => {
  s.time += dt
  if (s.hand && s.last) {
    const u = Math.min(1, dt * 18)
    s.speed.x += ((s.hand.x - s.last.x) / dt - s.speed.x) * u
    s.speed.z += ((s.hand.z - s.last.z) / dt - s.speed.z) * u
    // a hand brushing past kicks the ball along
    const b = s.ball
    if (s.hasBall && s.held === null && Math.abs(s.hand.x - s.last.x) > 1 && Math.hypot(s.hand.x - b.x, s.hand.z - b.z - R) < 13) (b.vx = clamp(s.speed.x * 0.8, -330, 330)), (b.vz = Math.max(b.vz, 60))
  }
  s.last = s.hand && { ...s.hand }
  if (s.isActive && isMoving) {
    if (s.mood === 'ask' && s.time > s.askAt) cueIn(s, 'ask')
    for (const k of s.kids) stepKid(s, k, dt)
    stepMatch(s, dt)
    stepKite(s, dt, texts)
    stepLeaves(s, dt)
    stepCastle(s, dt)
    stepDuel(s, dt)
    stepCrab(s, dt)
    const isDone = !s.match && !s.beds && !s.pile && !s.site && !s.duel && !s.crab && !s.rain?.isOn && !s.queen && (!s.kite || s.kite.state === 'loose')
    if (isDone && s.kids.every(k => (k.act === 'rest' || k.act === 'stroll' || k.act === 'watch') && !k.mime)) s.isActive = false
  } else if (s.kite) stepKite(s, dt, texts) // it is still blowing away
  stepGarden(s, dt)
  stepWave(s, dt)
  stepRain(s, dt)
  stepBees(s, dt, texts)
  stepShots(s, dt)
  if (s.hasBall) stepBall(s, dt)
  for (const c of s.bits) (c.vz -= 300 * dt), (c.x += c.vx * dt), (c.z = Math.max(0, c.z + c.vz * dt)), (c.left -= dt)
  s.bits = s.bits.filter(c => c.left > 0)
}
/** something moves that wants every frame */
export const isBusy = (s: Meadow) => s.held !== null || s.bits.length > 0 || s.kite !== null || s.wave !== null || s.shots.length > 0 || s.rain !== null || s.queen !== null || s.bees.length > 0 || (s.hasBall && (s.ball.vx !== 0 || s.ball.z > 0))

export const resize = (s: Meadow, w: number, h: number) => {
  free(s)
  s.kite = null
  s.held = null
  s.shots = []
  s.wave = null
  s.rain = null
  for (const o of [...s.kids, ...s.flowers, ...s.castles, s.ball]) o.x = Math.round((o.x * w) / s.w / P) * P
  s.w = w
  s.h = h
}

// ---------------------------------------------------------------- the pointer

/** true when it took hold of something here, or pressed it */
export const pointerDown = (s: Meadow, x: number, z: number): boolean => {
  s.hand = { x, z }
  s.last = { x, z }
  s.speed = { x: 0, z: 0 }
  if (s.hasBall && Math.hypot(x - s.ball.x, z - s.ball.z - R) < 12) return (s.held = 'ball'), true
  const q = s.kite
  if (q && q.at >= 0 && q.state !== 'loose' && q.state !== 'gust' && Math.hypot(x - q.x, z - q.z) < 18) {
    s.held = 'kite'
    q.state = 'fly'
    return true
  }
  if (reach(s, x, z) || pokeBees(s, x, z)) return true
  const f = s.flowers.find(o => Math.abs(o.x - x) < 9 && z > 0 && z < 30)
  if (f) tend(s, f)
  return f !== undefined
}
export const pointerUp = (s: Meadow) => {
  const was = s.held
  s.held = null
  if (was === 'balloon') letFly(s)
  else if (was === 'hive') tossHive(s)
  else if (was === 'ball') {
    s.ball.vx = clamp(s.speed.x, -650, 650)
    s.ball.vz = clamp(s.speed.z, -300, 420)
    s.ball.isThrown = Math.hypot(s.ball.vx, s.ball.vz) > 200
  } else if (was === 'kite' && s.kite) {
    // let go of: off it flies
    const k = s.kids[s.kite.by]!
    loosen(s)
    k.z = 0
    set(k, 'sulk')
  }
}
// ---------------------------------------------------------------- how it looks

const CAPS: Record<string, string>[] = [
  { o: '#D97757', d: '#B4583A', k: '#1C1B1A', r: '#E0524A', w: '#A93A34', b: '#6A9BCC' },
  { o: '#D97757', d: '#B4583A', k: '#1C1B1A', r: '#4F6FA8', w: '#38507D', b: '#E8B33A' },
]
export type Part = readonly [x: number, y: number, w: number, h: number, color: string]
export const boxes = (parts: readonly Part[], way = 1): Rect[] => parts.map(([x, y, w, h, color], i) => ({ key: `${i}`, x: (way > 0 ? x : -x - w) * P, y: y * P, w: w * P, h: h * P, color }))
const partsOf = (rows: readonly string[], tones: Record<string, string>): Part[] => {
  const out: Part[] = []
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      let n = 1
      while (x + n < row.length && row[x + n] === row[x]) n += 1
      const color = tones[row[x]!]
      if (color) out.push([x - Math.floor(row.length / 2), y - rows.length, n, 1, color])
      x += n
    }
  })
  return out
}
export const put = (s: Meadow, key: string, x: number, z: number, kids: Rect[], ground = s.groundAt(x)): Rect => ({ key, x: Math.round(x / P) * P, y: Math.round((s.h - z - ground) / P) * P, w: 0, h: 0, kids })

const known = new Map<string, Rect[]>()
const spriteOf = (pose: Pose, way: number, id: number): Rect[] => {
  const name = `${pose}${way}${id}`
  let out = known.get(name)
  if (!out) {
    // a cap has no bobble, and a shirt no loose end
    const rows = (POSES[pose] as string[]).map(row => (/^\.+ww\.+$/.test(row) ? row.replace('ww', '..') : row.replace('..nnb', '...bb')))
    out = boxes(partsOf(rows, CAPS[id]!), way)
    known.set(name, out)
  }
  return out
}
const poseOf = (s: Meadow, k: Kid): Pose => {
  const beat = Math.floor((k.mime?.at ?? s.time) * 6) % 2 === 0
  if (k.mime) {
    if (k.mime.what === 'hooray') return 'cheer'
    if (k.mime.what === 'slip') return k.mime.at < 0.4 ? 'sled' : 'prone'
    return k.id === 0 ? 'liftA' : beat ? 'waveA' : 'waveB'
  }
  switch (k.act) {
    case 'kick': return 'pushA'
    case 'dive': return 'prone'
    case 'cheer': return 'cheer'
    case 'sulk': return 'sulk'
    case 'fall': return k.at < 1.1 ? 'fallen' : 'sit'
    case 'kite': return k.z > 2 ? (beat ? 'liftA' : 'liftB') : k.isMoving ? (beat ? 'walkA' : 'walkB') : 'waveB'
    case 'dig': return k.isMoving ? (beat ? 'walkA' : 'walkB') : beat ? 'bend' : 'stand'
    case 'rake': return k.isMoving ? (beat ? 'pushA' : 'pushB') : beat ? 'waveB' : 'stand'
    case 'dash': return beat ? 'walkA' : 'walkB'
    case 'leap': return k.at < 0.3 ? 'liftA' : 'prone'
    case 'buried': return 'stand'
    case 'shelter': return k.isMoving ? (beat ? 'walkA' : 'walkB') : k.id ? 'stand' : 'liftA'
    case 'puddle': return k.z > 0 ? 'cheer' : beat ? 'walkA' : 'walkB'
    case 'net':
    case 'mist':
    case 'duel':
    case 'fight': return k.isMoving ? (beat ? 'walkA' : 'walkB') : beat ? 'stand' : 'bend'
    case 'lob': return k.at < 0.15 ? 'liftA' : 'pushA'
    case 'flinch': return 'splat'
    case 'caught': return beat ? 'liftA' : 'liftB'
    case 'tossed': return Math.floor(k.at * 8) % 2 ? 'prone' : 'fallen'
    case 'sculpt': return k.isMoving ? (beat ? 'walkA' : 'walkB') : Math.floor(s.time * 3 + k.id) % 2 ? 'bend' : 'stand'
    case 'rest': return s.time % 4 < 0.25 ? 'blink' : 'sit'
    default: return k.isMoving ? (beat ? 'walkA' : 'walkB') : 'stand'
  }
}
const CAN_PARTS: Part[] = [[6, -6, 4, 4, '#6A9BCC'], [10, -5, 2, 1, '#6A9BCC'], [12, -6, 1, 2, '#8FB6DD'], [7, -7, 2, 1, '#4F6FA8']]
const drawKid = (s: Meadow, k: Kid): Rect => {
  if (k.act === 'buried') {
    // the cap alone, wriggling
    const sunk = 6 + (Math.floor(k.at * 8) % 2)
    return put(s, `kid${k.id}`, k.x, 0, spriteOf('stand', k.way, k.id).map(r => ({ ...r, y: r.y + sunk * P })).filter(r => r.y < 0))
  }
  const kids = [...spriteOf(poseOf(s, k), k.way, k.id)]
  const add = (parts: Part[]) => kids.push(...boxes(parts, k.way).map((r, i) => ({ ...r, key: `t${i}` })))
  if (k.act === 'water' && !k.mime) {
    add(CAN_PARTS)
    if (!k.isMoving && s.flowers.some(f => !f.isWet)) kids.push(...boxes([0, 1, 2].map((i): Part => [13 + (i % 2), -4 + ((Math.floor(s.time * 12) + i * 2) % 5), 1, 1, '#A9CBEA']), k.way).map((r, i) => ({ ...r, key: `d${i}` })))
  }
  if (k.act === 'dig' && !k.mime) add([[7, -8, 1, 6, '#7A5A45'], [6, -2, 3, 2, '#8F8B84']])
  if (k.act === 'rake' && !k.mime && s.pile?.phase === 'rake') add([[7, -9, 1, 8, '#7A5A45'], [6, -1, 5, 1, '#8F8B84'], [6, 0, 1, 1, '#8F8B84'], [8, 0, 1, 1, '#8F8B84'], [10, 0, 1, 1, '#8F8B84']])
  if (k.act === 'fight' && !k.mime && k.id === 0) add([[6, -7, 6, 2, '#6FAE5A'], [12, -7, 2, 1, '#F5C26B'], [7, -9, 3, 2, '#A9CBEA'], [7, -5, 2, 2, '#4F7F40']])
  if (!k.mime) add(toolOf(s, k))
  if (k.mime?.what === 'wave' && k.id === 0) signOf().forEach((r, i) => kids.push({ ...r, key: `s${i}` }))
  return put(s, `kid${k.id}`, k.x, k.z, kids)
}

const BLOOMS: { rows: string[]; stem: number }[] = [
  { rows: ['r.r.r', 'rrrrr', 'rrrrr', '.rrr.'], stem: 6 }, // tulip
  { rows: ['.yyy.', 'yykyy', 'ykkky', 'yykyy', '.yyy.'], stem: 8 }, // sunflower
  { rows: ['.v.v.', 'vvyvv', '.yyy.', 'vvyvv', '.v.v.'], stem: 5 }, // daisy
]
const TONES: Record<string, string> = { r: '#E0524A', y: '#F5C26B', k: '#5A4030', v: '#C58BD6' }
const drawFlower = (s: Meadow, f: Flower, i: number): Rect => {
  const { rows, stem } = BLOOMS[f.kind]!
  const parts: Part[] = [[-2, -1, 4, 1, f.isWet ? '#5A4030' : '#8A6A50']]
  if (f.grow > 0.15) {
    const tall = Math.max(2, Math.round(stem * Math.min(1, f.grow / 0.8)))
    parts.push([0, -tall, 1, tall, '#4F7F40'])
    if (tall > 2) parts.push([1, -3, 2, 1, '#6FAE5A'], [-2, -Math.min(4, tall), 2, 1, '#6FAE5A'])
    if (f.grow >= 1) parts.push(...partsOf(rows, TONES).map(([x, y, w, h, c]): Part => [x, y - tall, w, h, c]))
    else if (f.grow > 0.55) parts.push([-1, -tall - 2, 3, 2, PETALS[f.kind]!])
  }
  return put(s, `flower${i}`, f.x, 0, boxes(parts))
}

const drawBall = (s: Meadow): Rect => {
  const { ball: b } = s
  const parts: Part[] = [[-2, -6, 4, 6, '#FFFFFF'], [-3, -5, 6, 4, '#FFFFFF'], [-2, -1, 4, 1, '#B3C0D6']]
  const turn = (Math.round((b.angle / Math.PI) * 4) * Math.PI) / 4
  for (const a of [0, 2.1, 4.2]) parts.push([Math.round(Math.cos(turn + a) * 1.8 - 0.5), Math.round(Math.sin(turn + a) * 1.8 - 3.5), 1, 1, '#1C1B1A'])
  parts.push([-1, -4, 2, 2, '#3D3D3A'])
  return put(s, 'ball', b.x, b.z, boxes(parts))
}

const drawGoal = (s: Meadow, m: Match, i: number): Rect => {
  const tall = Math.max(1, Math.round((GOAL / P) * clamp(m.up, 0, 1)))
  const parts: Part[] = []
  for (let y = 3; y < tall; y += 3) parts.push([1, -y, 11, 1, '#5F6B80'])
  for (let x = 3; x < 12; x += 3) parts.push([x, -tall, 1, tall, '#5F6B80'])
  parts.push([0, -tall, 1, tall, '#FFFFFF'], [0, -tall, 12, 1, '#FFFFFF'], [12, -tall, 1, tall, '#B3C0D6'])
  // what its owner has scored, in the colour of the cap
  if (m.up === 1) for (let n = 0; n < ENOUGH; n++) parts.push([1 + n * 4, -tall - 4, 3, 2, n < m.goals[i]! ? CAPS[i]!.r! : '#4A5160'])
  return put(s, `goal${i}`, m.own[i]!, 0, boxes(parts, -faceOf(m, i)))
}

const drawKite = (s: Meadow, q: Kite): Rect[] => {
  const out: Rect[] = []
  const k = s.kids[q.by]!
  const ground = s.groundAt(k.x) // one for all of it, or the string would be as bumpy
  const [hx, hz] = [k.x + k.way * 12, k.z + 16]
  if (q.state !== 'loose') {
    // the string, sagging a little
    const n = 14
    for (let i = 1; i < n; i++) {
      const u = i / n
      out.push(put(s, `line${i}`, hx + (q.x - hx) * u, hz + (q.z - hz) * u - Math.sin(u * Math.PI) * 6, [{ key: '0', x: 0, y: 0, w: P, h: P, color: '#B3C0D6' }], ground))
    }
  }
  const parts: Part[] = []
  for (let y = -5; y <= 5; y++) {
    const half = y < 0 ? 5 + y : Math.round((5 - y) * 0.9)
    parts.push([-half, y, half || 1, 1, y < 0 ? '#E0524A' : '#F5C26B'])
    if (half) parts.push([0, y, half, 1, y < 0 ? '#F5C26B' : '#E0524A'])
  }
  for (const i of [1, 2, 3]) parts.push([Math.round(Math.sin(s.time * 5 + i) * 1.5) - q.wind * i - 1, 5 + i * 2, 2, 1, i % 2 ? '#6A9BCC' : '#F5C26B'])
  out.push(put(s, 'kite', q.x, q.z, boxes(parts), ground))
  return out
}

/** all of it; `hasFlies`: butterflies by day, fireflies by night */
export const drawMeadow = (s: Meadow, hasFlies: boolean): Rect[] => {
  const out: Rect[] = []
  for (const i of [0, 1, 2]) {
    if (!hasFlies || (!s.isNight && i === 2)) continue
    const x = s.w * (0.5 + 0.44 * Math.sin(s.time * 0.05 * (i + 1) + i * 2.4))
    const z = 22 + 9 * Math.sin(s.time * 0.9 + i * 2)
    const isOpen = Math.floor(s.time * 6 + i) % 2 === 0
    if (!s.isNight) out.push(put(s, `fly${i}`, x, z, boxes(isOpen ? [[-2, -1, 2, 2, PETALS[i + 1]!], [1, -1, 2, 2, PETALS[i + 1]!], [0, -1, 1, 2, '#5A4030']] : [[-1, -2, 1, 2, PETALS[i + 1]!], [0, -1, 1, 2, '#5A4030']])))
    else if (Math.sin(s.time * 1.6 + i * 2) > -0.3) out.push(put(s, `fly${i}`, x, z, boxes([[0, 0, 1, 1, '#FFE08A']])))
  }
  out.push(...drawPuddles(s), ...drawBucket(s), ...drawYard(s))
  if (s.match) out.push(drawGoal(s, s.match, 0), drawGoal(s, s.match, 1))
  s.flowers.forEach((f, i) => out.push(drawFlower(s, f, i)))
  if (s.kite) out.push(...drawKite(s, s.kite))
  if (s.isActive) for (const k of s.kids) out.push(drawKid(s, k))
  if (s.hasBall) out.push(drawBall(s))
  out.push(...drawFight(s), ...drawSpring(s))
  s.bits.forEach((c, i) => out.push(put(s, `bit${i}`, c.x, c.z, [{ key: '0', x: 0, y: -P, w: P, h: P, color: c.color }])))
  out.push(...drawWave(s))
  return out
}
