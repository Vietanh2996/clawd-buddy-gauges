// A row of firs along the band, a bus stop among them and a bare tree near its far end, snow on them. Pressed, one drops what it has. Where the chat
// has words a tree dissolves, and is back after.
// Each is rooted in the earth and stands behind what lies on it: that may bury the foot of it or lay it bare, not lift it.
import { merged } from './fit'
import { G, depthAt, heap, radius, spray, type Area, type Rect, type Sim } from './snow-sim'

/** what a tree has been through, in seconds left of it: cut clean through, burning, felled; hop: px off the ground;
 * lean: how far its top is out of the straight; stuck: what is in it, till when */
type Stuck = { kind: 'star' | 'arrow' | 'dot'; x: number; z: number; color: string; till: number }
type Woody = { shook: number; cut: number; burn: number; fell: number; hop: number; lean: number; stuck: Stuck[] }
const whole = (): Woody => ({ shook: 0, cut: 0, burn: 0, fell: 0, hop: 0, lean: 0, stuck: [] })
/** a fir: where, which of the sizes, how much of it is there (0 to 1) */
export type Fir = Woody & { x: number; size: number; up: number; isCrowded: boolean }
type Post = Woody & { up: number; isCrowded: boolean }
/** lamp, shelter: the bus stop; gone: seconds till there is a treasure on its stand again; dark: till there is a new bulb;
 * glow: it is lit till then, by day too */
export type Trunk = Woody & { firs: Fir[]; wide: number; up: number; isCrowded: boolean; next: number; lamp: Post; shelter: Post; gone: number; dark: number; glow: number }
export const createTrunk = (): Trunk => ({ lamp: { up: 1, isCrowded: false, ...whole() }, shelter: { up: 1, isCrowded: false, ...whole() }, gone: 0, dark: 0, glow: 0, firs: [], wide: 0, up: 1, isCrowded: false, next: 4, ...whole() })

const clamp = (n: number) => Math.min(1, Math.max(0, n))
const TALL = 58
const HALF = 26
/** how high its foot is, over the bottom of it all: a little under where the ground lies at first */
const ROOT = 4
/** the band's right end, where the big Clawd stands, in front of all this */
export const PERCH = 92
/** where it stands, or null where there is no room for one */
export const trunkAt = (s: Sim) => (s.w < 340 ? null : Math.round((s.w - PERCH - 34) / G) * G)

// The bus stop: a street lamp whose arm reaches out over the shelter and past it, over the stand with the treasure. It is there
// from the first and stands with the trees, behind the snow and all that goes on in it; what burns or blows down a tree does the
// same to this.
const LAMP = 52 // art pixels, as tall as it is, and where its things are from the foot of it, in px
export const STOP = { shelter: 34, loot: 76, bulb: 94, arm: ROOT + 100, stand: ROOT + 14 }
/** the foot of the lamp, or null where there is no room */
export const lampAt = (s: Sim) => (s.w < 420 || s.h < 116 ? null : Math.round((s.w - 54 - Math.min(330, s.w * 0.45) - STOP.loot) / G) * G)
/** all of it is there and in order, the treasure on its stand */
export const isStopReady = (s: Sim) => {
  const { lamp, shelter, gone, dark } = s.trunk
  return lampAt(s) !== null && !gone && !dark && [lamp, shelter].every(o => o.up === 1 && !o.isCrowded && !o.cut && !o.burn && !o.fell)
}
const posts = (s: Sim): { o: Post; x: number; tall: number }[] => {
  const x = lampAt(s)
  return x === null ? [] : [{ o: s.trunk.shelter, x: x + STOP.shelter, tall: 46 }, { o: s.trunk.lamp, x, tall: LAMP * G }]
}
const shakePost = (s: Sim, { o, x, tall }: { o: Woody; x: number; tall: number }) => {
  if (o.shook > 0) return
  o.shook = 0.8
  spray(s, 6, x, ROOT + tall - 4, 0, 0, 60)
}

