// Small things now and then: a fire with marshmallows at night, and a penguin that lost its way.
import { clearing, letGo, startFight, turn, walkTo, type Kid, type Shot } from './snow-kids'
import { ENDS, dash, flamesOn, isAlight, rollOut } from './snow-blast'
import { stepEvent, treat, type Treat } from './snow-event'
import { stepLoot } from './snow-loot'
import { stepSanta } from './snow-santa'
import { endGame, startGame, waveNow } from './snow-games'
import type { Game } from './season'
import { ROOM, pitchAt, stepTent, toBed } from './snow-tent'
import { callTruck, isRunOver, isUnder } from './snow-truck'
import { G, around, ballAt, burst, byId, cut, depthAt, isRolled, radius, spend, spray, type Ball, type Rect, type Sim } from './snow-sim'

export type Fire = { x: number; at: number; cold: number; isWet?: boolean } // at: seconds it burned; cold: since the last of them left
export type Visitor = { id: number; isChick: boolean; x: number; way: number; state: 'walk' | 'look' | 'slide' | 'down' | 'rolled' | 'shoved' | 'burn' | 'tumble'; at: number; stop: number
  z: number // how high the plough's heap carries it
  free: number // when it can be hit again; in a ball, when it struggles out
  inside: number | null
  spin: number
  isSlow?: boolean // does not see the plough coming
}
/** what they do together, `at` seconds in; `kids` are in it */
export type Party = { kind: 'march' | 'bowl' | 'chase'; way: number; at: number; kids: number[]; isOff: boolean }
export type Show = 'truck' | 'fire' | 'penguin' | 'flock' | 'fort' | 'wave' | Treat | Game

export const free = (s: Sim, k: Kid) => {
  letGo(s, k)
  k.hits = null
  k.todo = []
  k.isTeam = false
  k.hill = null
  k.z = 0
}

// ---------------------------------------------------------------- the fire

const SEAT = 36
/** its place at the fire: the side it is nearer to, but never the other one's */
export const seatOf = (s: Sim, k: Kid) => {
  const x = s.fire?.x ?? k.x
  const other = s.kids.find(o => o !== k)
  return x + (k.x > (other?.x ?? x) ? SEAT : -SEAT)
}
const BURNS = 42
const ROUND = 21 // seconds to toast one and eat it

export const campfire = (s: Sim) => {
  // (nobody wants one in the summer heat)
  if (s.season === 'summer' || s.kids.length < 2 || s.fire || s.tent) return false
  // with a tent beside it where there is room
  const wide = clearing(s, ROOM)
  const a = wide ?? clearing(s, 150)
  if (a === null) return false
  const way = Math.random() < 0.5 ? 1 : -1 // where the tent is
  s.fire = { x: Math.round((wide === null ? a + 75 : way > 0 ? a + 60 : a + ROOM - 60) / G) * G, at: 0, cold: 0 }
  s.fireAt = s.time + 300 + Math.random() * 200
  for (const k of s.kids) free(s, k)
  if (wide !== null) return pitchAt(s, s.fire.x + way * 80, -way), true
  const line = [...s.kids].sort((p, q) => p.x - q.x)
  line.forEach((k, i) => {
    walkTo(k, s.fire!.x + (i ? SEAT : -SEAT), 'toast')
  })
  return true
}

/** false once it is over for this one */
export const toast = (s: Sim, k: Kid): boolean => {
  if (!s.fire || s.fire.at > BURNS) return toBed(s, k)
  k.way = Math.sign(s.fire.x - k.x) || 1
  return true
}

// snow on it: it hisses out, and that was the marshmallows
const douse = (s: Sim, f: Fire, way: number) => {
  f.at = BURNS + 1
  f.cold = 2
  f.isWet = true
  spray(s, 8, f.x, 8, way * 30, 90, 90)
  for (const k of s.kids) if (k.act === 'toast') letGo(s, k), turn(k, 'sulk')
}

