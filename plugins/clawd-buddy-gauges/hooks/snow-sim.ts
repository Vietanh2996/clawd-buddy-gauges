// The snow: a field of depths, one to a CSS pixel, and balls that have mass. Heights go up from the ground (z = 0 is the
// band's top edge); only `draw` turns them over. Time is in seconds.
//
// A hand passing through the snow ploughs it into a ridge ahead of itself; a ridge heavy enough curls up into a ball, and
// the hand then pushes the ball from behind. Pressing takes hold of one instead: it can be rolled, lifted, stacked, thrown.

import { drawTent, type Tent } from './snow-tent'
import { drawKid, drawRolled, drawShot, type Hill, type Kid, type Shot } from './snow-kids'
import { drawFire, drawVisitor, type Fire, type Party, type Visitor } from './snow-extras'
import { drawWall, type Wall } from './snow-fort'
import { drawBoom, drawWreckage, type Boom } from './snow-blast'
import { createTrunk, drawTrunk, pokeTrunk, stepTrunk, type Trunk } from './scenery'
import { MOST, count, fitted } from './fit'
import { drawLoot, type Loot } from './snow-loot'
import { drawSanta, pokeSanta, type Drop, type Santa } from './snow-santa'
import { drawGift, drawRockets, drawSparks, drawTree, hatOn, poke, type Event, type Gift, type Rocket, type Spark, type Tree } from './snow-event'
import type { Mood } from './snow-mood'
import { isBound, stageOf, type Big } from './snow-big'
import { drawDark } from './snow-dark'
import { drawInstead, drawOver, isInCode, spareFor } from './snow-show'
import { createWide, drawWide, type Wide } from './snow-wide'
import { drawBig } from './snow-roam'
import { drawTruck, dropTruck, grabTruck, type Grab, type Truck } from './snow-truck'

export type Ball = {
  id: number
  x: number
  z: number
  vx: number
  vz: number
  mass: number
  angle: number
  isGrounded: boolean
  on: number | null // the ball this one sits on
  lean: number // how far it was set down off the middle, dying out as a wobble
  sat: number // seconds since it was set down
  melt?: number // how much of it is still to melt
  slid?: number // cut off: how far it has slid down the cut
}
type Crumb = { x: number; z: number; vx: number; vz: number; size: number; left: number }
type Flake = { x: number; z: number; fall: number; phase: number; size: number }
// balls sinking into a mound
type Slump = { x: number; reach: number; wide: number; tall: number; snow: number; at: number; isMet?: boolean }
type Ridge = { mass: number; way: number; back: number }
export type Area = { x: number; z: number; w: number; h: number }
// key: the same thing keeps the same key from one drawing to the next, so only what changed is touched.
// kids: drawn from this one's corner, so a ball moves as one box
export type Rect = { key: string; x: number; y: number; w: number; h: number; color?: string; kids?: Rect[] }

export type Sim = {
  w: number
  h: number
  side: number // room past each end
  below: number // room under the ground, past the ends
  depth: number[]
  want: number[] // what the falling snow builds up to
  shown: number[]
  balls: Ball[]
  crumbs: Crumb[]
  flakes: Flake[]
  slumps: Slump[]
  ridge: Ridge
  hand: { x: number; z: number } | null // where the pointer is
  last: { x: number; z: number } | null // where it was at the step before
  speed: number
  held: number | null
  pushed: number | null
  worked: number | null // the ball the small Clawd pushes, and the one it carries
  carried: number | null
  kids: Kid[]
  shots: Shot[] // what the small Clawds throw at each other: nothing else is hit by them
  hills: Hill[]
  truck: Truck | null
  ploughAt: number // when it comes next
  mood: Mood
  big: Big | null // the big Clawd, while he stands on the band's edge
  wide: Wide // what of his looks goes through the whole band
  askAt: number // when they wave again
  slipAt: number // no slip before this
  grudge: boolean // it ran them flat, and got away with it
  ram: number | null // the ball they roll at it for that
  isNight: boolean // where the person is
  fire: Fire | null
  tent: Tent | null
  event: Event | null // the days' own things to do
  eventAt: number
  tree: Tree | null
  gift: Gift | null
  rockets: Rocket[]
  sparks: Spark[]
  santa: Santa | null
  loot: Loot[] // on its way out of a present
  drops: Drop[] // the presents he let fall
  trunk: Trunk
  fireAt: number // none before this
  visitors: Visitor[] // penguins
  party: Party | null // what they and the small Clawds are at
  grab: Grab | null // the person has hold of the truck
  boom: Boom | null // it blew up
  visitAt: number // when a penguin comes by
  walls: Wall[]
  flurry: number // seconds of thicker snowfall left
  scene: number // how many things they have done, which says what is next
  way: number // the way the pushed ball goes
  grip: { x: number; z: number } | null // where a snowman was taken hold of
  time: number
  made: number
  nextId: number
}

export const R_MAX = 25
export const MASS_MAX = 1.6 * Math.PI * R_MAX * R_MAX
export const TOP = 42 // no mound is higher: the chat's words begin above it
// a thin layer: this deep on average, in CSS px, and half as much again on its waves
const START = 5
const FULL = 8
const PACK = 3.2 // the layer is thin, so what is gathered of it counts for more: a ball still comes of a short sweep
export const PACK_FREE = 2.3 // out of the person's hand: as fast as on deep snow, or one rolling along outgrows itself on the way
const CURL = 420 // a ridge this heavy curls up
const GRAVITY = 1500
const HIT = 430 // meeting faster than this breaks a ball
const FIT = 0.86 // balls touching sink into each other a little
const HANG = 5 // how far the snow droops over each end

