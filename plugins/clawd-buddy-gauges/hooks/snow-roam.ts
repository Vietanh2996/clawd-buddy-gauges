// The big Clawd away from his corner. Only while he has nothing to do: he gives one of the small ones a ride, or digs himself
// out from under a mound. As soon as there is work he is back. His own drawing (pet-client.tsx) stands still in its corner, so
// it gives way first and the snow draws him, in the few looks made for this, until he is home again.
import type { PlayArt } from './play-art'
import { SNOW, SNOW_COLOR, snowOn } from './pet-snow'
import { merged } from './fit'
import { HALF, does, homeAt, knock, type Big } from './snow-big'
import { free } from './snow-extras'
import { turn, walkTo, type Kid } from './snow-kids'
import { bowlOver } from './snow-wide'
import { isStopReady, shakeTrees } from './scenery'
import { heistAt, keepsWatch, stepHeist } from './snow-show'
import { around, cut, depthAt, heap, spray, type Rect, type Sim } from './snow-sim'

export type Out = {
  what: 'ride' | 'buried' | 'home' | 'drive' | 'look' // drive: he drives the plough off; look: he goes over the band in the look he is in
  at: number
  isReady: boolean // the corner is empty: he can move
  isMoving: boolean
  rider: number | null
  leg: 'fetch' | 'up' | 'there' | 'back'
  look?: string // the one he set out in, how fast he is, and how often he has still to go there and back
  pace?: number
  more?: number
}

const PX = 2.5 // one of his pixels, as in his corner
const ROWS = 18 // as play-art.ts packs them
const WALK = 42
const HAUL = 34
const RUN = 210
const FAR = 300 // no farther from his corner, so he is soon back
const WAIT = 3 // seconds for the corner to empty
const UNDER = 1.5 // buried, then peeping out, then out with a leap
const PEEP = 2.8
const OUT = 3.9
const DEEP = 23 // snow this deep all round him has him buried

/** Looks that get somewhere: px a second, how far from his corner, how often there and back at a time, how long he is home
 * after that; still: the frames in which he stands; lift: he flies; faces: the way he is drawn; isTailed: the small ones run along;
 * isHeist: down a rope from the street lamp and back, with the small ones after him (snow-show.ts) */
type Move = { pace: number; far?: number; times?: number; rest?: number; still?: [number, number]; lift?: number; faces?: 1 | -1; isTailed?: boolean; isHeist?: boolean }
export const MOVES: Record<string, Move> = {
  'running.naruto': { pace: 330, times: 2 },
  'running.flash': { pace: 780, times: 4 },
  'running.iron-man': { pace: 360, times: 2, lift: 26 },
  'running.jog': { pace: 84, isTailed: true },
  'running.wheelbarrow': { pace: 70, far: 320 },
  'compacting.vacuum': { pace: 66, far: 340, still: [36, 41] },
  'compacting.sweep': { pace: 56, far: 300, still: [16, 21] },
  'idle.kickflip': { pace: 170, times: 2 },
  'play.surf': { pace: 150, faces: 1 },
  'play.lurk': { pace: 0, isHeist: true, rest: 5 },
  'play.flashlight': { pace: 48, far: 360 },
}
const HURRY = 440 // back to his corner from there: there is something else to do
const moveOf = (b: Big) => (b.about.look ? MOVES[b.about.look.name.split('+')[0]!] : undefined)
/** he sets out in his look, a moment after it began, and again a while after he was back */
const setsOut = (s: Sim, b: Big) => {
  const name = b.about.look?.name ?? ''
  const move = moveOf(b)
  if (b.lookAt?.name !== name) b.lookAt = { name, next: s.time + 1.2 }
  if (!move || s.w < 420 || s.time < b.lookAt.next || b.feud || b.back || s.truck || s.boom || s.party || s.tent || s.wide.strikes.some(q => q.kind === 'nuke' || q.kind === 'slash')) return
  if (move.isHeist && !isStopReady(s)) return
  // (they are at his side for something: that first)
  if (s.kids.some(k => k.act === 'beside' || k.act === 'lob')) return
  leave(s, b, 'look')
  Object.assign(b.out!, { leg: 'there', look: name, pace: move.pace, more: move.times ?? 1 })
}