const stepFire = (s: Sim, dt: number) => {
  const f = s.fire
  if (!f) return
  if (s.kids.some(k => k.act === 'toast')) {
    f.at += dt
    // it melts its place
    around(s, f.x, 18, i => cut(s, i, 3 + ((i - f.x) / 7) ** 2, Math.min(1, 1.5 * dt)))
  } else if (!s.kids.some(k => (k.act === 'pitch' && !s.tent?.isPacked) || (k.act === 'walk' && (k.then === 'toast' || k.then === 'pitch')))) f.cold += dt
  const b = f.cold < 2 ? ballAt(s, f.x, 7, 16) : undefined
  if (b) {
    douse(s, f, Math.sign(b.vx))
    // and it melts some of the ball
    if (!isRolled(s, b)) spend(s, b)
    else if (b.id !== s.ram) (b.mass *= 0.6), radius(b) < 8 && b.id !== s.held && burst(s, b)
  }
  const isGone = isRunOver(s, f.x)
  if (isGone) spray(s, 6, f.x, 6, s.truck!.way * 60, 80, 80)
  if (isGone || f.cold > 5) s.fire = null
}

/** the stick in its hand, in art pixels from its feet, facing right */
export const stickOf = (s: Sim, k: Kid): [number, number, number, number, string][] => {
  const t = (s.fire?.at ?? 0) % ROUND
  if (t > 18) return [] // eaten
  // the second one always holds it too close
  const isBurnt = k.id === 1 && t > 11
  const color = isBurnt ? '#3B2A22' : t > 13 ? '#B9803F' : t > 7 ? '#EBCF9A' : '#FFFFFF'
  const out: [number, number, number, number, string][] = [[6, -5, 6, 1, '#7A5A45'], [12, -6, 2, 3, color]]
  if (isBurnt && t < 16) out.push([12 + (Math.floor(t * 8) % 2), -8, 1, 2, '#F5A623'])
  return out
}

const FLAMES = [
  [[-3, -4, 6, 2, '#E0524A'], [-2, -6, 4, 2, '#F07F2E'], [-1, -8, 2, 2, '#F5A623'], [-1, -4, 2, 2, '#FFE08A']],
  [[-3, -4, 6, 2, '#E0524A'], [-3, -6, 4, 2, '#F07F2E'], [-2, -8, 2, 2, '#F5A623'], [-1, -4, 3, 2, '#FFE08A'], [1, -7, 1, 1, '#F5A623']],
  [[-3, -4, 6, 2, '#E0524A'], [-1, -6, 4, 2, '#F07F2E'], [0, -9, 2, 3, '#F5A623'], [-2, -4, 3, 2, '#FFE08A']],
] as const

export const drawFire = (s: Sim, f: Fire): Rect => {
  const parts: (readonly [number, number, number, number, string])[] = [[-5, -1, 10, 1, '#5A4030'], [-4, -2, 8, 1, '#7A5A45']]
  if (f.at > 0 && f.cold < 2) {
    parts.push(...FLAMES[Math.floor(s.time * 7) % 3]!)
    // sparks going up
    for (const k of [0, 1]) {
      const up = (s.time * 0.7 + k * 0.5) % 1
      parts.push([Math.round(Math.sin(s.time * 3 + k * 4) * 3), -9 - Math.round(up * 11), 1, 1, up < 0.6 ? '#F5A623' : '#C0631A'])
    }
  } else if (f.isWet && f.cold < 3.6) {
    // steam
    for (const k of [0, 1, 2, 3, 4]) {
      const up = (s.time * 1.3 + k * 0.2) % 1
      parts.push([Math.round(Math.sin(s.time * 3 + k * 2) * 3) - 1, -4 - Math.round(up * 14), up < 0.5 ? 3 : 2, up < 0.5 ? 2 : 1, up < 0.5 ? '#E3E8F0' : '#B3C0D6'])
    }
  } else if (f.cold >= 2) for (const k of [0, 1, 2]) parts.push([Math.round(Math.sin(s.time * 2 + k) * 1.5), -4 - ((Math.floor(s.time * 4) + k * 4) % 12), 1, 1, '#8F8B84'])
  const ground = Math.round(depthAt(s, f.x) / G) * G
  return { key: 'fire', x: f.x, y: s.h - ground, w: 0, h: 0, kids: parts.map(([x, y, w, h, color], i) => ({ key: `${i}`, x: x * G, y: (y + 1) * G, w: w * G, h: h * G, color })) }
}

