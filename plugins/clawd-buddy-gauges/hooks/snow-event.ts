// What the days add to the snow: at Christmas they trim a tree and give each other presents, at New Year they let off
// fireworks. All of it can be meddled with: shaken, opened, lit, knocked over.
import { unbox } from './snow-loot'
import { callSanta } from './snow-santa'
import { free } from './snow-extras'
import { clearing, letGo, turn, walkTo, type Kid } from './snow-kids'
import { isRunOver } from './snow-truck'
import { G, around, ballAt, cut, depthAt, heap, isRolled, radius, spend, spray, type Area, type Rect, type Sim } from './snow-sim'

export type Event = 'noel' | 'newyear'
export type Treat = 'tree' | 'gift' | 'fireworks' | 'santa'
export type Tree = { x: number; up: number; hung: number; shake: number; age: number }
export type Gift = { x: number; by: number; isSet: boolean; at: number; isPrank: boolean }
export type Rocket = { x: number; z: number; vx: number; vz: number; fuse: number; color: number; isUp: boolean; top: number }
export type Spark = { x: number; z: number; vx: number; vz: number; left: number; color: string }

const FULL = 9 // baubles
const REACH = 90 // of the plough blowing up
const LASTS = 420 // seconds a tree stands
const COLORS = [['#E0524A', '#F5A29B'], ['#F5C26B', '#FFE9B8'], ['#6A9BCC', '#B8D6F2'], ['#C58BD6', '#EBCBF3']] as const

// ---------------------------------------------------------------- how each begins

const trimTree = (s: Sim) => {
  if (!s.tree) {
    const a = clearing(s, 110)
    if (a === null) return false
    s.tree = { x: Math.round((a + 55) / G) * G, up: 0, hung: 0, shake: 0, age: 0 }
  } else if (s.tree.hung >= FULL) return false
  const line = [...s.kids].sort((p, q) => p.x - q.x)
  line.forEach((k, i) => (free(s, k), walkTo(k, s.tree!.x + (i ? 24 : -24), 'trim')))
  return true
}
const bringGift = (s: Sim) => {
  if (s.gift) return false
  const by = Math.random() < 0.5 ? 0 : 1
  const [k, foe] = [s.kids[by]!, s.kids[1 - by]!]
  for (const o of s.kids) free(s, o)
  turn(foe, 'rest')
  foe.wait = 40
  turn(k, 'bring')
  s.gift = { x: k.x, by, isSet: false, at: 0, isPrank: Math.random() < 0.25 }
  return true
}
const plantRockets = (s: Sim) => {
  if (s.rockets.length) return false
  const a = clearing(s, 120)
  if (a === null) return false
  const [k, foe] = s.kids as [Kid, Kid]
  for (const o of s.kids) free(s, o)
  walkTo(k, a + 20, 'plant')
  walkTo(foe, a > s.w / 2 ? a - 50 : a + 170, 'rest')
  return true
}
export const treat = (s: Sim, what: Treat): boolean => {
  if (what === 'santa') return callSanta(s)
  if (s.kids.length < 2) return false
  return what === 'tree' ? trimTree(s) : what === 'gift' ? bringGift(s) : plantRockets(s)
}
/** one of the day's own, when it is time for it */
export const celebrate = (s: Sim): boolean => {
  if (!s.event || s.time < s.eventAt) return false
  s.eventAt = s.time + 70 + Math.random() * 80
  if (s.event === 'newyear') return treat(s, 'fireworks')
  return treat(s, 'tree') || treat(s, Math.random() < 0.55 ? 'santa' : 'gift')
}

// ---------------------------------------------------------------- what they do at it

