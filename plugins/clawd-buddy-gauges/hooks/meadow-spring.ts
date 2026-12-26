// Spring: a shower, with one umbrella between them and puddles to jump in, after which the flowers shoot up; and the queen
// bee, whose bees carry the blooms off while one of them swings a net and the other has a spray. The person swats bees,
// and may take the hive and throw it out.
import { boxes, clamp, goTo, put, rest, rnd, set, spray, type Kid, type Meadow, type Part } from './meadow-sim'
import type { Area, Rect } from './snow-sim'

/** isOn: they are at it; it goes on drying after that */
export type Rain = { at: number; isOn: boolean; mid: number; puddles: { x: number; size: number }[]; dry: number; soaked: number; jumps: [number, number] }
export type Bee = { id: number; x: number; z: number; at: number; has: string | null }
export type Queen = { x: number; z: number; way: number; hp: number; state: 'fly' | 'swoop' | 'dazed' | 'fallen' | 'leave'; at: number; age: number; hurt: number; prey: number; swoopAt: number; brood: number; swing: number; next: number; stole: number; won: boolean }
export type Hive = { x: number; z: number; vx: number; vz: number }

const WATER = ['#a9cbea', '#6a9bcc', '#ffffff']
const POUR = 17 // seconds of it

// ---------------------------------------------------------------- the shower

export const startRain = (s: Meadow) => {
  if (s.w < 260) return false
  const puddles = [0.22, 0.45, 0.68].map(u => ({ x: Math.round((s.w * u + rnd(-14, 14)) / 2) * 2, size: 0 }))
  s.rain = { at: 0, isOn: true, mid: clamp((s.kids[0]!.x + s.kids[1]!.x) / 2, 50, s.w - 50), puddles, dry: 0, soaked: 0, jumps: [0, 0] }
  for (const k of s.kids) set(k, 'shelter')
  return true
}
/** the last of it, when something else is wanted */
export const endRain = (s: Meadow) => {
  if (s.rain) (s.rain.isOn = false), (s.rain.at = Math.max(s.rain.at, POUR))
}
const soak = (s: Meadow, x: number, but: number | null, reach = 34) => {
  for (const k of s.kids)
    if (k.id !== but && !k.mime && (k.act === 'puddle' || k.act === 'shelter') && Math.abs(k.x - x) < reach && k.z < 6) (k.z = 0), (k.way = Math.sign(x - k.x) || 1), set(k, 'flinch')
}
export const stepRain = (s: Meadow, dt: number) => {
  const q = s.rain
  if (!q) return
  q.at += dt
  q.soaked -= dt
  const isPouring = q.at < POUR
  for (const p of q.puddles) p.size = clamp(p.size + (isPouring ? dt / 7 : -dt / 14), 0, 1)
  if (isPouring) for (const f of s.flowers) (f.isWet = true), (f.grow = Math.min(1, f.grow + dt / 24))
  if (!isPouring && !q.isOn && q.puddles.every(p => p.size === 0)) return void (s.rain = null)
  // the hand through a puddle throws it at them
  const v = s.speed.x
  const p = s.hand && s.held === null && Math.abs(v) > 110 && Math.abs(s.hand.z) < 14 && q.soaked <= 0 ? q.puddles.find(o => o.size > 0.3 && Math.abs(o.x - s.hand!.x) < 22) : undefined
  if (p) {
    q.soaked = 0.25
    for (let i = 0; i < 9 && s.bits.length < 60; i++) s.bits.push({ x: p.x + rnd(-14, 14), z: 3, vx: Math.sign(v) * rnd(60, 190), vz: rnd(60, 150), left: rnd(0.5, 1), color: WATER[i % 3]! })
    soak(s, p.x + Math.sign(v) * 46, null, 48)
  }
  if (!q.isOn || !s.isActive) return
  for (const k of s.kids) {
    if (k.mime) continue
    const i = k.id as 0 | 1
    if (k.act === 'shelter') {
      // under the one umbrella, till one cannot wait any longer
      if (goTo(s, k, q.mid + (i ? -13 : 13), dt, 110)) k.way = i ? 1 : -1
      if (q.at > 6 + i * 2.5) (k.goal = Math.floor(Math.random() * q.puddles.length)), set(k, 'puddle')
    } else if (k.act === 'puddle') {
      const to = q.puddles[k.goal]!
      if (k.z === 0 && !goTo(s, k, to.x + (i ? -5 : 5), dt, 78)) {
        k.at = 0
        continue
      }
      k.isMoving = false
      // up, and down in the middle of it
      k.z = Math.max(0, 24 * Math.sin((Math.min(k.at, 0.6) / 0.6) * Math.PI))
      if (k.at < 0.6) continue
      k.z = 0
      k.at = 0
      if (to.size > 0.2) spray(s, 10, to.x, 2, WATER, 170), soak(s, to.x, k.id)
      q.jumps[i] += 1
      if (q.jumps[i] % 3 === 0) k.goal = (k.goal + 1) % q.puddles.length
    }
  }
  if (q.at > POUR + 3) {
    q.isOn = false
    for (const k of s.kids) (k.z = 0), k.act !== 'fall' && set(k, 'cheer')
  }
}