// ---------------------------------------------------------------- the penguin

/** one that lost its way, or a whole family with its little ones last */
export const visit = (s: Sim, n = Math.random() < 0.5 && s.w > 420 ? 4 + Math.floor(Math.random() * 3) : 1) => {
  if (s.visitors.length) return
  const way = Math.random() < 0.5 ? 1 : -1
  const stop = s.w / 2 + way * Math.min(n * 9, s.w * 0.1) + (Math.random() - 0.5) * s.w * 0.3
  for (let i = 0; i < n; i++)
    s.visitors.push({ id: i, isChick: n > 1 && i >= n - 2, x: way > 0 ? -12 - i * GAP : s.w + 12 + i * GAP, way, state: 'walk', at: i * 0.13, stop: stop - way * i * GAP, z: 0, free: 0, inside: null, spin: 0 })
  s.party = null
  s.visitAt = s.time + 400 + Math.random() * 300
}
const GAP = 19

export const tip = (s: Sim, v: Visitor, way: number) => {
  v.state = 'down'
  v.at = 0
  v.z = 0
  v.inside = null
  v.way = Math.sign(way) || v.way
  v.free = s.time + 4
  spray(s, 7, v.x, 14, way * 40, 80, 100)
}
const canBeHit = (s: Sim, v: Visitor) => (v.state === 'walk' || v.state === 'look' || v.state === 'slide') && s.time >= v.free

/** a snowball of theirs that goes astray: into the penguin, or the fire */
export const strays = (s: Sim, q: Shot) => {
  const v = s.visitors.find(o => canBeHit(s, o) && Math.abs(q.x - o.x) < 9 && q.z < depthAt(s, o.x) + (o.isChick ? 15 : 21))
  if (v) {
    tip(s, v, Math.sign(q.vx))
    return true
  }
  const f = s.fire
  if (!f || f.cold >= 2 || Math.abs(q.x - f.x) > 8 || q.z > depthAt(s, f.x) + 14) return false
  douse(s, f, Math.sign(q.vx))
  return true
}

const leave = (s: Sim, v: Visitor) => (s.visitors = s.visitors.filter(o => o !== v))

// it goes round with the ball, over the end too, till that lies still
const rideAlong = (s: Sim, v: Visitor, b: Ball | undefined) => {
  if (b) {
    v.x = b.x
    if (Math.abs(b.vx) > 8 || b.id === s.held || !b.isGrounded) v.at = 0
    if (b.on === null && b.id !== s.carried && v.at < 0.5 && (s.time < v.free || !b.isGrounded)) return
    v.x += (Math.sign(b.vx) || v.way) * (radius(b) + 6)
  }
  if (v.x <= 0 || v.x >= s.w) leave(s, v)
  else tip(s, v, v.way)
}