// drawn on a grid of Clawd's own art pixel, in flat tones
export const G = 2
const LIGHT = '#ffffff'
const BODY = '#e3e8f0'
const SHADE = '#b3c0d6'
const DEEP = '#8fa0bf'
const COAL = '#3d3d3a'
const CARROT = '#d97757'
const SCARF = '#c66146'
const TWIG = '#7a5a45'

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
const ease = (lo: number, hi: number, n: number) => {
  const t = clamp((n - lo) / (hi - lo), 0, 1)
  return t * t * (3 - 2 * t)
}
export const radius = (b: { mass: number }) => Math.sqrt(b.mass / (1.6 * Math.PI))
export const byId = (s: Sim, id: number | null) => (id === null ? undefined : s.balls.find(b => b.id === id))
export const riderOf = (s: Sim, b: Ball) => s.balls.find(o => o.on === b.id)
const baseOf = (s: Sim, b: Ball) => {
  let base = b
  for (let i = 0; i < 6 && base.on !== null; i++) base = byId(s, base.on) ?? base
  return base
}
const stackOf = (s: Sim, b: Ball) => {
  const all = [baseOf(s, b)]
  for (let up = riderOf(s, all[0]!); up && all.length < 6; up = riderOf(s, up)) all.push(up)
  return all
}
export const depthAt = (s: Sim, x: number) => s.depth[Math.round(x)] ?? 0
const isOver = (s: Sim, x: number) => x >= 0 && x < s.w
export const around = (s: Sim, x: number, reach: number, fn: (i: number) => void) => {
  for (let i = Math.max(0, Math.ceil(x - reach)); i <= Math.min(s.w - 1, Math.floor(x + reach)); i++) fn(i)
}

// ---------------------------------------------------------------- the field

const lay = (w: number, seed: number) => {
  const at = (x: number) => 1 + 0.28 * Math.sin(x / 61 + seed) + 0.2 * Math.sin(x / 27 + seed * 2.3) + 0.12 * Math.sin(x / 143 + seed * 0.7)
  // thinner towards the ends, where it slides off
  return Array.from({ length: w }, (_, i) => at(i) * (0.35 + 0.65 * ease(0, 34, Math.min(i, w - 1 - i))))
}

export const createSim = (w: number, h: number, side = 0, below = 0): Sim => {
  const shape = lay(w, Math.random() * 6)
  return {
    w, h, side, below,
    depth: shape.map(n => n * START),
    want: shape.map(n => n * FULL),
    shown: [],
    balls: [], crumbs: [], slumps: [],
    flakes: Array.from({ length: Math.round(w / 70) }, () => ({ x: Math.random() * w, z: Math.random() * h, fall: 16 + Math.random() * 18, phase: Math.random() * 6, size: Math.random() < 0.3 ? 2 : 1.4 })),
    ridge: { mass: 0, way: 1, back: 0 },
    hand: null, last: null, speed: 0,
    held: null, pushed: null, worked: null, carried: null, kids: [], shots: [], hills: [], truck: null, ploughAt: 90 + Math.random() * 60, mood: 'idle', big: null, wide: createWide(), askAt: 0, slipAt: 0, grudge: false, ram: null, isNight: false, fire: null, tent: null, event: null, eventAt: 15 + Math.random() * 25, tree: null, gift: null, rockets: [], sparks: [], santa: null, drops: [], loot: [], trunk: createTrunk(), fireAt: 30 + Math.random() * 60, visitors: [], party: null, grab: null, boom: null, visitAt: 200 + Math.random() * 200, walls: [], flurry: 0, scene: 0, way: 1, grip: null,
    time: 0, made: 0, nextId: 1,
  }
}

export const resizeSim = (s: Sim, w: number, h: number) => {
  const scale = (list: number[]) => Array.from({ length: w }, (_, i) => list[Math.min(s.w - 1, Math.round((i * s.w) / w))] ?? 0)
  for (const b of s.balls) b.x *= w / s.w
  for (const k of s.kids) for (const at of ['x', 'goal', 'from'] as const) k[at] *= w / s.w
  for (const q of s.hills) q.x *= w / s.w
  if (s.truck) s.truck.x *= w / s.w
  if (s.fire) s.fire.x = Math.round((s.fire.x * w) / s.w / G) * G
  if (s.tree) s.tree.x = Math.round((s.tree.x * w) / s.w / G) * G
  for (const d of s.drops) d.x *= w / s.w
  s.santa = null
  s.loot = []
  s.gift = null
  s.rockets = []
  if (s.tent) s.tent.x = Math.round((s.tent.x * w) / s.w / G) * G
  for (const v of s.visitors) (v.x *= w / s.w), (v.stop *= w / s.w)
  for (const q of s.walls) q.x *= w / s.w
  s.shots = []
  s.wide.strikes = []
  s.boom = null
  s.depth = scale(s.depth)
  s.want = scale(s.want)
  s.shown = []
  s.slumps = []
  s.ridge.mass = 0
  s.w = w
  s.h = h
}

// takes snow off a column down to `level`, and says how much
export const cut = (s: Sim, i: number, level: number, share = 1) => {
  const off = Math.max(0, s.depth[i]! - level) * share
  s.depth[i]! -= off
  return off
}

// what comes off the thin layer counts for more (PACK). What lies deeper counts as it is, or a mound would swell into a
// giant ball at a touch
const gather = (s: Sim, i: number, level: number, share: number, pack: number) => {
  const was = s.depth[i]!
  const off = cut(s, i, level, share)
  return off + (pack - 1) * Math.max(0, Math.min(was, FULL) - (was - off))
}

