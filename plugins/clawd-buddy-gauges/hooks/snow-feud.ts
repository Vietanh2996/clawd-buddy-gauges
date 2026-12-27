// He wrecks what they have made, or cuts and blasts right over their heads, and they do not leave it at that. They turn
// their backs on him in a huff, put their heads together, and get him back: a big ball dropped on his head, one rolled right
// over him, or all they can throw. Then they laugh and run. All of it is moved from here (stepFeud), step by step; whatever
// comes between (the plough, the person's hand, a ball that hits one of them) ends it.
import { homeAt, lob, paysBack, type Big } from './snow-big'
import { free } from './snow-extras'
import { turn, type Kid, type Pose } from './snow-kids'
import { G, byId, depthAt, makeBall, radius, spray, type Rect, type Sim } from './snow-sim'

export type Plan = 'dump' | 'roll' | 'volley'
export type Feud = { step: 'hurt' | 'huff' | 'plot' | 'act' | 'gloat'; at: number; plan: Plan; ball: number | null; thrown: number }
export type FeudAct = 'huff' | 'plot' | 'creep' | 'leap' | 'shove' | 'chuck' | 'gloat'
const ACTS: Kid['act'][] = ['huff', 'plot', 'creep', 'leap', 'shove', 'chuck', 'gloat']
const DAZED: Kid['act'][] = ['fall', 'dizzy', 'flat', 'rolled', 'burn', 'tumble', 'dodge']

const EVERY = 45 // seconds before they take offence again
const HURT = 1.5 // they pick themselves up first
const HUFF = 2.3
const TALK = 2
const GLOAT = 2.4
const TOP = 46 // so high the one in front leaps
const PLANS: Plan[] = ['dump', 'roll', 'volley']

const isElse = (s: Sim, b: Big) =>
  !!(s.truck || s.boom || s.party || s.fire || s.tent || s.gift || s.visitors.length || b.out || s.kids.length < 2)
/** he has done it now. `plan`: this way and at once, as asked for */
export const takeOffence = (s: Sim, plan?: Plan) => {
  const b = s.big
  if (!b || b.feud || s.w < 300 || (!plan && s.time < b.feudAt) || isElse(s, b)) return false
  b.feud = { step: 'hurt', at: 0, plan: plan ?? PLANS[b.feuds % PLANS.length]!, ball: null, thrown: 0 }
  b.feuds += 1
  return true
}

/** the next of their pranks, now */
export const prank = (s: Sim) => {
  if (s.big && !s.big.feud && takeOffence(s, PLANS[s.big.feuds % PLANS.length])) s.big.feud!.at = HURT
}

const to = (f: Feud, step: Feud['step']) => {
  f.step = step
  f.at = 0
}
const go = (k: Kid, x: number, speed: number, dt: number) => {
  const off = x - k.x
  if (Math.abs(off) < 1) return true
  k.way = Math.sign(off)
  k.x += k.way * Math.min(Math.abs(off), speed * dt)
  return Math.abs(x - k.x) < 1
}
const over = (s: Sim, b: Big) => {
  const f = b.feud!
  if (f.ball !== null) {
    if (s.carried === f.ball) s.carried = null
    if (s.worked === f.ball) s.worked = null
  }
  b.feud = null
  b.feudAt = s.time + EVERY
  b.joinAt = Math.max(b.joinAt, s.time + 14)
  b.next = Math.max(b.next, s.time + 40)
  for (const k of s.kids) if (ACTS.includes(k.act)) (k.z = 0), (k.wait = 4 + k.id * 2), turn(k, 'rest')
}

// front: the one nearer to him
const begin = (s: Sim, f: Feud, front: Kid, back: Kid) => {
  const home = homeAt(s)
  if (f.plan === 'roll' && (home < 340 || s.balls.some(o => o.on === null && o.x > home - 300) || s.walls.length)) f.plan = 'dump'
  if (f.plan === 'volley') return [front, back].forEach(k => turn(k, 'creep'))
  if (f.plan === 'dump') {
    const b = makeBall(s, front.x, 40, 1150)
    f.ball = s.carried = b.id
    front.mine.push(b.id)
    back.mine.push(b.id)
    return [front, back].forEach(k => turn(k, 'creep'))
  }
  f.thrown = -1 // no ball yet: they go to where it starts
  ;[front, back].forEach(k => turn(k, 'creep'))
}