const stepVisitor = (s: Sim, v: Visitor, dt: number) => {
  v.at += dt
  const slideOff = (way: number) => {
    v.way = way
    v.state = 'slide'
    v.at = 0
    spray(s, 6, v.x, 8, way * 40, 80, 90)
  }
  if (v.state === 'rolled') return rideAlong(s, v, byId(s, v.inside))
  if (v.state === 'burn') {
    dash(s, v, 74, dt)
    if (v.at > ENDS.run) (v.state = 'tumble'), (v.at = 0)
    return
  }
  if (v.state === 'tumble') {
    rollOut(s, v, dt)
    if (v.at > ENDS.roll) slideOff(v.way)
    return
  }
  // the plough hangs over it
  if ((v.state === 'walk' || v.state === 'look') && isUnder(s, v.x, 46)) slideOff(v.x < s.truck!.x ? -1 : 1)
  const q = s.truck
  if (v.state === 'shoved') {
    if (q?.state === 'drive') {
      // more than one: in a row, down the heap
      const i = s.visitors.filter(o => o.state === 'shoved').indexOf(v)
      v.x = q.x + q.way * (52 + 15 * i)
      v.z = Math.max(0, Math.round(Math.sqrt(q.load) / 3) * G - 6 * i)
      if (v.x < -20 || v.x > s.w + 20) leave(s, v)
      return
    }
    v.z = 0
    slideOff(v.way)
  }
  if (canBeHit(s, v)) {
    const b = ballAt(s, v.x, 7, 20)
    if (b && !isRolled(s, b)) {
      tip(s, v, Math.sign(b.vx))
      spend(s, b)
      return
    }
    // rolled over: taken in, once the ball is well over it
    if (b && (v.x - b.x) * Math.sign(b.vx) < radius(b) * 0.75) {
      v.state = 'rolled'
      v.at = 0
      v.way = Math.sign(b.vx)
      v.inside = b.id
      v.spin = -b.angle + s.visitors.filter(o => o !== v && o.inside === b.id).length * 1.2
      v.free = s.time + 12
      spray(s, 4, v.x, 12, b.vx * 0.3, 80, 80)
      return
    }
  }
  if (q && v.state !== 'down' && v.x > 0 && v.x < s.w) {
    const ahead = (v.x - q.x) * q.way - 38
    if (q.state === 'drive' && ahead > -20 && ahead < 14) {
      // up on the snow before the blade, and along with it
      v.state = 'shoved'
      v.way = q.way
      return
    }
    // mostly it sees it coming, and is off on its belly
    if (q.state === 'drive' && v.state !== 'slide' && ahead > 0 && ahead < 120 && !(v.isSlow ??= Math.random() < 0.5)) slideOff(q.way)
  }
  if (v.state !== 'down' && isRunOver(s, v.x)) return tip(s, v, -(q?.way ?? 1))
  if (v.state === 'walk') {
    v.x += v.way * (s.party ? 27 : 20) * dt
    if (v.x < -20 - 8 * GAP || v.x > s.w + 20 + 8 * GAP || (s.party && (v.x < -20 || v.x > s.w + 20))) return leave(s, v)
    if ((v.x - v.stop) * v.way < 0) return
    v.state = 'look'
    v.at = 0
    if (v.id === 0) for (const k of s.kids) k.due ??= { what: 'hello', until: s.time + 3 }
  } else if (v.state === 'down') {
    if (v.at > 1.8) slideOff(v.way)
  } else if (v.state === 'look') {
    if (!s.party && v.at > 12 && !s.visitors.some(o => o.state === 'walk')) slideOff(v.way)
  } else {
    v.x += v.way * Math.min(150, 40 + v.at * 90) * dt
    if (Math.random() < 10 * dt) spray(s, 1, v.x - v.way * 12, depthAt(s, v.x) + 2, -v.way * 20, 60, 40)
  }
  if (v.state === 'slide' && (v.x < -20 || v.x > s.w + 20)) leave(s, v)
}

// ---------------------------------------------------------------- what they do together

const IN_IT = ['march', 'bowl', 'tease', 'flee']
const isIn = (k: Kid) => IN_IT.includes(k.act) || (k.act === 'walk' && IN_IT.includes(k.then))
// the last of the line, where the small Clawds come up to them
const tailOf = (s: Sim, way: number) => s.visitors.filter(v => v.state === 'look' || v.state === 'walk').sort((p, q) => (p.x - q.x) * way)[0]

export const startParty = (s: Sim, wanted?: Party['kind']) => {
  const lead = s.visitors[0]!
  if (s.party || s.truck || !s.visitors.every(v => v.state === 'look' && v.at > 0.8)) return
  const kids = s.kids.filter(k => (k.act === 'rest' || k.act === 'sulk') && !k.mime && !k.due)
  if (!kids.length) return
  const { way } = lead
  const tail = tailOf(s, way)!
  const back = way > 0 ? tail.x : s.w - tail.x // the room behind them
  const dice = Math.random()
  const kind = wanted ?? (back < 150 || dice < 0.4 ? 'march' : dice < 0.7 ? 'bowl' : 'chase')
  kids.sort((p, q) => Math.abs(p.x - tail.x) - Math.abs(q.x - tail.x))
  s.party = { kind, way, at: 0, kids: kids.map(k => k.id), isOff: false }
  kids.forEach((k, i) => {
    free(s, k)
    if (kind === 'march') turn(k, 'march')
    else if (i === 0) walkTo(k, tail.x - way * (kind === 'bowl' ? 125 : 95), kind === 'bowl' ? 'bowl' : 'tease')
    // the other one looks on, or is in for it too
    else if (kind === 'chase') walkTo(k, Math.min(s.w - 20, Math.max(20, tail.x - way * 125)), 'tease')
    else k.wait = 30
  })
}