export const heap = (s: Sim, x: number, reach: number, amount: number) => {
  let sum = 0
  const part = (i: number) => (1 - ((i - x) / reach) ** 2) ** 2
  around(s, x, reach, i => (sum += part(i)))
  if (sum > 0) around(s, x, reach, i => (s.depth[i] = Math.max(s.depth[i]!, Math.min(TOP, s.depth[i]! + (amount * part(i)) / sum))))
}

export const spray = (s: Sim, n: number, x: number, z: number, vx: number, vz: number, spread: number) => {
  for (let i = 0; i < n && s.crumbs.length < 36; i++)
    s.crumbs.push({ x: x + (Math.random() - 0.5) * 8, z: z + Math.random() * 4, vx: vx + (Math.random() - 0.5) * spread, vz: vz + (Math.random() - 0.3) * spread, size: Math.random() < 0.4 ? 3 : 2, left: 1.4 })
}

// steep snow slides; the ends lose theirs over the edge
const settle = (s: Sim, dt: number) => {
  const share = Math.min(0.24, 9 * dt)
  const d = s.depth
  for (let i = 0; i < s.w - 1; i++) {
    const step = d[i + 1]! - d[i]!
    const over = Math.abs(step) - 0.75
    if (over <= 0) continue
    const move = Math.sign(step) * over * share
    d[i]! += move
    d[i + 1]! -= move
  }
  for (let k = 0; k < 14; k++)
    for (const i of [k, s.w - 1 - k]) if (d[i]! > 5 + k * 1.1) d[i]! -= (d[i]! - 5 - k * 1.1) * Math.min(1, 2 * dt)
}

// ---------------------------------------------------------------- balls

export const makeBall = (s: Sim, x: number, z: number, mass: number): Ball => {
  const b: Ball = { id: s.nextId++, x, z, vx: 0, vz: 0, mass, angle: Math.random() * 6, isGrounded: false, on: null, lean: 0, sat: 0 }
  s.balls.push(b)
  return b
}

const drop = (s: Sim, gone: Ball[]) => {
  const ids = gone.map(b => b.id)
  s.balls = s.balls.filter(b => !ids.includes(b.id))
  if (s.worked !== null && ids.includes(s.worked)) s.worked = null
  if (s.carried !== null && ids.includes(s.carried)) s.carried = null
  for (const b of s.balls) if (b.on !== null && ids.includes(b.on)) (b.on = null), (b.sat = 0)
  if (s.held !== null && ids.includes(s.held)) (s.held = null), (s.grip = null)
  if (s.pushed !== null && ids.includes(s.pushed)) s.pushed = null
}

// all of them sink into one soft mound
export const slump = (s: Sim, list: Ball[]) => {
  const base = list[0]!
  const wide = Math.max(...list.map(radius))
  const tall = Math.max(...list.map(b => b.z + radius(b))) - Math.max(0, base.z - radius(base))
  const snow = Math.min(5200, list.reduce((n, b) => n + b.mass, 0) * 0.8)
  if (isOver(s, base.x)) s.slumps.push({ x: clamp(base.x, 20, s.w - 20), reach: wide * 3.2 + 8, wide, tall, snow, at: 0 })
  drop(s, list)
}

export const burst = (s: Sim, b: Ball) => {
  const r = radius(b)
  spray(s, Math.round(6 + r * 0.6), b.x, Math.max(b.z, 2), b.vx * 0.35, 90, 190)
  if (isOver(s, b.x)) heap(s, b.x, r * 2.4 + 6, b.mass * 0.5)
  drop(s, [b])
}

const seat = (b: Ball, under: Ball) => {
  const far = (radius(b) + radius(under)) * FIT
  const lean = b.lean * Math.exp(-3.2 * b.sat) * Math.cos(11 * b.sat)
  b.x = under.x + Math.sin(lean) * far - (b.slid ?? 0)
  b.z = under.z + Math.cos(lean) * far - (b.slid ?? 0) * 0.3
  b.vx = under.vx
  b.vz = 0
}

export const sitOn = (s: Sim, b: Ball, under: Ball) => {
  b.on = under.id
  b.sat = 0
  b.lean = clamp(Math.atan2(b.x - under.x, b.z - under.z), -0.6, 0.6)
  b.isGrounded = false
  const all = stackOf(s, b)
  // a fourth, or one much bigger than what is under it, brings it all down
  if (all.length > 3 || radius(b) > radius(under) * 1.2) slump(s, all)
  else if (all.length === 2) s.made += 1
}

// rolled into a snowman, not set down by it nor nudged against it, a ball fit for it goes right through
const ploughsThrough = (s: Sim, b: Ball, base: Ball) => {
  if (b.id === s.ram) return true
  if (b.id === s.worked || b.id === s.carried || radius(b) < radius(base) * 0.5) return false
  // (it hops a little as it rolls, so only one in the hand has to be on the ground)
  if (b.id === s.held && !b.isGrounded) return false
  return Math.abs(b.vx) > (b.id === s.held ? 150 : 70) && b.vx * (base.x - b.x) > 0
}

/** big enough to roll over things, and on the ground: any other bursts on what it hits */
export const isRolled = (s: Sim, b: Ball) => radius(b) >= 9 && b.z - radius(b) < depthAt(s, b.x) + 6
/** a moving ball that touches something at `x`, or went past it since the last step */
export const ballAt = (s: Sim, x: number, reach: number, tall: number) =>
  s.balls.find(b => {
    if (b.on !== null || b.id === s.carried || Math.abs(b.vx) < 40 || b.z - radius(b) > depthAt(s, x) + tall) return false
    const ahead = (x - b.x) * Math.sign(b.vx)
    const near = radius(b) + reach
    return ahead < near && ahead > -near - Math.abs(b.vx) / 30
  })
