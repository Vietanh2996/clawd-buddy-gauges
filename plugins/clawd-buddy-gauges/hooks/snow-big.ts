// The big Clawd on the band's edge, as the snow games know him: where he stands and how he is, never which of his looks he is
// in. What reaches him goes back to his own drawing as one word (hit, throw, push, shake) and how deep snow lies on him, so
// looks, hats and themes can come and go without either side knowing.
import type { Mood } from './crew-pet'
import type { LookArt } from './look-art'
import type { PlayArt } from './play-art'
import { free } from './snow-extras'
import { turn, walkTo, type Kid, type Pose, type Shot } from './snow-kids'
import { stepFeud, type Feud } from './snow-feud'
import { drawStage, heldBy, liftOf, placeOf, poseFor, type Bit } from './snow-bits'
import { canRoam, giveRide, rides, stepOut, type Out } from './snow-roam'
import { setLook, type Look } from './snow-wide'
import { G, burst, depthAt, heap, isRolled, radius, spray, type Rect, type Sim } from './snow-sim'

/** break: a reminder has him stretch or drink */
export type Stance = 'free' | 'busy' | 'asleep' | 'glad' | 'sad' | 'break'
/** bonk, pancake, rolled: a ball on the head, a really big one, one that takes him along. kick: he sends one off. crash: the plough has him */
export type Deed = 'hit' | 'throw' | 'push' | 'shake' | 'bonk' | 'pancake' | 'rolled' | 'kick' | 'crash'
/** what his own drawing does: look: whichever it is; watch: that one put by, he looks on; brace: something big is about to hit him; away: nothing, he is out in the snow */
export type Mode = 'look' | 'watch' | 'brace' | 'away'
/** plain: not in a hero's costume; art: his looks for out there, once his own drawing has given way; now: the one he is in, for the same; bit: what they do along with the look he is in; look: that one, for what of it goes through the whole band (snow-wide.ts) */
export type About = { isPlain: boolean; art: PlayArt | null; bit: Bit | null; look?: Look | null; now?: (LookArt & { px: number }) | null }
type Visit = 'tease' | 'tuck' | 'hop' | 'watch' | 'hug' | 'ride' | 'join'
export type Big = {
  stance: Stance
  about: About
  mode: Mode
  x: number // his middle, and how far his feet are off the band, while he is out
  z: number
  way: number
  out: Out | null
  buryAt: number // not buried again before this
  rides: number // every other time they come it is for a ride
  snow: number // on him, 0 to 3
  shed: number // seconds he has been awake with it
  deed: Deed // the last thing he did, the `deeds`th
  deeds: number
  deedAt: number
  coming?: { deed: Deed; at: number; isBall: boolean } | null // what he does next and when, as far as it is on its way: his own drawing hears of it late
  visit: Visit | null
  bit: Bit | null // the last one there was: his looks change by the second at work
  bitFrom: number // since when there is one, or none
  joinAt: number // they do not come to join in before this
  joined?: Bit // what they joined in with last: for something else they are back sooner
  stageAt: number // since when they are at it
  next: number // when they come to see him again
  soon: { visit: Visit; until: number } | null // they want to come at once
  back: { to: number | null; at: number; isUp: boolean; more?: number } | null // he throws one back (and so many more): at one of them, or at the pointer
  feud: Feud | null // they are getting back at him (snow-feud.ts)
  feudAt: number // not again before this
  feuds: number
  ploughs: number // every other one he drives off himself
  lookAt?: { name: string; next: number } // the look he is in, and when he goes over the band in it (snow-roam.ts)
  spunAt?: number // nobody is run over again before this
  isTucked?: boolean // they have been to tuck him in since he fell asleep, and do not look for a place for their tent before bedAt (snow-tent.ts)
  bedAt?: number
}

const STANCES: Record<Mood, Stance> = {
  idle: 'free', sleeping: 'asleep', done: 'glad', error: 'sad',
  thinking: 'busy', responding: 'busy', typing: 'busy', reading: 'busy', searching: 'busy', running: 'busy', browsing: 'busy',
  delegating: 'busy', rallying: 'busy', planning: 'busy', tooling: 'busy', waiting: 'busy', compacting: 'busy',
}
export const stanceOf = (mood: Mood, isBreak = false): Stance => (isBreak ? 'break' : STANCES[mood])
/** he plays along; otherwise he only gets snow on him */
export const isPlayful = (stance: Stance) => stance === 'free' || stance === 'glad' || stance === 'break'