const drop = (s: Sim, x: number, n: number) => {
  spray(s, n, x, ROOT + 26 + Math.random() * 10, 0, 0, 60)
  // (shaken over and over it has no more to give, or there would be a hill round every one)
  if (n > 2 && depthAt(s, x) < 12) heap(s, x, 24, n * 14)
}
export const shake = (s: Sim) => {
  const x = trunkAt(s)
  const q = s.trunk
  if (x === null || q.shook > 0) return
  q.shook = 0.8
  drop(s, x, 12)
}
// art pixels: how tall each size is
const FIRS = [17, 22, 27]
/** the firs of a field this wide: some way apart, no two neighbours alike, none where the big tree is */
export const firsOf = (s: Sim): Fir[] => {
  const q = s.trunk
  if (q.wide !== s.w) {
    q.wide = s.w
    const from = 34
    const to = (trunkAt(s) ?? s.w) - 62
    const n = Math.min(7, Math.floor((to - from) / 125) + 1)
    const lamp = lampAt(s)
    q.firs = Array.from({ length: Math.max(0, n) }, (_, i) => ({ x: Math.round((from + ((to - from) * i) / Math.max(1, n - 1) + (i && i < n - 1 ? ((i * 37) % 41) - 20 : 0)) / G) * G, size: (i * 2 + 1) % 3, up: 1, isCrowded: false, ...whole() })).filter(f => lamp === null || f.x < lamp - 24 || f.x > lamp + STOP.bulb + 26)
  }
  return q.firs
}
const shakeFir = (s: Sim, f: Fir) => {
  if (f.shook > 0) return
  f.shook = 0.8
  drop(s, f.x, 8)
}
/** whatever stands from `lo` to `hi`. @param isSoft they keep their snow */
export const shakeTrees = (s: Sim, lo: number, hi: number, isSoft = false) => {
  if (isSoft) {
    for (const { o, x } of woods(s)) if (x > lo && x <= hi && !o.shook) (o.shook = 0.5), spray(s, 2, x, ROOT + 30, 0, 0, 60)
    return
  }
  for (const f of firsOf(s)) if (f.x > lo && f.x <= hi) shakeFir(s, f)
  for (const p of posts(s)) if (p.x > lo && p.x <= hi) shakePost(s, p)
  const x = trunkAt(s)
  if (x !== null && x > lo && x <= hi) shake(s)
}
const CUT = 3.4 // seconds: the top slides off, and has grown again
/** every tree there is, and what stands with them, the bare one last: where, and how tall in px */
export const woods = (s: Sim): { o: Woody; x: number; tall: number }[] => {
  const x = trunkAt(s)
  return [...firsOf(s).map(f => ({ o: f as Woody, x: f.x, tall: FIRS[f.size]! * G })), ...posts(s), ...(x === null ? [] : [{ o: s.trunk as Woody, x, tall: 48 }])]
}
/** those from `lo` to `hi` that stand as they should */
const sound = (s: Sim, lo: number, hi: number) => woods(s).filter(({ o, x }) => x > lo && x <= hi && !o.cut && !o.burn && !o.fell)
/** clean through; @param every one in so many */
export const sliceTrees = (s: Sim, every = 1) => sound(s, 0, s.w).forEach(({ o }, i) => i % every === 0 && (o.cut = CUT))
const FELL = 5 // seconds: over, lying there, gone, and grown again
/** pulled out of the ground */
export const fellTrees = (s: Sim, lo: number, hi: number) => {
  for (const { o, x } of sound(s, lo, hi)) (o.fell = FELL), spray(s, 5, x, ROOT + 4, 0, 90, 110)
}
export const hopTrees = (s: Sim, lo: number, hi: number, high: number) => {
  for (const { o, x } of woods(s)) if (x > lo && x <= hi) o.hop = high
}
/** something stays in it a while */
export const stick = (s: Sim, i: number, kind: Stuck['kind'], z: number, color = '#C9D6E6', x = 0) => {
  const t = woods(s)[i]
  if (!t || t.o.burn || t.o.fell || t.o.stuck.length > 5) return
  t.o.stuck.push({ kind, x, z: Math.min(z, t.tall - 8), color, till: s.time + 5 + (i % 3) })
}
/** how far a tree at `x` is pushed over just now, in px at its top; `wind`: what blows, in px a second */
const pushAt = (s: Sim, x: number) => {
  let to = s.wide.wind * 0.045
  for (const q of s.wide.strikes) if (q.kind === 'wave') to -= 12 * Math.max(0, 1 - Math.abs(x - (s.w - 80 - 260 * q.t)) / 80)
  // as far from the smell as their roots let them
  for (const q of s.wide.strikes) if (q.kind === 'cloud') {
    const off = x - (s.w - 80 - 135 * q.t + 55)
    if (Math.abs(off) < 110) to += (off < 0 ? -1 : 1) * 20 * (1 - Math.abs(off) / 110) + 2 * Math.sin(q.t * 30)
  }
  // to the music
  if (s.wide.always?.kind === 'notes' || s.wide.always?.kind === 'confetti') to += 5 * Math.sin(s.wide.always.t * 5 + x * 0.01)
  return to
}
const stepWood = (s: Sim, o: Woody, x: number, dt: number) => {
  o.shook = Math.max(0, o.shook - dt)
  o.cut = Math.max(0, o.cut - dt)
  o.burn = Math.max(0, o.burn - dt)
  o.fell = Math.max(0, o.fell - dt)
  o.hop = Math.max(0, o.hop - 60 * dt)
  // held up in the air by magic
  const hex = s.wide.strikes.find(q => q.kind === 'hex')
  if (hex) o.hop = Math.max(o.hop, 18 * Math.sin(Math.min(1, hex.t) * Math.PI))
  o.lean += (pushAt(s, x) - o.lean) * Math.min(1, 7 * dt)
  if (o.stuck.length) o.stuck = o.burn || o.fell ? [] : o.stuck.filter(q => q.till > s.time)
}
/** all of a tree that shows, for the drawing behind to know when there is anything new */
export const signOf = (o: Woody & { up: number }) => [o.up, o.shook, o.cut, o.burn, o.fell, Math.round(o.hop / G), Math.round(o.lean), o.stuck.length]
/** the same of the bus stop */
export const signOfStop = (s: Sim) => [signOf(s.trunk.lamp), signOf(s.trunk.shelter), s.trunk.gone > 0, s.trunk.dark > 0.2, isShining(s)]
const BURN = 9 // seconds: stripped, in flames, down, ashes, and grown again
/** the needles are off them at once, and what is left burns down */
export const burnTrees = (s: Sim, lo: number, hi: number) => {
  for (const { o } of sound(s, lo, hi)) o.burn = BURN
}
const firAt = (s: Sim, x: number, z: number) => firsOf(s).find(f => f.up > 0.9 && !f.burn && !f.fell && Math.abs(x - f.x) < 12 && z - ROOT > 22 && z - ROOT < FIRS[f.size]! * G)
/** a press on its crown */
export const pokeTrunk = (s: Sim, x: number, z: number): boolean => {
  const post = posts(s).find(p => p.o.up > 0.9 && !p.o.burn && !p.o.fell && z - ROOT > 22 && z - ROOT < p.tall && Math.abs(x - p.x) < (p.o === s.trunk.lamp ? 6 : 26))
  if (post) return shakePost(s, post), true
  const fir = firAt(s, x, z)
  if (fir) return shakeFir(s, fir), true
  const at = trunkAt(s)
  if (at === null || s.trunk.up < 0.9 || s.trunk.burn || s.trunk.fell) return false
  const up = z - ROOT
  if (Math.abs(x - at) > HALF || up < 22 || up > TALL + 4) return false
  shake(s)
  return true
}