/** it breaks on what it hit, unless it is still in the hand */
export const spend = (s: Sim, b: Ball) => {
  if (b.id !== s.held && b.id !== s.pushed && b.id !== s.ram) burst(s, b)
}

// what a ball meets; false when it is gone
const meet = (s: Sim, b: Ball): boolean => {
  const isHandled = b.id === s.held || b.id === s.pushed
  for (const o of [...s.balls]) {
    if (o === b || o.id === s.ram || o.id === s.carried || !s.balls.includes(o) || baseOf(s, o) === baseOf(s, b)) continue
    const dx = b.x - o.x
    const dz = b.z - o.z
    const far = (radius(b) + radius(o)) * FIT
    const gap = Math.hypot(dx, dz)
    if (gap >= far) continue
    const isMan = o.on !== null || !!riderOf(s, o)
    if (isMan) {
      const base = baseOf(s, o)
      if (base.id !== s.held && Math.abs(b.z - radius(b) - (base.z - radius(base))) < Math.min(radius(b), radius(base)) * 0.9 && ploughsThrough(s, b, base)) {
        spray(s, 10, o.x, o.z, b.vx * 0.5, 110, 130)
        slump(s, stackOf(s, base))
        if (b.id !== s.ram) b.vx *= 0.6
        continue
      }
    }
    if (b.id === s.ram) continue // it goes past a ball that lies there
    // set down it comes from above; thrown it comes from the side, and needs less
    const isHit = Math.hypot(b.vx - o.vx, b.vz - o.vz) > HIT || (isMan && b.id !== s.pushed && Math.abs(b.vx - o.vx) > 200)
    if (b.id !== s.held && o.id !== s.held && isHit) {
      // a throw that lands: a snowman comes down whole
      if (isMan) slump(s, stackOf(s, o))
      else burst(s, o)
      burst(s, b)
      return false
    }
    const isLevel = Math.abs(b.z - radius(b) - (o.z - radius(o))) < Math.min(radius(b), radius(o)) * 0.9
    if (isLevel && o.on === null) {
      const dir = Math.sign(dx) || 1
      if (!isMan && isHandled && o.id !== s.held && o.mass <= b.mass && b.vx * dir < 0) {
        // rolled over a smaller one: it is taken in
        b.mass += o.mass
        spray(s, 4, o.x, o.z, b.vx * 0.4, 70, 60)
        drop(s, [o])
        continue
      }
      const push = far - gap
      const share = isMan ? 1 : o.mass / (b.mass + o.mass)
      b.x += dir * push * share
      o.x -= dir * push * (1 - share)
      const closing = Math.min(0, (b.vx - o.vx) * dir)
      b.vx -= dir * closing * share
      o.vx += dir * closing * (1 - share)
      if (isMan && b.id === s.pushed) s.pushed = null
      continue
    }
    if (b.id === s.held) {
      // carried against another: slides round it
      b.x = o.x + (dx / (gap || 1)) * far
      b.z = o.z + (dz / (gap || 1)) * far
      continue
    }
    if (dz > gap * 0.45 && !riderOf(s, o) && o.id !== s.held && o.id !== s.pushed) {
      sitOn(s, b, o)
      return s.balls.includes(b)
    }
    // off its shoulder
    b.x += (Math.sign(dx) || 1) * (far - gap)
    b.vx += (Math.sign(dx) || 1) * 30
  }
  return true
}

const moveBall = (s: Sim, b: Ball, dt: number) => {
  const r = radius(b)
  const from = b.x
  const hand = s.hand
  if (b.id === s.held && hand) {
    // on a spring to the hand, slower the heavier it is
    const pull = 1700 / (1 + b.mass / 900)
    const drag = 1.7 * Math.sqrt(pull)
    b.vx += ((hand.x - b.x) * pull - b.vx * drag) * dt
    b.vz += ((hand.z - b.z) * pull - b.vz * drag) * dt
  } else if (b.id === s.pushed && hand) {
    // the hand only ever pushes, from behind
    const need = Math.max(0, (hand.x - b.x) * s.way + r + 3)
    const push = 1500 / (1 + b.mass / 2500)
    b.vx += (s.way * need * push - b.vx * 1.8 * Math.sqrt(push)) * dt
  } else b.vx -= b.vx * 0.6 * dt
  if (b.id !== s.held) b.vz -= GRAVITY * dt
  // (one in front of the hand keeps up with it, however fast that goes)
  const most = b.id === s.pushed ? 2600 : 1400
  b.vx = clamp(b.vx, -most, most)
  b.vz = clamp(b.vz, -1400, 1400)
  b.x += b.vx * dt
  b.z += b.vz * dt
  b.isGrounded = false
  if (isOver(s, b.x)) {
    const isRolling = b.id === s.held || b.id === s.pushed || b.id === s.worked
    // rolling, it presses the snow flat; lying, it rests in it
    const ground = Math.min(3, depthAt(s, b.x)) + (isRolling ? 0 : Math.min(5, depthAt(s, b.x) * 0.2)) + r - 1
    if (b.z < ground && b.z > -r) {
      if (b.vz < -HIT * 1.15 && b.id !== s.held) return burst(s, b)
      b.z = ground
      b.vz = Math.max(0, b.vz)
      b.isGrounded = true
      if (!isRolling) b.vx -= clamp(b.vx, -260 * dt, 260 * dt)
      // it takes up what it rolls over, by the way it goes
      const went = Math.abs(b.x - from)
      if (went > 0.01) {
        const share = Math.min(1, went / 5)
        let got = 0
        around(s, b.x, r * 0.8 + 2, i => (got += gather(s, i, 1 + ((i - b.x) / 9) ** 2, share, b.id === s.held || b.id === s.pushed ? PACK : PACK_FREE)))
        // (under a small Clawd's hands slower on deep snow, and still on thin)
        b.mass += b.id === s.worked ? Math.max(got * 0.45 + went * 0.72, went * 4) : got * 0.75 + went * 1.2
      }
    }
    if (b.id === s.held && b.mass < 420 && Math.abs(b.z - r) < 24) {
      // a ball just begun scoops up what is round the hand
      around(s, b.x, 20, i => (b.mass += cut(s, i, s.depth[i]! - 50 * dt * (1 - ((i - b.x) / 20) ** 2)) * 0.8))
    }
  } else if (b.id !== s.held && b.z < r) {
    // past the end: over the corner and down
    const out = b.x < 0 ? -1 : 1
    const edge = b.x < 0 ? 0 : s.w
    if (Math.abs(b.x - edge) < r) b.vx += out * 420 * dt
    if (b.id === s.pushed) s.pushed = null
  }
  b.angle += (b.x - from) / Math.max(r, 5)
}