const stepParty = (s: Sim, dt: number) => {
  const p = s.party
  if (!p) return s.visitors.length ? startParty(s) : undefined
  p.at += dt
  if (p.kind === 'march' && !p.isOff) {
    const tail = tailOf(s, p.way)
    const isThere = s.kids.filter(k => k.act === 'march').every(k => tail && Math.abs(k.x - tail.x) < 48)
    if (isThere || p.at > 9) {
      p.isOff = true
      for (const v of s.visitors) if (v.state === 'look') (v.state = 'walk'), (v.stop = p.way * 9999)
    }
  }
  if (!s.visitors.length) s.party = null
  if (s.party && s.kids.some(isIn) && (p.isOff || p.at < 25)) return
  // over: whoever still stands about goes its way
  p.isOff = true
  for (const k of s.kids) {
    if (isIn(k)) free(s, k), turn(k, 'rest'), (k.wait = 6)
    else if (k.act === 'rest') k.wait = Math.min(k.wait, k.at + 6)
  }
  for (const v of s.visitors) if (v.state === 'look') (v.state = 'slide'), (v.at = 0)
}

/** a small Clawd's part in it */
export const parties = (s: Sim, k: Kid, dt: number) => {
  const p = s.party
  if (!p || !s.visitors.length) {
    free(s, k)
    turn(k, 'rest')
    k.wait = 6
    return
  }
  if (k.act === 'march') {
    // behind the last of them, in step, as far as the end
    const tail = tailOf(s, p.way)
    if (!tail) return turn(k, 'cheer')
    const i = s.kids.filter(o => o.act === 'march').indexOf(k)
    const off = tail.x - p.way * (GAP + 4 + 17 * i) - k.x
    k.x += Math.sign(off) * Math.min(Math.abs(off), 52 * dt)
    k.way = Math.abs(off) > 6 ? Math.sign(off) : p.way
    k.z = p.isOff ? Math.abs(3 * Math.sin(k.at * 8)) : 0
    if (p.isOff && (p.way > 0 ? k.x > s.w - 30 : k.x < 30)) {
      free(s, k)
      turn(k, 'rest')
      k.wait = 9
      k.due = { what: 'hello', until: s.time + 3 }
    }
    return
  }
  if (k.act === 'bowl') {
    // a run, down on its seat, and into them like ninepins
    k.way = p.way
    k.v = Math.min(190, 40 + k.at * 120)
    k.x += k.way * k.v * dt
    if (Math.random() < 12 * dt) spray(s, 1, k.x - k.way * 8, depthAt(s, k.x) + 2, -k.way * 20, 70, 40)
    for (const v of s.visitors) if ((v.state === 'look' || v.state === 'walk') && Math.abs(v.x - k.x) < 11) tip(s, v, k.way)
    const isPast = !s.visitors.some(v => (v.x - k.x) * k.way > -30 && v.state === 'look')
    if ((isPast && k.at > 1) || k.x < 24 || k.x > s.w - 24) {
      turn(k, 'cheer')
      for (const o of s.kids) if (o !== k && o.act === 'rest') turn(o, 'cheer')
    }
    return
  }
  if (k.act === 'tease') {
    const tail = tailOf(s, p.way)
    k.way = p.way
    if (!p.isOff && p.kids[0] === k.id && tail && k.at > 0.7) {
      const x = k.x + k.way * 8
      const z = depthAt(s, k.x) + 24
      const t = 0.55
      s.shots.push({ x, z, vx: (tail.x - x) / t, vz: (depthAt(s, tail.x) + 9 - z + 260 * t * t) / t, by: k.id })
      p.isOff = true
      p.at = 0
    }
    if (!p.isOff || p.at < 1) return
    // they do not take that: down on their bellies and after them
    for (const v of s.visitors) if (v.state === 'look' || v.state === 'walk') (v.state = 'slide'), (v.way = -p.way), (v.at = -v.id * 0.12)
    for (const v of s.visitors) if (v.state === 'down') v.way = -p.way
    for (const o of s.kids) if (o.act === 'tease' || (o.act === 'walk' && o.then === 'tease')) turn(o, 'flee')
    return
  }
  // it runs for it, not fast enough
  k.way = -p.way
  k.x += k.way * 78 * dt
  const by = s.visitors.find(v => v.state === 'slide' && Math.abs(v.x - k.x) < 12)
  if (by) {
    free(s, k)
    spray(s, 8, k.x, 10, -p.way * 60, 100, 120)
    turn(k, 'dizzy')
  } else if (k.at > 6) turn(k, 'rest'), (k.wait = 6)
}