const roams = (b: Big) => b.about.isPlain && (b.stance === 'free' || b.stance === 'glad')
export const canRoam = (s: Sim, b: Big) => roams(b) && !b.out && !b.feud && s.kids.length > 1 && !s.truck && s.w >= 420

const leave = (s: Sim, b: Big, what: Out['what'], rider: number | null = null) => {
  b.x = homeAt(s)
  b.z = 0
  b.out = { what, at: 0, isReady: false, isMoving: false, rider, leg: 'fetch' }
}

/** he fetches one of them for a ride, and the other runs along */
export const giveRide = (s: Sim, b: Big) => {
  const [first, second] = [...s.kids].sort((p, q) => q.x - p.x)
  for (const k of s.kids) free(s, k)
  walkTo(first!, homeAt(s) - 150, 'beside')
  walkTo(second!, homeAt(s) - 186, 'beside')
  leave(s, b, 'ride', first!.id)
}

/** up on the plough with him, if he can leave his corner; that has to wait till he can (isAboard) */
export const takesPlough = (s: Sim, b: Big) => {
  if (!roams(b) || b.out || s.w < 420) return false
  leave(s, b, 'drive')
  return true
}
export const isAboard = (b: Big | null) => b?.out?.what === 'drive' && b.out.isReady

const putDown = (s: Sim, b: Big, isGlad: boolean) => {
  const k = s.kids.find(o => o.id === b.out?.rider)
  if (b.out) b.out.rider = null
  for (const o of s.kids) if (o.act === 'tail') turn(o, isGlad ? 'cheer' : 'rest')
  if (k?.act !== 'ride') return
  k.x = Math.min(s.w - 17, Math.max(17, b.x - 26))
  k.z = 0
  turn(k, isGlad ? 'cheer' : 'rest')
}

/** a mound came down on him */
const bury = (s: Sim, b: Big) => {
  if (s.time < b.buryAt) return
  b.buryAt = s.time + 9
  if (!roams(b) || !s.kids.length || s.truck) {
    // he goes on with what he is at, under a cap of it
    knock(s, b, 30, -60, 3)
    around(s, b.out ? b.x : homeAt(s), 26, i => cut(s, i, 8, 0.7))
    return
  }
  b.back = null
  if (b.out) {
    putDown(s, b, false)
    Object.assign(b.out, { what: 'buried', at: 0, isMoving: false })
  } else leave(s, b, 'buried')
  for (let n = 0; n < 9 && depthAt(s, b.x) < 36; n++) heap(s, b.x, 40, 260)
}

const isUnderSnow = (s: Sim, x: number) => {
  for (const q of s.slumps)
    if (!q.isMet && q.at > 0.25 && q.snow > 900 && Math.abs(q.x - x) < q.wide * 1.6 + HALF) return (q.isMet = true)
  return [-12, 0, 12].every(d => depthAt(s, x + d) > DEEP)
}

const dig = (s: Sim, b: Big, o: Out, dt: number) => {
  const was = o.at - dt
  if (o.at < PEEP) {
    // something stirs in there
    if (Math.random() < 7 * dt) spray(s, 2, b.x + (Math.random() - 0.5) * 30, depthAt(s, b.x), 0, 40, 60)
    b.z = o.at < UNDER ? 0 : 29 * Math.min(1, (o.at - UNDER) * 4)
    return
  }
  if (was < PEEP) {
    around(s, b.x, 38, i => cut(s, i, 6))
    for (const way of [-1, 1]) spray(s, 14, b.x + way * 8, 26, way * 110, 170, 120)
    b.snow = 2
    b.shed = 0
    does(s, b, 'shake')
    for (const k of s.kids) k.due = { what: 'hooray', until: s.time + 4 }
  }
  b.z = Math.max(0, 22 * Math.sin(((o.at - PEEP) / 0.5) * Math.PI)) * (o.at < PEEP + 0.5 ? 1 : 0)
  if (o.at > OUT) o.what = 'home'
}

