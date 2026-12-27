// What the big Clawd does in some of his looks goes through the whole band: a cut of the katana, the blast of the bazooka, a
// wave he surfs. LOOKS says at which frame of a look what sets out; it is counted as his own drawing counts (pet-client.tsx),
// so the band is hit as he strikes. A new look only needs its line there.
// Nearly all of it is worked out from how long ago it set out, and nothing is kept. What it does to the snow, the trees and
// the small Clawds (`isHard`) comes once in a while only: a look goes round and round, and they are to get something done.
import { CLEAR, bigAt, bitAt, homeAt, isActing } from './snow-big'
import { free } from './snow-extras'
import { CLICK, drawAfter } from './snow-dark'
import { takeOffence } from './snow-feud'
import { turn, type Kid, type Pose } from './snow-kids'
import { drawAsh, drawBeach, drawGather, drawHeist, drawSuper, isFiring, isLit, waveAt } from './snow-show'
import { burnTrees, fellTrees, hopTrees, shakeTrees, sliceTrees, stick, woods } from './scenery'
import { G, around, burst, byId, cut, depthAt, radius, riderOf, spray, type Area, type Rect, type Sim } from './snow-sim'

/** the look his drawing is in: ms a frame, and how many of them */
export type Look = { name: string; ms: number; count: number }
type Once = 'slash' | 'rocket' | 'nuke' | 'blaze' | 'gather' | 'super' | 'shock' | 'quake' | 'bolts' | 'clones' | 'stars' | 'bats' | 'cloud' | 'wave' | 'wasted' | 'fling' | 'splash' | 'shield' | 'hex' | 'swing' | 'arrows' | 'beam' | 'scan' | 'lasso' | 'portals' | 'gust'
type Always = 'rain' | 'code' | 'fireflies' | 'confetti' | 'notes' | 'bullets' | 'suck' | 'rush' | 'torch'
type Strike = { kind: Once; t: number; was: number; isHard: boolean; seed: number; tint: string[]; cut?: number[]; glow?: number; isOver?: boolean } // cut: the heads coming off; glow: how much there is of what burns about him, over once he is in another look
export type Wide = { look: Look | null; at: number; frame: number; always: { kind: Always; tint: string[]; t: number; left: number | null } | null; strikes: Strike[]; hardAt: number; hardTill: number; wind: number }
export const createWide = (): Wide => ({ look: null, at: 0, frame: -1, always: null, strikes: [], hardAt: 0, hardTill: 0, wind: 0 })

const WHITE = '#FFFFFF'
const PALE = '#DCEBFA'
const BLUE = '#6A9BCC'
const CYAN = '#7FD6E8'
const GOLD = '#F2C14E'
const CREAM = '#FFF1B8'
const FLAME = '#F2A33A'
const RED = '#E0524A'
const DEEP = '#B3322C'
const PINK = '#EE9CC0'
const GREEN = '#6FB65A'
const LEAF = '#A9C46C'
const GREY = '#9AA0AC'
const DARK = '#3D3D3A'
const NAVY = '#3F4F86'
const SKIN = '#EBA58E'
const PARTY = [GOLD, BLUE, RED, GREEN, PINK]

type Line = { on?: [frame: number, kind: Once, ...tint: string[]][]; always?: [kind: Always, ...tint: string[]] }
export const LOOKS: Record<string, Line> = {
  'play.katana': { on: [[2, 'slash']] },
  'play.bazooka': { on: [[2, 'rocket'], [10, 'nuke']] },
  'running.gatling': { always: ['bullets'] },
  'error.flamethrower': { on: [[4, 'blaze']] },
  'play.power': { on: [[3, 'gather'], [14, 'super']] },
  'running.naruto': { always: ['rush', NAVY, GREY], on: [[8, 'stars']] },
  'delegating.bunshin': { on: [[4, 'clones']] },
  'idle.boxing': { on: [[9, 'shock', RED, WHITE], [19, 'wasted']] },
  'error.fart': { on: [[7, 'cloud', GREEN, LEAF]] },
  'play.matrix': { always: ['code'] },
  'tooling.hammer': { on: [[2, 'quake'], [7, 'quake'], [12, 'quake']] },
  'compacting.vacuum': { always: ['suck'] },
  'error.rain': { always: ['rain'], on: [[13, 'bolts', WHITE, GOLD]] },
  'error.spill': { on: [[8, 'splash', RED, WHITE, GREEN, GOLD]] },
  'play.flashlight': { always: ['torch'] },
  'searching.firefly': { always: ['fireflies'] },
  'done.dance': { always: ['confetti', ...PARTY] },
  'done.trophy': { always: ['confetti', GOLD, CREAM, FLAME] },
  'done.sunflower': { always: ['confetti', GOLD, FLAME, GREEN] },
  'play.surf': { on: [[4, 'wave']] },
  'responding.sax': { always: ['notes', GOLD, BLUE, PINK, GREEN] },
  'rallying.conduct': { always: ['notes', GOLD, BLUE] },
  'rallying.horde': { on: [[21, 'fling']] },
  // the heroes
  'tooling.thor': { on: [[3, 'bolts', WHITE, CYAN], [7, 'quake', CYAN]] },
  'compacting.hulk': { on: [[15, 'quake', GREEN]] },
  'waiting.captain-america': { on: [[5, 'shield']] },
  'responding.scarlet-witch': { on: [[8, 'hex', RED, PINK]] },
  'running.iron-man': { always: ['rush', CYAN, WHITE] },
  'running.flash': { always: ['rush', GOLD, RED] },
  'searching.spider-man': { on: [[11, 'swing']] },
  'error.hawkeye': { on: [[8, 'arrows']] },
  'idle.superman-cape': { on: [[16, 'gust', RED, BLUE]] },
  'planning.batman': { on: [[8, 'bolts', WHITE, BLUE], [9, 'bats']] },
  'tooling.green-lantern': { on: [[4, 'beam', GREEN]] },
  'waiting.wonder-woman': { on: [[6, 'lasso']] },
  'reading.cyborg': { on: [[4, 'scan', CYAN]] },
  'thinking.doctor-strange': { on: [[7, 'portals', FLAME, GOLD]] },
}
const lineOf = (look: Look | null) => (look ? LOOKS[look.name.split('+')[0]!] : undefined)