// ---------------------------------------------------------------- the queen

export const SWARM = 38 // the queen's health
const LOOT = 4 // blooms, and she has what she came for
const blooms = (s: Meadow) => s.flowers.filter(f => f.grow >= 0.5)
const addBee = (s: Meadow, x: number, z: number) => {
  if (s.bees.length < 6) s.bees.push({ id: s.nextId++, x, z, at: 0, has: null })
}
export const startBees = (s: Meadow) => {
  if (s.w < 340) return false
  // no flowers, no bees
  for (let i = 0; i < 90 && blooms(s).length < 6; i++) {
    const x = Math.round(rnd(80, s.w - 60) / 2) * 2
    const bud = s.flowers.find(f => f.grow < 0.5)
    if (bud) (bud.isWet = true), (bud.grow = 1)
    else if (s.flowers.every(f => Math.abs(f.x - x) >= 24)) s.flowers.push({ x, grow: 1, kind: i % 3, isWet: true })
  }
  const way = Math.random() < 0.5 ? 1 : -1
  s.queen = { x: way > 0 ? -30 : s.w + 30, z: 50, way, hp: SWARM, state: 'fly', at: 0, age: 0, hurt: 0, prey: 0, swoopAt: 5, brood: 1.5, swing: 0, next: 1, stole: 0, won: false }
  s.hive = { x: 40, z: s.h, vx: 0, vz: 0 }
  set(s.kids[0]!, 'net')
  set(s.kids[1]!, 'mist')
  return true
}
export const clearBees = (s: Meadow) => {
  s.queen = s.hive = null
  s.bees = []
  if (s.held === 'hive') s.held = null
}
const flee = (s: Meadow, q: Queen, isBeaten: boolean) => {
  q.state = isBeaten ? 'fallen' : 'leave'
  q.at = 0
  q.won = !isBeaten
  s.hive = null
  if (s.held === 'hive') s.held = null
  for (const k of s.kids) if (k.act !== 'fall') (k.z = 0), set(k, isBeaten ? 'cheer' : 'sulk')
}
export const hurtQueen = (s: Meadow, much: number) => {
  const q = s.queen
  if (!q || q.state === 'fallen' || q.state === 'leave') return
  q.hp -= much
  q.hurt = 0.12
  if (q.hp <= 0) flee(s, q, true)
  else if (q.state === 'swoop' && Math.random() < 0.35) (q.state = 'dazed'), (q.at = 0)
}
export const isQueenAt = (s: Meadow, x: number, z: number) => {
  const q = s.queen
  return !!q && q.state !== 'fallen' && q.state !== 'leave' && Math.abs(x - q.x) < 22 && z > q.z - 3 && z < q.z + 28
}
const swat = (s: Meadow, b: Bee) => {
  s.bees = s.bees.filter(o => o !== b)
  spray(s, 4, b.x, b.z, ['#f5c26b', '#ffffff'], 60)
}
const stepHive = (s: Meadow, dt: number) => {
  const o = s.hive
  if (!o) return
  if (s.held === 'hive') {
    if (s.hand) (o.x = s.hand.x), (o.z = Math.max(0, s.hand.z - 8))
    o.vx = o.vz = 0
    return
  }
  if (o.z > 0 || o.vz > 0) o.vz -= 700 * dt
  o.x += o.vx * dt
  o.z += o.vz * dt
  if (o.z <= 0) {
    if (o.vz < -260 && s.queen && s.queen.age > 2) for (let i = 0; i < 2; i++) addBee(s, o.x, 14)
    o.z = 0
    o.vz = o.vz < -120 ? -o.vz * 0.3 : 0
    o.vx *= Math.exp(-3 * dt)
  }
  if (o.x < -14 || o.x > s.w + 14) {
    // out with it: no more bees, and she takes it badly
    s.hive = null
    hurtQueen(s, SWARM * 0.35)
  }
}
const stepBee = (s: Meadow, b: Bee, dt: number) => {
  b.at += dt
  const isHome = b.has !== null || !s.queen || s.queen.state === 'fallen' || s.queen.state === 'leave'
  // a flower each, where there are enough
  const all = blooms(s)
  const f = isHome || !all.length ? undefined : all[b.id % all.length]!
  const to = f ? { x: f.x, z: 24 } : s.hive && b.has ? { x: s.hive.x, z: 16 } : { x: b.x < s.w / 2 ? -20 : s.w + 20, z: 50 }
  const [dx, dz] = [to.x - b.x, to.z - b.z]
  const far = Math.hypot(dx, dz)
  const pace = Math.min(far, (b.has ? 46 : 58) * dt)
  if (far > 1) (b.x += (dx / far) * pace), (b.z += (dz / far) * pace + Math.sin(s.time * 9 + b.id) * 14 * dt)
  if (f) {
    if (far > 7) b.at = 0
    else if (b.at > 2.2) {
      // off with its head; it grows again
      b.has = ['#e0524a', '#f5c26b', '#c58bd6'][f.kind]!
      f.grow = 0.3
      if (s.queen) s.queen.stole += 1
    }
  } else if (far < 8) s.bees = s.bees.filter(o => o !== b)
}
export const stepBees = (s: Meadow, dt: number, texts: Area[]) => {
  stepHive(s, dt)
  for (const b of [...s.bees]) stepBee(s, b, dt)
  const q = s.queen
  if (!q) return
  q.at += dt
  q.age += dt
  q.hurt -= dt
  q.swing -= dt
  if (q.state === 'fallen') {
    // down on her back, and then away home
    if (q.at < 2) q.z = Math.max(0, q.z - 90 * dt)
    else (q.z += 60 * dt), (q.x += q.way * 90 * dt)
    if (q.x < -40 || q.x > s.w + 40 || q.z > s.h + 10) s.queen = null
    return
  }
  if (q.state === 'leave') {
    q.x += q.way * 80 * dt
    q.z += 8 * dt
    if (q.x < -40 || q.x > s.w + 40) s.queen = null
    return
  }
  if (q.stole >= LOOT || (!s.bees.some(b => b.has) && !blooms(s).length)) return flee(s, q, false)
  if (q.age > 60) return flee(s, q, true)
  q.brood -= dt
  if (q.brood < 0 && s.hive) (q.brood = 1.5), addBee(s, s.hive.x, s.hive.z + 14)
  if (q.state === 'dazed') {
    q.z = Math.max(12, q.z - 50 * dt)
    if (q.at > 1.4) (q.state = 'fly'), (q.at = 0)
  } else if (q.state === 'fly') {
    let z = Math.min(s.h - 34, 48) + 5 * Math.sin(s.time * 2.2)
    for (const t of texts) if (q.x > t.x - 26 && q.x < t.x + t.w + 26 && z + 30 > t.z && z < t.z + t.h) z = Math.max(24, t.z - 32)
    const x = s.w * (0.5 + 0.36 * Math.sin(q.age * 0.42 * (q.way > 0 ? 1 : 1) - 1.4))
    const off = x - q.x
    if (Math.abs(off) > 4) q.way = Math.sign(off)
    q.x += clamp(off, -110 * dt, 110 * dt)
    q.z += clamp(z - q.z, -70 * dt, 70 * dt)
    const prey = s.kids[Math.random() < 0.5 ? 0 : 1]!
    if (q.age > q.swoopAt && prey.act !== 'fall' && !prey.mime) (q.state = 'swoop'), (q.at = 0), (q.prey = prey.id)
  } else {
    const k = s.kids[q.prey]!
    const [dx, dz] = [k.x - q.x, 6 - q.z]
    const far = Math.hypot(dx, dz) || 1
    q.way = Math.sign(dx) || 1
    q.x += (dx / far) * Math.min(far, 135 * dt)
    q.z += (dz / far) * Math.min(far, 135 * dt)
    if (far < 13 && k.act !== 'fall') {
      k.mime = null
      k.z = 0
      set(k, 'fall')
      spray(s, 6, k.x, 14, ['#f5c26b', '#ffffff'])
      q.at = 9
    }
    if (q.at > 2.4) (q.state = 'fly'), (q.at = 0), (q.swoopAt = q.age + rnd(4, 7))
  }
  if (!s.isActive) return
  const [net, can] = s.kids as [Kid, Kid]
  if (net.act === 'net' && !net.mime) {
    const near = [...s.bees].sort((a, b) => Math.abs(a.x - net.x) - Math.abs(b.x - net.x))[0]
    net.z = q.swing > 0 ? 8 * Math.sin((q.swing / 0.4) * Math.PI) : 0
    if (near) {
      if (Math.abs(near.x - net.x) > 14) goTo(s, net, near.x, dt, 74)
      else net.isMoving = false
      if (Math.abs(near.x - net.x) < 20 && near.z < 44 && q.swing < -0.9) {
        q.swing = 0.4
        net.way = Math.sign(near.x - net.x) || 1
        if (Math.random() < 0.55) swat(s, near)
      }
    } else net.isMoving = false
  }
  if (can.act === 'mist' && !can.mime) {
    const side = Math.sign(can.x - q.x) || 1
    const spot = clamp(q.x + side * 62, 16, s.w - 16)
    if (Math.abs(spot - can.x) > 16) goTo(s, can, spot, dt, 76)
    else can.isMoving = false
    q.next -= dt
    const off = q.x - can.x
    if (q.next < 0 && Math.abs(off) < 125 && q.x > 0 && q.x < s.w && s.shots.length < 24) {
      q.next = Math.floor(s.time * 0.5) % 2 ? 0.24 : 0.6
      can.way = Math.sign(off) || 1
      const from = { x: can.x + can.way * 20, z: 14 }
      const time = 0.4
      s.shots.push({ id: s.nextId++, kind: 'water', ...from, vx: (q.x - from.x) / time + rnd(-22, 22), vz: (q.z + 10 - from.z) / time + (170 * time) / 2 + rnd(-22, 22), by: can.id })
    }
  }
}
/** the person's hand on a bee, the queen or the hive */
export const pokeBees = (s: Meadow, x: number, z: number): boolean => {
  const b = s.bees.find(o => Math.hypot(o.x - x, o.z + 4 - z) < 13)
  if (b) return swat(s, b), true
  if (isQueenAt(s, x, z)) {
    if (s.queen!.hurt <= 0) hurtQueen(s, 1)
    return true
  }
  const o = s.hive
  if (!o || Math.abs(x - o.x) > 14 || z < o.z - 4 || z > o.z + 30) return false
  s.held = 'hive'
  // it does not like that
  addBee(s, o.x - 8, o.z + 16)
  return true
}
export const tossHive = (s: Meadow) => {
  if (s.hive) (s.hive.vx = clamp(s.speed.x, -650, 650)), (s.hive.vz = clamp(s.speed.z, -300, 380))
}