/** there and back in his look; whoever is in his way has to leap */
const roam = (s: Sim, b: Big, o: Out, dt: number) => {
  const home = homeAt(s)
  const move = moveOf(b)
  if (!move || b.about.look!.name !== o.look || s.truck || s.boom || s.party || b.feud) {
    putDown(s, b, false)
    Object.assign(o, { what: 'home', pace: HURRY })
    return
  }
  if (move.isHeist) {
    // they are the guards
    if (o.at === dt) for (const k of s.kids) if (['rest', 'walk', 'sulk', 'cheer'].includes(k.act)) free(s, k), turn(k, 'tail')
    const h = heistAt(s)
    if (h) return void ((b.x = h.x), (b.z = h.z), stepHeist(s, dt))
    putDown(s, b, false)
    b.lookAt = { name: o.look!, next: s.time + (move.rest ?? 9) }
    b.out = null
    return
  }
  if (move.isTailed && o.at === dt) for (const k of s.kids) if (k.act === 'rest' && !k.mime) turn(k, 'tail')
  const end = Math.max(46, home - (move.far ?? s.w))
  const goal = o.leg === 'there' ? end : home
  const look = b.about.look!
  const frame = Math.floor((s.wide.at + 1e-6) / (look.ms / 1000)) % look.count
  o.isMoving = !(move.still && frame >= move.still[0] && frame <= move.still[1])
  const was = b.x
  if (o.isMoving) (b.way = Math.sign(goal - b.x) || b.way), (b.x += b.way * Math.min(Math.abs(goal - b.x), move.pace * dt))
  const off = Math.min(1, Math.abs(b.x - home) / 40)
  const up = (Math.max(0, depthAt(s, b.x) - 4) + (move.lift ?? 0) + (move.lift ? 6 * Math.sin(s.time * 5) : 0)) * off
  b.z += (up - b.z) * Math.min(1, dt * 10)
  const name = o.look!.split('+')[0]!
  const nose = b.x + b.way * 22
  if (name === 'compacting.vacuum') around(s, nose, 9, i => cut(s, i, 3, Math.min(1, dt * 5)))
  else if (name === 'compacting.sweep' && o.isMoving) {
    around(s, nose, 8, i => cut(s, i, 4, Math.min(1, dt * 3)))
    if (Math.random() < 5 * dt) spray(s, 2, nose, depthAt(s, nose) + 2, b.way * 50, 50, 40)
  } else if (!move.lift && move.pace > 200 && Math.random() < 26 * dt) spray(s, 2, was - b.way * 14, depthAt(s, was) + 2, -b.way * 60, 80, 60)
  if (move.pace > 200) shakeTrees(s, Math.min(was, b.x), Math.max(was, b.x), true)
  // too fast to leap: it takes them off their feet, once in a while
  if (move.pace > 300 && s.time > (b.spunAt ?? 0)) for (const k of s.kids) if (Math.abs(k.x - b.x) < 24 && s.time > (b.spunAt ?? 0)) (b.spunAt = s.time + 12), bowlOver(s, k, -b.way)
  if (Math.abs(goal - b.x) > 0.5) return
  if (o.leg === 'there') {
    o.leg = 'back'
    if (name === 'running.wheelbarrow') heap(s, b.x - 26, 24, 420), spray(s, 8, b.x - 24, 24, -40, 60, 60)
  } else if ((o.more = (o.more ?? 1) - 1) > 0) o.leg = 'there'
  else {
    putDown(s, b, true)
    b.lookAt = { name: o.look!, next: s.time + (move.rest ?? 9) }
    b.out = null
  }
}