// ---------------------------------------------------------------- the hand

const letGoRidge = (s: Sim) => {
  if (s.ridge.mass > 0) heap(s, s.ridge.back + s.ridge.way * (4 + ridgeShape(s).half), ridgeShape(s).half + 6, s.ridge.mass / PACK)
  s.ridge.mass = 0
}
const ridgeShape = (s: Sim) => {
  const tall = Math.sqrt(s.ridge.mass * 0.22)
  return { tall: tall + Math.min(6, depthAt(s, s.ridge.back + s.ridge.way * 26) * 0.6) * Math.min(1, s.ridge.mass / 30), half: 4 + tall * 1.3 }
}

const plough = (s: Sim, x: number, z: number, dx: number) => {
  const way = Math.sign(dx)
  const g = s.ridge
  if (z < -10 || z > depthAt(s, x) + (g.mass > 40 ? 22 : 8) || !isOver(s, x)) {
    if (g.mass && !isOver(s, x)) (spray(s, 8, clamp(x, 0, s.w) + way * 6, 5, way * 90, 20, 60), (g.mass = 0))
    else letGoRidge(s)
    return
  }
  if (g.mass && way !== g.way && (g.back - x) * g.way > 5) letGoRidge(s)
  if (g.mass && way !== g.way) return
  g.way = way
  g.back = x
  const level = clamp(z - 6, 1, 30)
  around(s, x, 11, i => (g.mass += gather(s, i, level + ((i - x) / 4.5) ** 2, 1, PACK)))
  if (s.speed > 700 && g.mass > 20 && Math.random() < 0.12) {
    g.mass *= 0.94
    spray(s, 2, x + way * 12, 12, way * s.speed * 0.35, 90, 70)
  }
}

const handle = (s: Sim, dt: number) => {
  const { hand, last } = s
  if (!hand) {
    letGoRidge(s)
    s.pushed = null
    s.last = null
    s.speed = 0
    return
  }
  const dx = last ? hand.x - last.x : 0
  const dz = last ? hand.z - last.z : 0
  s.speed += (Math.min(1600, Math.hypot(dx, dz) / dt) - s.speed) * Math.min(1, 20 * dt)
  const from = last ?? hand
  s.last = { ...hand }

  const mine = byId(s, s.pushed)
  if (mine) {
    // left behind, passed over, or gone the other way: it is let go, and rolls out
    const r = radius(mine)
    if (hand.z > mine.z + r + 26 || hand.z < -26 || (mine.x - hand.x) * s.way > r + 34 || (hand.x - mine.x) * s.way > r + 40 + s.speed * 0.1) s.pushed = null
  }
  if (s.held !== null || s.pushed !== null || s.grab) return letGoRidge(s)
  if (Math.abs(dx) < 0.05 || Math.abs(dz) > Math.abs(dx) * 1.5) return

  const way = Math.sign(dx)
  // a ball lying in the way is pushed on
  const next = s.balls.find(b => {
    const r = radius(b)
    const ahead = (b.x - from.x) * way
    // (not the giant one the small Clawds are at: that takes a press)
    return b.on === null && b.id !== s.ram && !riderOf(s, b) && b.isGrounded && hand.z < b.z + r * 0.6 && hand.z > -20 && ahead > 0 && ahead < r + 4 + Math.abs(dx)
  })
  if (next) {
    letGoRidge(s)
    s.pushed = next.id
    s.way = way
    return
  }
  if (s.balls.some(b => Math.hypot(b.x - hand.x, b.z - hand.z) < radius(b) + 6) || s.slumps.some(q => Math.abs(q.x - hand.x) < q.wide * 2.4)) return letGoRidge(s)
  const steps = Math.min(200, Math.ceil(Math.abs(dx) / 2))
  const g = s.ridge
  for (let k = 1; k <= steps; k++) {
    plough(s, from.x + (dx * k) / steps, from.z + (dz * k) / steps, dx / steps)
    if (g.mass <= CURL) continue
    // It curls up as soon as it is heavy enough, however fast the hand goes: waiting for the hand to slow down, or for the
    // end of the frame, it piled up into a column.
    if (s.balls.length < 9) {
      const b = makeBall(s, g.back + way * (radius(g) + 6), radius(g) + 4, g.mass + 40)
      b.vx = clamp(dx / dt, -2600, 2600)
      s.pushed = b.id
      s.way = way
      g.mass = 0
      return
    }
    // no room for another ball: what is too much stays behind the hand
    heap(s, g.back - way * 24, 22, (g.mass - CURL) / PACK)
    g.mass = CURL
  }
}

const nearest = (s: Sim, x: number, z: number, slack: number) => {
  const off = (b: Ball) => Math.hypot(b.x - x, b.z - z) - radius(b)
  return [...s.balls].sort((a, b) => off(a) - off(b)).find(b => off(b) < slack)
}