export const stepTrunk = (s: Sim, dt: number) => {
  const q = s.trunk
  for (const f of firsOf(s)) {
    // the Christmas tree wants the place to itself
    f.up = clamp(f.up + (f.isCrowded || (s.tree && Math.abs(s.tree.x - f.x) < 44) ? -3 : 1.5) * dt)
    stepWood(s, f, f.x, dt)
  }
  for (const b of s.balls) if (b.on === null && b.id !== s.held && !b.isGrounded && Math.hypot(b.vx, b.vz) > 120) {
    const f = firAt(s, b.x, b.z)
    if (f) shakeFir(s, f)
  }
  q.gone = Math.max(0, q.gone - dt)
  q.dark = Math.max(0, q.dark - dt)
  for (const { o, x } of posts(s)) (o.up = clamp(o.up + (o.isCrowded ? -3 : 1.5) * dt)), stepWood(s, o, x, dt)
  const x = trunkAt(s)
  if (x === null) return
  q.up = clamp(q.up + (q.isCrowded ? -3 : 1.5) * dt)
  stepWood(s, q, x, dt)
  if (s.time > q.next) {
    q.next = s.time + 3 + Math.random() * 7
    // (no more snow where it lies deep already, or it would pile up there for ever)
    if (q.up === 1 && !q.burn && !q.fell && depthAt(s, x) < Math.min(30, s.want[x]! + 2)) drop(s, x, 1)
  }
  const ground = ROOT
  if (q.up === 1 && s.balls.some(b => b.on === null && b.id !== s.held && !b.isGrounded && Math.abs(b.x - x) < HALF && b.z - ground > 22 && b.z - ground < TALL + radius(b))) shake(s)
}