/** false once this one is done */
export const feasting = (s: Sim, k: Kid, dt: number): boolean => {
  if (k.act === 'trim') {
    const t = s.tree
    if (!t) return false
    k.way = Math.sign(t.x - k.x) || 1
    if (t.up < 1) return true
    if (k.at > 1.1) {
      k.at = 0
      t.hung += 1
      if (t.hung >= FULL) for (const o of s.kids) if (o.act === 'trim' || (o.act === 'walk' && o.then === 'trim')) turn(o, 'cheer')
    }
    return true
  }
  if (k.act === 'bring') {
    const g = s.gift
    const foe = s.kids.find(o => o !== k)!
    if (!g) return false
    const off = foe.x - k.x
    k.way = Math.sign(off) || 1
    if (Math.abs(off) > 33) {
      k.x += k.way * Math.min(Math.abs(off) - 32, 46 * dt)
      return true
    }
    if (foe.act !== 'rest') return k.at < 20
    g.isSet = true
    g.at = 0
    g.x = Math.round((k.x + foe.x) / 2 / G) * G
    foe.way = -k.way
    turn(foe, 'open')
    k.wait = 5
    turn(k, 'rest')
    return true
  }
  if (k.act === 'open') return s.gift !== null
  // planting: one rocket after the other, then well away from them
  if (Math.floor(k.at / 0.7) > s.rockets.length && s.rockets.length < 3) {
    k.x += 24
    s.rockets.push({ x: Math.round((k.x + 12) / G) * G, z: 0, vx: 0, vz: 0, fuse: 99, color: Math.floor(Math.random() * COLORS.length), isUp: false, top: 74 + Math.random() * 22 })
  }
  if (k.at > 2.6) {
    s.rockets.forEach((r, i) => (r.fuse = Math.min(r.fuse, 2.2 + i * 1.1)))
    const x = s.rockets[0]?.x ?? k.x
    walkTo(k, x > s.w / 2 ? x - 90 : x + 140, 'rest')
  }
  return true
}

export const sparkle = (s: Sim, n: number, x: number, z: number, colors: readonly string[], fast: number) => {
  for (let i = 0; i < n && s.sparks.length < 90; i++) {
    const a = (i / n) * Math.PI * 2
    const v = fast * (i % 2 ? 1 : 0.6)
    s.sparks.push({ x, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v + 20, left: 0.8 + Math.random() * 0.7, color: colors[i % colors.length]! })
  }
}
const openGift = (s: Sim) => {
  const g = s.gift
  if (!g) return
  s.gift = null
  const [by, to] = [s.kids[g.by], s.kids[1 - g.by]]
  const z = depthAt(s, g.x) + 8
  const isTheirs = (k: Kid | undefined): k is Kid => k !== undefined && ['rest', 'open', 'bring'].includes(k.act)
  if (g.isPrank && g.isSet) {
    // a snowball on a spring
    spray(s, 14, (to?.x ?? g.x) - 4, z + 8, 0, 120, 150)
    if (isTheirs(to)) turn(to, 'fall')
  } else {
    sparkle(s, 22, g.x, z, ['#E0524A', '#F5C26B', '#6A9BCC', '#6FAE5A'], 100)
    if (isTheirs(to)) turn(to, 'cheer')
    unbox(s, g.x, z, isTheirs(to) ? to : undefined)
  }
  if (isTheirs(by)) turn(by, 'cheer')
}
const burstRocket = (s: Sim, r: Rocket) => {
  s.rockets = s.rockets.filter(o => o !== r)
  sparkle(s, 28, r.x, r.z, COLORS[r.color]!, 95)
}
const shake = (s: Sim, t: Tree, way: number, lose: number) => {
  t.shake = 0.6
  const n = Math.min(t.hung, lose)
  t.hung -= n
  for (let i = 0; i < n; i++) s.sparks.push({ x: t.x, z: depthAt(s, t.x) + 14 + i * 3, vx: way * 50 + (Math.random() - 0.5) * 90, vz: 60 + Math.random() * 60, left: 1.4, color: COLORS[i % 4]![0] })
  spray(s, 10, t.x, 26, way * 20, 110, 40)
}
const topple = (s: Sim, t: Tree, way: number) => {
  shake(s, t, way, FULL)
  spray(s, 12, t.x, 10, way * 60, 120, 120)
  for (const k of s.kids) if (k.act === 'trim' || (k.act === 'walk' && k.then === 'trim')) letGo(s, k), turn(k, 'sulk')
  s.tree = null
}