export const stepOut = (s: Sim, b: Big, dt: number) => {
  const home = homeAt(s)
  if (isUnderSnow(s, b.out ? b.x : home) && b.out?.what !== 'buried') bury(s, b)
  const o = b.out
  if (!o) {
    b.x = home
    setsOut(s, b)
    return
  }
  if (!o.isReady) {
    o.at += dt
    if (b.about.art && (o.what !== 'look' || b.about.now)) (o.isReady = true), (o.at = 0)
    else if (o.at > WAIT) putDown(s, b, false), (b.out = null)
    return
  }
  o.at += dt
  if (o.what === 'buried') return dig(s, b, o, dt)
  if (o.what === 'look') return roam(s, b, o, dt)
  if (o.what === 'drive') {
    const q = s.truck
    if (q?.state === 'taken' && roams(b) && q.x > Math.max(70, home - 380)) {
      const t = Math.min(1, o.at / 0.45)
      b.x = home + (q.x + 4 - home) * t
      b.z = 34 * t + 26 * Math.sin(t * Math.PI)
      b.way = -1
      return
    }
    // far enough: he jumps off, and it goes on by itself
    if (q?.state === 'taken') (q.state = 'back'), (q.at = q.honk = 0), spray(s, 10, b.x, 20, 0, 110, 150)
    o.what = 'home'
    for (const k of s.kids) k.due = { what: 'hooray', until: s.time + 5 }
  }
  const isCalled = !roams(b) || !s.kids.length || s.truck !== null
  if (o.what === 'ride' && (isCalled || o.at > 45)) putDown(s, b, false), (o.what = 'home')

  const k = s.kids.find(r => r.id === o.rider)
  let goal = home
  let speed = o.pace ?? (isCalled ? RUN : WALK)
  if (o.what === 'ride') {
    if (!k || (o.leg === 'fetch' ? k.act !== 'beside' && k.act !== 'walk' : k.act !== 'ride')) {
      // knocked over, or off to something else
      putDown(s, b, false)
      o.what = 'home'
    } else if (o.leg === 'fetch') goal = k.x + 30
    else {
      goal = o.leg === 'there' ? Math.max(40, home - FAR) : o.leg === 'back' ? home - 70 : b.x
      speed = HAUL
    }
  }
  const off = goal - b.x
  o.isMoving = Math.abs(off) > 1
  if (o.isMoving) b.way = Math.sign(off)
  b.x += Math.sign(off) * Math.min(Math.abs(off), speed * dt)
  // on the snow out there, in front of it at home
  const up = Math.max(0, depthAt(s, b.x) - 4) * Math.min(1, Math.abs(b.x - home) / 40)
  b.z += (up - b.z) * Math.min(1, dt * 10)

  if (o.what === 'ride' && k && Math.abs(off) <= 1) {
    if (o.leg === 'fetch' && k.act === 'beside') {
      o.leg = 'up'
      k.from = k.x
      turn(k, 'ride')
      for (const r of s.kids) if (r !== k && (r.act === 'beside' || r.act === 'walk')) turn(r, 'tail')
    } else if (o.leg === 'up' && k.at > 0.8) o.leg = 'there'
    else if (o.leg === 'there') o.leg = 'back'
    else if (o.leg === 'back') putDown(s, b, true), (o.what = 'home')
  }
  if (o.what === 'home' && !o.isMoving) b.out = null
}

/** on his head: a leap up, then it goes where he goes; and the other one, running along. False when that is over */
export const rides = (s: Sim, k: Kid, dt: number): boolean => {
  const b = s.big
  if (!b?.out || !(b.out.what === 'ride' || (b.out.what === 'look' && k.act === 'tail'))) return false
  if (k.act === 'tail') {
    if (b.out.what === 'look' && keepsWatch(s, k, dt)) return true
    const pace = b.out.what === 'look' ? 110 : 60
    const off = b.x - b.way * (b.out.what === 'look' ? 44 + k.id * 30 : 38) - k.x
    if (Math.abs(off) > 4) (k.way = Math.sign(off)), (k.x += k.way * Math.min(Math.abs(off), pace * dt))
    else k.way = b.way
    return true
  }
  if (b.out.rider !== k.id || !b.about.art) return false
  const t = Math.min(1, k.at / 0.5)
  const top = b.z + tallOf(b.about.art) - 2
  const low = depthAt(s, k.from)
  k.x = k.from + (b.x - k.from) * t
  k.z = low + (top - low) * t + 16 * Math.sin(t * Math.PI)
  k.way = b.way
  return true
}

// ---------------------------------------------------------------- how he looks out there