/** The rocket, in seconds from the flash: it grows, it takes the sky, all is white, all is dark; then the wave comes over the band */
export const NUKE = { glow: 0.22, sweep: 0.44, white: 0.56, dark: 1.76, pass: 0.8 }
/** seconds each is there */
const LASTS: Record<Once, number> = {
  slash: 4.9, rocket: 0.46, nuke: NUKE.dark + 4.2, blaze: 2.6, gather: 1.65, super: 12.2, shock: 1.2, quake: 1.4, bolts: 0.75, clones: 1.5, stars: 0.9, bats: 2, cloud: 4.6, wave: 4.4, wasted: 0.8, fling: 1.5,
  splash: 1.5, shield: 0.55, hex: 1, swing: 0.7, arrows: 1.9, beam: 0.6, scan: 0.7, lasso: 1.1, portals: 1.2, gust: 0.8,
}
/** px a second, of what goes from him to the far end */
const SPEED: Partial<Record<Once, number>> = { blaze: 420, shock: 900, super: 640, quake: 700, cloud: 135, wave: 260 }
const FADE = 0.5
const EVERY = 14 // seconds from one that hits hard to the next
const HARD = 1.7 // and so long all that sets out does: one look may do several things

const originOf = (s: Sim) => homeAt(s) - 26
const frontOf = (s: Sim, q: Strike) => (q.kind === 'nuke' ? waveAt(s, q.t) : originOf(s) - (SPEED[q.kind] ?? 0) * q.t)
/** 0 to 1, always the same for the same two */
const dice = (seed: number, i: number) => {
  const n = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453
  return n - Math.floor(n)
}

// ---------------------------------------------------------------- when

export const setLook = (s: Sim, look: Look | null) => {
  const w = s.wide
  if (look?.name === w.look?.name) return
  w.look = look
  w.at = 0
  w.frame = -1
}
/** a tick of his drawing. @param isUnseen he is not in his look just now: it goes on, and nothing comes of it */
export const tickLook = (s: Sim, seconds: number, isUnseen = false) => {
  const w = s.wide
  let line = isUnseen || s.w < 240 ? undefined : lineOf(w.look)
  // on his way over the band he has these with him; the rest sets out from his corner
  if (s.big?.out?.what === 'look' && s.big.out.isReady && !['torch', 'suck'].includes(line?.always?.[0] ?? '')) line = undefined
  const kind = line?.always?.[0]
  if (kind && (w.always?.kind !== kind || w.always.left !== null)) w.always = { kind, tint: line!.always!.slice(1), t: 0, left: null }
  else if (!kind && w.always && w.always.left === null) w.always.left = FADE
  if (!w.look) return
  w.at += seconds
  const now = Math.floor((w.at + 1e-6) / (w.look.ms / 1000))
  for (let n = Math.max(w.frame + 1, now - 6); n <= now; n++)
    for (const [frame, what, ...tint] of line?.on ?? []) if (n % w.look.count === frame) strike(s, what, tint)
  w.frame = now
}

const strike = (s: Sim, kind: Once, tint: string[]) => {
  const w = s.wide
  const isCalm = !s.truck && !s.boom && !s.tent && !s.party && !s.big?.out && !s.big?.feud
  if (isCalm && s.time >= w.hardAt) (w.hardAt = s.time + EVERY), (w.hardTill = s.time + HARD)
  if (w.strikes.length > 5) w.strikes.shift()
  // what it does to them and theirs they will not have
  if (isCalm && s.time <= w.hardTill && WRONGS.includes(kind) && (kind !== 'quake' || tint.length) && s.kids.some(k => !isSafe(s, k, kind))) takeOffence(s)
  w.strikes.push({ kind, t: 0, was: kind === 'nuke' ? -1 : originOf(s), isHard: isCalm && s.time <= w.hardTill, seed: Math.random() * 99, tint })
}
export const isWideOn = (s: Sim) => s.wide.strikes.length > 0 || s.wide.always !== null || s.big?.out?.what === 'look'

// ---------------------------------------------------------------- what it does

const WRONGS: Once[] = ['blaze', 'super', 'shock', 'quake', 'bolts', 'cloud', 'fling', 'splash', 'arrows', 'beam']
const LOOSE: Kid['act'][] = ['rest', 'walk', 'sulk', 'cheer', 'beside', 'scoop', 'push', 'lift', 'carry', 'place', 'help', 'toast', 'ready', 'pack', 'throw', 'hit', 'pile', 'climb']
// they are in on it: behind their wall, in the air, or masters of the sword themselves (but not of his)
const isSafe = (s: Sim, k: Kid, kind?: Once) => ['boom', 'hero', ...(kind === 'slash' ? [] : ['ninja'])].includes(bitAt(s, k) ?? '')
/** @param isAll whoever it is: no wall is any good against it */
export const bowlOver = (s: Sim, k: Kid, way = 1, isAll = false) => {
  if (!LOOSE.includes(k.act) || (!isAll && isSafe(s, k))) return
  free(s, k)
  k.mime = null
  k.way = way
  turn(k, 'fall')
}
/** nobody has hold of it */
const isFree = (s: Sim, id: number) => ![s.held, s.pushed, s.worked, s.carried, s.ram].includes(id)
const heads = (s: Sim, lo: number, hi: number) => s.balls.filter(b => b.on === null && b.x > lo && b.x <= hi && isFree(s, b.id)).flatMap(b => riderOf(s, b) ?? []).filter(b => isFree(s, b.id))