export const pointerHover = (s: Sim, x: number, y: number) => {
  s.hand = { x, z: s.h - y }
}
export const pointerMove = pointerHover
export const hoverEnd = (s: Sim) => {
  s.hand = null
}
export const pointerDown = (s: Sim, x: number, y: number) => {
  const z = s.h - y
  s.hand = { x, z }
  letGoRidge(s)
  const near = nearest(s, x, z, 5)
  if (!near && grabTruck(s, x, z)) {
    s.pushed = null
    return
  }
  if (!near && !byId(s, s.pushed) && (pokeSanta(s, x, z) || poke(s, x, z) || pokeTrunk(s, x, z))) return
  const b = near ?? byId(s, s.pushed) ?? (isOver(s, x) && z > -4 && z < depthAt(s, x) + 10 ? makeBall(s, x, Math.max(z, 3), 12) : undefined)
  s.pushed = null
  if (!b) return
  // the top one lifts off; the ones that carry come down when pulled
  if (b.on !== null && !riderOf(s, b)) (b.on = null), (b.sat = 0)
  s.held = b.id
  s.grip = riderOf(s, b) ? { x, z } : null
}
export const pointerUp = (s: Sim) => {
  dropTruck(s)
  const b = byId(s, s.held)
  s.held = null
  s.grip = null
  if (b && radius(b) < 3.5) burst(s, b)
}

// ---------------------------------------------------------------- time

export const isBusy = (s: Sim) =>
  s.held !== null || s.pushed !== null || s.ridge.mass > 0 || s.crumbs.length > 0 || s.slumps.length > 0 || s.balls.some(b => (b.on !== null ? b.sat < 1.8 : !b.isGrounded || Math.abs(b.vx) > 1.5))

export const step = (s: Sim, elapsed: number, isSnowing = true) => {
  const dt = clamp(elapsed, 0.002, 0.05)
  s.time += dt
  handle(s, dt)

  const held = byId(s, s.held)
  if (held && s.grip && s.hand) {
    if (Math.hypot(s.hand.x - s.grip.x, s.hand.z - s.grip.z) > 5) slump(s, stackOf(s, held))
  } else {
    const n = Math.ceil(dt * 240)
    for (let k = 0; k < n; k++)
      for (const b of [...s.balls]) {
        if (!s.balls.includes(b) || b.on !== null || b.id === s.carried) continue
        moveBall(s, b, dt / n)
        if (s.balls.includes(b)) meet(s, b)
      }
  }
  for (const b of [...s.balls]) {
    if (b.on !== null || !s.balls.includes(b)) continue
    // what stands on it goes where it goes
    const all = stackOf(s, b)
    all.slice(1).forEach((up, i) => {
      up.sat += dt
      seat(up, all[i]!)
    })
    if (b.mass >= MASS_MAX && all.length < 2 && isBound(s, b)) b.mass = MASS_MAX - 1
    if (b.mass >= MASS_MAX && (b.isGrounded || isRolled(s, b))) slump(s, all)
    else if (b.z < -s.below - 40 && b.id !== s.held) drop(s, all)
  }

  for (const q of s.slumps) {
    const was = ease(0, 0.5, q.at)
    q.at += dt
    heap(s, q.x, q.reach, q.snow * (ease(0, 0.5, q.at) - was))
  }
  s.slumps = s.slumps.filter(q => q.at < 0.5)

  for (const c of s.crumbs) {
    c.vz -= 620 * dt
    c.x += c.vx * dt
    c.z += c.vz * dt
    c.left -= dt
    if (isOver(s, c.x) && c.vz < 0 && c.z < depthAt(s, c.x)) {
      heap(s, c.x, 4, c.size * 1.5)
      c.left = 0
    }
  }
  s.crumbs = s.crumbs.filter(c => c.left > 0 && c.z > -s.below)

  stepTrunk(s, dt)
  settle(s, dt)
  if (isSnowing) {
    // what was heaped up sinks back into the thin layer over a minute or two
    // (but not a hill the small Clawds slide on: stepHills takes that away when they are done)
    for (let i = 0; i < s.w; i++) if (s.depth[i]! > s.want[i]! && !s.hills.some(q => Math.abs(i - q.x) < 100)) s.depth[i]! -= Math.min(s.depth[i]! - s.want[i]!, (0.05 + (s.depth[i]! - s.want[i]!) * 0.025) * dt)
    // bare ground whitens again over a minute or so
    const g = s.ridge.mass > 0 ? s.ridge.back : null
    for (let i = 0; i < s.w; i++) if (s.depth[i]! < s.want[i]! && (g === null || Math.abs(i - g) > 60)) s.depth[i]! += Math.min(0.22, 0.05 + (s.want[i]! - s.depth[i]!) * 0.018) * (s.flurry > 0 ? 3 : 1) * dt
    for (const f of s.flakes) {
      f.z -= f.fall * dt
      f.x += Math.sin(s.time * 0.7 + f.phase) * 8 * dt
      if (f.z < depthAt(s, f.x) || !isOver(s, f.x)) (f.z = s.h), (f.x = Math.random() * s.w)
    }
  }
  // the outline is whole art pixels, a height to each column of them, and holds still until the snow is well past one
  for (let c = 0; c * G < s.w; c++) {
    const n = s.depth[c * G]! / G
    if (s.shown[c] === undefined || Math.abs(n - s.shown[c]!) > 0.7) s.shown[c] = Math.round(n)
  }
}

// ---------------------------------------------------------------- what is drawn

const snap = (n: number) => Math.round(n / G) * G

