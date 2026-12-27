// Two small Clawds that play in the snow by themselves: they build snowmen, one alone or both at one big ball, throw
// snowballs, and pile up a hill to slide down. They only ever touch the balls they made: one the person takes hold of
// or pushes is theirs from then on. They walk behind whatever stands in the snow, so nothing is in their way.
import { G, around, burst, byId, cut, depthAt, heap, makeBall, radius, riderOf, sitOn, slump, spray, type Ball, type Rect, type Sim } from './snow-sim'
import { blocks, buildWall, stepWalls } from './snow-fort'
import { burning, flamesOn, isAlight, stepBoom } from './snow-blast'
import { isBedded, pitch } from './snow-tent'
import { unwrap } from './snow-santa'
import { sparkle } from './snow-event'
import { drawGot, type LootKind } from './snow-loot'
import { celebrate, feasting } from './snow-event'
import { campfire, free, parties, seatOf, stepExtras, stickOf, strays, toast } from './snow-extras'
import { besideBig, bigAt, bitAt, heartOf, hides, holds, isVisitDue, meetsBig, postureOf, visitBig, withBig } from './snow-big'
import { CLOTH, hatOf } from './snow-bits'
import { isTimeStopped } from './snow-dark'
import { isBlinded } from './snow-show'
import { heistHat } from './snow-show'
import { isWideOn, liftedBy, poseBy, stepWide } from './snow-wide'
import { feudMarks, feudPose, type FeudAct } from './snow-feud'
import { mimes, stepMood, type Mime } from './snow-mood'
import { aimAt, callTruck, hitTruck, isOnTruck, isUnder, stepTruck } from './snow-truck'

export type Act = FeudAct | 'rest' | 'walk' | 'scoop' | 'push' | 'lift' | 'carry' | 'place' | 'cheer' | 'fall' | 'sulk' | 'ready' | 'pack' | 'throw' | 'hit' | 'duck' | 'help' | 'pile' | 'climb' | 'slide' | 'guard' | 'hurl' | 'flat' | 'rolled' | 'dizzy' | 'muster' | 'ram' | 'toast' | 'wall' | 'march' | 'bowl' | 'tease' | 'flee' | 'dodge' | 'burn' | 'tumble' | 'pitch' | 'sleep' | 'trim' | 'bring' | 'open' | 'plant' | 'unwrap' | 'lob' | 'beside' | 'ride' | 'tail' | 'hide' | 'run' | 'pat' | 'doze'
export type Shot = { x: number; z: number; vx: number; vz: number; by: number }
export type Hill = { x: number; at: number } // at: seconds since the last of them left it
export type Kid = {
  id: number
  hits: number | null // taken in the fight going on, or null
  spell: number // seconds this one takes in the fight
  x: number
  z: number // how far its feet are off the snow
  way: number
  act: Act
  at: number // seconds into the act
  wait: number // how long a rest lasts
  goal: number // where it walks to
  then: Act
  lane: number // the way the first ball is rolled
  roll: number // and how far at most
  from: number // where a push began
  todo: number[] // the masses of the balls still to roll
  isTeam: boolean // the other one helps with the first
  hill: Hill | null
  side: number // the side of the hill it is on
  trips: number
  v: number
  base: number | null
  head: number | null
  mine: number[]
  mime: Mime | null // what it acts out just now
  got: { kind: LootKind; at: number } | null // the present it holds up
  due: { what: Mime['what']; until: number } | null // and what it will when it can
  inside: number | null // the ball that rolled it up
  spin: number // how it lies in there, against the ball's own turn
  free: number // not rolled up again before this time
  men: number[] // the lowest balls of the snowmen it built
}

const HALF = 12 // from its middle to its hands
// a snowman: the masses from the ground up, the clear stretch it wants, and how far the first is rolled at most
type Plan = { todo: number[]; room: number; roll: number }
const TWO: Plan = { todo: [850, 400], room: 270, roll: 150 }
const THREE: Plan = { todo: [950, 560, 270], room: 330, roll: 160 }
const TEAM: Plan = { todo: [1700, 850, 380], room: 520, roll: 280 }

export const createKid = (s: Sim, id = 0): Kid => ({
  id, hits: null, spell: 0,
  x: s.w * (id ? 0.15 + Math.random() * 0.25 : 0.6 + Math.random() * 0.25), z: 0, way: id ? 1 : -1, act: 'rest', at: 0, wait: 3, goal: 0, then: 'rest', lane: 1, roll: 150, from: 0,
  todo: [], isTeam: false, hill: null, side: 1, trips: 0, v: 0,
  base: null, head: null, mine: [], men: [], inside: null, spin: 0, free: 0, mime: null, got: null, due: null,
})

export const createKids = (s: Sim) => [createKid(s, 0), createKid(s, 1)]

const isStill = (k: Kid) => k.act === 'rest' || k.act === 'sulk'
export const isPlaying = (s: Sim) => !!s.big?.out || isWideOn(s) || s.truck !== null || s.boom !== null || s.visitors.length > 0 || s.fire !== null || (s.tent !== null && !isBedded(s)) || s.gift !== null || s.rockets.length > 0 || s.santa !== null || s.loot.length > 0 || s.drops.some(d => !d.isDown) || s.sparks.length > 0 || s.walls.length > 0 || s.shots.length > 0 || s.kids.some(k => (!isStill(k) && !(k.act === 'sleep' && isBedded(s))) || k.mime !== null || k.due !== null)
const foeOf = (s: Sim, k: Kid) => s.kids.find(o => o !== k)

export const turn = (k: Kid, act: Act) => {
  k.act = act
  k.at = 0
  k.mime = null
}
export const letGo = (s: Sim, k: Kid) => {
  for (const id of [k.base, k.head]) {
    if (id !== null && s.worked === id) s.worked = null
    if (id !== null && s.carried === id) s.carried = null
  }
  k.base = k.head = null
}
const rest = (s: Sim, k: Kid, seconds = s.mood === 'work' ? 4 + Math.random() * 5 : 11 + Math.random() * 13) => {
  letGo(s, k)
  k.hits = null
  k.todo = []
  k.isTeam = false
  k.hill = null
  k.z = 0
  k.wait = seconds
  turn(k, 'rest')
}
export const walkTo = (k: Kid, x: number, then: Act) => {
  k.goal = x
  k.then = then
  turn(k, 'walk')
}