const acting = (s: Sim, b: Big, f: Feud, front: Kid, back: Kid, dt: number) => {
  const home = homeAt(s)
  if (f.plan === 'volley') {
    const isThere = [go(front, home - 104, 70, dt), go(back, home - 138, 70, dt)]
    for (const [i, k] of [front, back].entries()) {
      if (!isThere[i]) continue
      if (k.act !== 'chuck') turn(k, 'chuck'), (k.at = -0.2 * i), (k.trips = 6), (k.spell = 1)
      k.way = 1
      if (k.at > 0.2 && k.spell > 0 && k.trips > 0) {
        k.spell = 0
        k.trips -= 1
        lob(s, k.x + 8, depthAt(s, k.x) + 24, home - 4, 22 + ((k.trips * 7) % 15), k.id)
      }
      if (k.at > 0.42) (k.at = 0), (k.spell = 1)
    }
    if (front.act === 'chuck' && back.act === 'chuck' && front.trips + back.trips === 0 && f.at > 1) f.thrown += dt
    return f.thrown > 0.9
  }
  if (f.plan === 'dump') {
    const ball = byId(s, f.ball)
    if (front.act === 'creep' || front.act === 'leap') {
      const by = Math.min(front.x, home - 44) - 28
      go(back, by, 84, dt)
      if (Math.abs(by - back.x) < 2) back.way = 1
    }
    if (front.act === 'creep' && ball) {
      // on tiptoe, with stops to listen
      const isStill = f.at % 1.5 > 1.15
      if (!isStill && go(front, home - 44, 84, dt)) turn(front, 'leap')
      front.way = 1
      ball.x = front.x
      ball.z = depthAt(s, front.x) + 21 + radius(ball) + (Math.floor(front.at * 5) % 2)
      ball.vx = ball.vz = 0
      return false
    }
    if (front.act === 'leap' && ball && s.carried === f.ball) {
      const t = Math.min(1, front.at / 0.45)
      front.x = home - 44 + 34 * t
      front.z = TOP * Math.sin((t * Math.PI) / 2)
      ball.x = front.x + 10 * t
      ball.z = front.z + 21 + radius(ball)
      if (t < 1) return false
      s.carried = null
      ball.x = home
      ball.vx = 0
      ball.vz = -140
      f.thrown = s.time
      return false
    }
    // off him again
    const t = Math.min(1, (s.time - f.thrown) / 0.5)
    front.x = home - 10 - 34 * t
    front.z = TOP * (1 - t * t)
    return t >= 1
  }
  // one big ball, and right over him
  if (f.ball === null) {
    const start = home - 290
    const isThere = [go(front, start, 90, dt), go(back, start - 18, 90, dt)]
    if (!isThere[0] || !isThere[1]) return false
    const ball = makeBall(s, start + 22, 10, 320)
    f.ball = s.worked = ball.id
    for (const k of [front, back]) k.mine.push(ball.id), (k.way = 1), turn(k, 'shove')
    f.at = 0
    return false
  }
  const ball = byId(s, f.ball)
  if (!ball || s.worked !== f.ball) return true
  ball.mass = Math.max(ball.mass, Math.min(1900, ball.mass + 700 * dt))
  const speed = f.at < 2 ? 34 : Math.min(230, 34 + (f.at - 2) * 190)
  front.x += speed * dt
  back.x = front.x - 18
  ball.vx = speed + (front.x + 9 + radius(ball) - ball.x) * 12
  if (Math.random() < 9 * dt) spray(s, 1, ball.x, 4, -40, 60, 50)
  if (ball.x < home - 96 && f.at < 7) return false
  s.worked = null
  ball.vx = 330
  return true
}