const passes = (s: Sim, q: Strike, lo: number, hi: number) => {
  const { kind, isHard } = q
  if (kind === 'cloud') {
    shakeTrees(s, lo, hi, true)
    if (isHard) for (const k of s.kids) if (k.x > lo && k.x <= hi && dice(q.seed, k.id) < 0.7) bowlOver(s, k)
    return
  }
  if (kind === 'wave') return
  const isStrong = kind === 'nuke' || kind === 'super' || (kind === 'quake' && q.tint.length > 0)
  for (let x = hi; x > lo; x -= 26) if (x > 6 && x < s.w) spray(s, isStrong ? 2 : 1, x, depthAt(s, x) + 2, kind === 'nuke' ? 160 : 0, isStrong ? 130 : 70, 70)
  // what it does to the trees
  if (kind === 'nuke' || (kind === 'blaze' && isHard)) burnTrees(s, lo, hi)
  else if (kind === 'super') {
    // nothing is left where it was, the snow neither
    fellTrees(s, lo, hi)
    for (let i = Math.max(0, Math.ceil(lo)); i <= Math.min(s.w - 1, hi); i++) cut(s, i, 0)
    for (const b of s.balls) if (b.on === null && b.x > lo && b.x <= hi && isFree(s, b.id)) (b.vx = -420), (b.vz = 190), (b.isGrounded = false), (b.melt = (b.melt ?? 0) + b.mass * 0.6 + 200)
  } else if (isHard && kind === 'quake' && q.tint[0] === GREEN) fellTrees(s, lo, hi)
  else if (kind === 'quake') hopTrees(s, lo, hi, isStrong ? 14 : 8)
  if (!isHard) return
  if (kind !== 'blaze') shakeTrees(s, lo, hi)
  if (kind === 'nuke' || kind === 'blaze')
    for (let i = Math.max(0, Math.ceil(lo)); i <= Math.min(s.w - 1, hi); i++) cut(s, i, kind === 'blaze' ? 1 : 2, 0.85)
  if (kind === 'blaze') {
    for (const b of s.balls) if (b.on === null && b.x > lo && b.x <= hi && isFree(s, b.id)) b.melt = (b.melt ?? 0) + b.mass * 0.45 + 200
    const k = s.kids.find(o => o.x > lo && o.x <= hi && LOOSE.includes(o.act) && !isSafe(s, o))
    if (k && !s.kids.some(o => o.act === 'burn' || o.act === 'tumble')) {
      free(s, k)
      k.mime = null
      k.way = -1
      turn(k, 'burn')
    }
    return
  }
  if (!isStrong) return
  for (const b of heads(s, lo, hi)) burst(s, b)
  if (kind === 'nuke') for (const b of s.balls) if (b.on === null && b.x > lo && b.x <= hi && isFree(s, b.id)) (b.vx = 230), (b.vz = 90), (b.isGrounded = false)
  for (const k of s.kids) if (k.x > lo && k.x <= hi) bowlOver(s, k, kind === 'nuke' ? -1 : 1, kind === 'nuke' || kind === 'super')
}

const slideHeads = (s: Sim, q: Strike, u: number) => {
  for (const id of q.cut!) {
    const b = byId(s, id)
    const under = b && byId(s, b.on)
    if (!b || !under || !isFree(s, id)) continue
    const far = radius(b) + radius(under) + 1
    b.slid = far * Math.min(1, u * u)
    if (u < 1) continue
    Object.assign(b, { on: null, sat: 0, slid: 0, vx: -80, vz: 0, isGrounded: false })
  }
  if (u >= 1) q.cut = []
}

// where there is a tree they go for that
const boltsAt = (s: Sim, q: Strike) => {
  const n = Math.max(2, Math.min(5, Math.round(s.w / 170)))
  return Array.from({ length: n }, (_, i) => {
    const x = Math.round(((i + 0.2 + dice(q.seed, i) * 0.6) / n) * (originOf(s) - 20)) + 10
    return { x: woods(s).find(w => Math.abs(w.x - x) < 44)?.x ?? x, at: i * 0.09 }
  })
}
const portalsAt = (s: Sim) => [0.16, 0.5, 0.82].map(u => Math.round(originOf(s) * u))

const isPowered = (s: Sim) => s.wide.look?.name.split('+')[0] === 'play.power'

export const stepWide = (s: Sim, dt: number) => {
  const w = s.wide
  const a = w.always
  if (a) {
    a.t += dt
    if (a.left !== null && (a.left -= dt) <= 0) w.always = null
    if (a.kind === 'bullets' && a.left === null && Math.random() < 9 * dt) {
      const x = 10 + Math.random() * (originOf(s) - 20)
      spray(s, 2, x, depthAt(s, x) + 1, -60, 90, 50)
      // a shell in the trees, now and then
      if (Math.random() < 0.06) burnTrees(s, x - 50, x + 50)
    }
  }
  let wind = a?.kind === 'suck' ? 130 : a?.kind === 'rush' ? 190 : 0
  for (const q of w.strikes) {
    const was = q.t
    q.t += dt
    const passed = (at: number) => was < at && q.t >= at
    if (q.kind === 'super') {
      // the fire about him is there while he is seen powered up, no longer
      q.isOver ||= !isPowered(s)
      const isLit = !q.isOver && s.big?.mode === 'look' && !isActing(s)
      q.glow = Math.min(1, Math.max(0, (q.glow ?? 1) + (isLit ? 6 : -5) * dt))
      if (q.t < 1.3) wind = -520
      if (passed(0.02)) for (let i = Math.floor(originOf(s)); i < s.w; i++) cut(s, i, 0)
      // whoever it has goes along with it, as far as there is
      for (const k of s.kids) {
        const since = (originOf(s) - k.x) / SPEED.super!
        if (k.act === 'fall' && q.t > since && q.t < 1.4) (k.x = Math.max(22 + k.id * 30, k.x - (500 - 170 * k.id) * dt * (1 - q.t / 1.5))), (k.way = 1)
      }
    }
    if (q.kind === 'nuke') {
      if (q.isHard && passed(NUKE.dark + NUKE.pass)) takeOffence(s)
      const now = Math.min(originOf(s), frontOf(s, q))
      if (now > q.was) passes(s, q, q.was, now)
      q.was = now
      if (q.t > NUKE.dark && q.t < NUKE.dark + 1.2) wind = 420
    } else if (SPEED[q.kind]) {
      const now = frontOf(s, q)
      if (q.was > -20) passes(s, q, now, q.was)
      q.was = now
    } else if (q.kind === 'gust') wind = -300
    else if (q.kind === 'beam') wind = -240
    else if (q.kind === 'stars') woods(s).forEach(({ x }, i) => passed((i % 7) * 0.05 + (originOf(s) - x) / 900) && (stick(s, i, 'star', 18 + ((i * 17) % 44)), shakeTrees(s, x - 2, x + 2, true)))
    else if (q.kind === 'arrows') woods(s).forEach(({ x }, i) => passed(0.4 + (i % 4) * 0.07) && (stick(s, i, 'arrow', 34 + ((i * 7) % 14)), stick(s, i, 'arrow', 16 + ((i * 5) % 10)), shakeTrees(s, x - 2, x + 2, true)))
    else if (q.kind === 'splash' && passed(0.65)) woods(s).forEach((_, i) => { for (let j = 0; j < 4; j++) stick(s, i, 'dot', 14 + j * 9, q.tint[(i + j) % q.tint.length], (dice(q.seed + i, j) - 0.5) * 16) })
    else if (q.kind === 'swing') woods(s).forEach(({ x }) => passed((LASTS.swing * (originOf(s) - x)) / (originOf(s) + 20)) && shakeTrees(s, x - 2, x + 2, true))
    else if (q.kind === 'slash' && q.isHard && q.cut && q.t > CLICK) slideHeads(s, q, (q.t - CLICK) / 0.45)
    else if (q.kind === 'slash' && q.isHard && passed(CLICK)) {
      takeOffence(s)
      sliceTrees(s)
      // the heads come off (they slide down the cut till they are clear of the body)
      q.cut = heads(s, 0, s.w).map(b => b.id)
    } else if (q.kind === 'bolts') {
      for (const { x, at } of boltsAt(s, q))
        if (passed(at + 0.05)) {
          spray(s, 5, x, depthAt(s, x) + 2, 0, 150, 150)
          if (q.isHard) burnTrees(s, x - 14, x + 14), around(s, x, 14, i => cut(s, i, 1 + ((i - x) / 6) ** 2)), shakeTrees(s, x - 40, x + 40)
        }
    } else if (q.kind === 'shield' && q.isHard && passed(0.12)) shakeTrees(s, 0, s.w), sliceTrees(s, 2)
    else if (q.kind === 'portals' && q.isHard && passed(0.6)) {
      // in at one and out at another
      const [p, o] = s.kids
      if (p?.act === 'rest' && o?.act === 'rest' && !p.mime && !o.mime) [p.x, o.x] = [o.x, p.x]
    }
  }
  w.strikes = w.strikes.filter(q => q.t < LASTS[q.kind] && !(q.kind === 'gather' && !isPowered(s)) && !(q.isOver && !q.glow && q.t > 2.6))
  w.wind += (wind - w.wind) * Math.min(1, 6 * dt)
  if (Math.abs(w.wind) > 2) for (const f of s.flakes) f.x += w.wind * dt
  // (blown over the end, a flake comes in again at the other)
  for (const f of s.flakes) if (f.x < 0 || f.x > s.w) f.x = (f.x + s.w) % s.w
}

