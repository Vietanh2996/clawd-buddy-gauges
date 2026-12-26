// Flung to the ground, the plough blows up. What flies off it is hot: it melts the snow it lands in, balls, snowmen and
// walls too, and whoever it lands on runs about on fire and then rolls in the snow till it is out.
import { flattenTent } from './snow-tent'
import { free, tip } from './snow-extras'
import { spriteOf, turn, type Kid } from './snow-kids'
import { G, around, burst, cut, depthAt, heap, radius, spray, type Rect, type Sim } from './snow-sim'

type Spark = { x: number; z: number; vx: number; vz: number }
type Puff = { x: number; z: number; at: number; isSmoke: boolean }
type Scrap = { x: number; z: number; vx: number; vz: number; at: number; kind: 'wheel' | 'blade' | 'lamp' }
type Driver = { x: number; z: number; vx: number; vz: number; at: number; way: number; state: 'up' | 'stuck' | 'off' }
export type Boom = { x: number; z: number; at: number; sparks: Spark[]; puffs: Puff[]; scraps: Scrap[]; driver: Driver | null }

const REACH = 52 // the bang itself knocks over whoever is this near
const HOT = 0.4 // the share of a ball one spark melts, and as much again as a small ball
const some = (lo: number, hi: number) => lo + Math.random() * (hi - lo)

const puff = (s: Sim, n: number, x: number, z: number, isSmoke = false) => {
  for (let i = 0; i < n && s.boom && s.boom.puffs.length < 40; i++) s.boom.puffs.push({ x: x + some(-6, 6), z: z + some(0, 8), at: -some(0, 0.3), isSmoke })
}

export const explode = (s: Sim, x: number) => {
  const z = depthAt(s, x)
  // twice as many to the sides as up
  const sparks = Array.from({ length: 18 }, (_, i) => ({ x, z: z + 16, vx: (i % 2 ? 1 : -1) * some(40, 330), vz: some(110, 330) }))
  const scraps = (['wheel', 'wheel', 'blade', 'lamp'] as const).map((kind, i) => ({ x, z: z + 12, vx: (i % 2 ? 1 : -1) * some(70, 170), vz: some(190, 300), at: 0, kind }))
  const to = x > s.w / 2 ? -1 : 1
  s.boom = { x, z, at: 0, sparks, puffs: [], scraps, driver: { x, z: z + 24, vx: to * some(30, 80), vz: 370, at: 0, way: to, state: 'up' } }
  puff(s, 12, x, z + 14, true)
  around(s, x, 30, i => cut(s, i, 2 + ((i - x) / 9) ** 2))
  spray(s, 16, x, z + 8, 0, 190, 260)
  for (const q of s.walls) if (Math.abs(q.x - x) < REACH) q.left = 0
  if (s.tent && Math.abs(s.tent.x - x) < REACH) flattenTent(s, s.tent.x - x > 0 ? 1 : -1)
  for (const v of [...s.visitors]) if (Math.abs(v.x - x) < REACH && (v.state === 'look' || v.state === 'walk' || v.state === 'slide' || v.state === 'shoved')) tip(s, v, v.x - x)
  for (const k of s.kids) {
    if (k.act === 'rolled') continue
    if (Math.abs(k.x - x) < REACH) {
      free(s, k)
      k.way = k.x > x ? -1 : 1
      turn(k, 'fall')
    } else k.due = { what: 'hooray', until: s.time + 9 }
  }
}

// ---------------------------------------------------------------- on fire

const SAFE: Kid['act'][] = ['rolled', 'flat', 'burn', 'tumble']
const RUN = 1.9 // seconds it runs about
const ROLL = 1.7 // and rolls

