// Now and then a third Clawd clears the snow with a plough. The other two throw at it: enough hits and it stalls and backs
// out; too few and it runs them flat, and every ball and snowman before its blade.
import { flatten, letGo, muster, turn, type Kid } from './snow-kids'
import { explode } from './snow-blast'
import { haltsPlough, isReadyFor, jolt } from './snow-big'
import { isAboard, takesPlough } from './snow-roam'
import { G, PACK_FREE, around, burst, byId, cut, depthAt, heap, isRolled, radius, riderOf, roundOf, slump, spray, type Ball, type Rect, type Sim } from './snow-sim'

export type Truck = {
  x: number
  way: number
  state: 'drive' | 'stuck' | 'back' | 'rolled' | 'held' | 'loose' | 'jam' | 'taken' // rolled: caught up in their ball; loose: let go in the air; jam: it has the big Clawd against the end of the band; taken: he drives it
  to?: number // the way the ball it is in rolls
  isFlung?: boolean // let go with a swing, not just dropped
  isTumbling?: boolean // head over heels: the big Clawd threw it
  shove?: number // px a second it is still pushed on from behind
  buried?: number // seconds it sees nothing for the snow on it
  isTaken?: boolean // it was he who drove it off
  cap?: number // how much of that there is, in art pixels
  honk?: number // seconds it still stands there and honks
  at: number
  hits: number
  need: number // as many stall it
  load: number // the snow before the blade
  z: number // and once in the ball: how high, how fast, how far round
  v: number
  vz: number
  angle: number
}

/** the person's hold on it: where on it, since when, and whether it was moved */
export type Grab = { dx: number; dz: number; at: number; isMoved: boolean }

const SPEED = 54
const FRONT = 38 // from its middle to the blade
const BACK = 34
const HIGH = 32

export const nextPlough = (s: Sim) => s.time + 300 + Math.random() * 240

export const callTruck = (s: Sim) => {
  if (s.truck) return
  s.ploughAt = nextPlough(s)
  // from the end farther from them, so they have time
  const mid = s.kids.reduce((n, k) => n + k.x, 0) / Math.max(1, s.kids.length)
  // (never out from behind the big Clawd: with him there it comes from the other end, from farther off if they are near that)
  const way = s.big || mid > s.w / 2 ? 1 : -1
  const near = s.big ? Math.min(0, Math.min(s.w, ...s.kids.map(k => k.x)) - 260) : 0
  s.truck = { x: way > 0 ? near - FRONT : s.w + FRONT, way, state: 'drive', at: 0, hits: 0, need: 8 + Math.floor(Math.random() * 4), load: 0, z: 0, v: 0, vz: 0, angle: 0 }
  s.shots = []
  for (const k of s.kids) {
    if (k.act === 'rolled') continue
    letGo(s, k)
    k.hits = null
    k.todo = []
    k.isTeam = false
    k.hill = null
    k.z = 0
    k.spell = 0.6 + Math.random() * 0.8
    turn(k, 'guard')
  }
  // flattened last time: now they have something ready for it, and it comes from farther off
  if (s.grudge && muster(s, way)) s.truck.x -= way * SPEED * LEAD
}

const LEAD = 8 // seconds
const ROUND = 12 // the ball with it in, in art pixels

const rollOver = (s: Sim, q: Truck, b: Ball, to = -q.way) => {
  q.state = 'rolled'
  q.to = to
  q.buried = q.shove = q.honk = 0
  q.at = 0
  q.x = b.x
  q.z = ROUND * G
  q.v = Math.min(150, Math.max(40, Math.abs(b.vx) * 0.5))
  q.vz = 0
  s.ram = null
  if (s.held === b.id) s.held = s.grip = null
  if (s.pushed === b.id) s.pushed = null
  s.grudge = false
  s.ploughAt = nextPlough(s)
  heap(s, b.x, 34, q.load * 0.5)
  for (const k of s.kids) {
    k.mine = k.mine.filter(id => id !== b.id)
    letGo(s, k)
    if (k.act === 'ram' || k.act === 'muster' || k.act === 'guard' || k.act === 'hurl') turn(k, 'cheer')
  }
  s.balls = s.balls.filter(o => o !== b)
  spray(s, 14, b.x, 24, to * 60, 130, 170)
}