/** what they come for, by how he is */
const VISITS: Record<Stance, Visit> = { free: 'tease', asleep: 'tuck', glad: 'hop', break: 'hop', busy: 'watch', sad: 'hug' }
const LASTS: Record<Visit, number> = { tease: 9, tuck: 9, hop: 4, watch: 9, hug: 5, ride: 14, join: 12 }
/** who threw it: him */
export const BIG = -1
const FALL = 520 // as the small Clawds' own snowballs
export const HALF = 14
const TALL = 38
const DEEP = 3
const WINDUP = 0.65 // from taking up snow to letting it go, as play.throw draws it
export const CLEAR = 74 // so far from his middle none of his looks hides them, the widest neither
const again = (s: Sim) => s.time + 70 + Math.random() * 70

/** his corner, and the middle of him */
export const homeAt = (s: Sim) => s.w - 54
export const bigAt = (s: Sim) => (s.big?.out ? s.big.x : homeAt(s))

const soon = (s: Sim, b: Big, visit: Visit, wait = 1) => {
  b.soon = { visit, until: s.time + wait + 14 }
  b.next = s.time + wait
}

const PLAINLY: About = { isPlain: false, art: null, bit: null }
export const setBig = (s: Sim, stance: Stance | null, about = PLAINLY) => {
  setLook(s, stance === null ? null : about.look ?? null)
  if (stance === null) return void (s.big = null)
  if (!s.big) return void (s.big = {
    stance, about, mode: 'look', x: homeAt(s), z: 0, way: -1, out: null, buryAt: 0, rides: 0, snow: 0, shed: 0, deed: 'shake', deeds: 0, deedAt: 0, visit: null, bit: null, bitFrom: s.time, joinAt: s.time + 2, stageAt: 0, next: s.time + 25 + Math.random() * 30, soon: null, back: null, feud: null, feudAt: 0, feuds: 0, ploughs: 0,
  })
  const b = s.big
  if (!!about.bit !== !!b.about.bit) b.bitFrom = s.time
  b.about = about
  if (about.bit && about.bit !== b.bit) {
    b.bit = about.bit
    b.stageAt = s.time // from the start, with the new thing
    if (b.visit === 'join') takePlaces(s, b, false)
  }
  if (b.stance === stance) return
  b.stance = stance
  b.isTucked = false
  if (!isPlayful(stance)) b.back = null
  // the end of a turn is worth coming for
  if (stance === 'glad' || stance === 'sad') b.joinAt = Math.min(b.joinAt, s.time + 0.4)
  // these do not last: they come at once, unless they were here a moment ago
  if (((stance === 'break' && !about.bit) || stance === 'sad') && b.next - s.time < 60) soon(s, b, VISITS[stance])
}

/** seconds each of these has him reeling: a small one that hits him then changes nothing */
const REELS: Partial<Record<Deed, number>> = { bonk: 2.2, pancake: 2.9, rolled: 2.8, crash: 3.2 }
const isReeling = (s: Sim, b: Big) => b.deeds > 0 && s.time - b.deedAt < (REELS[b.deed] ?? 0)
export const does = (s: Sim, b: Big, deed: Deed) => {
  b.deedAt = s.time
  b.deed = deed
  b.deeds += 1
}
export const knock = (s: Sim, b: Big, z: number, vx: number, snow = 1) => {
  if (!isReeling(s, b)) does(s, b, 'hit')
  b.snow = Math.min(DEEP, Math.floor(b.snow) + snow)
  b.shed = 0
  spray(s, 4 + snow * 3, bigAt(s) - Math.sign(vx) * HALF, z, vx * -0.2, 80, 110)
}
/** once he is himself again, if he plays along: at one of them, or at the pointer */
export const paysBack = (s: Sim, b: Big, to: number | null, more = 1) => {
  if (!isPlayful(b.stance)) return
  const left = isReeling(s, b) ? REELS[b.deed]! - (s.time - b.deedAt) : 0
  b.back = { to, at: s.time + left + 0.8, isUp: false, more }
}
/** a ball rolling at him, nearly there: it does not fall apart just before */
export const isBound = (s: Sim, o: { x: number; vx: number }) => s.big !== null && !s.big.out && o.vx > 60 && o.x < homeAt(s) && o.x > homeAt(s) - 280

