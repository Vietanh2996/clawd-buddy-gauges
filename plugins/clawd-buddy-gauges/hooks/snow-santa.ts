// Santa, now and then in Christmas week: his sleigh crosses over, and presents come down for the small Clawds to open. A
// press on it has him drop one more; a snowball that hits shakes several loose.
import { boxesOf, giftParts, sparkle } from './snow-event'
import { unbox } from './snow-loot'
import { turn, walkTo, type Kid } from './snow-kids'
import { isRunOver } from './snow-truck'
import { G, ballAt, depthAt, isRolled, radius, spend, spray, type Rect, type Sim } from './snow-sim'

export type Santa = { x: number; way: number; at: number; next: number; shook: number }
export type Drop = { id: number; x: number; z: number; at: number; isDown: boolean; by: number | null; kind: number }

const HALF = 38 // of the whole team
const heightOf = (s: Sim, q: Santa) => s.h - 36 + 4 * Math.sin(q.at * 1.8) + (q.shook > 0 ? 3 * Math.sin(q.shook * 28) : 0)

export const callSanta = (s: Sim) => {
  if (s.santa) return false
  const way = Math.random() < 0.5 ? 1 : -1
  s.santa = { x: way > 0 ? -HALF : s.w + HALF, way, at: 0, next: 1.5, shook: 0 }
  return true
}
const drop = (s: Sim, q: Santa, away = 0) => {
  if (s.drops.length > 7) return
  // out of the back of the sleigh
  s.drops.push({ id: s.nextId++, x: Math.min(s.w - 24, Math.max(24, q.x - q.way * 26 + away)), z: heightOf(s, q) - 8, at: 0, isDown: false, by: null, kind: Math.random() < 0.5 ? 0 : 1 })
}
const isOnHim = (s: Sim, q: Santa, x: number, z: number, near: number) => Math.abs(x - q.x) < HALF + near && Math.abs(z - heightOf(s, q)) < 13 + near

const unpack = (s: Sim, d: Drop) => {
  s.drops = s.drops.filter(o => o !== d)
  sparkle(s, 20, d.x, d.z + 8, ['#E0524A', '#F5C26B', '#6A9BCC', '#6FAE5A'], 100)
  const k = s.kids.find(o => o.id === d.by && (o.act === 'unwrap' || (o.act === 'walk' && o.then === 'unwrap')))
  if (k) turn(k, 'cheer')
  unbox(s, d.x, d.z + 8, k)
}
/** false once there is nothing more to unwrap */
export const unwrap = (s: Sim, k: Kid): boolean => {
  const d = s.drops.find(o => o.by === k.id)
  if (!d) return false
  k.way = Math.sign(d.x - k.x) || 1
  if (k.at > 1.4) unpack(s, d)
  return true
}
export const pokeSanta = (s: Sim, x: number, z: number): boolean => {
  const d = s.drops.find(o => Math.abs(o.x - x) < 11 && z > o.z - 5 && z < o.z + (o.isDown ? 18 : 34))
  if (d) return unpack(s, d), true
  const q = s.santa
  if (!q || !isOnHim(s, q, x, z, 3)) return false
  if (q.shook <= 0) (q.shook = 0.7), drop(s, q)
  return true
}