// what stands within reach of it comes down
const JAM = 2.35 // seconds till he has had enough: play.crash has him throw then, a moment after it was told to
const STRONG = 0.8 // a hero is not to be pushed about
const jam = (s: Sim, q: Truck) => {
  q.state = 'jam'
  q.at = q.hits = 0
  q.honk = 0
  s.grudge = false
  heap(s, q.x + q.way * (FRONT + 8), 30, q.load * 0.6)
  q.load = 0
}
// It pushes on, its wheels spinning. Then he throws it right across the band, or takes the wheel himself
const jammed = (s: Sim, q: Truck, dt: number) => {
  const b = s.big
  if (!b) return void ((q.state = 'stuck'), (q.at = 0))
  if (q.at < 1.3) {
    if (Math.random() < 34 * dt) spray(s, 1, q.x - q.way * 24, 4, -q.way * 90, 90, 60)
    if (Math.random() < 16 * dt) spray(s, 1, q.x + q.way * (FRONT + 4), 20, 0, 100, 90)
  }
  if (q.at < (b.about.isPlain ? JAM : STRONG)) return
  if (isAboard(b)) {
    q.state = 'taken'
    q.isTaken = true
    q.at = 0
    for (const k of s.kids) k.due = { what: 'hooray', until: s.time + 6 }
    return
  }
  // (it waits for him to be out of his corner, not for ever)
  if (b.out && q.at < JAM + 3.2) return
  if (!b.out && isReadyFor(b) && takesPlough(s, b)) return
  q.state = 'loose'
  q.isFlung = q.isTumbling = true
  q.at = q.angle = 0
  q.z = 6
  q.v = -q.way * Math.min(620, 340 + s.w * 0.2)
  q.vz = 330
  spray(s, 22, q.x + q.way * 20, 14, -q.way * 90, 170, 200)
}

const crush = (s: Sim, x: number, reach: number, way: number) => {
  for (const b of [...s.balls]) {
    if (b.on !== null || b.id === s.ram || b.id === s.held || b.id === s.carried || !s.balls.includes(b)) continue
    if (Math.abs(b.x - x) > reach + radius(b) || b.z - radius(b) > HIGH) continue
    const all = [b]
    for (let up = riderOf(s, b); up; up = riderOf(s, up)) all.push(up)
    spray(s, 8, b.x, 20, way * 60, 100, 140)
    slump(s, all)
  }
}

const burstOpen = (s: Sim, q: Truck, r: number) => {
  spray(s, 16, q.x, r, 0, 130, 200)
  heap(s, q.x, 40, 900)
  q.x -= FRONT - r
  q.way = 1
  q.state = 'stuck'
  q.at = q.z = q.vz = q.v = q.angle = q.load = 0
}

// on the way the ball went, and off the end
const rollOff = (s: Sim, q: Truck, dt: number) => {
  const r = ROUND * G
  const to = q.to ?? -q.way
  if (haltsPlough(s, q.x + r, to, 700, true)) {
    // the ball breaks on him, and it is out of it again
    burstOpen(s, q, r)
    return
  }
  q.v = Math.min(170, q.v + 110 * dt)
  const from = q.x
  q.x += to * q.v * dt
  q.angle += (q.x - from) / r
  crush(s, q.x, r, to)
  if (q.x > 0 && q.x < s.w) {
    around(s, q.x, r * 0.7, i => cut(s, i, 3))
    if (Math.random() < 9 * dt) spray(s, 1, q.x, 4, -to * 40, 70, 50)
    return
  }
  q.vz -= 900 * dt
  q.z += q.vz * dt
  if (q.z < -s.below - 50) {
    s.truck = null
    s.flurry = 20
  }
}