// ---------------------------------------------------------------- how the small Clawds take it, for as long as it is there

const humpAt = (s: Sim, q: Strike, x: number) => {
  const off = (x - frontOf(s, q)) / 60
  return Math.abs(off) < 1 ? 34 * Math.cos((off * Math.PI) / 2) ** 2 * Math.min(1, q.t * 3) : 0
}
/** px off the ground */
export const liftedBy = (s: Sim, k: Kid): number => {
  if (!LOOSE.includes(k.act)) return 0
  let up = 0
  for (const q of s.wide.strikes) if (q.kind === 'super' && q.t < 1.4) up = Math.max(up, 30 * Math.sin((Math.min(1, q.t / 1.3)) * Math.PI))
  // over him, as he comes by
  const b = s.big
  if (b?.out?.what === 'look' && b.out.isReady && b.out.pace && b.z < 24 && Math.abs(k.x - b.x) < 56) up = 46 * Math.cos(((k.x - b.x) / 56) * (Math.PI / 2))
  for (const q of s.wide.strikes) {
    if (q.kind === 'wave') up = Math.max(up, humpAt(s, q, k.x))
    else if (q.kind === 'hex') up = Math.max(up, 22 * Math.sin((Math.PI * q.t) / LASTS.hex))
    else if (q.kind === 'quake' || q.kind === 'shock') {
      const since = (k.x - frontOf(s, q)) / SPEED[q.kind]!
      if (since > 0 && since < 0.32) up = Math.max(up, 10 * Math.sin((since / 0.32) * Math.PI))
    }
  }
  return up
}
export const poseBy = (s: Sim, k: Kid): Pose | null => {
  const fires = isFiring(s, k)
  if (fires) return fires
  if (k.mime || !LOOSE.includes(k.act) || !isWideOn(s)) return null
  for (const q of s.wide.strikes) if (q.kind === 'slash' && !isSafe(s, k, 'slash') && q.t < CLICK + 1.2) return q.t < CLICK - 0.3 ? null : Math.floor(q.t * 4 + k.id) % 2 ? 'peer' : 'sit' // is it over?
  if (isSafe(s, k)) return null
  if (s.wide.always?.kind === 'bullets') return 'sit'
  // caught in the light: hands up
  if (s.wide.always?.kind === 'torch' && isLit(s, s.wide.always.t, k.x)) return 'liftB'
  for (const q of s.wide.strikes) {
    if (q.kind === 'rocket' || q.kind === 'gather' || (q.kind === 'nuke' && q.t < NUKE.dark + NUKE.pass) || q.kind === 'stars' || (q.kind === 'arrows' && q.t < 0.7) || q.kind === 'shield') return 'sit'
    if (q.kind === 'wave' && humpAt(s, q, k.x) > 6) return 'sled'
    if (q.kind === 'hex') return 'sled'
    if (q.kind === 'wasted' || (q.kind === 'cloud' && Math.abs(k.x - frontOf(s, q) - 40) < 60)) return 'sulk'
    if (q.kind === 'lasso' && k === lassoed(s) && q.t > 0.35) return 'liftA'
  }
  return null
}
const lassoed = (s: Sim) => [...s.kids].filter(k => LOOSE.includes(k.act)).sort((p, q) => q.x - p.x)[0]

// ---------------------------------------------------------------- how it looks. x and z in px, z up from the ground's foot

