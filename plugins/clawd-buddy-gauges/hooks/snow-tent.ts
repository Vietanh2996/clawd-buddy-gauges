// A tent by the fire: they put it up first, crawl in once the marshmallows are eaten, and pack it up after. And one to sleep
// in while the big Clawd does: they tuck him in, pitch it near him, and stay in there till he is up.
import { bigAt, isIdling, visitBig } from './snow-big'
import { free } from './snow-extras'
import { clearing, letGo, tidy, turn, walkTo, type Kid } from './snow-kids'
import { isRunOver } from './snow-truck'
import { G, around, ballAt, cut, depthAt, isRolled, spend, spray, type Rect, type Sim } from './snow-sim'

export type Tent = { x: number; way: number; up: number; slept: number; isPacked: boolean; left: number; isBed?: boolean; awake?: number } // way: to the fire; up: 0 to 1; left: seconds nobody saw to it; isBed: up for as long as the big one sleeps; awake: seconds he no longer does

export const ROOM = 200 // for the fire and the tent beside it
const BESIDE = 32
const NAP = 16 // seconds
const BED = 120 // room for a tent alone
const STIR = 1.2 // seconds after him they are up as well
const DROWSY = 5 // so long they nod off beside him first
const PITCH = 3.2
const HALF = 14 // of its foot, in art pixels
const TALL = 15

/** they walk to either side of it, to put it up */
export const pitchAt = (s: Sim, x: number, way: number) => {
  s.tent = { x: Math.round(x / G) * G, way, up: 0, slept: 0, isPacked: false, left: 0 }
  const line = [...s.kids].sort((p, q) => p.x - q.x)
  line.forEach((k, i) => walkTo(k, x + (i ? BESIDE : -BESIDE), 'pitch'))
}

const isAt = (k: Kid) => k.act === 'pitch' || k.act === 'sleep' || k.act === 'toast' || (k.act === 'walk' && (k.then === 'pitch' || k.then === 'sleep' || k.then === 'toast'))

/** false once there is nothing left to do at it */
export const pitch = (s: Sim, k: Kid, seat: number): boolean => {
  const t = s.tent
  if (!t) return false
  k.way = Math.sign(t.x - k.x) || 1
  if (t.isPacked || t.up < 1) return true
  if (t.isBed) return toBed(s, k)
  if (!s.fire) return false
  walkTo(k, seat, 'toast')
  return true
}

/** true when it is off to bed */
export const toBed = (s: Sim, k: Kid): boolean => {
  if (!s.tent || s.tent.isPacked || s.tent.up < 1) return false
  walkTo(k, s.tent.x, 'sleep')
  return true
}

/** down with it, and out with whoever is in there */
export const flattenTent = (s: Sim, way: number) => {
  const t = s.tent
  if (!t) return
  s.tent = null
  spray(s, 14, t.x, 14, way * 50, 110, 140)
  for (const k of s.kids) {
    if (k.act !== 'sleep' && k.act !== 'pitch' && !(k.act === 'walk' && (k.then === 'sleep' || k.then === 'pitch'))) continue
    if (k.act === 'sleep') k.x = t.x + (k.id ? 14 : -14)
    letGo(s, k)
    turn(k, 'sulk')
  }
}

const isAsleep = (s: Sim) => s.big?.stance === 'asleep'
/** in bed for as long as he sleeps, all of them: nothing of theirs moves but the z's */
export const isBedded = (s: Sim) => !!s.tent?.isBed && !s.tent.isPacked && s.kids.every(k => k.act === 'sleep')

/** out with them, and it comes down */
const pack = (s: Sim, t: Tent) => {
  t.isPacked = true
  for (const k of s.kids) {
    if (k.act === 'sleep') k.x = t.x + (k.id ? BESIDE : -BESIDE)
    else if (k.act !== 'walk' || k.then !== 'sleep') continue
    turn(k, 'pitch')
  }
}

const isTired = (k: Kid) => (isIdling(k) && k.act !== 'sulk') || (k.act === 'doze' && k.at > DROWSY)
/** he sleeps, and they have nothing on: they tuck him in once, then go to bed near him */
const turnIn = (s: Sim) => {
  const b = s.big
  if (!b || !isAsleep(s) || !s.kids.length || s.truck) return
  const t = s.tent
  if (t) {
    // one that was held up comes after
    if (t.isBed && !t.isPacked) for (const k of s.kids) if (isTired(k) && !toBed(s, k)) walkTo(k, t.x + (k.id ? BESIDE : -BESIDE), 'pitch')
    return
  }
  if (s.time < (b.bedAt ?? 0) || s.fire || s.gift || s.boom || s.party || s.visitors.length || b.out || b.feud || b.soon || !s.kids.every(isTired)) return
  if (!b.isTucked) {
    b.isTucked = true
    if (s.kids.every(k => k.act !== 'doze') && visitBig(s)) return
  }
  const near = () => Array.from({ length: 8 }, () => clearing(s, BED)).reduce((p, q) => (p === null || (q !== null && q > p) ? q : p), null)
  let a = near()
  if (a === null) {
    // what they left lying is in the way
    for (const k of s.kids) tidy(s, k)
    a = near()
  }
  b.bedAt = s.time + 8
  if (a === null) return
  for (const k of s.kids) free(s, k)
  pitchAt(s, a + BED / 2, Math.sign(bigAt(s) - a) || 1)
  s.tent!.isBed = true
}