// a stretch with nothing lying in it, or null
export const clearing = (s: Sim, room: number) => {
  if (s.w < room + 70) return null
  const things = [...(s.big ? [{ x: bigAt(s) }] : []), ...s.balls, ...s.hills, ...(s.tree ? [s.tree] : [])]
  for (let i = 0; i < 40; i++) {
    const a = 40 + Math.random() * (s.w - 70 - room)
    if (!things.some(b => b.x > a - 30 && b.x < a + room + 30)) return a
  }
  return null
}

export const tidy = (s: Sim, k: Kid) => {
  // what it left lying goes first, and its last snowman
  for (const id of k.mine) {
    const b = byId(s, id)
    if (b && b.on === null && !riderOf(s, b)) slump(s, [b])
  }
  for (const id of k.men.splice(0)) {
    const all = [byId(s, id)]
    for (let up = all[0] && riderOf(s, all[0]); up; up = riderOf(s, up)) all.push(up)
    if (all[0]) slump(s, all.filter(b => !!b))
  }
  k.mine = k.mine.filter(id => byId(s, id))
}

const build = (s: Sim, k: Kid, helper?: Kid) => {
  tidy(s, k)
  if (helper) tidy(s, helper)
  for (const plan of [...(helper ? [TEAM] : []), ...(Math.random() < 0.55 ? [THREE] : []), TWO]) {
    const a = clearing(s, plan.room)
    if (a === null) continue
    k.isTeam = plan === TEAM
    k.todo = [...plan.todo]
    k.roll = plan.roll
    k.lane = Math.abs(k.x - a) < Math.abs(k.x - a - plan.room) ? 1 : -1
    walkTo(k, k.lane > 0 ? a + 20 : a + plan.room - 20, 'scoop')
    if (helper && k.isTeam) turn(helper, 'help')
    return
  }
  walkTo(k, 40 + Math.random() * (s.w - 80), 'rest')
}

// ---------------------------------------------------------------- a hill to slide down

const REACH = 62
const TALL = 36

const goSliding = (s: Sim, kids: Kid[], keepOff?: Kid) => {
  const a = clearing(s, 260)
  if (a === null || (keepOff && [keepOff.x, keepOff.goal].some(x => Math.abs(x - a - 130) < 420))) return false
  const hill: Hill = { x: a + 130, at: 0 }
  s.hills.push(hill)
  const [first, second] = [...kids].sort((p, q) => p.x - q.x)
  for (const k of kids) {
    k.hill = hill
    k.side = second ? (k === first ? -1 : 1) : Math.sign(k.x - hill.x) || 1
    k.trips = 2 + Math.floor(Math.random() * 2)
    walkTo(k, hill.x + k.side * 50, 'pile')
  }
  return true
}

const sliding = (s: Sim, k: Kid, dt: number) => {
  const { hill } = k
  if (!hill) return rest(s, k)
  if (k.act === 'pile') {
    k.way = -k.side
    // from round about onto the heap
    around(s, hill.x + k.side * 92, 26, i => cut(s, i, 4, dt))
    heap(s, hill.x, REACH, 330 * dt)
    if (Math.random() < 3 * dt) spray(s, 1, k.x + k.way * 10, depthAt(s, k.x) + 16, k.way * 70, 110, 20)
    if (depthAt(s, hill.x) < TALL && k.at < 14) return
    turn(k, 'climb')
    // one after the other
    k.at = s.kids.some(o => o !== k && o.hill === hill && o.act === 'climb') ? -1.8 : 0
    return
  }
  if (k.act === 'climb') {
    if (k.at < 0) return
    const off = hill.x - k.x
    k.way = Math.sign(off) || 1
    k.x += k.way * Math.min(Math.abs(off), 34 * dt)
    if (Math.abs(off) > 1.5) return
    k.way = -k.side
    k.v = 24
    return turn(k, 'slide')
  }
  const slope = ((depthAt(s, k.x + 6) - depthAt(s, k.x - 6)) / 12) * k.way
  k.v += (-slope * 420 - 42) * dt
  // a flat top does not hold it
  if (Math.abs(k.x - hill.x) < 40) k.v = Math.max(k.v, 28)
  k.x += k.way * k.v * dt
  if (k.v > 60 && Math.random() < 9 * dt) spray(s, 1, k.x - k.way * 8, depthAt(s, k.x) + 2, -k.way * 20, 60, 40)
  if (k.v > 5 && k.at < 6 && k.x > 18 && k.x < s.w - 18) return
  k.side = -k.side
  k.trips -= 1
  if (k.trips > 0) return turn(k, 'climb')
  rest(s, k)
}

// a hill they are done with sinks back into the field
const stepHills = (s: Sim, dt: number) => {
  for (const q of s.hills) {
    if (s.kids.some(k => k.hill === q)) continue
    q.at += dt
    if (q.at > 15) around(s, q.x, REACH + 30, i => cut(s, i, s.want[i]!, Math.min(1, 0.15 * dt)))
  }
  s.hills = s.hills.filter(q => q.at < 45)
}

// ---------------------------------------------------------------- throwing at each other

const NARROW = 150
const WIDE = 190
const FALL = 520 // what they throw flies slower than what the person throws
const OUT = 3 // as many hits end it

// under the truck
export const flatten = (s: Sim, k: Kid) => {
  letGo(s, k)
  s.grudge = true
  k.z = 0
  spray(s, 4, k.x, 6, 0, 60, 80)
  turn(k, 'flat')
}

// throwing at the truck as it comes
const guard = (s: Sim, k: Kid) => {
  const { truck } = s
  if (truck?.state !== 'drive') return rest(s, k, 4)
  if (hides(s, k)) return
  k.way = Math.sign(truck.x - k.x) || 1
  const far = Math.abs(truck.x - k.x)
  if (k.act === 'guard') {
    if (k.at > k.spell && far < 430) turn(k, 'hurl')
    return
  }
  if (k.at < 0.3) return
  const x = k.x + k.way * 8
  const z = depthAt(s, k.x) + 24
  const t = Math.min(1.25, 0.45 + far / 480)
  const miss = Math.random() < 0.72 ? 0 : (Math.random() < 0.5 ? -1 : 1) * 75
  s.shots.push({ x, z, vx: (aimAt(s, t) + miss - x) / t, vz: (14 - z + 0.5 * FALL * t * t) / t, by: k.id })
  k.spell = 0.5 + Math.random() * 0.6
  turn(k, 'guard')
}