const TONES: Record<string, string> = { k: '#46536B', g: '#9AA6B8', w: '#FFFFFF', o: '#F0A030', e: '#1C1B1A' }
const TOP = ['...kkkk...', '..kkkkkk..', '..kkwekwe.', '..kkkkooo.', '..kwwwwk..', '.kkwwwwkk.', '.kkwwwwkk.', '..kwwwwk..', '..kkwwkk..']
const PENGUIN = {
  a: [...TOP, '..oo..oo..'],
  b: [...TOP, '...oo.oo..'],
  down: ['..oo..oo..', '..kkwwkk..', '.kkwwwwkk.', 'kkwwwwwwkk', '.kwekwekk.', '..kkookk..'],
  // a little one
  ca: ['.kkkkk.', 'kkwewek', 'kwwooow', 'ggggggg', 'ggggggg', '.ggggg.', '.oo.oo.'],
  cb: ['.kkkkk.', 'kkwewek', 'kwwooow', 'ggggggg', 'ggggggg', '.ggggg.', '..ooo..'],
  cdown: ['.oo.oo.', '.ggggg.', 'ggggggg', 'kwewekk', '.kkkkk.'],
  cslide: ['..ggggkkk.', '.ggggkkwek', 'ogggggwwoo', '.gggggggg.'],
  slide: ['...kkkkkkkk...', '.kkkkkkkkkwek.', 'okkkkkkkkkkkoo', 'o.wwwwwwwwwk..'],
}
const known = new Map<string, Rect[]>()
const paint = (name: keyof typeof PENGUIN, way: number) => {
  const key = `${name}${way}`
  const have = known.get(key)
  if (have) return have
  const rows = PENGUIN[name]
  const out: Rect[] = []
  rows.forEach((line, y) => {
    const row = way < 0 ? [...line].reverse().join('') : line
    for (let x = 0; x < row.length; ) {
      let n = 1
      while (row[x + n] === row[x]) n += 1
      const color = TONES[row[x]!]
      if (color) out.push({ key: `${out.length}`, x: (x - Math.floor(row.length / 2)) * G, y: (y - rows.length) * G, w: n * G, h: G, color })
      x += n
    }
  })
  known.set(key, out)
  return out
}
// in a ball its head sticks out on one side and its feet on the other; the ball is drawn over the rest
const TURNS = 16
const spunOf = (r: number, turned: number): Rect[] => {
  const key = `spun${r}/${turned}`
  const have = known.get(key)
  if (have) return have
  const dots = new Map<string, string>()
  const put = (rows: string[], top: number) => rows.forEach((line, y) => [...line].forEach((c, x) => TONES[c] && dots.set(`${x - 5},${top + y}`, TONES[c]!)))
  put(PENGUIN.a.slice(0, 5), -r - 4)
  put(['..oo..oo..', '..oo..oo..'], r - 1)
  const angle = (turned / TURNS) * Math.PI * 2
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  const far = r + 7
  const at = (x: number, y: number) => dots.get(`${Math.floor((x + 0.5) * cos + (y + 0.5) * sin)},${Math.floor((y + 0.5) * cos - (x + 0.5) * sin)}`)
  const out: Rect[] = []
  for (let y = -far; y < far; y++)
    for (let x = -far; x < far; ) {
      const color = at(x, y)
      let n = 1
      while (x + n < far && at(x + n, y) === color) n += 1
      if (color) out.push({ key: `${out.length}`, x: x * G, y: y * G, w: n * G, h: G, color })
      x += n
    }
  known.set(key, out)
  return out
}