// where a spark is after this step, and what is there; true when it is spent
const lands = (s: Sim, q: Spark, dt: number) => {
  const wide = Math.abs(q.vx) * dt
  const k = s.kids.find(o => !SAFE.includes(o.act) && Math.abs(o.x - q.x) < 9 + wide && q.z < depthAt(s, o.x) + o.z + 23)
  if (k) {
    free(s, k)
    k.way = Math.sign(q.vx) || 1
    turn(k, 'burn')
    return true
  }
  const v = s.visitors.find(o => (o.state === 'walk' || o.state === 'look' || o.state === 'slide' || o.state === 'down') && Math.abs(o.x - q.x) < 7 + wide && q.z < depthAt(s, o.x) + (o.isChick ? 14 : 20))
  if (v) {
    Object.assign(v, { state: 'burn', at: 0, z: 0, way: Math.sign(q.vx) || 1 })
    return true
  }
  const wall = s.walls.find(o => Math.abs(o.x - q.x) < 8 + wide && q.z < depthAt(s, o.x) + Math.ceil(o.left) * 4)
  if (wall) {
    wall.left = Math.ceil(wall.left) - 3
    puff(s, 4, wall.x, q.z)
    return true
  }
  const b = s.balls.find(o => Math.hypot(o.x - q.x, o.z - q.z) < radius(o) + 3 + wide / 2)
  if (b) {
    b.melt = (b.melt ?? 0) + b.mass * HOT + 260
    puff(s, 3, q.x, q.z)
    return true
  }
  if (q.x < 0 || q.x > s.w) return q.z < -s.below
  if (q.z > depthAt(s, q.x)) return false
  around(s, q.x, 9, i => cut(s, i, Math.max(1, s.depth[i]! - 9 * (1 - ((i - q.x) / 10) ** 2))))
  puff(s, 3, q.x, depthAt(s, q.x))
  return true
}

/** the two parts of it, for a small Clawd; the penguins do the same */
export const burning = (s: Sim, k: Kid, dt: number) => {
  if (k.act === 'burn') {
    dash(s, k, 112, dt)
    if (k.at > RUN) turn(k, 'tumble')
    return
  }
  rollOut(s, k, dt)
  if (k.at > ROLL) turn(k, 'sulk')
}

/** to and fro in a fright, back at the ends of the field */
export const dash = (s: Sim, k: { x: number; way: number; at: number }, speed: number, dt: number) => {
  if ((k.x < 24 && k.way < 0) || (k.x > s.w - 24 && k.way > 0) || Math.floor(k.at / 0.7) !== Math.floor((k.at - dt) / 0.7)) k.way = k.x < 40 ? 1 : k.x > s.w - 40 ? -1 : -k.way
  k.x += k.way * speed * dt
  if (Math.random() < 9 * dt) puff(s, 1, k.x - k.way * 8, depthAt(s, k.x) + 22, true)
}

export const rollOut = (s: Sim, k: { x: number; way: number; at: number }, dt: number) => {
  k.x = Math.min(s.w - 18, Math.max(18, k.x + k.way * 34 * dt))
  around(s, k.x, 11, i => cut(s, i, 4, Math.min(1, 3 * dt)))
  if (Math.random() < 14 * dt) puff(s, 1, k.x, depthAt(s, k.x) + 4)
  if (Math.random() < 8 * dt) spray(s, 1, k.x, depthAt(s, k.x) + 4, -k.way * 30, 80, 80)
}

export const isAlight = (k: { act?: string; state?: string; at: number }) => {
  const now = k.act ?? k.state
  return now === 'burn' || (now === 'tumble' && k.at < ROLL * 0.6)
}

export const ENDS = { run: RUN, roll: ROLL }

/** flames over a sprite `tall` art pixels high */
export const flamesOn = (s: Sim, tall: number, isLow: boolean): Rect[] => {
  const beat = Math.floor(s.time * 11) % 3
  const y = isLow ? -tall + 2 : -tall - 1
  const parts: [number, number, number, number, string][] = isLow
    ? [[-4 + beat, y, 3, 2, '#F07F2E'], [2 - beat, y - 1, 2, 2, '#F5A623']]
    : [[-4, y, 8, 2, '#E0524A'], [-3, y - 2, 6, 2, '#F07F2E'], [-3 + beat, y - 4, 2, 2, '#F5A623'], [2 - beat, y - 5, 1, 3, '#F5A623'], [-1, y, 3, 1, '#FFE08A'], [-6, y + 4 + beat, 1, 3, '#F07F2E'], [5, y + 6 - beat, 1, 3, '#F07F2E']]
  return parts.map(([x, top, w, h, color], i) => ({ key: `flame${i}`, x: x * G, y: top * G, w: w * G, h: h * G, color }))
}