// getting back at it: the two of them roll one big ball right into it
const HUGE = 2300
const ram = (s: Sim, k: Kid, dt: number) => {
  const { truck } = s
  const to = truck ? -truck.way : k.way
  const foe = foeOf(s, k)
  if (truck?.state !== 'drive') {
    s.ram = null
    letGo(s, k)
    return turn(k, 'cheer')
  }
  if (k.act === 'muster') {
    const off = k.goal - k.x
    k.way = Math.abs(off) > 3 ? Math.sign(off) : to
    k.x += Math.sign(off) * Math.min(Math.abs(off), 85 * dt)
    if (s.ram !== null) return Math.abs(off) < 3 ? turn(k, 'ram') : undefined
    // the one in front starts it, once the other is there
    if (k.side !== 0 || Math.abs(off) >= 3 || (foe?.act === 'muster' && Math.abs(foe.goal - foe.x) > 12)) return
    const b = makeBall(s, k.x + to * (HALF + 6), 9, 260)
    k.mine.push(b.id)
    k.base = s.ram = s.worked = b.id
    spray(s, 5, b.x, 6, 0, 70, 70)
    return turn(k, 'ram')
  }
  const b = byId(s, s.ram)
  // gone, taken by the person, or the one pushing it is out: they throw after all
  if (!b || isTaken(s, b.id) || !s.kids.some(o => o.base === b.id)) {
    letGo(s, k)
    s.ram = null
    k.spell = 0.5
    return turn(k, 'guard')
  }
  k.way = to
  if (k.base !== b.id) {
    // right behind the other one
    const off = b.x - to * (radius(b) + HALF + 15) - k.x
    k.x += Math.sign(off) * Math.min(Math.abs(off), 130 * dt)
    return
  }
  b.mass = Math.min(HUGE, b.mass + 210 * dt)
  // slowly while it grows, then at a run
  const isNearBy = Math.abs(truck.x - b.x) < 230
  const speed = isNearBy ? 105 : b.x > 90 && b.x < s.w - 90 ? 16 : 0
  k.x += to * speed * dt
  b.vx = to * speed + (k.x + to * (HALF + radius(b) - 3) - b.x) * 12
}

/** they take their places for it, and it is still a while off; false when it cannot be done */
export const muster = (s: Sim, way: number) => {
  if (s.kids.length < 2 || s.w < 420 || s.kids.some(k => k.act === 'rolled')) return false
  const at = way > 0 ? Math.max(s.w * 0.62, Math.min(s.w * 0.85, Math.max(...s.kids.map(k => k.x)))) : Math.min(s.w * 0.38, Math.max(s.w * 0.15, Math.min(...s.kids.map(k => k.x))))
  const line = [...s.kids].sort((p, q) => (p.x - q.x) * way)
  line.forEach((k, i) => {
    k.side = i
    k.goal = Math.min(s.w - 17, Math.max(17, at + way * i * 15))
    turn(k, 'muster')
  })
  return true
}

const ORDER = ['slide', 'team', 'fight', 'build'] as const
const next = (s: Sim, k: Kid) => {
  const foe = foeOf(s, k)
  if (!foe) return build(s, k)
  if (!isStill(foe)) {
    // the other one is at it: a hill of its own, a stroll, or it looks on
    // it helped with that one: it waits to see it done
    if (foe.isTeam) return rest(s, k, 5)
    const dice = Math.random()
    if (dice < 0.35 && foe.todo.length && !foe.isTeam && goSliding(s, [k], foe)) return
    if (dice < 0.6) return walkTo(k, 40 + Math.random() * (s.w - 80), 'rest')
    return rest(s, k, 5)
  }
  // someone is here: it waits for them to come up
  if (s.truck || (s.visitors.length && !s.party)) return rest(s, k, 3)
  if (foe.act === 'sulk') return rest(s, k, 3)
  if (s.time > s.ploughAt) return callTruck(s)
  if (s.isNight && s.time > s.fireAt && campfire(s)) return
  if (celebrate(s)) return
  if (isVisitDue(s) && visitBig(s)) return
  const scene = ORDER[s.scene++ % ORDER.length]
  if (scene === 'build') return build(s, k)
  if (scene === 'team') return build(s, k, foe)
  if (scene === 'slide') {
    if (!goSliding(s, [k, foe])) build(s, k)
    return
  }
  if (!startFight(s, Math.random() < 0.5)) build(s, k)
}

/** they take their places to throw at each other: in a fort, farther apart and each behind a wall; false with no room */
export const startFight = (s: Sim, isFort: boolean) => {
  const [k, foe] = s.kids
  if (!k || !foe) return false
  const APART = isFort && s.w > WIDE + 120 ? WIDE : NARROW
  if (s.w < APART + 120) return false
  // where nothing hides them, if there is such a place
  let mid = s.w / 2
  for (let i = 0; i < 24; i++) {
    mid = APART / 2 + 40 + Math.random() * (s.w - APART - 80)
    if (![-1, 1].some(d => s.balls.some(b => Math.abs(b.x - mid - (d * APART) / 2) < radius(b) + 16))) break
  }
  const [left, right] = k.x < foe.x ? [k, foe] : [foe, k]
  for (const [one, x] of [[left, mid - APART / 2], [right, mid + APART / 2]] as const) {
    one.hits = 0
    walkTo(one, x, APART === WIDE ? 'wall' : 'ready')
  }
  return true
}

const fight = (s: Sim, k: Kid, dt: number) => {
  const foe = foeOf(s, k)
  if (!foe || foe.hits === null) return rest(s, k)
  k.way = Math.sign(foe.x - k.x) || 1
  const pack = () => {
    k.spell = 0.5 + Math.random() * 0.7
    turn(k, 'pack')
  }
  switch (k.act) {
    case 'wall':
      if (buildWall(s, k, dt)) turn(k, 'ready')
      return
    case 'ready':
      if (foe.act !== 'walk' && foe.act !== 'wall' && k.at > 0.4) pack()
      return
    case 'pack': {
      // it sees one coming, now and then
      const coming = s.shots.some(q => q.by !== k.id && Math.abs(q.x - k.x) < 50)
      if (coming && k.at > 0.15 && Math.random() < 0.05) return turn(k, 'duck')
      if (k.at > k.spell) turn(k, 'throw')
      return
    }
    case 'throw': {
      if (k.at < 0.35) return
      if (k.spell > 0) {
        k.spell = 0 // thrown: once a turn
        const x = k.x + k.way * 8
        const z = depthAt(s, k.x) + 24
        // flatter at a wall, so it is what they hit first
        const t = s.walls.length ? 0.5 + Math.random() * 0.1 : 0.7 + Math.random() * 0.2
        // some fall short, some go over
        const miss = Math.random() < 0.55 ? 0 : (Math.random() < 0.5 ? -1 : 1) * (26 + Math.random() * 16)
        const aim = foe.x + miss - x
        s.shots.push({ x, z, vx: aim / t, vz: (depthAt(s, foe.x) + 10 - z + 0.5 * FALL * t * t) / t, by: k.id })
      }
      if (k.at > 0.7) pack()
      return
    }
    case 'hit':
      if (k.at > 0.6) pack()
      return
    case 'duck':
      if (k.at > 0.7) pack()
  }
}

