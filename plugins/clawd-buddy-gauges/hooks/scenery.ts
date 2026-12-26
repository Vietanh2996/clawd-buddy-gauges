// A row of firs along the band and a bare tree near its far end, snow on them. Pressed, one drops what it has. Where the chat
// has words a tree dissolves, and is back after.
// Each is rooted in the earth and stands behind what lies on it: that may bury the foot of it or lay it bare, not lift it.
import { merged } from './fit'
import { G, depthAt, heap, radius, spray, type Area, type Rect, type Sim } from './snow-sim'

/** a fir: where, which of the sizes, how much of it is there (0 to 1) */
export type Fir = { x: number; size: number; up: number; isCrowded: boolean; shook: number }
export type Trunk = { firs: Fir[]; wide: number; up: number; isCrowded: boolean; shook: number; next: number }
export const createTrunk = (): Trunk => ({ firs: [], wide: 0, up: 1, isCrowded: false, shook: 0, next: 4 })

const clamp = (n: number) => Math.min(1, Math.max(0, n))
const TALL = 58
const HALF = 26
/** how high its foot is, over the bottom of it all: a little under where the ground lies at first */
const ROOT = 4
/** the band's right end, where the big Clawd stands, in front of all this */
export const PERCH = 92
/** where it stands, or null where there is no room for one */
export const trunkAt = (s: Sim) => (s.w < 340 ? null : Math.round((s.w - PERCH - 34) / G) * G)

const drop = (s: Sim, x: number, n: number) => {
  spray(s, n, x, ROOT + 26 + Math.random() * 10, 0, 0, 60)
  if (n > 2) heap(s, x, 24, n * 14)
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
    q.firs = Array.from({ length: Math.max(0, n) }, (_, i) => ({ x: Math.round((from + ((to - from) * i) / Math.max(1, n - 1) + (i && i < n - 1 ? ((i * 37) % 41) - 20 : 0)) / G) * G, size: (i * 2 + 1) % 3, up: 1, isCrowded: false, shook: 0 }))
  }
  return q.firs
}
const shakeFir = (s: Sim, f: Fir) => {
  if (f.shook > 0) return
  f.shook = 0.8
  drop(s, f.x, 8)
}
const firAt = (s: Sim, x: number, z: number) => firsOf(s).find(f => f.up > 0.9 && Math.abs(x - f.x) < 12 && z - ROOT > 22 && z - ROOT < FIRS[f.size]! * G)
/** a press on its crown */
export const pokeTrunk = (s: Sim, x: number, z: number): boolean => {
  const fir = firAt(s, x, z)
  if (fir) return shakeFir(s, fir), true
  const at = trunkAt(s)
  if (at === null || s.trunk.up < 0.9) return false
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
    f.shook = Math.max(0, f.shook - dt)
  }
  for (const b of s.balls) if (b.on === null && b.id !== s.held && !b.isGrounded && Math.hypot(b.vx, b.vz) > 120) {
    const f = firAt(s, b.x, b.z)
    if (f) shakeFir(s, f)
  }
  const x = trunkAt(s)
  if (x === null) return
  q.up = clamp(q.up + (q.isCrowded ? -3 : 1.5) * dt)
  q.shook = Math.max(0, q.shook - dt)
  if (s.time > q.next) {
    q.next = s.time + 3 + Math.random() * 7
    // (no more snow where it lies deep already, or it would pile up there for ever)
    if (q.up === 1 && depthAt(s, x) < Math.min(30, s.want[x]! + 2)) drop(s, x, 1)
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
let tree: Rect[] | undefined
/** behind all the rest; takes note of the words it would cover */
export const drawTrunk = (s: Sim, texts: Area[]): Rect[] => {
  const out: Rect[] = []
  firsOf(s).forEach((f, i) => {
    const ground = ROOT
    f.isCrowded = hides(texts, f.x, 14, ground, FIRS[f.size]! * G)
    if (f.up === 0) return
    const sway = f.shook > 0 ? Math.round(Math.sin(f.shook * 30)) * G : 0
    const all = (firs[f.size] ??= asRects(fir(FIRS[f.size]!)))
    out.push({ key: `fir${i}`, x: f.x, y: s.h - ground, w: 0, h: 0, kids: dissolved(all, f.up).map(r => (sway && r.y < -20 ? { ...r, x: r.x + sway } : r)) })
  })
  const x = trunkAt(s)
  if (x === null) return out
  const q = s.trunk
  const ground = ROOT
  q.isCrowded = hides(texts, x, HALF, ground, TALL)
  if (q.up > 0) {
    const sway = q.shook > 0 ? Math.round(Math.sin(q.shook * 30)) * G : 0
    const kids = dissolved((tree ??= asRects(bare())), q.up).map(r => (sway && r.y < -30 ? { ...r, x: r.x + sway } : r))
    out.push({ key: 'trunk', x, y: s.h - ground, w: 0, h: 0, kids })
  }
  return out
}