type Put = (x: number, z: number, w: number, h: number, color: string) => void
/** a line in steps, `size` px thick, as far as `u` (0 to 1) of the way */
const line = (put: Put, x0: number, z0: number, x1: number, z1: number, size: number, color: string, u = 1, from = 0) => {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(z1 - z0) / G, Math.abs(x1 - x0) / 120)))
  const long = (x1 - x0) / n
  for (let i = Math.floor(from * n); i < n * u; i++) put(Math.min(x0 + long * i, x0 + long * (i + 1)), z0 + ((z1 - z0) * (i + 0.5)) / n, Math.abs(long) + G, size, color)
}
const puffAt = (put: Put, x: number, z: number, r: number, color: string) => {
  put(x - r, z - r * 0.6, r * 2, r * 1.2, color)
  put(x - r * 0.6, z - r, r * 1.2, r * 2, color)
}
const sprite = (put: Put, rows: string[], colors: Record<string, string>, x: number, z: number, way = 1) =>
  rows.forEach((row, y) => {
    const line = way < 0 ? [...row].reverse().join('') : row
    for (let i = 0; i < line.length; ) {
      let n = 1
      while (line[i + n] === line[i]) n += 1
      const color = colors[line[i]!]
      if (color) put(x + (i - line.length / 2) * G, z + (rows.length - 1 - y) * G, n * G, G, color)
      i += n
    }
  })