/** something heavy came down by him */
export const jolt = (s: Sim, x: number, reach: number) => {
  if (s.big && Math.abs(x - bigAt(s)) < reach + HALF) reel(s, s.big, 'pancake')
}
/** this one he feels. Whoever did it is laughed at by nobody: he is */
const reel = (s: Sim, b: Big, deed: 'bonk' | 'pancake' | 'rolled') => {
  if (isReeling(s, b)) return
  does(s, b, deed)
  b.snow = deed === 'bonk' ? 2 : DEEP
  b.shed = -REELS[deed]!
  spray(s, 16, bigAt(s), deed === 'rolled' ? 18 : 34, 0, 130, 220)
  if (!b.feud) for (const k of s.kids) k.due = { what: 'hooray', until: s.time + 4 }
}

/** a small snowball that reached him, or one of his that reached them; true when it is spent */
export const meetsBig = (s: Sim, q: Shot): boolean => {
  if (q.by === BIG) {
    const k = s.kids.find(o => Math.abs(q.x - o.x) < 11 && q.z - depthAt(s, o.x) > 0 && q.z - depthAt(s, o.x) < 22 && o.act !== 'fall' && o.act !== 'flat' && o.act !== 'rolled')
    if (!k) return false
    spray(s, 5, q.x, q.z, q.vx * 0.25, 50, 90)
    free(s, k)
    turn(k, 'fall')
    return true
  }
  const b = s.big
  if (!b || Math.abs(q.x - bigAt(s)) > HALF || q.z > TALL || q.z < 0) return false
  // meant for the plough: he takes no notice
  if (s.truck) return spray(s, 4, q.x, q.z, q.vx * -0.2, 60, 90), true
  knock(s, b, q.z, q.vx)
  if (isPlayful(b.stance) && !b.feud) b.back ??= { to: q.by, at: s.time + 1.3, isUp: false }
  return true
}

/** this time he takes the wheel, the next he throws it */
export const isReadyFor = (b: Big) => b.ploughs++ % 2 === 1

export const lob = (s: Sim, from: number, z: number, to: number, up: number, by: number) => {
  const t = 0.75
  s.shots.push({ x: from, z, vx: (to - from) / t, vz: (up - z + 0.5 * FALL * t * t) / t, by })
}

