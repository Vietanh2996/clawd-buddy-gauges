// Summer's fights: water balloons at each other, and the giant crab, which they see off with a water gun and sand in its
// eyes, or which picks them up and throws them. The person has a bucket of balloons to help either side.
import { boxes, clamp, goTo, put, rest, rnd, set, spray, type Kid, type Meadow, type Part } from './meadow-sim'
import { hurtQueen, isQueenAt } from './meadow-spring'
import { crumble } from './meadow-yard'
import type { Rect } from './snow-sim'

/** by: who threw it, or null for the person */
export type Shot = { id: number; kind: 'balloon' | 'water' | 'sand'; x: number; z: number; vx: number; vz: number; by: number | null }
export type Duel = { at: number; mid: number; hits: [number, number]; next: [number, number] }
export type Crab = { id: number; x: number; way: number; hp: number; state: 'walk' | 'stun' | 'snap' | 'leave' | 'dig'; at: number; age: number; caught: number; who: number | null; hurt: number; next: [number, number] }

const WATER = ['#a9cbea', '#6a9bcc', '#ffffff']
const FALL = 420
export const FULL = 28 // the crab's health
// how fast it is while in a good mood: more where there is more room to run from it. They win two times in three or so
const paceIn = (s: Meadow) => clamp(35 + (s.w - 500) * 0.016, 32, 41)
const HALF = 34 // of the crab
const TALL = 46

export const splash = (s: Meadow, x: number, z: number, n = 9) => spray(s, n, x, z, WATER, 130)
const fire = (s: Meadow, shot: Omit<Shot, 'id'>) => {
  if (s.shots.length < 24) s.shots.push({ id: s.nextId++, ...shot })
}
/** in an arc that comes down at `x`, `z` high, after `time` */
const lob = (s: Meadow, k: Kid, kind: Shot['kind'], x: number, z: number, time: number) => {
  k.way = Math.sign(x - k.x) || 1
  const from = { x: k.x + k.way * 8, z: 20 }
  fire(s, { kind, ...from, vx: (x - from.x) / time, vz: (z - from.z) / time + (FALL * time) / 2, by: k.id })
  set(k, 'lob')
}

// ---------------------------------------------------------------- balloons

export const startSplash = (s: Meadow) => {
  if (s.w < 260) return false
  s.duel = { at: 0, mid: rnd(s.w * 0.4, s.w * 0.6), hits: [0, 0], next: [1.5, 2] }
  for (const k of s.kids) set(k, 'duel')
  return true
}
const wet = (s: Meadow, k: Kid) => {
  k.mime = null
  const q = s.duel
  if (!q) {
    k.z = 0
    return set(k, 'fall')
  }
  q.hits[k.id as 0 | 1] += 1
  if (q.hits[k.id as 0 | 1] < 3) return set(k, 'flinch')
  set(k, 'fall')
  s.duel = null
  const other = s.kids[1 - k.id]!
  if (other.act !== 'fall') set(other, 'cheer')
}
export const stepDuel = (s: Meadow, dt: number) => {
  const q = s.duel
  if (!q) return
  q.at += dt
  if (q.at > 45) return (s.duel = null), s.kids.forEach(rest)
  const far = Math.min(95, s.w * 0.3)
  // which side is whose does not change in the middle of it
  for (const k of s.kids) {
    if (k.act !== 'duel' || k.mime) continue
    const foe = s.kids[1 - k.id]!
    const i = k.id as 0 | 1
    const spot = q.mid + (i ? -1 : 1) * far + 16 * Math.sin(q.at * 0.9 + i * 2)
    if (!goTo(s, k, spot, dt, Math.abs(spot - k.x) > 30 ? 90 : 40) && Math.abs(spot - k.x) > 20) continue
    k.way = Math.sign(foe.x - k.x) || 1
    q.next[i] -= dt
    if (q.next[i] > 0 || foe.act === 'fall') continue
    q.next[i] = rnd(0.9, 1.9)
    lob(s, k, 'balloon', foe.x + rnd(-30, 30), 10, 0.8)
  }
}

// ---------------------------------------------------------------- the crab