// ---------------------------------------------------------------- how it looks

type Part = readonly [x: number, y: number, w: number, h: number, color: string]
const BARK = '#7a5a45'
const DARK = '#5a4030'
const bare = (): Part[] => {
  const parts: Part[] = [[-2, -16, 3, 16 + ROOT / G, BARK], [0, -16, 1, 16 + ROOT / G, DARK], [-1, -22, 2, 6, BARK]]
  const limb = (x: number, y: number, way: number, long: number) => {
    for (let i = 0; i < long; i += 2) {
      const wide = Math.min(2, long - i)
      const [px, py] = [way > 0 ? x + i : x - i - wide + 1, y - Math.round(i * 0.7)]
      parts.push([px, py, wide, 2, BARK], [px, py - 1, wide, 1, '#ffffff'])
    }
  }
  limb(-3, -13, -1, 9)
  limb(1, -11, 1, 10)
  limb(-2, -18, -1, 7)
  limb(1, -17, 1, 8)
  limb(-1, -23, -1, 4)
  limb(1, -23, 1, 4)
  limb(-8, -16, -1, 4)
  limb(7, -15, 1, 5)
  parts.push([-2, -23, 4, 1, '#ffffff'])
  return parts
}
// tiers of boughs, wider and wider, snow lying on each
const fir = (tall: number): Part[] => {
  const parts: Part[] = [[-1, -3, 2, 3 + ROOT / G, DARK]]
  const boughs = tall - 3
  const tier = 5
  // (few boxes: there are many of these, and each is drawn anew every frame)
  for (let i = 0; i < boughs; i += tier) {
    const half = 1 + i / tier
    const y = i - tall
    const rest = Math.min(tier, boughs - i)
    parts.push([-half, y, half * 2, 1, '#ffffff'], [-half - 2, y + 1, half * 2 + 4, 2, '#35644e'], [-half - 2, y + 1, half * 2 + 1, 1, '#ffffff'])
    if (rest > 3) parts.push([-half - 4, y + 3, half * 2 + 8, rest - 3, '#264a3c'], [-half - 4, y + 3, 3, 1, '#e3e8f0'])
  }
  return parts
}
const asRects = (parts: Part[]): Rect[] => merged(parts.map(([x, y, w, h, color], i) => ({ key: `${i}`, x: x * G, y: y * G, w: w * G, h: h * G, color })))
const firs: Rect[][] = []
// pixel by pixel, in no order to be seen
const dissolved = (all: Rect[], up: number) => (up === 1 ? all : all.filter((_, i) => ((i * 61) % 97) / 97 < up))
const hides = (texts: Area[], x: number, half: number, ground: number, tall: number) => texts.some(t => t.x < x + half + 6 && t.x + t.w > x - half - 6 && t.z < ground + tall + 4 && t.z + t.h > ground)
// the part over `line` slides down the cut and lies there a while; then it is there again, bit by bit
const sliced = (all: Rect[], line: number, cut: number): Rect[] => {
  if (cut <= 0) return all
  const t = CUT - cut
  const back = clamp((t - 2.4) / 1)
  const [low, high] = [all.filter(r => r.y >= line), all.filter(r => r.y < line)]
  if (back > 0) return [...low, ...dissolved(high, Math.max(0.01, back))]
  const slid = Math.min(1, (t / 0.9) ** 2)
  const [x, y] = [Math.round((slid * 26) / G) * G, Math.round((slid * -line * 0.8) / G) * G]
  return [...low, ...dissolved(high, t < 1.7 ? 1 : Math.max(0.01, 1 - (t - 1.7) / 0.7)).map(r => ({ ...r, x: r.x + x, y: r.y + y }))]
}
// black, with what is left of its boughs; `all` is what it was
const FLAMES = ['#E0524A', '#F2A33A', '#FFF1B8']
const charred = (tall: number, isWide: boolean): Rect[] => {
  const out: Rect[] = []
  for (let y = 0; y < tall; y += 2) out.push({ key: `c${y}`, x: isWide && y < tall * 0.7 ? -4 : -2, y: -(y + 2) * G, w: isWide && y < tall * 0.7 ? 8 : 4, h: 2 * G, color: y % 8 === 4 ? '#3A2A22' : '#211C19' })
  for (let i = 1, y = 7; y < tall - 3; y += 4, i++) out.push({ key: `t${y}`, x: i % 2 ? 2 : -2 - (tall - y) * 0.5 - 2, y: -y * G, w: Math.round((tall - y) * 0.5) + 2, h: G, color: '#211C19' })
  return out
}
const burnt = (all: Rect[], tall: number, isWide: boolean, burn: number, seed: number): Rect[] => {
  const t = BURN - burn
  if (t > 7) return dissolved(all, Math.max(0.01, (t - 7) / 2))
  const out: Rect[] = []
  const black = charred(tall, isWide)
  const fall = clamp((t - 3) / 0.7) ** 2
  if (t < 3.9) {
    // every other one goes over, the rest come down where they stand
    if (seed % 2) for (const r of black) {
      const [up, a] = [-r.y, fall * 1.45]
      if (fall < 1 || up < tall * G) out.push({ ...r, x: Math.round((r.x * Math.cos(a) + up * Math.sin(a)) / G) * G, y: Math.round((-up * Math.cos(a)) / G) * G })
    }
    else out.push(...black.filter(r => -r.y <= tall * G * (1 - fall) + 4))
  }
  // off with the needles, along with the wind
  if (t < 0.5) out.push(...dissolved(all, 1 - t / 0.5).map(r => ({ ...r, x: r.x + Math.round((t * t * 260 * (0.4 + -r.y / 60)) / G) * G })))
  if (t > 0.15 && t < 3.6) for (let i = 0; i < 7; i++) {
    const at = (i / 7) * tall * G * (1 - fall)
    const lean = seed % 2 ? fall * at * 1.2 : 0
    const long = (5 + 9 * Math.abs(Math.sin(t * 11 + i * 2 + seed))) * (t > 3 ? 1 - (t - 3) : 1)
    const x = (i % 2 ? 1 : -1) * (3 + ((i * 5) % 6)) + lean
    if (long > 2) out.push({ key: `a${i}`, x: Math.round((x - 4) / G) * G, y: Math.round((-at * (1 - fall * 0.8) - long) / G) * G, w: 8, h: Math.round(long / G) * G, color: FLAMES[i % 2]! }, { key: `b${i}`, x: Math.round((x - 2) / G) * G, y: Math.round((-at * (1 - fall * 0.8) - long * 0.5) / G) * G, w: 4, h: Math.round((long * 0.5) / G) * G || G, color: FLAMES[2]! })
  }
  // ashes, and smoke from them
  if (t > 3.2) {
    const x = seed % 2 ? 8 : 0
    const n = t > 6.4 ? 1 : 3
    for (let i = 0; i < n; i++) out.push({ key: `h${i}`, x: x - (14 - i * 5), y: -(i + 3) * G, w: (14 - i * 5) * 2, h: G, color: ['#5E5955', '#77716B', '#8D8781'][i]! })
    if (t < 6.6) for (let i = 0; i < 4; i++) {
      const u = (t * 0.5 + i / 4) % 1
      const wide = 2 + Math.round(u * 4)
      out.push({ key: `m${i}`, x: x + Math.round((Math.sin(t * 2 + i * 2) * 5) / G) * G - wide, y: Math.round((-10 - u * 52) / G) * G, w: wide * 2, h: wide + 2, color: u < 0.5 ? '#6E6964' : '#54504D' })
    }
  }
  return out
}
// over it goes, away from him, and lies there
const felled = (all: Rect[], left: number): Rect[] => {
  const t = FELL - left
  if (t > 4) return dissolved(all, Math.max(0.01, t - 4))
  const u = Math.min(1, t / 0.6) ** 2
  const a = (Math.PI / 2) * (u - (t > 0.6 && t < 0.9 ? 0.09 * Math.sin(((t - 0.6) / 0.3) * Math.PI) : 0))
  const seen = t > 3.2 ? dissolved(all, Math.max(0.01, 1 - (t - 3.2) / 0.8)) : all
  return seen.map(r => {
    const [cx, up] = [r.x + r.w / 2, -r.y - r.h / 2]
    const [w, h] = a > Math.PI / 4 ? [r.h, r.w] : [r.w, r.h]
    const [x, z] = [cx * Math.cos(a) - up * Math.sin(a), Math.max(h / 2 - 4, up * Math.cos(a) + cx * Math.sin(a) + 14 * u)]
    return { ...r, x: Math.round((x - w / 2) / G) * G, y: Math.round((-z - h / 2) / G) * G, w, h }
  })
}
const stuckIn = (o: Woody): Rect[] => o.stuck.flatMap((q, i): Rect[] => {
  const at = (x: number, z: number, w: number, h: number, color: string, k: number): Rect => ({ key: `q${i}${k}`, x: q.x + x, y: -q.z - z - h, w, h, color })
  if (q.kind === 'star') return [at(-4, 0, 10, 2, q.color, 0), at(0, -4, 2, 10, q.color, 1), at(0, 0, 2, 2, '#3D3D3A', 2)]
  if (q.kind === 'arrow') return [at(0, 0, 4, 2, '#7A5A45', 0), at(4, 2, 4, 2, '#7A5A45', 1), at(8, 4, 4, 2, '#7A5A45', 2), at(12, 6, 4, 4, '#A07CC8', 3)]
  return [at(-2, 0, 6, 4, q.color, 0), at(0, -4, 2, 4, q.color, 1)]
})
/** as it stands now. @param all as it should; @param tall art pixels; @param line where a cut goes through, from its foot */
const asItIs = (all: Rect[], o: Woody & { up: number }, tall: number, line: number, isWide: boolean, seed: number): Rect[] => {
  let out = o.burn ? dissolved(burnt(all, isWide ? 24 : tall, isWide, o.burn, seed), o.up) : o.fell ? dissolved(felled(all, o.fell), o.up) : sliced(dissolved(all, o.up), line, o.cut)
  if (o.stuck.length && o.up > 0.9) out = [...out, ...stuckIn(o)]
  const sway = o.shook > 0 ? Math.round(Math.sin(o.shook * 30)) * G : 0
  if (!sway && Math.abs(o.lean) < 1) return out
  return out.map(r => {
    const up = Math.max(0, -r.y - r.h / 2) / (tall * G)
    const off = (r.y < (isWide ? -30 : -20) ? sway : 0) + Math.round((o.lean * up ** 1.4) / G) * G
    return off ? { ...r, x: r.x + off } : r
  })
}
// ---------------------------------------------------------------- the bus stop