const NINJA = ['..nnnnnn..', '.nnnnnnnn.', 'rrrrrrrrrr', '.nwkoowkn.', '.nnnnnnnn.', '.nnnnnnnn.', '..n.n.n.n.']
const NINJA_COLORS = { n: NAVY, r: RED, w: WHITE, k: DARK, o: SKIN }
const SPIDER = ['..rrrrrr..', '.rwkrrwkr.', '.rrrrrrrr.', 'rrbbbbbbrr', '..bbbbbb..', '..b.b.b.b.']
const SPIDER_COLORS = { r: RED, w: WHITE, k: DARK, b: BLUE }
const BATS = [['k.....k', 'kk.k.kk', '.kkkkk.', '...k...'], ['...k...', '.kkkkk.', 'kk.k.kk', 'k.....k']]
const LETTERS: Record<string, string[]> = { W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'], A: ['.##.', '#..#', '####', '#..#', '#..#'], S: ['####', '#...', '####', '...#', '####'], T: ['###', '.#.', '.#.', '.#.', '.#.'], E: ['###', '#..', '##.', '#..', '###'], D: ['##.', '#.#', '#.#', '#.#', '##.'] }

const DRAW: Record<Once, (put: Put, s: Sim, q: Strike) => void> = {
  // (called, not named: which of these files is loaded first is not said)
  slash: (put, s, q) => drawAfter(put, s, q),
  nuke: (put, s, q) => drawAsh(put, s, q.t, q.seed),
  gather: (put, s, q) => drawGather(put, s, q.t, q.seed),
  super: (put, s, q) => drawSuper(put, s, q.t, q.seed, q.glow ?? 1),
  // to the far end, where it bursts
  rocket: (put, s, q) => {
    const x = originOf(s) - originOf(s) * (q.t / LASTS.rocket)
    const z = 38 + 14 * Math.sin((q.t / LASTS.rocket) * Math.PI) + 2 * Math.sin(q.t * 40)
    for (let i = 1; i < 10; i++) if (x + 14 + i * 17 < originOf(s)) puffAt(put, x + 14 + i * 17, z + 3 + 3 * Math.sin(i * 2), 3 + i * 0.6, i < 3 ? FLAME : GREY)
    put(x + 10, z, 6, 6, q.t % 0.1 < 0.05 ? CREAM : FLAME)
    put(x - 6, z, 16, 6, '#5E8C4A')
    put(x + 8, z - 2, 4, 10, '#41603A')
    put(x - 11, z + 1, 5, 4, RED)
  },
  blaze: (put, s, q) => {
    const x = frontOf(s, q)
    for (let i = 0; i < 15; i++) {
      const at = x + i * 13
      if (at > originOf(s) || at < 0) continue
      const tall = (15 - i) * 2.2 * (0.7 + 0.5 * Math.abs(Math.sin(q.t * 13 + i * 2))) + 3
      const z = depthAt(s, at)
      put(at, z, 10, tall * 0.5, FLAME)
      put(at + 2, z + tall * 0.5, 6, tall * 0.35, RED)
      put(at + 3, z, 4, tall * 0.35, CREAM)
    }
    for (let i = 0; i < 12; i++) {
      const at = dice(q.seed, i) * originOf(s)
      const since = q.t - (originOf(s) - at) / SPEED.blaze! - 0.3
      if (since > 0 && since < 1) puffAt(put, at, 8 + since * 50, 3 + since * 5, since < 0.5 ? '#E3E8F0' : '#B3C0D6')
    }
  },
  shock: (put, s, q) => {
    const x = frontOf(s, q)
    for (let z = 0; z < 66; z += 6) {
      const bend = (z / 66) ** 2 * 34
      put(x + bend, z, 6, 6, q.tint[1]!)
      put(x + bend + 6, z, 10, 6, q.tint[0]!)
      if (z % 12 === 0) put(x + bend + 34, z, 8, 4, q.tint[0]!)
    }
  },
  quake: (put, s, q) => {
    const x = frontOf(s, q)
    const tall = q.tint.length ? 22 : 10
    for (let i = 0; i < 7; i++) {
      const at = x + i * 12
      if (at < 0 || at > originOf(s)) continue
      const up = tall * Math.sin(((i + 0.5) / 7) * Math.PI)
      put(at, depthAt(s, at), 12, up, i % 2 ? '#E3E8F0' : WHITE)
      if (q.tint[0]) put(at + 4, depthAt(s, at) + up, 4, 4, q.tint[0])
    }
  },
  bolts: (put, s, q) => {
    for (const [i, { x, at }] of boltsAt(s, q).entries()) {
      const t = q.t - at
      if (t < 0 || t > 0.3 || (t > 0.1 && t < 0.15)) continue
      let px = x + (dice(q.seed, i + 7) - 0.5) * 50
      const n = 8
      for (let j = 0; j < n; j++) {
        const [z1, z0] = [s.h * (1 - j / n), s.h * (1 - (j + 1) / n)]
        const to = j === n - 1 ? x : x + (dice(q.seed + j, i) - 0.5) * 46 * (1 - j / n)
        put(px - 1, z0, 4, z1 - z0 + 2, q.tint[t < 0.08 ? 0 : 1]!)
        put(Math.min(px, to), z0, Math.abs(to - px) + 4, 4, q.tint[0]!)
        px = to
      }
      put(x - 9, depthAt(s, x), 20, 4, q.tint[1]!)
    }
  },
  clones: (put, s, q) => {
    const n = Math.max(3, Math.min(8, Math.round(s.w / 95)))
    for (let i = 0; i < n; i++) {
      const spot = ((i + 0.5) / n) * (originOf(s) - 10)
      const x = woods(s).find(w => Math.abs(w.x - spot) < 34)?.x ?? spot
      const t = q.t - dice(q.seed, i) * 0.12
      // on the top of a tree, where there is one
      const perch = woods(s).find(w => Math.abs(w.x - x) < 34 && !w.o.burn && !w.o.cut && !w.o.fell)
      const z = perch ? perch.tall + 4 : depthAt(s, x)
      const isPoof = (t > 0 && t < 0.2) || (t > 1.15 && t < 1.38)
      if (t > 0.12 && t < 1.2) sprite(put, NINJA, NINJA_COLORS, x, z + (Math.floor(t * 8 + i) % 2 ? G : 0), i % 2 ? 1 : -1)
      if (isPoof) puffAt(put, x, z + 9, 11, WHITE), puffAt(put, x + 9, z + 14, 5, '#D5DAE3')
    }
  },
  stars: (put, s, q) => {
    for (let i = 0; i < 7; i++) {
      const x = originOf(s) - (q.t - i * 0.05) * 900
      if (x > originOf(s)) continue
      const z = 26 + ((i * 17) % 44)
      const isTurned = Math.floor(q.t * 24 + i) % 2 > 0
      if (isTurned) put(x - 4, z, 10, 2, '#C9D6E6'), put(x, z - 4, 2, 10, '#C9D6E6')
      else put(x - 3, z - 3, 3, 3, GREY), put(x + 2, z + 2, 3, 3, GREY), put(x - 3, z + 2, 3, 3, GREY), put(x + 2, z - 3, 3, 3, GREY)
      put(x + 14, z, 22, G, '#7A8296')
    }
  },
  bats: (put, s, q) => {
    for (let i = 0; i < 9; i++) {
      const x = originOf(s) - (q.t - dice(q.seed, i) * 0.5) * (330 + dice(q.seed, i + 9) * 120)
      if (x < originOf(s)) sprite(put, BATS[Math.floor(q.t * 9 + i) % 2]!, { k: '#7D89BD' }, x, 34 + ((i * 23) % 56) + 6 * Math.sin(q.t * 5 + i))
    }
  },
  cloud: (put, s, q) => {
    const x = frontOf(s, q)
    const size = Math.min(1, q.t * 1.5) * Math.min(1, (LASTS.cloud - q.t) / 1.2)
    for (let i = 0; i < 16; i++) puffAt(put, x + dice(q.seed, i) * 110, 12 + dice(q.seed, i + 20) * 42 + 4 * Math.sin(q.t * 2 + i), (6 + dice(q.seed, i + 40) * 9) * size, q.tint[i % 2]!)
  },
  wave: (put, s, q) => {
    const x = frontOf(s, q)
    for (let i = -10; i < 10; i++) {
      const at = x + i * 6
      const tall = humpAt(s, q, at + 3)
      if (tall < 2 || at < 0 || at > originOf(s) + 14) continue
      put(at, 0, 7, tall, i % 3 ? '#CFDCEB' : '#BCCDE0')
      if (i % 4 === 0) put(at, tall * (0.3 + 0.4 * dice(i + 20, Math.floor(q.t * 8))), 6, 6, WHITE)
      put(at, tall, 7, i < -1 && i > -7 ? 6 : 3, WHITE)
    }
    // powder going up all along it
    for (let i = 0; i < 7; i++) puffAt(put, x - 44 + i * 15 + 6 * Math.sin(q.t * 7 + i), 10 + humpAt(s, q, x - 44 + i * 15) + 5 * dice(i, Math.floor(q.t * 7)), 5 + 4 * dice(i + 9, Math.floor(q.t * 7)), i % 2 ? WHITE : '#E3EDF7')
    for (let i = 0; i < 6; i++) put(x - 26 - dice(q.seed + Math.floor(q.t * 9), i) * 22, 20 + dice(q.seed + Math.floor(q.t * 9), i + 9) * 24, G, G, WHITE)
  },
  wasted: (put, s, q) => {
    const cell = s.w > 520 ? 6 : 4
    const wide = [...'WASTED'].reduce((n, c) => n + LETTERS[c]![0]!.length + 1, -1) * cell
    let x = originOf(s) / 2 - wide / 2
    if (q.t > 0.06) for (let i = 0; i < 12; i++) put((i * originOf(s)) / 12, 44, originOf(s) / 12 + 1, cell * 7, '#1C1B1A')
    for (const c of 'WASTED') {
      const rows = LETTERS[c]!
      sprite((px, z, w, h, color) => put(x + (px * cell) / G, 44 + cell + (z * cell) / G, (w * cell) / G, (h * cell) / G, color), rows, { '#': RED }, (rows[0]!.length / 2) * G, 0)
      x += (rows[0]!.length + 1) * cell
    }
  },
  fling: (put, s, q) => {
    for (let i = 0; i < 9; i++) {
      const u = q.t / (0.8 + dice(q.seed, i) * 0.5)
      const to = originOf(s) * (1 - (i + 0.6) / 9.4)
      const z = 30 * (1 - u) + 4 * (40 + dice(q.seed, i + 9) * 40) * u * (1 - u)
      const x = originOf(s) + (to - originOf(s)) * u
      if (u < 1) put(x - 6, z, 12, 8, SKIN), put(x - 4, z + 4, 2, 2, DARK), put(x + 2, z + 4, 2, 2, DARK), put(x - 8, z + 2 + (Math.floor(q.t * 10) % 2) * 4, 16, 2, SKIN)
      else if (u < 1.2) puffAt(put, to, depthAt(s, to) + 5, 8, WHITE)
    }
  },
  splash: (put, s, q) => {
    for (let i = 0; i < 26; i++) {
      const u = q.t / (0.5 + dice(q.seed, i) * 0.5)
      const to = originOf(s) * (1 - dice(q.seed, i + 30))
      const x = originOf(s) + (to - originOf(s)) * Math.min(1, u)
      const z = u < 1 ? 14 * (1 - u) + 4 * (30 + dice(q.seed, i + 60) * 50) * u * (1 - u) : depthAt(s, to)
      put(x, z, u < 1 ? 4 : 8, u < 1 ? 4 : 2, q.tint[i % q.tint.length]!)
    }
  },
  shield: (put, s, q) => {
    const far = Math.sin((q.t / LASTS.shield) * Math.PI)
    const x = originOf(s) * (1 - far) + 12
    const z = 46 + 10 * Math.sin(q.t * 12)
    for (let i = 1; i < 6; i++) put(x + (q.t < LASTS.shield / 2 ? 1 : -1) * i * 16 - 6, z + 5, 12, G, i % 2 ? RED : PALE)
    put(x - 10, z - 1, 20, 14, RED)
    put(x - 6, z - 4, 12, 20, RED)
    put(x - 7, z + 1, 14, 10, WHITE)
    put(x - 4, z + 3, 8, 6, NAVY)
    put(x - 1, z + 4, 3, 4, WHITE)
  },
  hex: (put, s, q) => {
    const u = q.t / LASTS.hex
    for (let i = 0; i < 5; i++) {
      const z = 12 + i * 17
      const x = originOf(s) * (1 - Math.min(1, u * 2.2 - i * 0.08))
      const end = originOf(s) * (1 - Math.max(0, u * 2 - 1))
      for (let j = 0; j < 9; j++) if ((end * (j + 1)) / 9 > x) put((end * j) / 9, z + 5 * Math.sin(j * 1.3 + q.t * 14 + i), end / 9 - 6, i % 2 ? 2 : 4, q.tint[(i + j) % 2]!)
    }
    for (let i = 0; i < 20; i++) put(dice(q.seed, i) * originOf(s), dice(q.seed, i + 30) * 30 + u * 60, 4, 4, i % 3 ? PINK : DEEP)
  },
  swing: (put, s, q) => {
    const u = q.t / LASTS.swing
    const x = originOf(s) - (originOf(s) + 20) * u
    const z = 30 + 62 * (2 * u - 1) ** 2
    line(put, x, z + 12, s.w * 0.5 + (x - s.w * 0.5) * 0.3, s.h, 5, PALE)
    sprite(put, SPIDER, SPIDER_COLORS, x, z)
  },
  arrows: (put, s, q) => {
    for (let i = 0; i < 13; i++) {
      const x = ((i + dice(q.seed, i)) / 13) * (originOf(s) - 10) + 6
      const left = 0.35 + dice(q.seed, i + 20) * 0.35 - q.t
      const z = depthAt(s, x) + Math.max(0, left) * 420
      if (z > s.h || q.t > LASTS.arrows - dice(q.seed, i) * 0.4) continue
      const lean = Math.max(0, left) * 160
      put(x + lean, z, 2, 6, '#7A5A45')
      put(x + lean + 2, z + 6, 2, 6, '#7A5A45')
      put(x + lean + 3, z + 12, 4, 4, '#A07CC8')
    }
  },
  beam: (put, s, q) => {
    const u = Math.min(1, q.t / 0.12)
    const thick = q.t > 0.45 ? 3 : 8
    const x = originOf(s) * (1 - u)
    for (let i = 0; i < 8; i++) {
      const [a, b] = [x + ((originOf(s) - x) * i) / 8, (originOf(s) - x) / 8 + 1]
      put(a, 30 - thick / 2, b, thick + 6, q.tint[0]!)
      put(a, 33, b, Math.max(2, thick - 4), '#E9FFE0')
    }
    for (let i = 0; i < 12; i++) put(x + dice(q.seed + Math.floor(q.t * 20), i) * (originOf(s) - x), 20 + dice(q.seed + Math.floor(q.t * 20), i + 9) * 34, G, G, LEAF)
  },
  scan: (put, s, q) => {
    const x = originOf(s) * (1 - q.t / LASTS.scan)
    for (let z = 2; z < 90; z += 8) put(x, z, 4, 6, q.tint[0]!), z % 16 < 8 && put(x + 6, z, 14, 2, BLUE)
    for (let i = 0; i < 5; i++) if (originOf(s) * ((i + 0.5) / 5) > x) put(originOf(s) * ((i + 0.5) / 5), 10 + ((i * 29) % 50), 14, 2, q.tint[0]!)
  },
  lasso: (put, s, q) => {
    const k = lassoed(s)
    const to = k ? k.x : originOf(s) * 0.3
    const end = k ? depthAt(s, k.x) + 10 : 20
    const u = Math.min(1, q.t / 0.35) * Math.min(1, (LASTS.lasso - q.t) / 0.25)
    const from = originOf(s)
    for (let i = 0; i < 16 * u; i++) {
      const v = i / 16
      put(from + (to - from) * v - 14, 34 + (end - 34) * v + 26 * Math.sin(v * Math.PI) * (1 - 0.5 * u) + 3 * Math.sin(i + q.t * 20), Math.abs(from - to) / 16 + 2, 3, i % 2 ? GOLD : CREAM)
    }
    if (u === 1) put(to - 16, end, 32, 3, GOLD), put(to - 14, end + 6, 28, 2, CREAM)
  },
  portals: (put, s, q) => {
    const r = 21 * Math.min(1, q.t / 0.25) * Math.min(1, (LASTS.portals - q.t) / 0.25)
    for (const x of portalsAt(s)) for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + q.t * 9
      const far = r + (i % 4 === 0 ? 4 : 0)
      put(x + Math.cos(a) * far, 26 + Math.sin(a) * far, 4, 4, q.tint[i % 2]!)
    }
  },
  gust: (put, s, q) => rush(put, s, q.t, q.tint, 1, -1),
}