// ---------------------------------------------------------------- time

const FALL = 420

export const stepBoom = (s: Sim, dt: number) => {
  // (a ball goes on melting, whatever became of the rest)
  for (const b of [...s.balls]) {
    if (!b.melt) continue
    const off = Math.min(b.melt, b.mass, 1100 * dt)
    b.mass -= off
    b.melt -= off
    if (Math.random() < 9 * dt) puff(s, 1, b.x, b.z + radius(b) * 0.6)
    // nothing much left of it: the water is gone, and what stood on it comes down
    if (b.mass < 200 || b.melt <= 0) {
      const isGone = b.mass < 200
      b.melt = 0
      if (isGone) burst(s, b)
    }
  }
  const q = s.boom
  if (!q) return
  q.at += dt
  for (const o of [...q.sparks, ...q.scraps]) {
    o.vz -= FALL * dt
    o.x += o.vx * dt
    o.z += o.vz * dt
  }
  q.sparks = q.sparks.filter(o => !lands(s, o, dt))
  for (const o of q.scraps) {
    o.at += dt
    const ground = o.x > 0 && o.x < s.w ? depthAt(s, o.x) : -999
    if (o.z > ground) continue
    if (o.vz < -90) spray(s, 3, o.x, ground + 1, 0, 70, 80)
    o.z = ground
    o.vz = o.vz < -90 ? o.vz * -0.35 : 0
    o.vx *= o.kind === 'wheel' ? 1 - 0.9 * dt : 0.2
  }
  q.scraps = q.scraps.filter(o => o.at < 5 && o.z > -s.below)
  for (const o of q.puffs) (o.at += dt), (o.z += (o.at > 0 ? 24 : 0) * dt)
  q.puffs = q.puffs.filter(o => o.at < 1.1)
  const d = q.driver
  if (d) {
    d.at += dt
    if (d.state === 'up') {
      d.vz -= FALL * dt
      d.x = Math.min(s.w - 24, Math.max(24, d.x + d.vx * dt))
      d.z += d.vz * dt
      if (d.z < depthAt(s, d.x)) {
        d.state = 'stuck'
        d.at = 0
        heap(s, d.x, 16, 90)
        spray(s, 9, d.x, depthAt(s, d.x), 0, 110, 130)
      }
    } else if (d.state === 'stuck') {
      if (d.at > 2.2) (d.state = 'off'), (d.at = 0), (d.way = d.x < s.w / 2 ? -1 : 1)
    } else {
      d.x += d.way * 92 * dt
      if (d.x < -16 || d.x > s.w + 16) q.driver = null
    }
  }
  if (!q.driver && !q.sparks.length && !q.scraps.length && !q.puffs.length && q.at > 1.5) s.boom = null
}

// ---------------------------------------------------------------- how it looks