export const startCrab = (s: Meadow) => {
  if (s.w < 340) return false
  const mid = (s.kids[0]!.x + s.kids[1]!.x) / 2
  const way = mid > s.w / 2 ? 1 : -1
  s.crab = { id: s.nextId++, x: way > 0 ? -HALF : s.w + HALF, way, hp: FULL, state: 'walk', at: 0, age: 0, caught: 0, who: null, hurt: 0, next: [1, 1.6] }
  for (const k of s.kids) set(k, 'fight')
  return true
}
const letDrop = (s: Meadow, q: Crab) => {
  const k = q.who === null ? undefined : s.kids[q.who]
  q.who = null
  if (k?.act === 'caught') (k.z = 0), set(k, 'fall')
}
export const hurt = (s: Meadow, q: Crab, much: number, isStunned = false) => {
  if (q.state === 'dig' || q.state === 'leave') return
  q.hp -= much
  if (much >= 1) q.hurt = 0.15 // (squirts alone do not make it flash)
  if (q.hp <= 0) {
    // enough: into the sand with it
    letDrop(s, q)
    q.state = 'dig'
    q.at = 0
    for (const k of s.kids) if (k.act !== 'fall' && k.act !== 'tossed') (k.z = 0), set(k, 'cheer')
  } else if (isStunned && q.state === 'walk') (q.state = 'stun'), (q.at = 0)
}
export const stepCrab = (s: Meadow, dt: number) => {
  const q = s.crab
  // whoever it threw comes down, whatever became of it
  for (const k of s.kids) {
    if (k.act === 'tossed') {
      const u = Math.min(1, k.at / 0.8)
      k.x = k.wait + (k.goal - k.wait) * u
      k.z = 40 * (1 - u) + 110 * u * (1 - u)
      if (u === 1) (k.z = 0), set(k, 'fall'), spray(s, 5, k.x, 4, ['#f7e6b5', '#d9b26a'], 90)
    } else if (!q && (k.act === 'fight' || k.act === 'caught')) rest(k)
  }
  if (!q) return
  q.at += dt
  q.age += dt
  q.hurt -= dt
  for (const c of [...s.castles]) if (c.hitBy !== q.id && Math.abs(c.x - q.x) < 30 && q.state !== 'dig') (c.hitBy = q.id), crumble(s, c, 5)
  if (q.state === 'dig') {
    if (Math.random() < dt * 25) spray(s, 2, q.x + rnd(-24, 24), 4, ['#f7e6b5', '#d9b26a'], 130)
    if (q.at > 1.6) (s.crab = null), s.field.heap(q.x, 34, 160)
    return
  }
  if (q.state === 'leave') {
    q.x += q.way * 62 * dt
    if (q.x < -HALF - 10 || q.x > s.w + HALF + 10) s.crab = null
    return
  }
  if (q.state === 'stun' && q.at > 1) (q.state = 'walk'), (q.at = 0)
  if (q.state === 'snap') {
    const k = q.who === null ? undefined : s.kids[q.who]
    if (k?.act === 'caught') {
      k.x = clamp(q.x + q.way * 30, 14, s.w - 14)
      k.z = Math.min(40, q.at * 90)
    }
    if (q.at > 1) {
      if (k?.act === 'caught') {
        // over its back
        set(k, 'tossed')
        k.wait = k.x
        k.goal = clamp(q.x - q.way * 95, 16, s.w - 16)
      }
      q.who = null
      q.state = q.caught >= 3 ? 'leave' : 'walk'
      q.at = 0
      if (q.state === 'leave') for (const o of s.kids) if (o.act === 'fight' || o.act === 'lob') set(o, 'sulk')
      return
    }
  }
  if (q.state === 'walk') {
    if (q.age > 55) return void ((q.state = 'leave'), s.kids.forEach(k => k.act === 'fight' && set(k, 'sulk')))
    const prey = s.kids.filter(k => k.act !== 'fall' && k.act !== 'tossed').sort((a, b) => Math.abs(a.x - q.x) - Math.abs(b.x - q.x))[0]
    if (prey) {
      if (q.x > 0 && q.x < s.w) q.way = Math.sign(prey.x - q.x) || 1
      q.x += q.way * (paceIn(s) + 18 * (1 - q.hp / FULL)) * dt
      if (Math.abs(prey.x - q.x) < 36 && prey.z < 12) {
        prey.mime = null
        set(prey, 'caught')
        q.who = prey.id
        q.caught += 1
        q.state = 'snap'
        q.at = 0
      }
    }
  }
  for (const k of s.kids) {
    if (k.act !== 'fight' || k.mime) continue
    const i = k.id as 0 | 1
    const side = Math.sign(k.x - q.x) || 1
    const spot = clamp(q.x + side * (108 + i * 34), 16, s.w - 16)
    const isThere = goTo(s, k, spot, dt, 44) || Math.abs(spot - k.x) < 14
    const off = Math.abs(q.x - k.x)
    q.next[i] -= dt
    if (off > 200 || q.x < -10 || q.x > s.w + 10 || (!isThere && off < 70)) continue
    k.way = -side
    if (q.next[i] > 0) continue
    if (i === 0) {
      // five squirts, and it has to pump
      q.next[0] = Math.floor(s.time * 0.55) % 2 ? 0.16 : 0.5
      fire(s, { kind: 'water', x: k.x + k.way * 26, z: 12, vx: k.way * 270, vz: 50 + rnd(-12, 12), by: k.id })
    } else {
      q.next[1] = rnd(1.1, 1.9)
      lob(s, k, 'sand', q.x + rnd(-26, 26), 24, 0.6)
    }
  }
}