// past him as he runs towards it all (way 1), or away from him
const rush = (put: Put, s: Sim, t: number, tint: string[], share: number, way = 1) => {
  const end = originOf(s)
  for (let i = 0; i < 16 * share; i++) {
    const long = 26 + dice(3, i) * 60
    const gone = (t * (520 + dice(5, i) * 380) + dice(7, i) * (end + 90)) % (end + 90)
    const x = way > 0 ? gone - 90 : end - gone
    put(x, 8 + ((i * 19) % 74), Math.min(long, end - x), G, tint[i % tint.length]!)
  }
}
const NOTE = ['.##', '.#.', '.#.', '##.']
const ALWAYS: Record<Always, (put: Put, s: Sim, t: number, tint: string[], share: number) => void> = {
  rain: (put, s, t, _, share) => {
    for (let i = 0; i < 54 * share; i++) {
      const u = (t * (1.5 + dice(1, i) * 0.6) + dice(2, i)) % 1
      const x = dice(3 + Math.floor(t * 1.5 + dice(2, i)), i) * s.w
      const z = (1 - u) * s.h
      if (z < depthAt(s, x) + 3) put(x - 3, depthAt(s, x), 8, G, PALE)
      else put(x, z, G, 8, BLUE)
    }
  },
  fireflies: (put, s, t, _, share) => {
    for (let i = 0; i < 22 * share; i++) {
      const glow = Math.sin(t * (1.6 + dice(1, i)) + i * 2)
      if (glow < -0.2) continue
      put(dice(2, i) * originOf(s) + 24 * Math.sin(t * 0.5 + i), 16 + dice(3, i) * 62 + 9 * Math.sin(t * 0.9 + i * 3), glow > 0.6 ? 4 : G, glow > 0.6 ? 4 : G, glow > 0.3 ? '#E8F58A' : LEAF)
    }
  },
  confetti: (put, s, t, tint, share) => {
    for (let i = 0; i < 38 * share; i++) {
      const z = s.h - ((t * (26 + dice(1, i) * 26) + dice(2, i) * s.h) % s.h)
      const x = dice(3, i) * s.w + 9 * Math.sin(t * 2 + i)
      if (z > depthAt(s, x)) put(x, z, Math.floor(t * 5 + i) % 2 ? 4 : 2, Math.floor(t * 5 + i) % 2 ? 2 : 4, tint[i % tint.length]!)
    }
  },
  notes: (put, s, t, tint, share) => {
    const end = originOf(s)
    for (let i = 0; i < 9 * share; i++) {
      const u = (t * 0.11 + i / 9) % 1
      sprite(put, NOTE, { '#': tint[i % tint.length]! }, end * (1 - u), 34 + ((i * 13) % 30) + 11 * Math.sin(u * 17 + i))
    }
  },
  // these two are the whole band (snow-show.ts)
  code: () => {},
  torch: () => {},
  bullets: (put, s, t, _, share) => {
    // the beach ends at the wall the small ones have built
    drawBeach(put, s, t, homeAt(s) - CLEAR - 78, share)
    for (let i = 0; i < 9 * share; i++) {
      const gone = (t * 1300 + dice(1, i) * 3 * s.w) % (s.w * 1.3)
      const x = originOf(s) - gone
      // out of the one barrel, and wider and wider apart
      const z = 24 + (((i * 11) % 52) - 14) * Math.min(1, gone / (s.w * 0.6))
      if (x > -30) put(x, z, 8, G, CREAM), put(x + 8, z, 18, G, FLAME)
    }
  },
  suck: (put, s, t, _, share) => {
    // into the mouth of it, wherever he is with it
    const way = s.big?.out && s.big.way > 0 ? 1 : -1
    const mouth = bigAt(s) + way * 18
    const end = Math.min(420, way < 0 ? mouth : s.w - mouth)
    for (let i = 0; i < 24 * share; i++) {
      const u = ((t * (0.35 + dice(1, i) * 0.3) + dice(2, i)) % 1) ** 2
      const from = dice(3, i) * end * 0.8
      const x = from + (end - from) * u
      const z = (12 + dice(4, i) * 60) * (1 - u) + 6
      put(way < 0 ? mouth - end + x : mouth + end - x, z, G + u * 16, G, i % 3 ? '#C3CCDB' : GREY)
    }
  },
  rush,
}