export const stepSanta = (s: Sim, dt: number) => {
  const q = s.santa
  if (q) {
    q.at += dt
    q.shook -= dt
    q.x += q.way * 72 * dt
    if (q.at > q.next && q.x > 40 && q.x < s.w - 40) {
      drop(s, q)
      q.next = q.at + 2.4 + Math.random() * 1.6
    }
    const b = s.balls.find(o => o.on === null && o.id !== s.held && !o.isGrounded && isOnHim(s, q, o.x, o.z, radius(o)))
    if (b && q.shook <= 0) {
      q.shook = 1.4
      spray(s, 10, b.x, b.z, 0, 110, 110)
      spend(s, b)
      for (const away of [-26, 0, 26]) drop(s, q, away)
    }
    if (q.x < -HALF - 8 || q.x > s.w + HALF + 8) s.santa = null
  }
  for (const d of [...s.drops]) {
    d.at += dt
    const ground = depthAt(s, d.x)
    if (!d.isDown) {
      d.z -= 34 * dt
      d.x += Math.sin(d.at * 2) * 7 * dt
      if (d.z <= ground) (d.isDown = true), (d.at = 0)
      continue
    }
    d.z = ground
    const b = ballAt(s, d.x, 6, 14)
    if (b || isRunOver(s, d.x) || d.at > 60) {
      s.drops = s.drops.filter(o => o !== d)
      spray(s, 7, d.x, d.z + 6, b ? Math.sign(b.vx) * 40 : 0, 90, 100)
      if (b && !isRolled(s, b)) spend(s, b)
      continue
    }
    const k = s.kids.find(o => o.id === d.by)
    if (d.by !== null && !(k && (k.act === 'unwrap' || (k.act === 'walk' && k.then === 'unwrap')))) d.by = null
    if (d.by !== null) continue
    const one = s.kids.filter(o => o.act === 'rest' && !o.mime).sort((a, c) => Math.abs(a.x - d.x) - Math.abs(c.x - d.x))[0]
    if (!one) continue
    d.by = one.id
    walkTo(one, d.x + (one.x < d.x ? -16 : 16), 'unwrap')
  }
}

const TONES: Record<string, string> = { r: '#E0524A', w: '#FFFFFF', f: '#F2C9A5', s: '#B98A4A', t: '#8C2F28', y: '#F5C26B', n: '#A9774F', b: '#7A5A45', k: '#1C1B1A' }
const SLEIGH = ['.....ww.......', '......rrr.....', '.....wwwww....', '.....ffkfk....', '.sss.fwwww....', 'sssssrwwwr..t.', 'sssssrrrrrr.tt', 'tttttttttttttt', '.tttttttttttt.', '..y...y...y..y', 'yyyyyyyyyyyyy.']
const DEER = ['.....b.b..', '.....bbb..', '......nnn.', '......nknN', '.nnnnnnnn.', 'nnnnnnnn..', '.nnnnnnn..']
const LEGS = [['.n.n..n.n.', 'n..n..n..n'], ['.n.n..n.n.', '..n.nn.n..']]
const known = new Map<string, Rect[]>()
const teamOf = (way: number, beat: number): Rect[] => {
  const name = `${way}${beat}`
  let out = known.get(name)
  if (!out) {
    const parts: [number, number, number, number, string][] = []
    const put = (rows: string[], left: number, top: number, nose: string) =>
      rows.forEach((row, y) => [...row].forEach((c, x) => {
        const color = c === 'N' ? nose : TONES[c]
        const last = parts[parts.length - 1]
        if (!color) return
        if (last && last[1] === top + y && last[0] + last[2] === left + x && last[4] === color) last[2] += 1
        else parts.push([left + x, top + y, 1, 1, color])
      }))
    put(SLEIGH, -19, -6, '')
    parts.push([-5, 1, 21, 1, '#7A5A45'])
    put([...DEER, ...LEGS[beat]!], -3, -4, '#1C1B1A')
    put([...DEER, ...LEGS[1 - beat]!], 9, -4, '#E0524A')
    out = boxesOf(parts.map(([x, y, w, h, c]) => [way > 0 ? x : -x - w, y, w, h, c] as const))
    known.set(name, out)
  }
  return out
}
export const drawSanta = (s: Sim): Rect[] => {
  const out: Rect[] = []
  const snap = (n: number) => Math.round(n / G) * G
  const q = s.santa
  for (const d of s.drops) {
    // a little parachute till it is down
    const top = d.isDown ? [] : ([[-4, -16, 8, 1, '#FFFFFF'], [-6, -15, 12, 2, '#FFFFFF'], [-2, -15, 4, 2, '#E0524A'], [-6, -13, 1, 5, '#B3C0D6'], [5, -13, 1, 5, '#B3C0D6']] as const)
    out.push({ key: `drop${d.id}`, x: snap(d.x), y: snap(s.h - d.z) + G, w: 0, h: 0, kids: boxesOf([...giftParts(d.kind), ...top]) })
  }
  // over what he lets go of
  if (q) out.push({ key: 'santa', x: snap(q.x), y: snap(s.h - heightOf(s, q)), w: 0, h: 0, kids: teamOf(q.way, Math.floor(q.at * 5) % 2) })
  return out
}