export const isOnTruck = (s: Sim, x: number, z: number, slack = 0) => {
  const q = s.truck
  if (q?.state !== 'drive' && q?.state !== 'stuck') return false
  const off = (x - q.x) * q.way
  return off > -BACK - slack && off < FRONT + slack && z < HIGH + slack && z > -slack
}

export const hitTruck = (s: Sim, n = 1) => {
  const q = s.truck
  if (q?.state !== 'drive') return
  q.hits += n
  if (q.hits < q.need) return
  q.state = 'stuck'
  s.grudge = false
  q.at = 0
  heap(s, q.x + q.way * (FRONT + 16), 34, q.load * 0.6)
  q.load = 0
  for (const k of s.kids) if (k.act === 'guard' || k.act === 'hurl') turn(k, 'cheer')
}

/** where it runs things over: before its blade, or under the ball it is caught in */
export const isRunOver = (s: Sim, x: number) => {
  const q = s.truck
  if (q?.state === 'drive') return Math.abs(q.x + q.way * FRONT - x) < 10
  return q?.state === 'rolled' && Math.abs(q.x - x) < ROUND * G
}

// ---------------------------------------------------------------- the person's hand on it: a press honks, a drag lifts it

export const grabTruck = (s: Sim, x: number, z: number) => {
  const q = s.truck
  if (!q || q.state === 'rolled' || Math.abs(x - q.x - q.way * 2) > 38 || z < q.z - 4 || z > q.z + HIGH + 6) return false
  s.grab = { dx: q.x - x, dz: q.z - z, at: s.time, isMoved: false }
  return true
}

export const dropTruck = (s: Sim) => {
  const { grab, truck: q } = s
  s.grab = null
  if (!grab || !q) return
  q.buried = q.shove = 0
  if (q.state === 'held') (q.state = 'loose'), (q.isFlung = Math.hypot(q.v, q.vz) > SWING)
  else if (q.state === 'drive') q.honk = 1.3
}

// it blows up when it was flung and comes down with some speed; just dropped, from however high, it only lands hard
const SWING = 260
const BOOM = 300

const land = (s: Sim, q: Truck) => {
  const isBoom = q.isFlung === true && Math.hypot(q.v, q.vz) > BOOM
  q.isFlung = q.isTumbling = false
  q.angle = 0
  const isHard = q.vz < -260
  q.z = 0
  q.v = q.vz = 0
  q.at = 0
  q.state = 'drive'
  spray(s, isHard ? 16 : 6, q.x, 5, 0, isHard ? 130 : 60, 190)
  if (!isHard) return
  // right on whatever is there
  crush(s, q.x, isBoom ? 44 : 30, q.way)
  jolt(s, q.x, isBoom ? 60 : 30)
  if (isBoom) {
    s.truck = null
    s.grudge = false
    s.ploughAt = nextPlough(s)
    s.flurry = 30
    return explode(s, Math.min(s.w - 4, Math.max(4, q.x)))
  }
  for (const k of s.kids) if (Math.abs(k.x - q.x) < 34 && k.act !== 'flat' && k.act !== 'rolled') flatten(s, k)
  hitTruck(s, 4)
}

/** it hangs or falls over `x`, or near enough */
export const isUnder = (s: Sim, x: number, near: number) => {
  const q = s.truck
  return (q?.state === 'held' || q?.state === 'loose') && q.z > 14 && Math.abs(q.x - x) < near
}