/** over the snow, behind him. @param texts words of the chat: nothing of it is drawn on one */
export const drawWide = (s: Sim, texts: Area[]): Rect | null => {
  if (!isWideOn(s)) return null
  const kids: Rect[] = []
  const put: Put = (x, z, w, h, color) => {
    const [x0, x1] = [Math.max(-s.side, x), Math.min(s.w, x + w)]
    if (x1 - x0 < 1 || h < 1 || z > s.h || z + h < 0) return
    if (texts.some(t => x0 < t.x + t.w + 3 && x1 > t.x - 3 && z < t.z + t.h + 3 && z + h > t.z - 3)) return
    const [left, top] = [Math.round(x0 / G) * G, Math.round((z + h) / G) * G]
    kids.push({ key: `${kids.length}`, x: left, y: -top, w: Math.max(G, Math.round((x1 - x0) / G) * G), h: Math.max(G, top - Math.round(z / G) * G), color })
  }
  const a = s.wide.always
  if (a) ALWAYS[a.kind](put, s, a.t, a.tint, a.left === null ? Math.min(1, a.t / FADE) : a.left / FADE)
  for (const q of s.wide.strikes) DRAW[q.kind](put, s, q)
  drawTrail(put, s)
  drawHeist(put, s)
  const WIDEST = a?.kind === 'bullets' ? 270 : 190
  return { key: 'wide', x: 0, y: s.h, w: 0, h: 0, kids: kids.length > WIDEST ? kids.slice(-WIDEST) : kids }
}
// what he leaves behind him as he runs
const drawTrail = (put: Put, s: Sim) => {
  const b = s.big
  if (b?.out?.what !== 'look' || !b.out.isMoving || !b.out.pace || b.out.pace < 200) return
  const tint = lineOf(s.wide.look)?.always?.slice(1) ?? [WHITE, GREY]
  const long = b.out.pace * 0.34
  for (let i = 0; i < 14; i++) {
    const from = 20 + dice(4, i + Math.floor(s.time * 14)) * long * 0.7
    const w = 14 + dice(6, i) * long * 0.4
    put(b.way > 0 ? b.x - from - w : b.x + from, b.z + 4 + (i * 7) % 38, w, i % 4 ? G : 4, tint[i % tint.length]!)
  }
}