// Balls that reach him. On the head one stays there for a hat, and a big one has him flat; a big one that comes rolling takes
// him round with it. One he can manage he kicks away, or pushes back if it comes slowly, while he plays along; any other
// breaks on him. What had him reeling he pays back, three for one
const MANY = 17 // a ball this big he does not stop
const FAST = 140
type Flying = { x: number; z: number; vx: number; vz: number }
/** what this ball, `r` large, does to him where it is now; null: it is not at him */
const outcome = (s: Sim, b: Big, o: Flying, r: number, isLow: boolean): Deed | null => {
  if (Math.hypot(o.vx, o.vz) < 90 || o.z - r > TALL) return null
  const x = bigAt(s)
  const isOnTop = o.vz < -60 && Math.abs(o.vz) > Math.abs(o.vx) * 0.6 && o.z > 24 && Math.abs(o.x - x) < HALF + r * 0.7
  const ahead = (x - o.x) * (Math.sign(o.vx) || 1)
  if (!isOnTop && (ahead > r + HALF || ahead < (o.vx > 0 ? -HALF : 0) - Math.abs(o.vx) / 30)) return null // (over his shoulder is not past him; one he sent off himself is)
  if (isOnTop) return r >= 13 ? 'pancake' : r >= 6 ? 'bonk' : 'hit'
  if (isLow && r >= 12 && o.vx > 0 && isPlayful(b.stance) && !isReeling(s, b) && (r < MANY || o.vx < FAST)) return o.vx >= FAST ? 'kick' : 'push'
  return r >= MANY || (r >= 13 && !isLow) ? 'rolled' : 'hit'
}
const AHEAD = 1.2 // seconds
const FALLS = 1500 // a ball, as GRAVITY in snow-sim.ts
/** The next thing on its way to him, and when it is there: a ball in the air or rolling at him, a snowball of theirs, or his own throw */
const foresee = (s: Sim, b: Big): Big['coming'] => {
  let next: Big['coming'] = null
  const take = (deed: Deed, wait: number, isBall: boolean) => { if (!next || s.time + wait < next.at) next = { deed, at: s.time + wait, isBall } }
  if (b.back && !b.back.isUp) take('throw', Math.max(0, b.back.at - WINDUP - s.time), false)
  if (isReeling(s, b)) return next
  const x = bigAt(s)
  const dt = 1 / 240 // as fine as the balls themselves are moved: whether one breaks or rolls on turns on little
  if (!s.truck) for (const q of s.shots) if (q.by !== BIG) for (let t = 0; t < AHEAD; t += dt) {
    const z = q.z + q.vz * t - 0.5 * FALL * t * t
    if (z < 0) break
    if (Math.abs(q.x + q.vx * t - x) > HALF || z > TALL) continue
    take('hit', t, false)
    break
  }
  for (const ball of s.balls) {
    if (ball.on !== null || ball.id === s.held || ball.id === s.worked || ball.id === s.carried || ball.id === s.ram || Math.hypot(ball.vx, ball.vz) < 90) continue
    const r = radius(ball)
    const o: Flying = { x: ball.x, z: ball.z, vx: ball.vx, vz: ball.vz }
    let isDown = ball.isGrounded
    for (let t = 0; t < AHEAD; t += dt) {
      const deed = outcome(s, b, o, r, r >= 9 && o.z - r < depthAt(s, o.x) + 6) // (as isRolled has it)
      if (deed) { take(deed, t, true); break }
      o.vx -= o.vx * 0.6 * dt
      if (isDown) o.vx -= Math.sign(o.vx) * Math.min(Math.abs(o.vx), 260 * dt)
      else o.vz -= FALLS * dt
      o.x += o.vx * dt
      o.z += o.vz * dt
      const deep = depthAt(s, o.x)
      const ground = Math.min(3, deep) + Math.min(5, deep * 0.2) + r - 1
      if (isDown || o.z > ground || o.x < 0 || o.x > s.w) continue
      // it breaks where it comes down, or rolls on
      if (o.vz < -494) break
      isDown = true
      o.z = ground
      o.vz = 0
    }
  }
  return next
}
/** his own drawing is busy with the last thing he did */
export const isActing = (s: Sim) => {
  const b = s.big
  return b !== null && b.deeds > 0 && b.deed !== 'shake' && s.time - b.deedAt < (REELS[b.deed] ?? 0.9)
}
const stops = (s: Sim, b: Big) => {
  const x = bigAt(s)
  for (const o of [...s.balls]) {
    if (o.on !== null || o.id === s.held || o.id === s.worked || o.id === s.carried || o.id === s.ram) continue
    const r = radius(o)
    const deed = outcome(s, b, o, r, isRolled(s, o))
    if (!deed) continue
    if (deed === 'kick' || deed === 'push') {
      if (o.id === s.pushed) s.pushed = null
      const isKick = deed === 'kick'
      o.x = x - HALF - r
      o.vx = -Math.min(420, 180 + o.vx * 0.5)
      if (isKick) (o.vz = 330), (o.isGrounded = false)
      spray(s, isKick ? 12 : 6, o.x + r, 10, -60, isKick ? 130 : 90, 90)
      does(s, b, deed)
      continue
    }
    if (deed === 'bonk' || deed === 'pancake' || deed === 'rolled') {
      if (o.id === s.pushed) s.pushed = null
      burst(s, o)
      reel(s, b, deed)
      if (!b.feud) paysBack(s, b, null, 2)
      continue
    }
    knock(s, b, Math.min(TALL, o.z), o.vx, r >= 16 ? 3 : r >= 9 ? 2 : 1)
    if (isPlayful(b.stance) && (!isRolled(s, o) || Math.abs(o.vx) > FAST)) b.back ??= { to: null, at: s.time + 1.3, isUp: false }
    burst(s, o)
  }
}

/** the plough comes up to him, and has him against the end of the band: what he makes of it is in snow-truck.ts. `isBall`: it comes rolled up in one */
export const haltsPlough = (s: Sim, blade: number, way: number, load: number, isBall = false): boolean => {
  const b = s.big
  const edge = homeAt(s) - HALF - 4
  if (!b || b.out || way < 0 || blade < edge || blade > edge + 44) return false
  if (isBall) reel(s, b, 'rolled')
  else {
    does(s, b, 'crash')
    b.back = null
    b.snow = load > 200 ? 3 : 2
    b.shed = -2
  }
  soon(s, b, 'hug', 7)
  return true
}