// held it hangs from the hand, let go it flies and falls; true while either lasts
const inHand = (s: Sim, q: Truck, dt: number) => {
  const { grab, hand } = s
  if (grab && !hand) dropTruck(s)
  if (grab && hand && q.state !== 'held') {
    if (Math.hypot(hand.x + grab.dx - q.x, hand.z + grab.dz - q.z) < 7 && s.time - grab.at < 0.35) return true
    grab.isMoved = true
    if (Math.hypot(hand.x + grab.dx - q.x, hand.z + grab.dz - q.z) < 7) return true // held back: its wheels spin
    q.state = 'held'
    q.isTumbling = false
    q.load = 0
    q.v = q.vz = 0
    for (const k of s.kids) if (k.act === 'guard' || k.act === 'hurl') turn(k, 'cheer')
  }
  if (q.state === 'held' && grab && hand) {
    q.v += ((hand.x + grab.dx - q.x) * 190 - q.v * 22) * dt
    q.vz += ((Math.max(0, hand.z + grab.dz) - q.z) * 190 - q.vz * 22) * dt
  } else if (q.state === 'loose') (q.vz -= 900 * dt), q.isTumbling && (q.angle += Math.sign(q.v) * 10 * dt)
  else return false
  q.x += q.v * dt
  q.z += q.vz * dt
  const isOver = q.x > -10 && q.x < s.w + 10
  if (isOver && q.z <= 0) {
    if (q.state === 'loose') land(s, q)
    else q.z = 0
  } else if (q.state === 'loose' && (q.z < -s.below - 60 || Math.abs(q.x - s.w / 2) > s.w / 2 + 160)) {
    // thrown off the end: that was that
    s.truck = null
    s.grudge = false
    s.flurry = 20
    for (const k of s.kids) if (k.act === 'rest' || k.act === 'sulk') turn(k, 'cheer')
  }
  return true
}

const isTheirs = (s: Sim, b: Ball) => s.kids.some(k => k.mine.includes(b.id))

// The person's ball meets it. Before the blade it is so much more snow to clear; from behind it pushes the plough on;
// from above a big one buries the cab, and the driver has to stop till that is off
const GIANT = 20 // a ball this big takes the whole of it along
const struck = (s: Sim, q: Truck, b: Ball, dt: number) => {
  const r = radius(b)
  const off = (b.x - q.x) * q.way
  const vx = b.vx * q.way
  const step = Math.abs(vx) * dt
  if (b.on !== null || r < 4 || b.z - r > HIGH + 2 || off < -BACK - r - 2 || off > FRONT + r + 4 + step) return
  const isBig = r > 15
  // rolled along the ground; one thrown goes over the blade and hits the cab
  const isLow = isRolled(s, b) || b.z < 10
  const isBehind = vx > SPEED + 25 && off < -BACK + 14 + step
  const isBefore = vx < -30 && off > FRONT - 12 - step
  if (r >= GIANT && (isBehind || isBefore) && isRolled(s, b)) return rollOver(s, q, b, isBehind ? q.way : -q.way)
  if (isBehind) {
    q.shove = Math.max(q.shove ?? 0, 60 + Math.min(1, r / 20) * 210)
    spray(s, 8, q.x - q.way * BACK, 14, -q.way * 60, 90, 120)
    burst(s, b)
    return hitTruck(s, isBig ? 4 : 2)
  }
  if (isBefore && isLow) {
    if (q.state !== 'drive') return burst(s, b)
    // on the blade
    q.load = Math.min(700, q.load + b.mass * 0.35)
    b.mass *= 0.5
    return burst(s, b)
  }
  const isOnTop = b.z > HIGH - 8 && b.vz < -50 && off > -BACK - r * 0.4 && off < FRONT - 14 + r * 0.4
  const isThrown = Math.hypot(b.vx, b.vz) > 240 && isOnTruck(s, b.x, b.z, r * 0.6)
  if (!isOnTop && !isThrown) return
  if (isOnTop && r > 10 && q.state === 'drive') {
    q.buried = 1.4 + r / 12
    q.cap = Math.round(r / 3) + 1
    b.mass *= 0.4 // the rest of it stays up there
  }
  spray(s, 8, b.x, HIGH + 2, 0, 90, 170)
  burst(s, b)
  hitTruck(s, isBig ? 4 : 2)
}