// a round of `r` art pixels in three tones, lit from the upper left: one box to a run of a tone. Kept by size
const rounds = new Map<number, Rect[]>()
export const roundOf = (r: number) => {
  const known = rounds.get(r)
  if (known) return known
  const out: Rect[] = []
  const toneAt = (x: number, y: number) => {
    const [dx, dy] = [(x + 0.5) / r, (y + 0.5) / r]
    if (dx * dx + dy * dy > 1 + 0.35 / r) return null
    const lit = dx * 0.55 + dy * 0.85
    // the two tones meet in a checkered row or so
    const edge = lit + ((x + y) & 1 ? 0.07 : -0.07)
    return edge > 0.82 ? DEEP : edge > 0.42 ? SHADE : lit < -0.5 ? LIGHT : BODY
  }
  for (let y = -r; y < r; y++)
    for (let x = -r; x < r; ) {
      const tone = toneAt(x, y)
      let n = 1
      while (x + n < r && toneAt(x + n, y) === tone) n += 1
      if (tone) out.push({ key: `${out.length}`, x: x * G, y: y * G, w: n * G, h: G, color: tone })
      x += n
    }
  rounds.set(r, out)
  return out
}

const drawBall = (s: Sim, b: Ball): Rect => {
  const r = Math.max(1, Math.round(radius(b) / G))
  const kids = [...roundOf(r)]
  // in art pixels from the middle, y down
  const put = (x: number, y: number, w: number, h: number, color: string) => kids.push({ key: `${kids.length}`, x: Math.round(x) * G, y: Math.round(y) * G, w: w * G, h: h * G, color })
  const up = riderOf(s, b)
  const under = byId(s, b.on)
  // specks that turn with it, an eighth at a time, so a roll reads as one
  if (!up && !under && r > 2) {
    const turn = (Math.round(b.angle / (Math.PI / 4)) * Math.PI) / 4
    for (const [k, far] of [[0, 0.6], [2.2, 0.55], [4.3, 0.6]] as const) put(Math.cos(turn + k) * r * far - 0.5, Math.sin(turn + k) * r * far - 0.5, 1, 1, SHADE)
  }
  if (up && !riderOf(s, up)) {
    // the one under the head has the arms, and buttons; the right arm waves when it is new
    const isUp = up.sat < 1.8 && Math.floor(up.sat * 6) % 2 === 1
    for (const dir of [-1, 1])
      for (let i = 0; i < 5; i++) put(dir > 0 ? r - 1 + i : -r - i, -1 - (dir > 0 && isUp ? i : Math.floor(i / 2)), 1, 1, TWIG)
    put(4 > r ? 0 : 1, -5 > -r ? -4 : -1, 1, 1, COAL)
    if (r > 4) put(1, -1, 1, 1, COAL)
  }
  if (under && !up) {
    // it looks at the pointer
    const gx = s.hand ? clamp((s.hand.x - b.x) / 40, -1, 1) : 0.6
    const gy = s.hand ? clamp((b.z - s.hand.z) / 60, -1, 1) : 0
    const cx = Math.round(gx * r * 0.25)
    const cy = Math.round(-r * 0.3 + gy)
    const wide = Math.max(1, Math.round(r * 0.35))
    const tall = r > 4 ? 2 : 1
    for (const dir of [-1, 1]) put(cx + (dir < 0 ? -wide - 1 : wide), cy, 1, tall, COAL)
    const long = Math.max(2, Math.round(r * 0.55))
    put(gx < 0 ? cx - long : cx, cy + tall, long, 1, CARROT)
    if (s.event === 'noel') for (const part of hatOn(r)) put(...part)
    if (under.on !== null) {
      // three high: a scarf
      const half = Math.max(2, Math.round(r * 0.8))
      put(-half, r - 2, half * 2, 2, CARROT)
      put(1, r, 2, 3, SCARF)
    }
  }
  return { key: `b${b.id}`, x: snap(b.x), y: snap(s.h - b.z), w: 0, h: 0, kids }
}