export const stepEvent = (s: Sim, dt: number) => {
  const t = s.tree
  if (t) {
    t.age += dt
    t.shake = Math.max(0, t.shake - dt)
    const isOld = t.age > LASTS || (!s.event && t.age > 120)
    t.up = isOld ? t.up - dt : Math.min(1, t.up + dt)
    const b = ballAt(s, t.x, 8, 36)
    if (t.up <= 0) s.tree = null
    else if (b && !isRolled(s, b)) shake(s, t, Math.sign(b.vx), 4), spend(s, b)
    else if (b && radius(b) > 13) topple(s, t, Math.sign(b.vx))
    else if (b && t.shake === 0) shake(s, t, Math.sign(b.vx), 2)
    else if (isRunOver(s, t.x)) topple(s, t, s.truck!.way)
    else if (s.boom && s.boom.at < 0.1 && Math.abs(s.boom.x - t.x) < REACH) topple(s, t, Math.sign(t.x - s.boom.x) || 1)
  }
  const g = s.gift
  if (g) {
    const by = s.kids[g.by]
    g.at += dt
    if (!by) s.gift = null
    else if (!g.isSet) {
      g.x = by.x
      // it was knocked out of its hands
      if (by.act !== 'bring') s.gift = null, spray(s, 6, g.x, 20, 0, 90, 90)
    } else {
      const b = ballAt(s, g.x, 6, 14)
      if (b || isRunOver(s, g.x)) {
        s.gift = null
        spray(s, 8, g.x, 8, b ? Math.sign(b.vx) * 50 : 0, 90, 110)
        for (const k of s.kids) if (k.act === 'open' || k.act === 'rest') turn(k, 'sulk')
        if (b && !isRolled(s, b)) spend(s, b)
      } else if (g.at > 1.7) openGift(s)
    }
  }
  for (const r of [...s.rockets]) {
    if (!r.isUp) {
      r.fuse -= dt
      const b = ballAt(s, r.x, 4, 16)
      if (b || isRunOver(s, r.x)) {
        // over it goes, and off along the snow
        r.isUp = true
        r.vx = (b ? Math.sign(b.vx) : s.truck!.way) * 260
        r.vz = 20
        r.z = depthAt(s, r.x) + 9
        r.top = 999
        r.fuse = 0.9
        if (b && !isRolled(s, b)) spend(s, b)
      } else if (r.fuse <= 0) (r.isUp = true), (r.fuse = 3), (r.z = depthAt(s, r.x) + 4), (r.vx = (Math.random() - 0.5) * 16)
      continue
    }
    r.fuse -= dt
    const isLow = r.top === 999
    if (!isLow) r.vz = Math.min(150, r.vz + 260 * dt)
    r.x += r.vx * dt
    r.z = Math.max(depthAt(s, r.x) + 6, r.z + (isLow ? 0 : r.vz * dt))
    if (s.sparks.length < 70) s.sparks.push({ x: r.x - Math.sign(r.vx) * (isLow ? 8 : 0), z: r.z - (isLow ? 0 : 6), vx: (Math.random() - 0.5) * 30, vz: -20, left: 0.35, color: Math.random() < 0.5 ? '#F5C26B' : '#F07F2E' })
    const hit = isLow ? s.kids.find(k => Math.abs(k.x - r.x) < 10 && k.act !== 'fall' && k.act !== 'sleep' && k.act !== 'rolled' && k.act !== 'flat') : undefined
    if (hit) free(s, hit), turn(hit, 'fall')
    if (hit || r.fuse <= 0 || r.z >= Math.min(r.top, s.h - 26) || r.x < 0 || r.x > s.w) {
      if (isLow) around(s, r.x, 20, i => cut(s, i, 3 + ((i - r.x) / 6) ** 2))
      burstRocket(s, r)
    }
  }
  for (const c of s.sparks) (c.vz -= 110 * dt), (c.vx *= Math.exp(-1.2 * dt)), (c.x += c.vx * dt), (c.z += c.vz * dt), (c.left -= dt)
  s.sparks = s.sparks.filter(c => c.left > 0 && c.z > depthAt(s, c.x))
}

/** the person's press: the tree is shaken, a present opened, a rocket lit; false when it is on none of them */
export const poke = (s: Sim, x: number, z: number): boolean => {
  const up = z - depthAt(s, x)
  const r = s.rockets.find(o => !o.isUp && Math.abs(o.x - x) < 8 && up > -4 && up < 24)
  if (r) return (r.fuse = 0), true
  if (s.gift?.isSet && Math.abs(s.gift.x - x) < 10 && up > -4 && up < 18) return openGift(s), true
  const t = s.tree
  if (!t || t.up < 1 || up < 8 || up > 40 || Math.abs(t.x - x) > 16 - up * 0.3) return false
  shake(s, t, Math.sign(t.x - x) || 1, 0)
  // it comes down on whoever is under it
  heap(s, t.x, 22, 40)
  for (const k of s.kids) if (Math.abs(k.x - t.x) < 30 && (k.act === 'rest' || k.act === 'trim')) turn(k, 'fall')
  return true
}

// ---------------------------------------------------------------- how it looks

type Part = readonly [number, number, number, number, string]
export const boxesOf = (parts: readonly Part[]): Rect[] => parts.map(([x, y, w, h, color], i) => ({ key: `${i}`, x: x * G, y: y * G, w: w * G, h: h * G, color }))
const on = (s: Sim, key: string, x: number, up: number, parts: readonly Part[]): Rect => ({ key, x: Math.round(x / G) * G, y: s.h - Math.round((depthAt(s, x) + up) / G) * G + G, w: 0, h: 0, kids: boxesOf(parts) })