export const stepTruck = (s: Sim, dt: number) => {
  s.flurry = Math.max(0, s.flurry - dt)
  const q = s.truck
  if (!q) return
  q.at += dt
  if (inHand(s, q, dt)) return
  if (q.state === 'drive' || q.state === 'stuck') {
    for (const b of [...s.balls]) if (b.id !== s.ram && b.id !== s.carried && !isTheirs(s, b)) struck(s, q, b, dt)
    if (s.truck?.state !== 'drive' && q.at === 0) return
  }
  if (q.state === 'stuck') {
    if (Math.random() < 5 * dt) spray(s, 1, q.x + q.way * 14, HIGH, 0, 60, 40)
    if (q.at > 2.2) (q.state = 'back'), (q.at = 0)
    return
  }
  if (q.state === 'rolled') return rollOff(s, q, dt)
  if (q.state === 'jam') return jammed(s, q, dt)
  if (q.state === 'taken') {
    // off with it, honking
    if (q.at > 0.45) q.x -= q.way * 135 * dt
    q.honk = 1 + (q.at % 1)
    if (Math.random() < 14 * dt) spray(s, 1, q.x + q.way * 26, 4, q.way * 60, 80, 60)
    if (!isAboard(s.big) || q.x < -FRONT) (q.state = 'back'), (q.at = q.honk = 0)
    return
  }
  if (q.state === 'back') {
    q.x -= q.way * 80 * dt
    if (q.x < -FRONT - 4 || q.x > s.w + FRONT + 4) s.truck = null
    return
  }
  if (q.shove) {
    // its wheels skid
    q.x += q.way * q.shove * dt
    q.shove = q.shove < 12 ? 0 : q.shove * Math.exp(-2.2 * dt)
    if (Math.random() < 20 * dt) spray(s, 1, q.x - q.way * 20, 4, -q.way * 50, 70, 60)
  }
  if (q.buried) {
    q.buried = Math.max(0, q.buried - dt)
    if (q.buried > 0) return
    // off with it, and he is not pleased
    spray(s, 12, q.x + q.way * 12, HIGH, 0, 110, 190)
    heap(s, q.x + q.way * 12, 26, (q.cap ?? 0) * 30)
    q.honk = 0.7
  }
  if (q.honk) {
    q.honk = Math.max(0, q.honk - dt)
    return
  }
  q.x += q.way * SPEED * (1 - (0.55 * q.hits) / q.need) * dt
  const blade = q.x + q.way * FRONT
  if (haltsPlough(s, blade, q.way, q.load)) return jam(s, q)
  const ball = byId(s, s.ram)
  if (ball && (ball.x - blade) * q.way < radius(ball) + 2) return rollOver(s, q, ball)
  let got = 0
  around(s, blade - q.way * 4, 7, i => (got += cut(s, i, 2)))
  q.load = Math.min(700, q.load + got * PACK_FREE * 0.5)
  if (got > 0 && Math.random() < 10 * dt) spray(s, 1, blade, 12, q.way * 60, 120, 60)
  for (const k of s.kids) if (Math.abs(k.x - blade) < 9 && k.act !== 'flat' && k.act !== 'rolled') flatten(s, k)
  crush(s, blade, 0, q.way)
  if (blade < 0 || blade > s.w) {
    // over the end with it
    if (q.load > 0 && (blade - s.w / 2) * q.way > 0) {
      spray(s, 14, q.way > 0 ? s.w + 6 : -6, 6, q.way * 60, 30, 70)
      q.load = 0
    }
  }
  if ((q.x - s.w / 2) * q.way > s.w / 2 + BACK) {
    s.truck = null
    // they do not leave it at that
    if (s.grudge) s.ploughAt = s.time + 90 + Math.random() * 60
    s.flurry = 45 // fresh snow comes sooner
  }
}

/** where to throw to hit it after `t` seconds */
export const aimAt = (s: Sim, t: number) => (s.truck ? s.truck.x + s.truck.way * (6 + SPEED * 0.6 * t) : 0)

// ---------------------------------------------------------------- how it looks: in art pixels from its middle on the ground, facing right