// they are at something with him, or it comes his way: no time for a kickflip or a cup of coffee
const isComing = (s: Sim, b: Big) => b.stance !== 'asleep' && !isReeling(s, b) && ((b.coming?.isBall && b.coming.deed !== 'kick' && b.coming.deed !== 'push') || s.balls.some(o => {
  const [r, off] = [radius(o), homeAt(s) - o.x]
  if (o.on !== null || r < 6) return false
  if (o.id === s.held) return Math.abs(off) < HALF + r + 8 && o.z - r > TALL - 8
  return r >= MANY && o.id !== s.carried && o.vx > FAST && off > 0 && off < 190
}))
const isGameOn = (s: Sim, b: Big) =>
  b.back !== null || (b.deeds > 0 && s.time - b.deedAt < 2.5) || s.truck !== null ||
  (b.visit !== 'join' && s.kids.some(k => k.act === 'lob' || k.act === 'beside')) ||
  s.balls.some(o => (o.id === s.held || o.id === s.pushed) && Math.abs(o.x - homeAt(s)) < 260)

// ---------------------------------------------------------------- they join in with what he is at

const stageX = (s: Sim, bit: Bit) => homeAt(s) - CLEAR - (bit === 'boom' ? 6 : 34)
const frontOf = (s: Sim) => [...s.kids].sort((p, q) => q.x - p.x)[0]?.id
const takePlaces = (s: Sim, b: Big, isAll: boolean) => {
  const front = frontOf(s)
  for (const k of s.kids) {
    if (!isAll && k.act !== 'beside' && !(k.act === 'run' && k.then === 'beside')) continue
    k.goal = Math.max(17, stageX(s, b.bit!) + placeOf(b.bit!, k.id === front).off)
    k.then = 'beside'
    if (Math.abs(k.goal - k.x) > 2) turn(k, 'run')
  }
}
const SOONER = 26
export const isIdling = (k: Kid) => !k.mime && !k.due && (k.act === 'rest' || k.act === 'sulk' || (k.act === 'walk' && k.then === 'rest'))
const canJoin = (s: Sim, b: Big) =>
  b.about.bit !== null && s.kids.length > 0 && s.w >= 420 && !b.feud && !b.out && !b.soon && s.time > b.joinAt - (b.joined && b.about.bit !== b.joined ? SOONER : 0) && s.time - b.bitFrom > 1.2 &&
  !s.truck && !s.visitors.length && !s.party && !s.fire && !s.tent && !s.gift && s.kids.every(isIdling)
const join = (s: Sim, b: Big) => {
  b.visit = 'join'
  b.joinAt = s.time + 40 + Math.random() * 25
  b.joined = b.about.bit!
  b.next = again(s)
  for (const k of s.kids) free(s, k)
  b.stageAt = s.time
  takePlaces(s, b, true)
  for (const k of s.kids) if (k.act !== 'run') turn(k, 'beside')
}
const isAtIt = (s: Sim, k: Kid) => k.act === 'beside' && !k.mime && s.big?.visit === 'join' && s.big.bit !== null
/** seconds since the first of them was there */
const joinedFor = (s: Sim) => s.time - s.big!.stageAt

/** the thing between them, while one of them is there */
export const stageOf = (s: Sim): Rect | null => (s.big?.bit && s.kids.some(k => isAtIt(s, k)) ? drawStage(s, s.big.bit, stageX(s, s.big.bit), joinedFor(s)) : null)
/** the bit this one is in the middle of */
export const bitAt = (s: Sim, k: Kid) => (isAtIt(s, k) ? s.big!.bit : null)
export const holds = (s: Sim, k: Kid) => (isAtIt(s, k) ? heldBy(k, s.big!.bit!, k.id === frontOf(s), joinedFor(s)) : null)