const stepShots = (s: Sim, dt: number) => {
  s.shots = s.shots.filter(q => {
    q.x += q.vx * dt
    q.vz -= FALL * dt
    q.z += q.vz * dt
    if (isOnTruck(s, q.x, q.z)) {
      spray(s, 4, q.x, q.z, q.vx * -0.2, 60, 90)
      hitTruck(s)
      return false
    }
    if (blocks(s, q) || meetsBig(s, q)) return false
    if (strays(s, q)) {
      spray(s, 4, q.x, q.z, q.vx * 0.2, 60, 90)
      return false
    }
    const foe = s.kids.find(k => k.id !== q.by)
    if (foe && foe.hits !== null && foe.act !== 'fall' && Math.abs(q.x - foe.x) < 11) {
      const up = q.z - depthAt(s, foe.x)
      if (up > 0 && up < (foe.act === 'duck' ? 7 : 21)) {
        spray(s, 5, q.x, q.z, q.vx * 0.25, 50, 90)
        foe.hits += 1
        if (foe.hits < OUT) turn(foe, 'hit')
        else {
          foe.hits = null
          turn(foe, 'fall')
          const won = s.kids.find(k => k.id === q.by)
          if (won) (won.hits = null), turn(won, 'cheer')
        }
        return false
      }
    }
    if (q.x < 0 || q.x > s.w) return q.z > -s.below
    if (q.z > depthAt(s, q.x)) return true
    spray(s, 3, q.x, depthAt(s, q.x) + 1, q.vx * 0.15, 50, 60)
    heap(s, q.x, 6, 12)
    return false
  })
}

export const stepKids = (s: Sim, dt: number) => {
  stepMood(s)
  stepWide(s, dt)
  if (isTimeStopped(s) || isBlinded(s)) return
  stepWalls(s, dt) // first: a fast ball is past the wall and the one behind it in one step
  for (const k of s.kids) stepKid(s, k, dt)
  stepShots(s, dt)
  stepTruck(s, dt)
  stepBoom(s, dt)
  stepExtras(s, dt)
  stepHills(s, dt)
}

// ---------------------------------------------------------------- one of them

// ---------------------------------------------------------------- rolled up in a ball

const TAKES = 9 // a ball this big takes one in
const LONGEST = 12 // seconds before it struggles out

const isRolling = (s: Sim, b: Ball) =>
  radius(b) >= TAKES && b.on === null && b.id !== s.carried && b.z - radius(b) < depthAt(s, b.x) + 6 && Math.abs(b.vx) > (b.id === s.worked ? 10 : 28)

// a ball rolling over it, that it is not pushing itself
const rollerOf = (s: Sim, k: Kid) => {
  if (k.act === 'flat' || k.act === 'sleep' || s.time < k.free) return undefined
  return s.balls.find(b => {
    if (b.id === s.ram || b.id === k.base || b.id === k.head || (k.act === 'help' && b.id === s.worked)) return false
    // at the giant ball only one the person drags into them: a pointer passing by curls up balls too
    if ((k.act === 'ram' || k.act === 'muster') && b.id !== s.held) return false
    const ahead = (k.x - b.x) * Math.sign(b.vx)
    // a fast one is past it between two steps
    return isRolling(s, b) && ahead > -4 - Math.abs(b.vx) / 25 && ahead < radius(b) * 0.75
  })
}

const rollUp = (s: Sim, k: Kid, b: Ball) => {
  letGo(s, k)
  k.hits = null
  k.todo = []
  k.isTeam = false
  k.hill = null
  k.z = 0
  k.inside = b.id
  k.spin = -b.angle + (s.kids.some(o => o !== k && o.act === 'rolled' && o.inside === b.id) ? Math.PI / 2 : 0)
  spray(s, 4, k.x, 12, b.vx * 0.3, 80, 80)
  turn(k, 'rolled')
}

const rollAlong = (s: Sim, k: Kid) => {
  let b = byId(s, k.inside)
  if (!b) {
    // a bigger one took that ball in, and it along
    b = s.balls.find(o => o.on === null && radius(o) >= TAKES && Math.abs(o.x - k.x) < radius(o) + 14 && Math.abs(o.vx) > 10)
    if (b) (k.inside = b.id), (k.spin = -b.angle)
  }
  if (b) {
    k.x = b.x
    if (b.id === s.held || Math.abs(b.vx) > 8 || !b.isGrounded) k.wait = s.time + 0.5
    const isOut = b.on !== null || b.id === s.carried || b.x < 12 || b.x > s.w - 12 || s.time > k.wait || (k.at > LONGEST && b.isGrounded)
    if (!isOut) return
    k.x += (Math.sign(b.vx) || k.way) * (radius(b) + 6)
  }
  k.x = Math.min(s.w - 16, Math.max(16, k.x))
  k.inside = null
  k.free = s.time + 5
  spray(s, 6, k.x, 12, 0, 90, 110)
  turn(k, 'dizzy')
}

// the person has it now
const isTaken = (s: Sim, id: number | null) => id !== null && (s.held === id || s.pushed === id)

// the other one, when it is there to help
const handOf = (s: Sim, k: Kid) => {
  const other = foeOf(s, k)
  return k.isTeam && k.head === null && other?.act === 'help' ? other : undefined
}
const isNear = (k: Kid, o: Kid) => Math.abs(o.x - k.x) < 24

const pushing = (s: Sim, k: Kid, b: Ball, dt: number) => {
  // a small run, then slower the heavier it gets
  const other = handOf(s, k)
  const speed = other && isNear(k, other) ? 46 / (1 + b.mass / 5000) : 32 / (1 + b.mass / 1500)
  const step = 0.72 + 0.28 * Math.sin(k.at * 9)
  k.x += k.way * speed * step * dt
  b.vx = k.way * speed * step + (k.x + k.way * (HALF + radius(b) - 3) - b.x) * 12
}

// round to the far side, as far off as the next one needs to grow on its way back
const farSide = (s: Sim, k: Kid, base: Ball) => Math.min(s.w - 20, Math.max(20, base.x + k.lane * (radius(base) + 45 + (k.todo[0] ?? 0) / 4)))