export const stepFeud = (s: Sim, b: Big, dt: number) => {
  const f = b.feud
  if (!f) return
  f.at += dt
  const [front, back] = [...s.kids].sort((p, q) => q.x - p.x)
  if (!front || !back || isElse(s, b)) return over(s, b)
  if (f.step === 'hurt') {
    if (f.at > 9) return over(s, b)
    if (f.at < HURT || s.kids.some(k => DAZED.includes(k.act) || k.mime)) return
    for (const k of s.kids) free(s, k), (k.due = null), turn(k, 'huff')
    return to(f, 'huff')
  }
  if (s.kids.some(k => !ACTS.includes(k.act)) || (f.ball !== null && (s.held === f.ball || s.pushed === f.ball))) return over(s, b)
  for (const k of s.kids) k.due = null
  if (f.step === 'huff') {
    // their backs to him, stamping
    for (const k of s.kids) (k.way = -1), (k.z = f.at < 1.2 ? Math.max(0, 6 * Math.sin((f.at + k.id * 0.1) * 13)) : 0)
    if (f.at < HUFF) return
    for (const k of s.kids) (k.z = 0), turn(k, 'plot')
    f.thrown = 0
    return to(f, 'plot')
  }
  if (f.step === 'plot') {
    const mid = Math.max(50, Math.min(homeAt(s) - 130, (front.x + back.x) / 2))
    const isThere = [go(front, mid + 13, 85, dt), go(back, mid - 13, 85, dt)]
    if (!isThere[0] || !isThere[1]) return
    front.way = -1
    back.way = 1
    f.thrown += dt
    if (f.thrown < TALK) return
    f.thrown = 0
    begin(s, f, front, back)
    return to(f, 'act')
  }
  if (f.step === 'act') {
    if (!acting(s, b, f, front, back, dt)) return
    for (const k of s.kids) (k.z = 0), turn(k, 'gloat')
    return to(f, 'gloat')
  }
  for (const k of s.kids) (k.way = 1), (k.z = Math.abs(8 * Math.sin((f.at + k.id * 0.15) * 7)))
  if (f.at < GLOAT) return
  over(s, b)
  paysBack(s, b, front.id)
  // and away before he gets hold of them
  for (const k of s.kids) (k.goal = Math.max(20, k.x - 150 - k.id * 40)), (k.then = 'rest'), turn(k, 'run')
}

export const feudPose = (s: Sim, k: Kid): Pose | null => {
  const f = s.big?.feud
  if (!f) return null
  const isOdd = Math.floor(k.at * 6 + k.id) % 2 === 0
  switch (k.act) {
    case 'huff': return 'sulk'
    case 'plot': return f.thrown === 0 ? (isOdd ? 'walkA' : 'walkB') : Math.floor(f.thrown * 3 + k.id) % 2 ? 'peer' : 'sit'
    case 'creep': return s.carried !== null && s.carried === f.ball && k.id === [...s.kids].sort((p, q) => q.x - p.x)[0]!.id ? (isOdd ? 'liftA' : 'liftB') : isOdd ? 'walkA' : 'walkB'
    case 'leap': return s.carried === f.ball ? 'liftA' : 'sled'
    case 'shove': return isOdd ? 'pushA' : 'pushB'
    case 'chuck': return k.at < 0.2 ? 'liftA' : 'pushA'
    case 'gloat': return isOdd ? 'cheer' : 'waveA'
  }
  return null
}

const RED = '#E0524A'
const GOLD = '#F2C14E'
const MARKS = {
  angry: [RED, '.r.r.', 'rr.rr', '.....', 'rr.rr', '.r.r.'],
  idea: [GOLD, 'r', 'r', 'r', '.', 'r'],
  dots: ['#8FA0BF', 'r.r.r'],
  ha: [GOLD, 'r.r..r..', 'rrr.r.r.', 'r.r.rrr.', 'r.r.r.r.'],
}
const marks = new Map<string, Rect[]>()
const markOf = (name: keyof typeof MARKS) => {
  const known = marks.get(name)
  if (known) return known
  const [color, ...rows] = MARKS[name]
  const out = rows.flatMap((row, y) => [...row].flatMap((c, x) => (c === 'r' ? [{ key: `mk${y}-${x}`, x: Math.round(x - row.length / 2) * G, y: (y - 13 - rows.length) * G, w: G, h: G, color: color! }] : [])))
  marks.set(name, out)
  return out
}
/** what goes on in its head, over it */
export const feudMarks = (s: Sim, k: Kid): Rect[] => {
  const f = s.big?.feud
  if (!f || !ACTS.includes(k.act)) return []
  const beat = Math.floor(f.at * 4 + k.id) % 2
  const name = k.act === 'huff' ? 'angry' : k.act === 'gloat' ? 'ha' : k.act === 'plot' && f.thrown > 0 ? (f.thrown > TALK - 0.7 ? 'idea' : beat ? 'dots' : null) : null
  if (!name) return []
  return beat && name !== 'dots' ? markOf(name).map(r => ({ ...r, y: r.y - G })) : markOf(name)
}