// ---------------------------------------------------------------- what flies

export const stepShots = (s: Meadow, dt: number) => {
  const gone = new Set<number>()
  for (const o of s.shots) {
    o.vz -= (o.kind === 'water' ? 170 : FALL) * dt
    o.x += o.vx * dt
    o.z += o.vz * dt
    const end = () => {
      gone.add(o.id)
      if (o.kind === 'sand') spray(s, 7, o.x, Math.max(2, o.z), ['#f7e6b5', '#d9b26a'], 100)
      else splash(s, o.x, Math.max(2, o.z), o.kind === 'water' ? 1 : 10)
    }
    const q = s.crab
    if (q && q.state !== 'dig' && q.state !== 'leave' && Math.abs(o.x - q.x) < HALF - 6 && o.z < TALL - 6) {
      end()
      hurt(s, q, o.kind === 'water' ? 0.4 : o.kind === 'sand' ? 1.2 : 3, o.kind === 'balloon' || (o.kind === 'sand' && Math.random() < 0.25))
      continue
    }
    if (isQueenAt(s, o.x, o.z)) {
      end()
      hurtQueen(s, 1)
      continue
    }
    if (o.kind === 'balloon') {
      const k = s.isActive ? s.kids.find(p => p.id !== o.by && !['fall', 'caught', 'tossed'].includes(p.act) && Math.abs(p.x - o.x) < 13 && o.z < p.z + 24 && o.z > p.z - 6) : undefined
      if (k) {
        end()
        wet(s, k)
        continue
      }
      const c = o.by === null && s.castles.find(p => Math.abs(p.x - o.x) < 24 && o.z < 4 + p.parts * 4)
      if (c) {
        end()
        crumble(s, c, 2)
        continue
      }
    }
    if (o.z <= 0 || o.x < -20 || o.x > s.w + 20) end()
  }
  if (gone.size) s.shots = s.shots.filter(o => !gone.has(o.id))
}
/** the person's hand on the bucket or on the crab */
export const reach = (s: Meadow, x: number, z: number): boolean => {
  if (s.bucket !== null && Math.abs(x - s.bucket) < 14 && z > -4 && z < 30) {
    s.held = 'balloon'
    return true
  }
  const q = s.crab
  if (!q || q.state === 'dig' || Math.abs(x - q.x) > HALF || z < 0 || z > TALL + 6) return false
  if (q.hurt <= 0) hurt(s, q, 1)
  return true
}
export const letFly = (s: Meadow) => {
  if (s.hand) fire(s, { kind: 'balloon', x: s.hand.x, z: Math.max(4, s.hand.z), vx: clamp(s.speed.x, -600, 600), vz: clamp(s.speed.z, -300, 380), by: null })
}

// ---------------------------------------------------------------- how it looks