const DAZED: Act[] = ['fall', 'dizzy', 'flat', 'rolled', 'burn', 'tumble']

// out from under it; with its back to the end of the field it makes a dash for the other side (v: it does)
const dodge = (s: Sim, k: Kid, dt: number) => {
  if (!isUnder(s, k.x, 95)) {
    if (k.at < 0.5) return
    rest(s, k, 4)
    return
  }
  if ((k.x < 26 && k.way < 0) || (k.x > s.w - 26 && k.way > 0)) (k.way = -k.way), (k.v = 1)
  const off = s.truck!.x - k.x
  if (off * k.way < -10) k.v = 0
  else if (!k.v && off * k.way > 0) k.way = -k.way
  k.x += k.way * 118 * dt
  if (Math.random() < 6 * dt) spray(s, 1, k.x - k.way * 8, depthAt(s, k.x) + 2, -k.way * 30, 60, 40)
}

export const stepKid = (s: Sim, k: Kid, dt: number) => {
  k.at += dt
  k.x = Math.min(s.w - 16, Math.max(16, k.x))
  for (const id of [...k.mine]) if (isTaken(s, id)) (k.mine = k.mine.filter(i => i !== id)), (k.men = k.men.filter(i => i !== id))
  const base = byId(s, k.base)
  const head = byId(s, k.head)

  if (k.act === 'rolled') return rollAlong(s, k)
  const roller = rollerOf(s, k)
  if (roller) return rollUp(s, k, roller)

  // a ball thrown at it knocks it over
  const hit = k.act !== 'fall' && k.act !== 'flat' && k.act !== 'sleep' && s.balls.find(b => b.id !== s.held && !k.mine.includes(b.id) && !isRolling(s, b) && Math.hypot(b.vx, b.vz) > 240 && Math.abs(b.x - k.x) < radius(b) + 11 && Math.abs(b.z - depthAt(s, k.x) - 10) < radius(b) + 11)
  if (hit) {
    k.way = hit.vx > 0 ? -1 : 1
    burst(s, hit)
    letGo(s, k)
    k.hits = null
    return turn(k, 'fall')
  }
  // its snowman was knocked down, or what it was making was taken
  const lost = k.men.some(id => !byId(s, id) || !riderOf(s, byId(s, id)!))
  const isRobbed = (k.base !== null && !k.mine.includes(k.base)) || (k.head !== null && !k.mine.includes(k.head)) || (k.base !== null && !base) || (k.head !== null && !head)
  if (lost || isRobbed) {
    k.men = k.men.filter(id => byId(s, id) && riderOf(s, byId(s, id)!))
    // (with the plough coming there is no time to sulk: a snowman it flattens must not cost them the giant ball)
    if (!DAZED.includes(k.act) && !['dodge', 'guard', 'hurl', 'muster', 'ram'].includes(k.act)) {
      rest(s, k)
      return turn(k, 'sulk')
    }
  }

  // the plough over its head: it drops all it was at and runs
  if (k.act !== 'dodge' && !DAZED.includes(k.act) && isUnder(s, k.x, 60)) {
    free(s, k)
    k.way = k.x < s.truck!.x ? -1 : 1
    k.v = 0
    turn(k, 'dodge')
  }

  if (mimes(s, k, dt)) {
    k.at -= dt
    return
  }

  switch (k.act) {
    case 'rest':
      if (k.at > k.wait) next(s, k)
      return
    case 'wall':
    case 'ready':
    case 'pack':
    case 'throw':
    case 'hit':
    case 'duck':
      return fight(s, k, dt)
    case 'pile':
    case 'climb':
    case 'slide':
      return sliding(s, k, dt)
    case 'guard':
    case 'hurl':
      return guard(s, k)
    case 'toast':
      return toast(s, k) ? undefined : rest(s, k)
    case 'pitch':
      return pitch(s, k, seatOf(s, k)) ? undefined : rest(s, k)
    case 'sleep':
      return s.tent ? undefined : rest(s, k)
    case 'trim':
    case 'bring':
    case 'open':
    case 'plant':
      return feasting(s, k, dt) ? undefined : rest(s, k)
    case 'unwrap':
      return unwrap(s, k) ? undefined : rest(s, k)
    case 'lob':
    case 'beside':
      return besideBig(s, k) ? undefined : rest(s, k)
    case 'ride':
    case 'tail':
    case 'hide':
    case 'run':
    case 'pat':
    case 'doze':
      return withBig(s, k, dt) ? undefined : rest(s, k)
    case 'huff':
    case 'plot':
    case 'creep':
    case 'leap':
    case 'shove':
    case 'chuck':
    case 'gloat':
      return s.big?.feud ? undefined : rest(s, k)
    case 'muster':
    case 'ram':
      return ram(s, k, dt)
    case 'dodge':
      return dodge(s, k, dt)
    case 'burn':
    case 'tumble':
      return burning(s, k, dt)
    case 'march':
    case 'bowl':
    case 'tease':
    case 'flee':
      return parties(s, k, dt)
    case 'flat':
      // it pops back into shape
      if (k.at > 3.2) k.z = Math.max(0, 16 * Math.sin((k.at - 3.2) * 7))
      if (k.at > 3.65) {
        rest(s, k)
        turn(k, 'sulk')
      }
      return
    case 'dizzy':
      // over once, then it reels
      k.z = Math.max(0, 14 * Math.sin(Math.min(1, k.at * 3) * Math.PI))
      if (k.at > 1) {
        k.way = Math.sin(k.at * 7) > 0 ? 1 : -1
        k.x += k.way * 16 * dt
      }
      if (k.at > 3.2) rest(s, k, 5)
      return
    case 'help': {
      // right behind the other one, till the big ball is done
      const lead = foeOf(s, k)
      if (!lead?.isTeam || lead.head !== null || (lead.act === 'walk' && lead.base !== null)) return rest(s, k, 25)
      const start = lead.act === 'walk' ? lead.goal : lead.x
      const off = start - (lead.act === 'walk' ? lead.lane : lead.way) * 18 - k.x
      k.way = Math.abs(off) > 3 ? Math.sign(off) : lead.way
      k.x += Math.sign(off) * Math.min(Math.abs(off), 52 * dt)
      return
    }
    case 'sulk':
      if (k.at > 5) rest(s, k)
      return
    case 'fall':
      k.z = Math.max(0, 14 * Math.sin(Math.min(1, k.at * 3) * Math.PI))
      if (k.at > 2.2) rest(s, k, 8)
      return
    case 'walk': {
      const off = k.goal - k.x
      if (Math.abs(off) < 2) {
        if (k.then === 'rest') return rest(s, k)
        if (k.then !== 'ready' && k.then !== 'wall') k.way = k.base === null ? k.lane : -k.lane
        return turn(k, k.then)
      }
      k.way = Math.sign(off)
      k.x += k.way * Math.min(Math.abs(off), 40 * dt)
      return
    }
    case 'scoop':
      if (k.at < 0.7) return
      {
        const other = handOf(s, k)
        if (other && k.base === null && !isNear(k, other) && k.at < 15) return
      }
      // no room for a new ball beside another: it lets this one be
      if (s.balls.some(o => Math.abs(o.x - k.x - k.way * (HALF + 2)) < radius(o) + 16)) return rest(s, k, 6)
      {
        const b = makeBall(s, k.x + k.way * (HALF + 2), 6, 60)
        k.mine.push(b.id)
        if (k.base === null) k.base = b.id
        else k.head = b.id
        s.worked = b.id
        k.from = k.x
        spray(s, 3, b.x, 5, 0, 60, 60)
        turn(k, 'push')
      }
      return
    case 'push': {
      const b = head ?? base
      if (!b) return rest(s, k)
      pushing(s, k, b, dt)
      const isBlocked = s.balls.some(o => o !== b && o.on === null && (o.x - b.x) * k.way > 0 && Math.abs(o.x - b.x) < radius(o) + radius(b) + 5)
      const isDone = b.mass >= (k.todo[0] ?? 0) || Math.abs(k.x - k.from) > (head ? 260 : k.roll) || isBlocked || b.x < 24 || b.x > s.w - 24
      if (!isDone) return
      s.worked = null
      b.vx = 0
      k.todo.shift()
      if (head) return turn(k, 'lift')
      return walkTo(k, farSide(s, k, b), 'scoop')
    }
    case 'lift': {
      if (!head) return rest(s, k)
      s.carried = head.id
      const t = Math.min(1, k.at / 0.6)
      const r = radius(head)
      const ahead = HALF + r - 3
      head.x = k.x + k.way * ahead * Math.cos((t * Math.PI) / 2)
      head.z = depthAt(s, k.x) + r + (18 + 2) * Math.sin((t * Math.PI) / 2)
      if (t === 1) turn(k, 'carry')
      return
    }
    case 'carry': {
      if (!head || !base) return rest(s, k)
      const off = base.x - k.x
      k.way = Math.sign(off) || 1
      const near = radius(base) + HALF
      if (Math.abs(off) > near) k.x += k.way * Math.min(30 * dt, Math.abs(off) - near + 0.5)
      head.x = k.x
      head.z = depthAt(s, k.x) + radius(head) + 20 + (Math.floor(k.at * 6) % 2)
      if (Math.abs(off) <= near && k.at > 0.3) turn(k, 'place')
      return
    }
    case 'place': {
      if (!head || !base) return rest(s, k)
      // a hop, and over it goes
      const t = Math.min(1, k.at / 0.55)
      k.z = (base === byId(s, k.men[0] ?? null) ? 26 : 12) * Math.sin(t * Math.PI)
      let under = base
      for (let up = riderOf(s, under); up; up = riderOf(s, under)) under = up
      const top = under.z + (radius(under) + radius(head)) * 0.86
      const low = depthAt(s, k.x) + radius(head) + 20
      head.x = k.x + (base.x - k.x) * t
      head.z = low + (top - low) * t + 14 * Math.sin(t * Math.PI)
      if (t < 1) return
      k.z = 0
      s.carried = null
      head.vx = head.vz = 0
      const made = s.made
      sitOn(s, head, under)
      s.made = made // the notice is for the person's own
      if (!k.men.includes(base.id)) k.men.push(base.id)
      k.head = null
      if (k.todo.length) return walkTo(k, farSide(s, k, base), 'scoop')
      k.base = null
      const other = foeOf(s, k)
      if (k.isTeam && other?.act === 'rest') turn(other, 'cheer')
      return turn(k, 'cheer')
    }
    case 'cheer':
      k.z = Math.max(0, 9 * Math.sin(k.at * 9))
      if (k.at > 2.4) {
        heap(s, k.x, 14, 20)
        rest(s, k)
      }
  }
}