export const stepBig = (s: Sim, dt: number) => {
  const b = s.big
  if (!b) return
  stepOut(s, b, dt)
  b.coming = b.out ? null : foresee(s, b)
  b.mode = b.out ? 'away' : b.about.isPlain && isComing(s, b) ? 'brace' : b.stance === 'free' && b.about.isPlain && isGameOn(s, b) ? 'watch' : 'look'
  // nothing reaches him under a mound
  if (b.out?.what === 'buried') return
  stops(s, b)
  stepFeud(s, b, dt)
  if (b.back) {
    if (!b.back.isUp && s.time > b.back.at - WINDUP) (b.back.isUp = true), does(s, b, 'throw')
    if (s.time > b.back.at) {
      const from = bigAt(s) - HALF - 4
      const k = s.kids.find(o => o.id === b.back!.to)
      const to = k ? k.x : Math.min(from - 40, Math.max(40, s.hand?.x ?? from - 160))
      b.back = b.back.more ? { to: b.back.to, at: s.time + 0.95, isUp: false, more: b.back.more - 1 } : null
      lob(s, from, 32, to, depthAt(s, to) + 12, BIG)
    }
  }
  if (b.soon && s.time > b.soon.until) b.soon = null
  if (canJoin(s, b)) join(s, b)
  // (all of it starts when they are there)
  if (b.visit === 'join' && !s.kids.some(k => k.act === 'beside')) b.stageAt = s.time
  if (b.soon && s.time > b.next && !s.truck && !s.visitors.length && s.kids.every(k => k.act === 'rest' && !k.mime && !k.due)) visitBig(s)
  if (b.stance === 'asleep') {
    // it settles on him
    b.snow = Math.min(DEEP, b.snow + dt / 25)
    b.shed = 0
  } else if (b.snow > 0) {
    b.shed += dt
    if (b.shed < 3 || b.back) return
    // he shakes it off
    if (b.snow >= 1) {
      does(s, b, 'shake')
      for (const way of [-1, 1]) spray(s, 3 * Math.floor(b.snow), bigAt(s) + way * 12, 34, way * 80, 90, 60)
      heap(s, bigAt(s), 26, 30 * Math.floor(b.snow))
    }
    b.snow = b.shed = 0
  }
}

/** they go and see him, for whatever suits how he is; false when they cannot */
export const visitBig = (s: Sim): boolean => {
  const b = s.big
  if (!b || !s.kids.length || s.w < 300 || b.out || b.feud) return false
  if (!b.soon && b.about.bit && b.stance !== 'free' && s.w >= 420) return join(s, b), true
  b.next = again(s)
  b.visit = b.soon?.visit ?? VISITS[b.stance]
  if (b.soon === null && canRoam(s, b) && b.rides++ % 2 === 0) {
    b.visit = 'ride'
    giveRide(s, b)
    return true
  }
  b.soon = null
  const isThrown = b.visit === 'tease' || b.visit === 'tuck'
  // the nearer one takes the front
  ;[...s.kids].sort((p, q) => q.x - p.x).forEach((k, i) => {
    free(s, k)
    k.spell = 1
    k.trips = 3
    walkTo(k, bigAt(s) - (isThrown ? 96 : CLEAR) - i * 30, isThrown && i === 0 ? 'lob' : 'beside')
  })
  return true
}
export const isVisitDue = (s: Sim) => s.big !== null && s.time > s.big.next

/** at his side; false when this one is done */
export const besideBig = (s: Sim, k: Kid): boolean => {
  const b = s.big
  if (!b?.visit) return false
  k.way = 1
  if (k.act === 'lob') {
    // he has begun to work: they leave him be, and look on
    if (b.stance === 'busy' || b.stance === 'sad') return (b.visit = 'watch'), turn(k, 'beside'), true
    if (k.at > 0.35 && k.spell > 0) {
      k.spell = 0
      k.trips -= 1
      lob(s, k.x + 8, depthAt(s, k.x) + 24, bigAt(s) - 4, 33, k.id)
    }
    if (k.at < 1.9) return true
    k.spell = 1
    k.at = 0
    if (k.trips > 0) return true
    if (b.visit === 'tuck' && b.stance === 'asleep') {
      // and now a blanket
      ;[k, ...s.kids.filter(o => o !== k && o.act === 'beside')].forEach((o, i) => ((o.trips = 4), walkTo(o, homeAt(s) - 48 - i * 28, 'pat')))
      return true
    }
    for (const o of s.kids) o.due = { what: 'hooray', until: s.time + 4 }
    return false
  }
  if (b.visit === 'join' && b.bit) {
    const isFront = k.id === frontOf(s)
    k.way = placeOf(b.bit, isFront).way
    k.z = liftOf(b.bit, isFront, joinedFor(s))
    // he has gone on to something else
    if (!b.about.bit && s.time - b.bitFrom > 1.5) return false
  }
  if (b.visit === 'hop') k.z = Math.abs(9 * Math.sin((k.at + k.id * 0.2) * 6))
  if (k.at < LASTS[b.visit]) return true
  k.z = 0
  return false
}