type Part = [x: number, y: number, w: number, h: number, color: string]
const YELLOW = '#E8B33A'
const RUST = '#C0631A'
const DARK = '#1C1B1A'
const STEEL = '#8F8B84'
const SNOW = '#FFFFFF'
const BODY: Part[] = [
  [-16, -11, 16, 7, RUST], [-17, -12, 17, 1, YELLOW], [-13, -9, 1, 4, YELLOW], [-8, -9, 1, 4, YELLOW], [-3, -9, 1, 4, YELLOW],
  [-14, -13, 11, 1, '#E3E8F0'], [-12, -14, 6, 1, SNOW],
  [-16, -4, 30, 2, '#4B4844'],
  [0, -16, 12, 12, YELLOW], [0, -17, 12, 1, RUST], [2, -15, 9, 6, '#BFD6E4'],
  // the driver
  [4, -15, 5, 1, '#6FAE5A'], [3, -14, 7, 1, SNOW], [3, -13, 7, 4, '#D97757'], [5, -12, 1, 1, DARK], [8, -12, 1, 1, DARK],
  [2, -7, 8, 1, RUST], [12, -8, 2, 2, '#FFF1A8'], [12, -6, 2, 3, STEEL],
  [14, -4, 2, 1, '#4B4844'], [16, -9, 2, 9, STEEL], [17, -10, 2, 1, STEEL], [18, -2, 1, 2, STEEL], [16, -6, 1, 2, YELLOW],
]
const SPLATS: Part[] = [[-11, -11, 5, 3, SNOW], [1, -9, 5, 3, SNOW], [8, -16, 4, 3, SNOW], [-16, -8, 4, 3, SNOW], [2, -15, 4, 3, SNOW], [-5, -10, 4, 4, SNOW], [7, -9, 5, 3, SNOW], [5, -13, 5, 3, SNOW], [13, -9, 5, 4, SNOW]]

// in the ball: its two ends stick out behind it, and the driver's head on top
const TURNS = 16
const wrecks = new Map<string, Rect[]>()
const wreckOf = (turned: number, way: number, isBare = false): Rect[] => {
  const name = `${turned}/${way}/${isBare}`
  const known = wrecks.get(name)
  if (known) return known
  const paint = (parts: Part[]) => {
    const dots = new Map<string, string>()
    for (const [x, y, w, h, color] of parts) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) dots.set(`${way > 0 ? x + i : -x - i - 1},${y + j}`, color)
    return dots
  }
  const lorry = paint([...BODY, [-13, -4, 6, 3, DARK], [4, -4, 6, 3, DARK]].map(([x, y, w, h, color]) => [x, (y as number) + 7, w, h, color] as Part))
  const top = -ROUND - 4
  const head = paint([[-1, top, 2, 1, SNOW], [-3, top + 1, 6, 1, '#6FAE5A'], [-4, top + 2, 8, 1, SNOW], [-4, top + 3, 8, 4, '#D97757'], [-2, top + 4, 1, 1, DARK], [2, top + 4, 1, 1, DARK], [-6, top + 2, 1, 3, '#D97757'], [5, top + 2, 1, 3, '#D97757'], [-5, top + 5, 1, 1, '#D97757'], [4, top + 5, 1, 1, '#D97757']])
  const angle = (turned / TURNS) * Math.PI * 2
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  const out: Rect[] = []
  const spun = (dots: Map<string, string>) => {
    const far = 22
    const at = (x: number, y: number) => dots.get(`${Math.floor((x + 0.5) * cos + (y + 0.5) * sin)},${Math.floor((y + 0.5) * cos - (x + 0.5) * sin)}`)
    for (let y = -far; y < far; y++)
      for (let x = -far; x < far; ) {
        const color = at(x, y)
        let n = 1
        while (x + n < far && at(x + n, y) === color) n += 1
        if (color) out.push({ key: `${out.length}`, x: x * G, y: y * G, w: n * G, h: G, color })
        x += n
      }
  }
  spun(lorry)
  if (!isBare) {
    for (const r of roundOf(ROUND)) out.push({ ...r, key: `${out.length}` })
    spun(head)
  }
  wrecks.set(name, out)
  return out
}