// ---------------------------------------------------------------- how it looks: facing right, an art pixel a letter

const TONES: Record<string, string> = { o: '#D97757', d: '#B4583A', k: '#1C1B1A', r: '#E0524A', w: '#FFFFFF', b: '#6A9BCC', n: '#4F6FA8' }
// the second one's hat and scarf
const OTHER: Record<string, string> = { ...TONES, r: '#4F6FA8', b: '#E8B33A', n: '#C0631A' }
// and the plough's driver
const DRIVER: Record<string, string> = { ...TONES, r: '#6FAE5A', b: '#6FAE5A', n: '#4F7F40' }
const HAT = ['.....ww.......', '....rrrrrr....', '...wwwwwwww...']
const FACE = ['...oooooooo...', '...oookooko...']
const SHUT = ['...oooooooo...', '...ooddodd....'.replace(/\.{4}$/, 'o...')]
const ARMS = '.oooooooooooo.'
const BODY = '...oooooooo...'
const SCARF = '...bbbbbbbb...'
const TAIL = '..nnbbbbbbb...'
const LEGS = ['...o.o..o.o...', '...o.o..o.o...']
const UP = ['.....ww.......', '.o..rrrrrr..o.', '.o.wwwwwwww.o.']
const UPFACE = (face: string[]) => face.map((row, i) => (i === 0 ? '.oooooooooooo.' : row))