const RUBBER = ['#e0524a', '#4f9fb0', '#f5c26b', '#c58bd6']
const balloon = (color: string, x = 0, y = 0): Part[] => [[x - 1, y - 5, 3, 4, color], [x - 2, y - 4, 5, 2, color], [x - 1, y - 4, 1, 1, '#ffffff'], [x, y - 1, 1, 1, color]]
const mirrored = (parts: Part[]): Part[] => [...parts, ...parts.map(([x, y, w, h, c]): Part => [-x - w, y, w, h, c])]
const drawCrab = (s: Meadow, q: Crab): Rect[] => {
  const isLit = q.hurt > 0
  const [light, body, dark] = isLit ? ['#ffffff', '#f7a89b', '#e0524a'] : ['#f0705e', '#d9483b', '#a83228']
  const isMoving = q.state === 'walk' || q.state === 'leave'
  const beat = Math.floor(s.time * (q.state === 'leave' ? 9 : 5)) % 2
  const parts: Part[] = []
  for (let i = 0; i < 3; i++) {
    const up = isMoving && (i + beat) % 2 ? 1 : 0
    parts.push(...mirrored([[9 + i * 2, -7 + i - up, 4, 1, dark!], [12 + i * 2, -6 + i - up, 1, 6 - i, dark!]]))
  }
  ;[7, 10, 12, 13, 13, 13, 12, 11, 9, 7].forEach((half, i) => parts.push([-half, i - 14, half * 2, 1, i < 2 ? light! : i > 7 ? dark! : body!]))
  parts.push([-7, -11, 2, 1, light!], [4, -10, 2, 1, light!], [-1, -12, 2, 1, light!])
  // eyes on stalks; shut while it has sand in them
  parts.push(...mirrored([[3, -17, 1, 4, dark!], [2, -20, 3, 3, q.state === 'stun' ? dark! : '#ffffff']]))
  if (q.state !== 'stun') parts.push([q.way > 0 ? 4 : 2, -19, 1, 1, '#1c1b1a'], [q.way > 0 ? -3 : -5, -19, 1, 1, '#1c1b1a'])
  parts.push([-3, -7, 6, 1, '#1c1b1a'], [-2, -6, 1, 1, '#ffffff'], [1, -6, 1, 1, '#ffffff'])
  // claws: they open and shut, and the one that has somebody is up
  for (const way of [-1, 1]) {
    const has = q.state === 'snap' && way === q.way
    const lift = has ? 3 : q.state === 'stun' ? -4 : beat * (way === q.way ? 1 : 0)
    const gap = has ? 0 : 1 + ((beat + (way > 0 ? 1 : 0)) % 2)
    const claw: Part[] = [[12, -12, 3, 2, dark!], [14, -15 - lift, 2, 4 + lift, dark!], [12, -18 - lift, 7, 3, body!], [12, -22 - lift, 3, 4, body!], [15 + gap, -22 - lift, 3, 4, body!], [12, -22 - lift, 1, 5, light!]]
    parts.push(...claw.map(([x, y, w, h, c]): Part => [way > 0 ? x : -x - w, y, w, h, c]))
  }
  const sunk = q.state === 'dig' ? Math.round((q.at / 1.6) * 26) : 0
  const kids = boxes(sunk ? parts.map(([x, y, w, h, c]): Part => [x, y + sunk, w, Math.min(h, -y - sunk), c]).filter(p => p[3] > 0) : parts)
  const out = [put(s, 'crab', q.x, 0, kids)]
  if (q.state !== 'dig' && q.state !== 'leave') {
    const left = Math.max(1, Math.round((q.hp / FULL) * 24))
    out.push(put(s, 'health', q.x, 0, boxes([[-13, -29, 26, 3, '#1c1b1a'], [-12, -28, left, 1, q.hp > FULL / 2 ? '#6fae5a' : q.hp > FULL / 4 ? '#f5a623' : '#e0524a']])))
  }
  return out
}
export const drawBucket = (s: Meadow): Rect[] =>
  s.bucket === null ? [] : [put(s, 'bucket', s.bucket, 0, boxes([...balloon(RUBBER[0]!, -3, -6), ...balloon(RUBBER[2]!, 3, -6), ...balloon(RUBBER[1]!, 0, -7), [-6, -8, 12, 2, '#8fb6dd'], [-5, -6, 10, 6, '#4f6fa8'], [-5, -6, 1, 6, '#6a9bcc'], [3, -6, 2, 6, '#38507d']]))]
export const drawFight = (s: Meadow): Rect[] => {
  const out: Rect[] = s.crab ? drawCrab(s, s.crab) : []
  for (const o of s.shots)
    out.push(put(s, `throw${o.id}`, o.x, o.z, boxes(o.kind === 'balloon' ? balloon(RUBBER[o.id % 4]!) : o.kind === 'sand' ? [[-1, -3, 3, 3, '#d9b26a'], [-1, -3, 2, 1, '#f7e6b5']] : [[-1, -1, 3, 1, '#a9cbea']])))
  if (s.held === 'balloon' && s.hand) out.push(put(s, 'inhand', s.hand.x, s.hand.z, boxes(balloon(RUBBER[0]!, 0, 3))))
  return out
}