const POLE = '#6B7384'
const IRON = '#4A5160'
const NAVY = '#3B4E86'
const PANE = '#4F6380'
const isShining = (s: Sim) => !s.trunk.dark && !s.trunk.lamp.burn && !s.trunk.lamp.fell && (s.isNight || s.time < s.trunk.glow)
// (in two lengths each: a cut goes through between them)
const lampOf = (isOn: boolean, isBroken: boolean): Part[] => [
  [-1, -20, 2, 20 + ROOT / G, POLE], [0, -20, 1, 20 + ROOT / G, IRON], [-2, -3, 4, 3, IRON],
  [-1, -50, 2, 30, POLE], [0, -50, 1, 30, IRON],
  // the arm, a brace under it, snow on it, and the lamp at the end
  [-1, -LAMP, 52, 2, POLE], [1, -LAMP + 1, 50, 1, IRON], [1, -48, 2, 1, POLE], [3, -49, 3, 1, POLE], [6, -50, 3, 1, POLE],
  [0, -LAMP - 1, 14, 1, '#ffffff'], [17, -LAMP - 1, 12, 1, '#ffffff'], [44, -LAMP - 1, 6, 1, '#ffffff'],
  [42, -50, 10, 1, IRON], [43, -49, 8, 1, IRON],
  ...(isBroken ? [[44, -48, 1, 1, '#8A8F98'], [48, -48, 2, 1, '#8A8F98']] as Part[] : [[44, -48, 6, 1, isOn ? '#FFF1B8' : '#C9D6E6']] as Part[]),
  ...(isOn ? [[43, -47, 8, 1, '#F2C14E'], [41, -47, 1, 1, '#F2C14E'], [52, -47, 1, 1, '#F2C14E']] as Part[] : []),
  // the sign: a bus
  [-10, -36, 9, 9, NAVY], [-10, -37, 9, 1, '#ffffff'], [-9, -34, 7, 5, '#ffffff'], [-8, -33, 2, 2, NAVY], [-5, -33, 2, 2, NAVY], [-8, -29, 1, 1, '#ffffff'], [-4, -29, 1, 1, '#ffffff'],
]
const shelterOf = (): Part[] => [
  [-11, -20, 10, 10, PANE], [1, -20, 10, 10, PANE], [-11, -10, 10, 3, PANE], [1, -10, 10, 3, PANE], [-9, -18, 1, 5, '#8FA6C4'], [-7, -18, 1, 3, '#8FA6C4'], [4, -18, 1, 5, '#8FA6C4'],
  [-12, -20, 1, 10, POLE], [-12, -10, 1, 10 + ROOT / G, POLE], [11, -20, 1, 10, POLE], [11, -10, 1, 10 + ROOT / G, POLE], [-1, -20, 2, 10, POLE], [-1, -10, 2, 3, POLE],
  [-9, -6, 18, 1, '#A9794F'], [-9, -5, 18, 1, BARK], [-7, -4, 1, 4 + ROOT / G, IRON], [6, -4, 1, 4 + ROOT / G, IRON],
  [-14, -22, 28, 2, NAVY], [-14, -20, 28, 1, IRON], [-13, -23, 26, 1, '#ffffff'], [-9, -24, 15, 1, '#ffffff'],
]
// what stands at its side, for all to see
const standOf = (isThere: boolean): Part[] => [
  [-5, -7, 10, 1, '#C9D6E6'], [-4, -6, 8, 6 + ROOT / G, '#8A8F98'], [2, -6, 2, 6 + ROOT / G, POLE], [-5, -1, 10, 1 + ROOT / G, POLE],
  ...(isThere ? [[-1, -11, 2, 1, '#F2C14E'], [-2, -10, 4, 1, '#F2C14E'], [-1, -10, 1, 1, '#ffffff'], [0, -10, 1, 1, '#6A9BCC'], [-1, -9, 2, 1, '#F2C14E'], [-2, -8, 4, 1, '#F2A33A']] as Part[] : []),
]
// they do not burn down: they stand there black, the lamp bent over, with fire at them and then smoke, till all is made new
const scorched = (all: Rect[], tall: number, burn: number): Rect[] => {
  const t = BURN - burn
  if (t > 7) return dissolved(all, Math.max(0.01, (t - 7) / 2))
  const bend = 18 * clamp((t - 0.6) / 1.2) ** 2
  // (in short pieces, or the bend would come apart)
  const short = all.filter(r => r.color !== '#ffffff' && !(t > 0.3 && (r.color === PANE || r.color === '#8FA6C4'))).flatMap(r =>
    r.h > 16 ? Array.from({ length: Math.ceil(r.h / 12) }, (_, i) => ({ ...r, key: `${r.key}s${i}`, y: r.y + i * 12, h: Math.min(12, r.h - i * 12) }))
    : r.w > 40 ? Array.from({ length: Math.ceil(r.w / 16) }, (_, i) => ({ ...r, key: `${r.key}s${i}`, x: r.x + i * 16, w: Math.min(16, r.w - i * 16) })) : [r])
  const out = short.map((r, i) => {
    const up = Math.max(0, -r.y - r.h / 2) / (tall * G)
    const sag = tall > 40 && up > 0.85 ? Math.max(0, r.x) * 0.012 * bend : 0
    return { ...r, x: r.x + Math.round((bend * up ** 2) / G) * G, y: r.y + Math.round((bend * 0.2 * up ** 3 + sag) / G) * G, color: i % 3 ? '#211C19' : '#3A2A22' }
  })
  const [lo, hi] = [Math.min(...all.map(r => r.x)), Math.max(...all.map(r => r.x + r.w))]
  if (t > 0.1 && t < 3.8) for (let i = 0; i < 6; i++) {
    const long = (6 + 10 * Math.abs(Math.sin(t * 11 + i * 2))) * Math.min(1, 3.8 - t)
    const x = Math.round((lo + ((i + 0.5) / 6) * (hi - lo) * (tall > 40 ? 0.12 : 1)) / G) * G
    const y = Math.round((-(i % 3) * (tall > 40 ? 16 : 7) - long) / G) * G
    if (long > 3) out.push({ key: `a${i}`, x: x - 4, y, w: 8, h: Math.round(long / G) * G, color: FLAMES[i % 2]! }, { key: `b${i}`, x: x - 2, y: y + Math.round(long / 2 / G) * G, w: 4, h: Math.round(long / 2 / G) * G || G, color: FLAMES[2]! })
  }
  if (t > 3 && t < 6.6) for (let i = 0; i < 4; i++) {
    const u = (t * 0.5 + i / 4) % 1
    const wide = 2 + Math.round(u * 4)
    out.push({ key: `m${i}`, x: Math.round((Math.sin(t * 2 + i * 2) * 5) / G) * G - wide, y: Math.round((-14 - u * 52) / G) * G, w: wide * 2, h: wide + 2, color: u < 0.5 ? '#6E6964' : '#54504D' })
  }
  return out
}
// blown down: it folds over to the left, flat on the ground, and is put up again
const folded = (all: Rect[], left: number): Rect[] => {
  const t = FELL - left
  if (t > 4) return dissolved(all, Math.max(0.01, t - 4))
  const u = Math.min(1, t / 0.5) ** 2
  const seen = t > 3.2 ? dissolved(all, Math.max(0.01, 1 - (t - 3.2) / 0.8)) : all
  return seen.map(r => {
    const h = r.h > G ? Math.max(G, Math.round((r.h * (1 - 0.8 * u)) / G) * G) : G
    const up = -r.y - r.h
    return { ...r, x: r.x + Math.round((up * -1.1 * u) / G) * G, y: Math.round((-up * (1 - 0.8 * u)) / G) * G - h, h }
  })
}
const built = new Map<string, Rect[]>()
const madeOf = (name: string, parts: () => Part[]) => built.get(name) ?? (built.set(name, asRects(parts())), built.get(name)!)
const drawStop = (s: Sim, texts: Area[]): Rect[] => {
  const x = lampAt(s)
  if (x === null) return []
  const { lamp, shelter, gone, dark } = s.trunk
  lamp.isCrowded = hides(texts, x - 5, 7, ROOT, LAMP * G) || hides(texts, x + 50, 54, STOP.arm - 8, 12)
  shelter.isCrowded = hides(texts, x + STOP.shelter + 12, 42, ROOT, 48)
  const one = (key: string, all: Rect[], o: Post, at: number, tall: number, line: number): Rect[] =>
    o.up === 0 ? [] : [{ key, x: at, y: s.h - ROOT - Math.round(o.hop / G) * G, w: 0, h: 0, kids: o.burn ? dissolved(scorched(all, tall, o.burn), o.up) : o.fell && key === 'shelter' ? dissolved(folded(all, o.fell), o.up) : asItIs(all, o, tall, line, true, 0) }]
  const isOn = isShining(s)
  const isBroken = dark > 0.2
  const isThere = gone === 0
  return [
    ...one('shelter', madeOf('shelter', shelterOf), shelter, x + STOP.shelter, 23, -20),
    // (of stone: only fire marks it)
    ...one('stand', madeOf(`stand${isThere}`, () => standOf(isThere)), { ...shelter, cut: 0, fell: 0, lean: 0, shook: 0, stuck: [] }, x + STOP.loot, 12, -99),
    ...one('lamp', madeOf(`lamp${isOn}${isBroken}`, () => lampOf(isOn, isBroken)), lamp, x, LAMP, -40),
  ]
}

let tree: Rect[] | undefined
/** behind all the rest; takes note of the words it would cover */
export const drawTrunk = (s: Sim, texts: Area[]): Rect[] => {
  const out: Rect[] = drawStop(s, texts)
  firsOf(s).forEach((f, i) => {
    const ground = ROOT
    f.isCrowded = hides(texts, f.x, 14, ground, FIRS[f.size]! * G)
    if (f.up === 0) return
    const all = (firs[f.size] ??= asRects(fir(FIRS[f.size]!)))
    out.push({ key: `fir${i}`, x: f.x, y: s.h - ground - Math.round(f.hop / G) * G, w: 0, h: 0, kids: asItIs(all, f, FIRS[f.size]!, -FIRS[f.size]!, false, i) })
  })
  const x = trunkAt(s)
  if (x === null) return out
  const q = s.trunk
  const ground = ROOT
  q.isCrowded = hides(texts, x, HALF, ground, TALL)
  if (q.up > 0) {
    tree ??= asRects(bare())
    const kids = asItIs(tree, q, 24, -26, true, 1)
    out.push({ key: 'trunk', x, y: s.h - ground - Math.round(q.hop / G) * G, w: 0, h: 0, kids })
  }
  return out
}