export const drawTruck = (s: Sim, q: Truck): Rect => {
  if (q.state === 'rolled') {
    const turned = ((Math.round((q.angle / (Math.PI * 2)) * TURNS) % TURNS) + TURNS) % TURNS
    const y = Math.round((s.h - q.z) / G) * G
    const isOver = q.x > 0 && q.x < s.w
    return { key: 'truck', x: Math.round(q.x / G) * G, y, w: 0, h: 0, kids: wreckOf(turned, q.way).filter(r => !isOver || y + r.y < s.h) }
  }
  if (q.isTumbling) {
    const turned = ((Math.round((q.angle / (Math.PI * 2)) * TURNS) % TURNS) + TURNS) % TURNS
    return { key: 'truck', x: Math.round(q.x / G) * G, y: Math.round((s.h - q.z - 16) / G) * G, w: 0, h: 0, kids: wreckOf(turned, q.way, true) }
  }
  const beat = Math.floor(q.at * (q.state === 'jam' ? 14 : 7)) % 2
  const isUp = q.state === 'held' || q.state === 'loose'
  const parts: Part[] = BODY.map(([x, y, w, h, color]) => [x, (q.state === 'drive' || q.state === 'jam' || q.state === 'taken' || isUp) && x < 14 ? y - beat : y, w, h, color] as Part)
  parts.push([4, -18, 3, 1, Math.floor(q.at * 3) % 2 ? '#E0524A' : RUST])
  for (const x of [-13, 4]) parts.push([x, -4, 6, 3, DARK], [x + 1, -5, 4, 5, DARK], [x + 2 + (q.state === 'stuck' ? 0 : beat), -3, 1, 1, '#C8C3B9'])
  for (const p of SPLATS.slice(0, q.isTaken || (q.state !== 'stuck' && q.state !== 'back') ? Math.floor((q.hits / q.need) * SPLATS.length) : SPLATS.length)) parts.push(p)
  if (q.honk && Math.floor(q.honk * 6) % 3) parts.push([19, -15, 3, 1, '#FFF1A8'], [18, -18, 2, 1, '#FFF1A8'], [18, -12, 2, 1, '#FFF1A8'])
  if (q.buried) {
    // a heap on the cab, shaking as he works at it
    const n = q.cap ?? 4
    const shake = q.buried < 0.8 ? beat : 0
    for (let i = 0; i < n; i++) {
      const half = Math.round((n + 5) * Math.sqrt(1 - (i / n) ** 2))
      parts.push([6 - half + shake, -17 - i, half * 2, 1, i > n - 3 ? SNOW : '#E3E8F0'])
    }
    // and down over the windows
    parts.push([2, -16, 9, 3, '#E3E8F0'], [1, -13, 3, 2, '#E3E8F0'], [8, -13, 4, 3, '#E3E8F0'])
  }
  // out of the window, a fist
  if (q.state === 'stuck' || isUp) parts.push([12, -14 - beat * 2, 2, 2, '#D97757'], [11, -13, 2, 1, '#D97757'])
  const tall = Math.round(Math.sqrt(q.load) / 3)
  for (let i = 0; i < tall; i++) parts.push([19, -i - 1, Math.max(1, Math.round((tall - i) * 1.4)), 1, i === tall - 1 ? SNOW : '#E3E8F0'])

  // it comes out from behind the ends
  const x0 = Math.round(q.x / G) * G
  const kids: Rect[] = []
  parts.forEach(([x, y, w, h, color], i) => {
    const isFree = isUp && q.z > 0
    const left = Math.max(isFree ? -s.side : 0, x0 + (q.way > 0 ? x : -x - w) * G)
    const right = Math.min(isFree ? s.w + s.side : s.w, x0 + (q.way > 0 ? x + w : -x) * G)
    if (right > left) kids.push({ key: `${i}`, x: left - x0, y: y * G, w: right - left, h: h * G, color })
  })
  return { key: 'truck', x: x0, y: s.h - G - Math.round(q.z / G) * G, w: 0, h: 0, kids }
}