export const drawVisitor = (s: Sim, v: Visitor): Rect => {
  const b = v.state === 'rolled' ? byId(s, v.inside) : undefined
  if (b) {
    const turned = ((Math.round(((b.angle + v.spin) / (Math.PI * 2)) * TURNS) % TURNS) + TURNS) % TURNS
    const y = Math.round((s.h - b.z) / G) * G
    return { key: `penguin${v.id}`, x: Math.round(b.x / G) * G, y, w: 0, h: 0, kids: spunOf(Math.max(1, Math.round(radius(b) / G)), turned).filter(p => v.x <= 0 || v.x >= s.w || y + p.y < s.h) }
  }
  const isOver = v.x > 0 && v.x < s.w
  const ground = isOver ? (s.shown[Math.floor(v.x / G)] ?? 1) * G : 4
  const way = v.state === 'look' && Math.floor(v.at / 0.8) % 2 ? -v.way : v.way
  const pose = v.state === 'burn' ? (Math.floor(v.at * 9) % 2 ? 'b' : 'a') : v.state === 'tumble' ? (Math.floor(v.at * 6) % 2 ? 'down' : 'slide') : v.state === 'down' ? 'down' : v.state === 'slide' || v.state === 'shoved' ? 'slide' : v.state === 'walk' && Math.floor(v.at * 5) % 2 ? 'b' : 'a'
  const name = v.isChick ? (`c${pose}` as const) : pose
  return { key: `penguin${v.id}`, x: Math.round(v.x / G) * G, y: Math.round((s.h - Math.max(ground, v.z)) / G) * G + G, w: 0, h: 0, kids: isAlight(v) ? [...paint(name, way), ...flamesOn(s, v.state === 'tumble' ? 4 : v.isChick ? 6 : 9, v.state === 'tumble')] : paint(name, way) }
}

// ---------------------------------------------------------------- all of it

export const stepExtras = (s: Sim, dt: number) => {
  stepFire(s, dt)
  stepTent(s, dt)
  stepEvent(s, dt)
  stepSanta(s, dt)
  stepLoot(s, dt)
  if (!s.visitors.length && s.time > s.visitAt && !s.truck) visit(s)
  for (const v of [...s.visitors]) stepVisitor(s, v, dt)
  stepParty(s, dt)
}

/** one of them right now, as the person asked for it */
export const show = (s: Sim, what: Show) => {
  if (what === 'wave') return waveNow(s)
  endGame(s)
  if (what === 'ball' || what === 'kite' || what === 'flowers' || what === 'castle' || what === 'leaves' || what === 'splash' || what === 'crab' || what === 'rain' || what === 'bees') return void startGame(s, what)
  if (what === 'penguin') return visit(s, 1)
  if (what === 'truck') return callTruck(s)
  if (s.truck || s.kids.some(k => k.act === 'rolled')) return
  if (what === 'flock') {
    if (s.visitors.length) return
    for (const k of s.kids) free(s, k), turn(k, 'rest'), (k.wait = 40)
    return visit(s, 6)
  }
  if (what === 'fire') return void campfire(s)
  if (what === 'tree' || what === 'gift' || what === 'fireworks' || what === 'santa') return void treat(s, what)
  for (const k of s.kids) free(s, k)
  s.shots = []
  startFight(s, true)
}

/** all of it off the field, but for the snow and what the person made */
export const sendHome = (s: Sim) => {
  endGame(s)
  for (const k of s.kids) letGo(s, k)
  s.kids = []
  s.shots = []
  s.loot = []
  s.hills = []
  s.walls = []
  s.truck = s.fire = s.party = s.grab = s.boom = null
  s.visitors = []
  s.ram = null
  s.grudge = false
}