export const POSES = {
  stand: [...HAT, ...FACE, ARMS, SCARF, BODY, ...LEGS],
  walkA: [...HAT, ...FACE, ARMS, TAIL, BODY, LEGS[0]!, '...o....o.....'],
  walkB: [...HAT, ...FACE, ARMS, SCARF, BODY, LEGS[0]!, '.....o....o...'],
  bend: ['..............', '..............', ...HAT.map(row => `.${row.slice(0, -1)}`), ...FACE.map(row => `.${row.slice(0, -1)}`), '...ooooooooooo', TAIL, LEGS[0]!],
  pushA: [...HAT.map(row => `.${row.slice(0, -1)}`), ...FACE.map(row => `.${row.slice(0, -1)}`), '...ooooooooooo', TAIL, BODY, LEGS[0]!, '..o....o......'],
  pushB: [...HAT.map(row => `.${row.slice(0, -1)}`), ...FACE.map(row => `.${row.slice(0, -1)}`), '...ooooooooooo', SCARF, BODY, LEGS[0]!, '.....o....o...'],
  liftA: [...UP, ...UPFACE(FACE), BODY, SCARF, BODY, LEGS[0]!, '...o....o.....'],
  liftB: [...UP, ...UPFACE(FACE), BODY, SCARF, BODY, LEGS[0]!, '.....o....o...'],
  cheer: [...UP, ...UPFACE(SHUT), BODY, SCARF, BODY, ...LEGS],
  sit: [...HAT, ...FACE, ARMS, SCARF, BODY, '..oo.oo.oo.oo.'],
  blink: [...HAT, ...SHUT, ARMS, SCARF, BODY, '..oo.oo.oo.oo.'],
  tapA: [...HAT, ...FACE, '...ooooooooooo', SCARF, '...ooooooooo..', '..oo.oo.oo.oo.'],
  tapB: [...HAT, ...FACE, '...ooooooooo..', SCARF, '...ooooooooooo', '..oo.oo.oo.oo.'],
  peer: [...HAT.map(row => `..${row.slice(0, -2)}`), ...FACE.map(row => `..${row.slice(0, -2)}`), ARMS, SCARF, BODY, '..oo.oo.oo.oo.'],
  nodA: ['..............', ...HAT, ...SHUT, ARMS, SCARF, '..oo.oo.oo.oo.'],
  nodB: [...HAT, ...SHUT, ARMS, SCARF, BODY, '..oo.oo.oo.oo.'],
  splat: [...HAT, '...owwwwooo...', '...wwwwwwoo...', '.ooowwwwoooooo', SCARF, BODY, ...LEGS],
  sled: [...UP, ...UPFACE(FACE), BODY, SCARF, BODY, '...ooo..ooooo.'],
  flat: ['......rrrrrrrrrr......', '..oowwwwwwwwwwwwwwoo..', 'oooookooooooooookooooo'],
  waveA: ['.....ww.......', '....rrrrrr..o.', '...wwwwwwww.o.', '...oooooooooo.', FACE[1]!, '.oooooooooo...', SCARF, BODY, ...LEGS],
  waveB: ['.....ww.......', '....rrrrrr...o', '...wwwwwwww.o.', '...oooooooooo.', FACE[1]!, '.oooooooooo...', SCARF, BODY, ...LEGS],
  prone: ['......ooo.oooorw..', 'ooo.oooobbookorrww', '...ooooobboooorrww', 'ooo.oooobbookorw..', '......ooo.oooo....'],
  sulk: [...HAT, '...oooooooo...', '...oddooddo...', '...oooooooo...', SCARF, '..oooooooooo..', '..oo.oo.oo.oo.'],
  fallen: ['...o.o..o.o...', '...o.o..o.o...', BODY, SCARF, ARMS, '...ookookoo...', BODY, '...wwwwwwww...', '....rrrrrr....'],
} satisfies Record<string, string[]>
export type Pose = keyof typeof POSES

const drawn = new Map<string, Rect[]>()
// another hat in the place of its own, wherever the pose has that; its arms stay
const wearing = (rows: string[], hat: string[]) => {
  const at = rows.findIndex(row => row.includes('rrrrrr')) - 1
  if (at < 0) return rows
  const shift = rows[at + 1]!.indexOf('rrrrrr') - 4
  return rows.map((row, y) => (hat[y - at] === undefined ? row : [...row].map((c, x) => (c === 'o' ? c : hat[y - at]![x - shift] ?? '.')).join('')))
}
export const spriteOf = (pose: Pose, way: number, id: number, hat: string[] | null = null): Rect[] => {
  const name = `${pose}${way}${id}${hat ? hat.join() : ''}`
  const known = drawn.get(name)
  if (known) return known
  const out: Rect[] = []
  const rows: string[] = hat ? wearing(POSES[pose], hat) : POSES[pose]
  rows.forEach((line, y) => {
    const row = way < 0 ? [...line].reverse().join('') : line
    for (let x = 0; x < row.length; ) {
      let n = 1
      while (x + n < row.length && row[x + n] === row[x]) n += 1
      const color = [TONES, OTHER, DRIVER][id]![row[x]!] ?? CLOTH[row[x]!]
      if (color) out.push({ key: `${out.length}`, x: (x - row.length / 2) * G, y: (y - rows.length) * G, w: n * G, h: G, color })
      x += n
    }
  })
  drawn.set(name, out)
  return out
}

export const poseOf = (k: Kid): Pose => {
  if (k.mime) {
    const { what, at } = k.mime
    if (what === 'hooray') return 'cheer'
    if (what === 'slip') return at < 0.4 ? 'sled' : at < 2.05 ? 'prone' : 'splat'
    return k.id === 0 && what === 'wave' ? 'liftA' : Math.floor(at * 5) % 2 ? 'waveA' : 'waveB'
  }
  const beat = Math.floor(k.at * 6) % 2 === 0
  switch (k.act) {
    case 'walk': return beat ? 'walkA' : 'walkB'
    case 'scoop': return beat ? 'bend' : 'stand'
    case 'push': return beat ? 'pushA' : 'pushB'
    case 'lift':
    case 'carry': return beat ? 'liftA' : 'liftB'
    case 'place': return 'liftA'
    case 'cheer': return 'cheer'
    case 'fall': return 'fallen'
    case 'rolled': return 'splat'
    case 'dizzy': return k.at < 1 ? 'fallen' : 'splat'
    case 'sulk': return 'sulk'
    case 'ready': return beat ? 'stand' : 'sit'
    case 'pack': return 'bend'
    case 'throw': return k.at < 0.35 ? 'liftA' : 'pushA'
    case 'lob': return k.at < 0.35 ? 'liftA' : k.at < 0.8 ? 'pushA' : k.at < 1.3 ? 'stand' : 'bend'
    case 'hit': return 'splat'
    case 'duck': return 'sit'
    case 'help': return beat ? 'pushB' : 'pushA'
    case 'pile': return Math.floor(k.at * 3) % 2 ? 'liftA' : 'bend'
    case 'climb': return k.at < 0 ? 'stand' : beat ? 'walkA' : 'walkB'
    case 'slide': return 'sled'
    case 'trim': return Math.floor(k.at * 2) % 2 ? 'liftA' : 'bend'
    case 'bring': return beat ? 'liftA' : 'liftB'
    case 'unwrap':
    case 'open':
    case 'plant': return beat ? 'bend' : 'stand'
    case 'pitch': return beat ? 'bend' : 'liftA'
    case 'toast': return k.at % 3 < 0.25 ? 'blink' : 'sit'
    case 'wall': return Math.floor(k.at * 4) % 2 ? 'liftA' : 'bend'
    case 'muster': return beat ? 'walkA' : 'walkB'
    case 'ram': return beat !== (k.side === 1) ? 'pushA' : 'pushB'
    case 'guard': return beat ? 'bend' : 'stand'
    case 'hurl': return 'liftA'
    case 'dodge':
    case 'burn': return Math.floor(k.at * 9) % 2 ? 'liftA' : 'liftB'
    case 'tumble': return (['prone', 'fallen', 'prone', 'sled'] as const)[Math.floor(k.at * 7) % 4]!
    case 'march':
    case 'flee': return beat ? 'walkA' : 'walkB'
    case 'bowl': return 'sled'
    case 'tease': return k.at < 0.7 ? 'bend' : 'liftA'
    case 'flat': return k.at > 3.2 ? 'stand' : 'flat'
    case 'beside': return k.z > 1 ? 'cheer' : k.at % 4 < 0.25 ? 'blink' : 'sit'
    default: return k.at % 4 < 0.25 ? 'blink' : 'sit'
  }
}