export const stepTent = (s: Sim, dt: number) => {
  turnIn(s)
  const t = s.tent
  if (!t) return
  // the snow under it is trodden down
  around(s, t.x, HALF * G + 6, i => cut(s, i, 4, Math.min(1, 1.5 * dt)))
  if (t.up > 0.3) {
    const b = ballAt(s, t.x, 20, TALL * G)
    if (b) {
      flattenTent(s, Math.sign(b.vx))
      if (!isRolled(s, b)) spend(s, b)
      return
    }
  }
  if ([-22, 0, 22].some(off => isRunOver(s, t.x + off))) return flattenTent(s, s.truck!.way)
  if (t.isPacked) {
    t.up -= dt / 2
    if (t.up <= 0) s.tent = null
    return
  }
  // it takes both, unless the other one is not coming
  if (t.up < 1 && s.kids.some(k => k.act === 'pitch') && !s.kids.some(k => k.act === 'walk' && k.then === 'pitch')) t.up = Math.min(1, t.up + dt / PITCH)
  const inside = s.kids.filter(k => k.act === 'sleep')
  if (inside.length) t.slept += dt
  if (isAsleep(s)) (t.awake = 0), (t.isBed ||= inside.length > 0)
  else t.awake = (t.awake ?? 0) + dt
  // up again, and it comes down
  if (t.isBed ? t.awake > STIR : t.slept > NAP) return pack(s, t)
  t.left = s.kids.some(isAt) ? 0 : t.left + dt
  if (t.left > 6) t.isPacked = true
}

const Z = [[0, 0, 4], [2, 1, 1], [1, 2, 1], [0, 3, 4]] as const

export const drawTent = (s: Sim, t: Tent): Rect => {
  const parts: [number, number, number, number, string][] = []
  const zs: typeof parts = [] // never mirrored
  const tall = Math.max(1, Math.round(TALL * t.up))
  const isIn = s.kids.some(k => k.act === 'sleep')
  // the lantern goes out after a while
  const light = isIn ? (t.slept < 4 ? '#F5C26B' : '#4A3428') : '#2E2420'
  parts.push([-1, -tall - 1, 1, 2, '#7A5A45'])
  for (let i = 0; i < tall; i++) {
    const half = Math.max(1, Math.round((HALF * (i + 1)) / tall))
    const y = i - tall
    parts.push([-half, y, half, 1, i % 5 === 4 ? '#5FA0A3' : '#4B898D'], [0, y, half, 1, i % 5 === 4 ? '#4B898D' : '#3A6E74'])
    // the way in
    const gap = Math.round((i - tall * 0.35) * 0.42)
    if (gap > 0) parts.push([-gap, y, gap * 2, 1, light])
    // snow that settled up there
    if (t.up === 1 && i < 4) parts.push([-half, y, i < 2 ? half * 2 : 2, 1, '#F7F9FC'])
  }
  if (t.up === 1) parts.push([-HALF - 2, -1, 2, 1, '#7A5A45'], [HALF, -1, 2, 1, '#7A5A45'])
  if (isIn && t.slept > 4)
    for (const k of [0, 1]) {
      const up = (s.time * 0.35 + k * 0.5) % 1
      const at = Math.round(up * 9)
      if (up < 0.85) for (const [x, y, w] of Z) zs.push([3 + Math.round(up * 5) + x, -TALL - 5 - at + y, w, 1, up < 0.5 ? '#E3E8F0' : '#8FA0BC'])
    }
  const ground = Math.round(depthAt(s, t.x) / G) * G
  return { key: 'tent', x: t.x, y: s.h - ground, w: 0, h: 0, kids: [...parts.map(([x, y, w, h, c]): (typeof parts)[number] => [t.way < 0 ? x : -x - w, y, w, h, c]), ...zs].map(([x, y, w, h, color], i) => ({ key: `${i}`, x: x * G, y: (y + 1) * G, w: w * G, h: h * G, color })) }
}