// ---------------------------------------------------------------- how it looks

const CANOPY = [4, 8, 11, 13, 14]
export const drawPuddles = (s: Meadow): Rect[] =>
  (s.rain?.puddles ?? []).flatMap((p, i) => {
    const half = Math.round(p.size * 11)
    if (!half) return []
    const parts: Part[] = [[-half, 0, half * 2, 1, '#6a9bcc'], [-half + 1, 1, Math.max(1, half * 2 - 2), 1, '#4f7fb5'], [-Math.round(half / 2), 0, Math.max(1, Math.round(half / 2)), 1, '#a9cbea']]
    return [put(s, `puddle${i}`, p.x, 0, boxes(parts))]
  })
const drawQueen = (s: Meadow, q: Queen): Rect[] => {
  const isLit = q.hurt > 0
  const [gold, dark, pale] = isLit ? ['#fff3c4', '#b98a4a', '#ffffff'] : ['#f5b93a', '#6b4a2f', '#cfe0f0']
  const isDown = q.state === 'fallen' && q.at < 2
  const parts: Part[] = []
  // wings, a blur of two places
  if (!isDown) parts.push(...(Math.floor(s.time * 16) % 2 ? ([[-5, -15, 4, 5, pale], [0, -16, 4, 6, pale]] as Part[]) : ([[-8, -12, 6, 3, pale], [-1, -13, 6, 3, pale]] as Part[])))
  for (let x = -9; x < 7; x++) {
    const half = Math.max(1, Math.round(4.6 * Math.sqrt(1 - ((x + 1) / 8.6) ** 2)))
    parts.push([x, -5 - half, 1, half * 2, Math.floor((x + 9) / 3) % 2 ? dark! : gold!])
  }
  parts.push([-11, -6, 2, 1, dark!], [6, -10, 6, 7, gold!], [7, -8, 2, 2, '#ffffff'], [10, -8, 2, 2, '#ffffff'], [8, -7, 1, 1, '#1c1b1a'], [11, -7, 1, 1, '#1c1b1a'], [8, -4, 3, 1, dark!])
  if (q.state === 'dazed' || isDown) parts.push([7, -8, 5, 2, dark!])
  else parts.push([6, -9, 3, 1, dark!], [10, -9, 2, 1, dark!])
  parts.push([6, -12, 6, 2, '#ffe08a'], [6, -14, 1, 2, '#ffe08a'], [9, -14, 1, 2, '#ffe08a'], [11, -14, 1, 2, '#ffe08a'], [9, -12, 1, 1, '#e0524a'])
  const out = [put(s, 'queen', q.x, q.z, boxes(isDown ? parts.map(([x, y, w, h, c]): Part => [x, -y - h - 0, w, h, c]).map(([x, y, w, h, c]): Part => [x, y - 14, w, h, c]) : parts, q.way), 6)]
  if (q.state !== 'fallen' && q.state !== 'leave') {
    const left = Math.max(1, Math.round((q.hp / SWARM) * 22))
    out.push(put(s, 'queenhp', q.x, q.z, boxes([[-12, -20, 24, 3, '#1c1b1a'], [-11, -19, left, 1, q.hp > SWARM / 2 ? '#6fae5a' : q.hp > SWARM / 4 ? '#f5a623' : '#e0524a']]), 6))
  }
  return out
}
export const drawSpring = (s: Meadow): Rect[] => {
  const out: Rect[] = []
  const o = s.hive
  if (o) {
    const parts: Part[] = [3, 5, 6, 7, 7, 6, 4].flatMap((half, i): Part[] => [[-half, i * 2 - 14, half * 2, 2, i % 2 ? '#b9812c' : '#d9a441'], [-half, i * 2 - 14, 1, 2, '#f0c878']])
    out.push(put(s, 'hive', o.x, o.z, boxes([...parts, [-2, -6, 4, 3, '#6b4a2f'], [-1, -16, 2, 2, '#7a5a45']])))
  }
  for (const b of s.bees) {
    const way = b.has || b.at === 0 ? 1 : -1
    const parts: Part[] = [[-2, -3, 5, 2, '#f5b93a'], [0, -3, 1, 2, '#6b4a2f'], [2, -3, 1, 2, '#6b4a2f'], Math.floor(s.time * 14 + b.id) % 2 ? [-1, -5, 2, 2, '#cfe0f0'] : [-2, -4, 3, 1, '#cfe0f0']]
    if (b.has) parts.push([-1, -1, 3, 2, b.has], [0, 1, 1, 1, '#4f7f40'])
    out.push(put(s, `bee${b.id}`, b.x, b.z, boxes(parts, way)))
  }
  if (s.queen) out.push(...drawQueen(s, s.queen))
  const r = s.rain
  if (!r) return out
  // whoever is under it holds it up; left alone it lies there till they are done
  const holder = r.isOn && s.isActive ? s.kids.find(k => k.act === 'shelter' && !k.isMoving) : undefined
  const isUp = holder !== undefined || (r.isOn && r.at < 6)
  if (holder) out.push(put(s, 'umbrella', r.mid, 0, boxes([...CANOPY.flatMap((half, i): Part[] => [[-half, i - 21, half * 2, 1, '#e0524a'], [-Math.round(half * 0.4), i - 21, Math.round(half * 0.8), 1, '#f7e6d5']]), [0, -22, 1, 1, '#5a4030'], [0, -16, 1, 11, '#5a4030'], [1, -6, 1, 1, '#5a4030']])))
  if (r.at < POUR) {
    const n = Math.round(clamp(s.w / 16, 16, 44) * Math.min(1, r.at / 1.5, (POUR - r.at) / 1.5))
    for (let i = 0; i < n; i++) {
      const x = ((i * 137.5) % s.w) + 1
      const z = s.h - ((s.time * (230 + (i % 3) * 25) + i * 53) % s.h)
      if (z < 4 || (isUp && Math.abs(x - r.mid) < 28 && z < 34)) continue
      if (s.texts.some(t => x > t.x - 4 && x < t.x + t.w + 4 && z > t.z - 4 && z < t.z + t.h + 6)) continue
      out.push(put(s, `rain${i}`, x, z, boxes([[0, -3, 1, 3, i % 3 ? '#6a9bcc' : '#a9cbea']])))
    }
  }
  return out
}
/** what each has in its hands */
export const toolOf = (s: Meadow, k: Kid): Part[] => {
  if (k.act === 'net') return s.queen && s.queen.swing > 0.1 ? [[7, -7, 6, 1, '#7a5a45'], [13, -9, 5, 1, '#e3e8f0'], [13, -8, 1, 4, '#e3e8f0'], [17, -8, 1, 4, '#e3e8f0'], [14, -8, 3, 5, '#8fb6dd']] : [[7, -14, 1, 9, '#7a5a45'], [5, -19, 5, 1, '#e3e8f0'], [5, -18, 1, 4, '#e3e8f0'], [9, -18, 1, 4, '#e3e8f0'], [6, -18, 3, 4, '#8fb6dd']]
  if (k.act === 'mist') return [[6, -8, 4, 6, '#c58bd6'], [6, -8, 1, 6, '#e3c9ec'], [7, -10, 2, 2, '#5f6b80'], [9, -10, 2, 1, '#5f6b80']]
  return []
}