// (made when first drawn: the modules import each other, so G may not be there yet as this one loads)
let sign: Rect[] | null = null
export const signOf = (): Rect[] => (sign ??= ([
  [-5, -21, 10, 10, '#C0631A'], [-4, -20, 8, 8, '#FFF6E0'],
  [-1, -19, 3, 1, '#1C1B1A'], [-2, -18, 1, 1, '#1C1B1A'], [1, -18, 1, 2, '#1C1B1A'], [0, -16, 1, 1, '#1C1B1A'], [0, -14, 1, 1, '#1C1B1A'],
] as [number, number, number, number, string][]).map(([x, y, w, h, color]) => ({ key: '', x: x * G, y: y * G, w: w * G, h: h * G, color })))

/** drawn behind the balls and the snow, its feet a little into it */
export const drawKid = (s: Sim, k: Kid): Rect => {
  const col = Math.round(k.x / G)
  // (one that rides stands on no ground)
  const ground = k.act === 'ride' ? G : Math.max(...[-4, 0, 4].map(i => s.shown[Math.min(s.shown.length - 1, Math.max(0, col + i))] ?? 1)) * G
  const has = holds(s, k)
  const kids = [...(has?.behind ?? []), ...spriteOf(poseBy(s, k) ?? feudPose(s, k) ?? postureOf(s, k) ?? poseOf(k), k.way, k.id, heistHat(s, k) ?? hatOf(bitAt(s, k))), ...(has?.before ?? [])]
  // the ball in its hands before it throws
  if (((k.act === 'throw' || k.act === 'lob') && k.at < 0.35) || k.act === 'hurl') kids.push({ key: 'ball', x: -G, y: -13 * G, w: 3 * G, h: 3 * G, color: TONES.w! })
  if (k.act === 'toast' && !k.mime) stickOf(s, k).forEach(([x, y, w, h, color], i) => kids.push({ key: `stick${i}`, x: (k.way > 0 ? x : -x - w) * G, y: y * G, w: w * G, h: h * G, color }))
  kids.push(...heartOf(s, k), ...feudMarks(s, k))
  if (k.act === 'chuck' && k.at < 0.2) kids.push({ key: 'ball', x: -G, y: -13 * G, w: 3 * G, h: 3 * G, color: TONES.w! })
  if (k.got) kids.push(...drawGot(k))
  if (isAlight(k)) kids.push(...flamesOn(s, k.act === 'burn' ? 11 : 6, k.act !== 'burn'))
  // the first one holds up a sign with a question mark
  if (k.mime?.what === 'wave' && k.id === 0) signOf().forEach((r, i) => kids.push({ ...r, key: `sign${i}` }))
  return { key: `kid${k.id}`, x: col * G, y: Math.round((s.h - ground - Math.max(k.z, liftedBy(s, k))) / G) * G + G, w: 0, h: 0, kids }
}

// in a ball only its ends show: the head at one side, the feet at the other, the hands between
const TURNS = 16
const bundles = new Map<string, Rect[]>()
const bundleOf = (r: number, turned: number, id: number): Rect[] => {
  const name = `${r}/${turned}/${id}`
  const known = bundles.get(name)
  if (known) return known
  const head = [...HAT, ...FACE]
  const angle = (turned / TURNS) * Math.PI * 2
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  const at = (x: number, y: number) => {
    // back to where it would be upright
    const u = Math.floor((x + 0.5) * cos + (y + 0.5) * sin)
    const v = Math.floor((y + 0.5) * cos - (x + 0.5) * sin)
    const letter = head[v + r + 3]?.[u + 7] ?? (v >= r - 1 && v < r + 2 && (u === -3 || u === 2) ? 'o' : v >= -1 && v < 1 && (u < 0 ? -u - 1 : u) >= r - 1 && (u < 0 ? -u - 1 : u) < r + 2 ? 'o' : '.')
    return (id ? OTHER : TONES)[letter]
  }
  const out: Rect[] = []
  const far = r + 8
  for (let y = -far; y < far; y++)
    for (let x = -far; x < far; ) {
      const color = at(x, y)
      let n = 1
      while (x + n < far && at(x + n, y) === color) n += 1
      if (color) out.push({ key: `${out.length}`, x: x * G, y: y * G, w: n * G, h: G, color })
      x += n
    }
  bundles.set(name, out)
  return out
}

/** drawn over the ball it is in, and no lower than the ground */
export const drawRolled = (s: Sim, k: Kid, b: Ball): Rect => {
  const turned = ((Math.round(((b.angle + k.spin) / (Math.PI * 2)) * TURNS) % TURNS) + TURNS) % TURNS
  const y = Math.round((s.h - b.z) / G) * G
  return { key: `kid${k.id}`, x: Math.round(b.x / G) * G, y, w: 0, h: 0, kids: bundleOf(Math.max(1, Math.round(radius(b) / G)), turned, k.id).filter(p => y + p.y < s.h) }
}

export const drawShot = (s: Sim, q: Shot, i: number): Rect => ({ key: `shot${i}`, x: Math.round(q.x / G) * G - G, y: Math.round((s.h - q.z) / G) * G - G, w: 3 * G, h: 3 * G, color: TONES.w! })