const drawn = new Map<string, Rect[]>()
const artOf = (art: PlayArt, look: string, frame: number, snow: number) => {
  const grid = art.grids[art.looks[look]!.frames[frame]!]!
  const name = `${art.hat}/${look}/${frame}/${snow}`
  const known = drawn.get(name)
  if (known) return known
  const wide = art.wide
  const all = new Uint8Array(wide * ROWS)
  for (let i = 0, at = 0; i < grid.length; i += 2) all.fill(grid[i]!, at, (at += grid[i + 1]!))
  const cells = snowOn(all, wide, ROWS, 0, snow)
  const out: Rect[] = []
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < wide; ) {
      const code = cells[y * wide + x] ?? 0
      let n = 1
      while (x + n < wide && cells[y * wide + x + n] === code) n += 1
      const color = code === SNOW ? SNOW_COLOR : art.colors[code]
      if (color) out.push({ key: '', x: (x - wide / 2) * PX, y: (y - ROWS) * PX, w: n * PX, h: PX, color })
      x += n
    }
  const rects = merged(out).map((r, i) => ({ ...r, key: `${i}` }))
  if (drawn.size > 300) drawn.clear()
  drawn.set(name, rects)
  return rects
}
// the same from a look handed over whole (look-art.ts); drawn the other way about when he goes back
const lookOf = (now: NonNullable<Big['about']['now']>, n: number, isTurned: boolean, snow: number) => {
  const id = now.frames[n % now.frames.length]!
  const name = `${now.name} ${id} ${isTurned} ${snow}`
  const known = drawn.get(name)
  if (known) return known
  const { w, h, left, px } = now
  const all = new Uint8Array(w * h)
  const runs = now.grids[id]!
  for (let i = 0, at = 0; i < runs.length; i += 2) all.fill(runs[i]!, at, (at += runs[i + 1]!))
  const cells = snowOn(all, w, h, left, snow)
  const out: Rect[] = []
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; ) {
      const code = cells[y * w + x] ?? 0
      let n = 1
      while (x + n < w && cells[y * w + x + n] === code) n += 1
      const color = code === SNOW ? SNOW_COLOR : now.colors[code]
      const at = x - left - 12
      if (color) out.push({ key: '', x: (isTurned ? -at - n : at) * px, y: (y - h) * px, w: n * px, h: px, color })
      x += n
    }
  const rects = merged(out).map((r, i) => ({ ...r, key: `${i}` }))
  if (drawn.size > 300) drawn.clear()
  drawn.set(name, rects)
  return rects
}
// the middle of him, not a feather at one side
const tallOf = (art: PlayArt) => Math.max(...artOf(art, 'watch', 0, 0).filter(r => r.x <= 0 && r.x + r.w >= 0).map(r => -r.y))

/** him, and whether the snow is drawn over him; null while he is in his corner */
export const drawBig = (s: Sim): { rect: Rect; isUnder: boolean } | null => {
  const b = s.big
  // (a moment longer than he is out, till his own drawing is there again)
  const art = b?.about.art
  if (!b || !art) return null
  const o = b.out
  const isBuried = o?.what === 'buried' && o.isReady
  const since = s.time - b.deedAt
  const now = b.about.now
  // in his look, or in his costume whatever he does
  if (now && (!b.about.isPlain || o?.what === 'look')) {
    const heist = heistAt(s)
    if (heist?.isGone) return null
    const n = heist ? heist.frame * 2 + (Math.floor(s.time * 5) % 2) : Math.floor((s.wide.at * 1000 + 1e-3) / now.ms)
    const faces = (b.about.look && MOVES[b.about.look.name.split('+')[0]!]?.faces) ?? -1
    return { rect: { key: 'big', x: Math.round(b.x) + (b.deeds > 0 && since < 0.5 && Math.floor(since * 10) % 2 ? PX : 0), y: s.h - Math.round(b.z), w: 0, h: 0, kids: lookOf(now, n, !!o && b.way !== faces, Math.floor(b.snow)) }, isUnder: false }
  }
  let look = 'watch'
  let at = s.time
  if (isBuried) look = o.at < PEEP ? 'watch' : 'yay'
  else if (o?.what === 'drive') look = 'yay'
  else if (b.deeds > 0 && art.looks[b.deed] && since < lengthOf(art, b.deed)) (look = b.deed), (at = since)
  else if (o?.isMoving) look = `${o.rider !== null && o.leg !== 'fetch' ? 'haul' : 'walk'}${b.way < 0 ? 'L' : 'R'}`
  const { ms, frames } = art.looks[look]!
  const frame = Math.floor((at * 1000) / ms) % frames.length
  const shaken = b.deed === 'shake' && b.deeds > 0 && since < 0.5 && Math.floor(since * 10) % 2 ? PX : 0
  return {
    rect: { key: 'big', x: Math.round(b.x) + shaken, y: s.h - Math.round(b.z), w: 0, h: 0, kids: artOf(art, look, frame, Math.floor(b.snow)) },
    isUnder: isBuried && o.at < PEEP,
  }
}
const lengthOf = (art: PlayArt, look: string) => {
  const { ms, frames } = art.looks[look]!
  return (ms * frames.length) / 1000
}