// texts: lines of words the drawing floats over; no flake is drawn on one
/** the trees, which stand behind all the rest and hardly change: a drawing of their own leaves the snow its detail */
export const treesOf = (s: Sim, texts: Area[] = []): Rect[] => drawTrunk(s, texts)
/** @param isTreeless they are drawn elsewhere */
export const rectsOf = (s: Sim, texts: Area[] = [], isTreeless = false): Rect[] => fitted(fieldOf(s, texts, isTreeless))
const fieldOf = (s: Sim, texts: Area[], isTreeless: boolean): Rect[] => {
  const dark = drawDark(s, texts, drawBall) ?? drawInstead(s, texts)
  if (dark) {
    // what the person has hold of stays as it is
    const held = byId(s, s.held)
    return held ? [...dark, ...(held.on === null ? stackOf(s, held) : [held]).map(b => drawBall(s, b))] : dark
  }
  const out: Rect[] = []
  s.flakes.forEach((f, i) => {
    const size = f.size > 1.5 ? G * 2 : G
    const isHidden = texts.some(t => f.x > t.x - 5 && f.x < t.x + t.w + 5 && f.z > t.z - 5 && f.z < t.z + t.h + 5)
    out.push({ key: `f${i}`, x: isHidden ? -s.side : snap(f.x), y: isHidden ? -20 : snap(s.h - f.z), w: size, h: size, color: size > G ? BODY : SHADE })
  })
  if (!isTreeless || isInCode(s)) out.push(...drawTrunk(s, texts))
  if (s.tree) out.push(drawTree(s, s.tree))
  if (s.tent) out.push(drawTent(s, s.tent))
  if (s.fire) out.push(drawFire(s, s.fire))
  if (s.boom) out.push(...drawWreckage(s, s.boom))
  for (const v of s.visitors) out.push(drawVisitor(s, v))
  const thing = stageOf(s)
  if (thing) out.push(thing)
  const rolled = s.kids.filter(k => k.act === 'rolled' && byId(s, k.inside))
  for (const k of s.kids) if (!rolled.includes(k) && k.act !== 'sleep') out.push(drawKid(s, k))
  const putBall = (b: Ball) => {
    out.push(drawBall(s, b))
    for (const k of rolled) if (k.inside === b.id) out.push(drawRolled(s, k, b))
  }
  for (const q of s.walls) out.push(drawWall(s, q))
  if (s.truck) out.push(drawTruck(s, s.truck))
  s.shots.forEach((q, i) => out.push(drawShot(s, q, i)))
  for (const base of s.balls) if (base.on === null && base.id !== s.held) for (const b of stackOf(s, base)) putBall(b)
  for (const [k, q] of s.slumps.entries()) {
    // lower and wider, till the mound has taken its place
    const u = ease(0, 0.5, q.at)
    const tall = Math.max(1, Math.round((q.tall * (1 - u) + 2) / G))
    const kids: Rect[] = []
    for (let i = 0; i < tall; i++) {
      const half = Math.round((q.wide / G) * (1 + u * 1.1) * Math.sqrt(Math.max(0, 1 - ((i + 0.5) / (tall + 0.5)) ** 2)))
      if (half > 0) kids.push({ key: `${i}`, x: -half * G, y: (-i - 1) * G, w: half * 2 * G, h: G, color: i > tall * 0.75 ? LIGHT : BODY })
    }
    out.push({ key: `m${k}`, x: snap(q.x), y: snap(s.h - depthAt(s, q.x) * 0.6), w: 0, h: 0, kids })
  }

  // the snow over what stands in it, with the ridge on top: columns of one height are one box, named by where they start
  const g = s.ridge
  const shape = g.mass > 0 ? ridgeShape(s) : null
  const mid = shape ? g.back + g.way * (2 + shape.half) : 0
  const cols = Math.ceil(s.w / G)
  const tallAt = (c: number) => {
    let n = s.shown[c] ?? Math.round(s.depth[c * G]! / G)
    const off = shape ? Math.abs((c * G - mid) / shape.half) : 1
    if (shape && off < 1) n = Math.max(n, Math.round((shape.tall * (1 - off ** 2.3) ** 0.6) / G))
    return Math.max(1, n)
  }
  const runsBy = (least: number) => {
    const runs: { c: number; n: number; tall: number }[] = []
    for (let c = 0; c < cols; ) {
      const tall = tallAt(c)
      let n = Math.min(least, cols - c)
      while (c + n < cols && tallAt(c + n) === tall) n += 1
      runs.push({ c, n, tall })
      c += n
    }
    return runs
  }
  const big = drawBig(s)
  if (big?.isUnder) out.push(big.rect)
  const under = out.length
  const ground: Rect[] = []
  const pave = (least: number) => {
    ground.length = 0
    for (const { c, n, tall } of runsBy(least)) {
      const w = Math.min(n * G, s.w - c * G)
      ground.push({ key: `t${c}`, x: c * G, y: s.h - tall * G, w, h: G, color: LIGHT })
      if (tall > 1) ground.push({ key: `d${c}`, x: c * G, y: s.h - (tall - 1) * G, w, h: (tall - 1) * G, color: BODY })
    }
  }
  out.push({ key: 'foot', x: 0, y: s.h - G, w: s.w, h: G, color: SHADE })
  // grains in the deeper snow, always in the same places
  for (let k = 0, c = 9; c < cols - 9; k++, c += 13 + ((k * 7) % 11)) {
    const up = 2 + ((k * 5) % 4)
    const isDeep = tallAt(c) > up + 2
    out.push({ key: `g${k}`, x: c * G, y: isDeep ? s.h - (up + 1) * G : s.h - G, w: G, h: G, color: SHADE })
  }
  // drooping round both corners of the band
  if (s.side > 6 && s.below > HANG)
    for (const [name, edge, dir] of [['l', 0, -1], ['r', s.w, 1]] as const) {
      const tall = Math.min(3, tallAt(edge === 0 ? 1 : cols - 2))
      for (let i = 0; i < 2; i++) {
        const [top, hang] = i ? [Math.max(0, tall - 2), 1] : [tall, 2]
        out.push({ key: `${name}${i}`, x: dir < 0 ? edge - (i + 1) * G : edge + i * G, y: s.h - top * G, w: G, h: (top + hang) * G, color: i ? SHADE : BODY })
      }
    }
  if (big && !big.isUnder) out.push(big.rect)
  s.crumbs.forEach((c, i) => out.push({ key: `p${i}`, x: snap(c.x), y: snap(s.h - c.z), w: c.size > 2 ? G * 2 : G, h: c.size > 2 ? G * 2 : G, color: BODY }))
  out.push(...drawSanta(s), ...drawLoot(s))
  if (s.gift) out.push(drawGift(s, s.gift))
  out.push(...drawRockets(s), ...drawSparks(s, texts))
  const wide = drawWide(s, texts)
  if (wide) out.push(wide)
  if (s.boom) out.push(drawBoom(s, s.boom))
  const held = byId(s, s.held)
  if (held) for (const b of held.on === null ? stackOf(s, held) : [held]) putBall(b)
  // every step of the snow as it is; longer ones only where the frame would come to more than the app takes
  const room = MOST - spareFor(s) - count(out)
  pave(1)
  for (let least = 2; ground.length > room && least <= 8; least += 1) pave(least)
  out.splice(under, 0, ...ground)
  return drawOver(s, texts, out)
}