const TIERS = [1, 1, 2, 3, 4, 2, 3, 4, 5, 6, 3, 4, 5, 6, 7]
const BAUBLES = [[-1, -12], [2, -10], [-4, -7], [1, -7], [4, -7], [-5, -3], [-1, -4], [2, -3], [5, -3]] as const
export const drawTree = (s: Sim, t: Tree): Rect => {
  const tall = Math.max(1, Math.round(TIERS.length * t.up))
  const parts: Part[] = [[-1, -2, 2, 2, '#7A5A45']]
  TIERS.slice(0, tall).forEach((half, i) => {
    const y = i - tall - 2
    const isEdge = [4, 9, 14].includes(i)
    const sway = t.shake > 0 && i < 8 ? Math.round(Math.sin(t.shake * 30)) : 0
    parts.push([-half + sway, y, half, 1, '#5C9A4C'], [sway, y, half, 1, '#4F7F40'])
    if (isEdge && t.shake === 0) parts.push([-half, y, 2, 1, '#FFFFFF'], [half - 3, y, 2, 1, '#FFFFFF'])
  })
  if (t.up === 1) {
    BAUBLES.slice(0, Math.max(0, t.hung)).forEach(([x, y], i) => {
      const isLit = t.hung >= FULL && (Math.floor(s.time * 1.6) + i) % 3 === 0
      parts.push([x, y - 2, 1, 1, COLORS[i % 4]![isLit ? 1 : 0]])
    })
    if (t.hung >= FULL) parts.push([-1, -19, 2, 3, '#F5C26B'], [-2, -18, 4, 1, Math.floor(s.time * 2) % 2 ? '#FFE9B8' : '#F5C26B'])
  }
  return on(s, 'tree', t.x, 0, parts)
}
export const giftParts = (kind: number): Part[] => {
  const [box, band] = kind ? ['#4F6FA8', '#F5C26B'] : ['#E0524A', '#FFFFFF']
  return [[-4, -6, 8, 6, box], [-1, -6, 2, 6, band], [-4, -4, 8, 1, band], [-3, -8, 2, 2, band], [1, -8, 2, 2, band]]
}
export const drawGift = (s: Sim, g: Gift): Rect => {
  const hop = g.isSet && g.at > 0.8 ? Math.floor(g.at * 10) % 2 : 0
  return on(s, 'gift', g.x, g.isSet ? hop * G : 20, giftParts(g.by))
}
export const drawRockets = (s: Sim): Rect[] =>
  s.rockets.map((r, i) => {
    const [dark, light] = COLORS[r.color]!
    if (r.top === 999 && r.isUp) return on(s, `rocket${i}`, r.x, r.z - depthAt(s, r.x), r.vx > 0 ? [[-3, -2, 5, 2, dark], [2, -2, 1, 2, light]] : [[-2, -2, 5, 2, dark], [-3, -2, 1, 2, light]])
    const parts: Part[] = [[0, -5, 1, 5, '#7A5A45'], [-1, -9, 2, 5, dark], [-1, -10, 2, 1, light]]
    if (!r.isUp && r.fuse < 5) parts.push([-2, -4 + (Math.floor(s.time * 10) % 2), 1, 1, '#FFE08A'])
    return on(s, `rocket${i}`, r.x, r.isUp ? r.z - depthAt(s, r.x) : 0, parts)
  })
export const drawSparks = (s: Sim, texts: Area[]): Rect[] =>
  s.sparks
    .filter(c => !texts.some(t => c.x > t.x - 4 && c.x < t.x + t.w + 4 && c.z > t.z - 4 && c.z < t.z + t.h + 4))
    .map((c, i) => ({ key: `spark${i}`, x: Math.round(c.x / G) * G, y: Math.round((s.h - c.z) / G) * G, w: G, h: G, color: c.color }))
/** the snowman's hat at Christmas: for a head `r` art pixels round, from its middle */
export const hatOn = (r: number): Part[] => {
  const half = Math.max(2, Math.round(r * 0.75))
  const parts: Part[] = [[-half, -r - 1, half * 2, 2, '#FFFFFF']]
  for (let i = 0; i < half; i++) parts.push([-half + 1 + i, -r - 2 - i, Math.max(1, (half - i) * 2 - 2), 1, '#E0524A'])
  parts.push([half - 1, -r - 1 - half, 2, 2, '#FFFFFF'])
  return parts
}