const LETTERS: Record<string, string[]> = { B: ['##.', '#.#', '##.', '#.#', '##.'], O: ['###', '#.#', '#.#', '#.#', '###'], M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'], '!': ['#', '#', '#', '.', '#'] }

/** behind the snow: the driver, and the scraps */
export const drawWreckage = (s: Sim, q: Boom): Rect[] => {
  const out: Rect[] = []
  q.scraps.forEach((o, i) => {
    const parts: [number, number, number, number, string][] =
      o.kind === 'wheel' ? [[-2, -6, 4, 6, '#1C1B1A'], [-3, -5, 6, 4, '#1C1B1A'], [-1, -4, 2, 2, '#BFC4CC']] : o.kind === 'blade' ? [[-4, -2, 9, 2, '#8F8B84'], [-4, -3, 1, 1, '#8F8B84'], [0, -2, 2, 1, '#E8B33A']] : [[-1, -2, 3, 2, '#E0524A'], [-1, -1, 3, 1, '#C0631A']]
    const sunk = Math.max(0, o.at - 3.4) * 9
    out.push({ key: `scrap${i}`, x: Math.round(o.x / G) * G, y: Math.round((s.h - o.z + sunk) / G) * G + G, w: 0, h: 0, kids: parts.map(([x, y, w, h, color], j) => ({ key: `${j}`, x: x * G, y: y * G, w: w * G, h: h * G, color })) })
  })
  const d = q.driver
  if (d) {
    const ground = d.x > 0 && d.x < s.w ? depthAt(s, d.x) : 4
    const pose = d.state === 'up' ? (Math.floor(d.at * 7) % 2 ? 'fallen' : 'sled') : d.state === 'stuck' ? 'fallen' : Math.floor(d.at * 9) % 2 ? 'liftA' : 'liftB'
    const z = d.state === 'up' ? d.z : ground - (d.state === 'stuck' ? 9 : 0)
    // head down in it, it kicks
    const kick = d.state === 'stuck' && Math.floor(d.at * 6) % 2 ? G : 0
    out.push({ key: 'driver', x: Math.round(d.x / G) * G + kick, y: Math.round((s.h - z) / G) * G + G, w: 0, h: 0, kids: spriteOf(pose, d.way, 2) })
  }
  return out
}

/** and before all of it: the bang, smoke, steam, and sparks */
export const drawBoom = (s: Sim, q: Boom): Rect => {
  const kids: Rect[] = []
  const put = (x: number, y: number, w: number, h: number, color: string) => kids.push({ key: `${kids.length}`, x: x * G, y: y * G, w: w * G, h: h * G, color })
  const at = (x: number, z: number): [number, number] => [Math.round(x / G), -Math.round(z / G)]
  const [cx, cy] = at(q.x, q.z)
  for (const o of q.puffs) {
    if (o.at < 0) continue
    const [x, y] = at(o.x, o.z)
    const n = o.at < 0.35 ? 2 : o.at < 0.8 ? 3 : 1
    put(x - 1, y - n, n, n, o.isSmoke ? (o.at < 0.5 ? '#6B6762' : '#8F8B84') : o.at < 0.5 ? '#E3E8F0' : '#B3C0D6')
  }
  if (q.at < 0.5) {
    const big = 7 + Math.round(Math.min(1, q.at / 0.2) * 9)
    const share = q.at < 0.25 ? 0 : (q.at - 0.25) / 0.25
    for (const [part, color] of [[1, '#E0524A'], [0.8, '#F07F2E'], [0.58, '#F5A623'], [0.34, '#FFF6E0']] as const) {
      const r = Math.round(big * part * (1 - share * 0.5))
      for (let y = -r; y < 2; y++) {
        // a ragged edge
        const half = Math.round(Math.sqrt(Math.max(0, r * r - y * y))) + ((y + Math.floor(q.at * 14)) % 3 === 0 ? 1 : 0)
        if (half > 0) put(cx - half, cy + y - 2, half * 2, 1, color)
      }
    }
  }
  if (q.at < 1.2) {
    const up = Math.min(8, Math.round(q.at * 30))
    let x = Math.min(Math.round(s.w / G) - 12, Math.max(11, cx)) - 10
    for (const c of 'BOOM!') {
      const rows = LETTERS[c]!
      rows.forEach((row, y) => [...row].forEach((dot, i) => dot === '#' && put(x + i, cy - 21 - up + y, 1, 1, q.at < 0.5 ? '#FFF6E0' : '#F5A623')))
      x += rows[0]!.length + 1
    }
  }
  for (const o of q.sparks) {
    const [x, y] = at(o.x, o.z)
    const [bx, by] = at(o.x - o.vx * 0.03, o.z - o.vz * 0.03)
    put(bx, by, 1, 1, '#E0524A')
    put(x, y, 1, 1, '#FFE08A')
    put(x, y - 1, 1, 1, '#F5A623')
  }
  return { key: 'boom', x: 0, y: s.h, w: 0, h: 0, kids }
}