/** by him in other ways: tucking him in and nodding off beside him, behind his back as the plough comes, on his head. False when over */
export const withBig = (s: Sim, k: Kid, dt: number): boolean => {
  const b = s.big
  if (k.act === 'run') {
    const off = k.goal - k.x
    if (Math.abs(off) < 2) return k.then === 'beside' && b?.visit === 'join' ? (turn(k, 'beside'), true) : false
    k.way = Math.sign(off)
    k.x += k.way * Math.min(Math.abs(off), 125 * dt)
    return true
  }
  if (!b) return false
  if (k.act === 'ride' || k.act === 'tail') return rides(s, k, dt)
  if (k.act === 'hide') {
    const off = k.goal - k.x
    if (Math.abs(off) > 1) (k.way = Math.sign(off)), (k.x += k.way * Math.min(Math.abs(off), 130 * dt))
    else k.way = -1
    if (s.truck?.state === 'drive' || s.truck?.state === 'jam' || k.at < 1) return true
    turn(k, 'cheer')
    return true
  }
  k.way = 1
  if (b.stance !== 'asleep') {
    // he is up! away
    k.goal = Math.max(20, k.x - 130 - k.id * 30)
    k.then = 'rest'
    turn(k, 'run')
    return true
  }
  if (k.act === 'doze') return k.at < 16
  if (k.at > 1.1) {
    k.at = 0
    b.snow = Math.min(DEEP, b.snow + 0.4)
    heap(s, homeAt(s) - 16, 30, 45)
    spray(s, 4, k.x + 16, 16, 50, 70, 60)
    k.trips -= 1
    if (k.trips <= 0) turn(k, 'doze')
  }
  return true
}

/** the plough is nearly on it: behind the big one with it, if he stands farther on */
export const hides = (s: Sim, k: Kid): boolean => {
  const q = s.truck
  const home = homeAt(s)
  if (!s.big || !q || q.way < 0 || k.x > home || k.x < q.x || k.x - q.x > 150) return false
  k.goal = Math.min(s.w - 16, home + (k.id ? 36 : 20))
  turn(k, 'hide')
  return true
}

/** how one of them holds itself by him; null: as ever */
export const postureOf = (s: Sim, k: Kid): Pose | null => {
  const isOdd = Math.floor(k.at * 7 + k.id) % 2 === 0
  switch (k.act) {
    case 'ride': return k.at < 0.5 ? 'sled' : k.at % 3 < 0.7 ? 'cheer' : 'sit'
    case 'tail': return isOdd ? 'walkA' : 'walkB'
    case 'run': return k.then === 'beside' ? (isOdd ? 'walkA' : 'walkB') : isOdd ? 'liftA' : 'liftB'
    case 'hide': return Math.abs(k.goal - k.x) > 1 ? (isOdd ? 'liftA' : 'liftB') : 'sit'
    case 'pat': return k.at < 0.55 ? 'bend' : 'liftA'
    case 'doze': return k.at % 2.4 < 1.2 ? 'nodA' : 'nodB'
    case 'beside': {
      const bit = bitAt(s, k)
      if (bit) return poseFor(bit, k.id === frontOf(s), joinedFor(s))
    }
  }
  return null
}

const HEART = ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..']
let heart: Rect[] | null = null
/** over the head of the one that comforts or thanks him */
export const heartOf = (s: Sim, k: Kid): Rect[] => {
  if (k.act !== 'beside' || s.big?.visit !== 'hug' || k.id !== 0) return []
  heart ??= HEART.flatMap((row, y) => [...row].flatMap((c, x) => (c === 'r' ? [{ key: `h${y}${x}`, x: (x - 2) * G, y: (y - 18) * G, w: G, h: G, color: '#E0524A' }] : [])))
  return Math.floor(k.at * 2) % 2 ? heart.map(r => ({ ...r, y: r.y - G })) : heart
}
