// A tree of the season at the far end: in blossom, a palm, in its autumn colours, bare under snow. Pressed, it drops what it
// has. In winter there are firs along the band as well. Where the chat has words a tree dissolves, and is back after.
// Each is rooted in the earth and stands behind what lies on it: that may bury the foot of it or lay it bare, not lift it.
import { merged } from './fit'
import { set, spray as scatter } from './meadow-sim'
import { gamesOf } from './snow-games'
import { turn } from './snow-kids'
import type { Season } from './season'
import { G, depthAt, heap, radius, spray, type Area, type Rect, type Sim } from './snow-sim'

/** a fir: where, which of the sizes, how much of it is there (0 to 1) */
export type Fir = { x: number; size: number; up: number; isCrowded: boolean; shook: number }
export type Trunk = { firs: Fir[]; wide: number; up: number; isCrowded: boolean; shook: number; next: number; nut: { x: number; z: number; vx: number; vz: number; at: number } | null }
export const createTrunk = (): Trunk => ({ firs: [], wide: 0, up: 1, isCrowded: false, shook: 0, next: 4, nut: null })

const clamp = (n: number) => Math.min(1, Math.max(0, n))
const TALL = 58
const HALF = 26
/** how high its foot is, over the bottom of it all: a little under where the ground lies at first */
const ROOT: Record<Season, number> = { winter: 10, spring: 4, summer: 8, autumn: 6 }
/** where it stands, or null where there is no room for one */
export const trunkAt = (s: Sim) => (s.w < 320 ? null : Math.round((s.w - 96) / G) * G)

const BLOSSOM = ['#fbe3ec', '#f2b8cb', '#db8faa']
const FALLEN = ['#e8b33a', '#d98a3d', '#c9682f', '#b8382e']

const drop = (s: Sim, x: number, n: number) => {
  const z = 26 + Math.random() * 10
  if (s.season === 'winter') {
    spray(s, n, x, ROOT.winter + z, 0, 0, 60)
    if (n > 2) heap(s, x, 24, n * 14)
  } else if (s.season !== 'summer') {
    const m = gamesOf(s)
    for (let i = 0; i < n; i++) scatter(m, 1, x + (Math.random() - 0.5) * 40, z, s.season === 'spring' ? BLOSSOM : [FALLEN[i % FALLEN.length]!], 20)
    if (s.season === 'autumn' && n > 2) heap(s, x, 30, n * 9)
  }
}
export const shake = (s: Sim) => {
  const x = trunkAt(s)
  const q = s.trunk
  if (x === null || q.shook > 0) return
  q.shook = 0.8
  drop(s, x, 12)
  if (s.season === 'summer' && !q.nut) q.nut = { x: x - 10 * G, z: 38, vx: -14, vz: 0, at: 0 }
}
// art pixels: how tall each size is
const FIRS = [17, 22, 27]
/** the firs of a field this wide: some way apart, no two neighbours alike, none where the big tree is */
export const firsOf = (s: Sim): Fir[] => {
  const q = s.trunk
  if (s.season !== 'winter') return []
  if (q.wide !== s.w) {
    q.wide = s.w
    const from = 34
    const to = (trunkAt(s) ?? s.w) - 62
    const n = Math.min(7, Math.floor((to - from) / 125) + 1)
    q.firs = Array.from({ length: Math.max(0, n) }, (_, i) => ({ x: Math.round((from + ((to - from) * i) / Math.max(1, n - 1) + (i && i < n - 1 ? ((i * 37) % 41) - 20 : 0)) / G) * G, size: (i * 2 + 1) % 3, up: 1, isCrowded: false, shook: 0 }))
    if (trunkAt(s) !== null) q.firs.push({ x: s.w - 36, size: 0, up: 1, isCrowded: false, shook: 0 })
  }
  return q.firs
}
const shakeFir = (s: Sim, f: Fir) => {
  if (f.shook > 0) return
  f.shook = 0.8
  drop(s, f.x, 8)
}
const firAt = (s: Sim, x: number, z: number) => firsOf(s).find(f => f.up > 0.9 && Math.abs(x - f.x) < 12 && z - ROOT.winter > 22 && z - ROOT.winter < FIRS[f.size]! * G)
/** a press on its crown */
export const pokeTrunk = (s: Sim, x: number, z: number): boolean => {
  const fir = firAt(s, x, z)
  if (fir) return shakeFir(s, fir), true
  const at = trunkAt(s)
  if (at === null || s.trunk.up < 0.9) return false
  const up = z - ROOT[s.season]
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
    if (q.up === 1 && (s.season !== 'winter' || depthAt(s, x) < Math.min(30, s.want[x]! + 2))) drop(s, x, 1)
  }
  const ground = ROOT[s.season]
  if (q.up === 1 && s.season === 'winter' && s.balls.some(b => b.on === null && b.id !== s.held && !b.isGrounded && Math.abs(b.x - x) < HALF && b.z - ground > 22 && b.z - ground < TALL + radius(b))) shake(s)
  const n = q.nut
  if (!n) return
  n.at += dt
  n.vz -= 620 * dt
  n.x += n.vx * dt
  n.z += n.vz * dt
  const isFast = n.vz < -120
  // on somebody's head
  if (isFast && n.z < 22) {
    const m = s.games
    const hit = s.kids.find(k => Math.abs(k.x - n.x) < 12 && (k.act === 'rest' || k.act === 'walk'))
    const other = s.away && m ? m.kids.find(k => Math.abs(k.x - n.x) < 12 && k.act !== 'fall' && k.act !== 'kite') : undefined
    if (hit) turn(hit, 'fall')
    if (other) (other.mime = null), (other.z = 0), set(other, 'fall')
    if (hit || other) (n.vz = 130), (n.vx = -50)
  }
  if (n.z < 0) {
    n.z = 0
    n.vz = isFast ? -n.vz * 0.35 : 0
    n.vx *= isFast ? 1.4 : Math.exp(-2 * dt)
  }
  if (n.at > 12 || n.x < 8) q.nut = null
}

// ---------------------------------------------------------------- how it looks

type Part = readonly [x: number, y: number, w: number, h: number, color: string]
const BARK = '#7a5a45'
const DARK = '#5a4030'
// half as wide as this, row by row from the top
const CROWN = [4, 6, 8, 10, 11, 12, 12, 13, 13, 12, 12, 10, 8]
const leafy = (tones: string[]): Part[] => {
  const parts: Part[] = [[-2, -15, 3, 18, BARK], [0, -15, 1, 18, DARK], [-6, -17, 1, 3, BARK], [-5, -15, 3, 1, BARK], [4, -18, 1, 3, BARK], [1, -15, 3, 1, BARK]]
  const [light, body, shade] = tones as [string, string, string]
  CROWN.forEach((half, i) => {
    const y = i - 28
    parts.push([-half, y, half * 2, 1, body])
    if (i < 8) parts.push([-half + 1, y, Math.max(2, Math.round(half * 0.8)), 1, light])
    if (i > 3) parts.push([half - Math.round(half * 0.5), y, Math.round(half * 0.5), 1, shade])
  })
  // tufts, here and there
  for (let i = 0; i < 26; i++) {
    const row = 1 + ((i * 7) % 11)
    const half = CROWN[row]! - 2
    parts.push([((i * 11) % (half * 2)) - half, row - 28, 2, 1, tones[(i * 5) % tones.length]!])
  }
  return parts
}
const palm = (): Part[] => {
  const parts: Part[] = [[1, 0, 3, ROOT.summer / G, '#a9774f']]
  // leaning a little, ringed
  for (let y = 0; y < 21; y++) parts.push([Math.round(-5 * Math.sin((y / 21) * 1.4)) + 1, -y - 1, 3, 1, y % 4 === 3 ? '#7a5a45' : '#a9774f'])
  const [cx, cy] = [-3, -22]
  for (const [way, rise, long] of [[-1, 3, 12], [1, 3, 12], [-1, 0.5, 14], [1, 0.5, 14], [-1, 6, 7], [1, 6, 7]] as const)
    for (let i = 0; i < long; i++) {
      const y = Math.round(cy - rise * Math.sin((i / long) * 2.4) + (i / long) ** 2 * 7)
      parts.push([cx + way * i, y, 1, 2, i % 3 ? '#4f9a4a' : '#3d7a3a'])
      if (i % 2 && i > 2) parts.push([cx + way * i, y + 2, 1, 1, '#3d7a3a'])
    }
  parts.push([-5, -21, 2, 2, DARK], [-2, -20, 2, 2, DARK], [0, -21, 2, 2, DARK])
  return parts
}
const bare = (): Part[] => {
  const parts: Part[] = [[-2, -16, 3, 16 + ROOT.winter / G, BARK], [0, -16, 1, 16 + ROOT.winter / G, DARK], [-1, -22, 2, 6, BARK]]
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
  const parts: Part[] = [[-1, -3, 2, 3 + ROOT.winter / G, DARK]]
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
const known = new Map<Season, Rect[]>()
const drawingOf = (season: Season): Rect[] => {
  let out = known.get(season)
  if (!out) {
    const parts = season === 'spring' ? leafy(BLOSSOM) : season === 'autumn' ? leafy(['#e8b33a', '#d98a3d', '#b8582a']) : season === 'summer' ? palm() : bare()
    out = asRects(parts)
    known.set(season, out)
  }
  return out
}
/** behind all the rest; takes note of the words it would cover */
export const drawTrunk = (s: Sim, texts: Area[]): Rect[] => {
  const out: Rect[] = []
  firsOf(s).forEach((f, i) => {
    const ground = ROOT.winter
    f.isCrowded = hides(texts, f.x, 14, ground, FIRS[f.size]! * G)
    if (f.up === 0) return
    const sway = f.shook > 0 ? Math.round(Math.sin(f.shook * 30)) * G : 0
    const all = (firs[f.size] ??= asRects(fir(FIRS[f.size]!)))
    out.push({ key: `fir${i}`, x: f.x, y: s.h - ground, w: 0, h: 0, kids: dissolved(all, f.up).map(r => (sway && r.y < -20 ? { ...r, x: r.x + sway } : r)) })
  })
  const x = trunkAt(s)
  if (x === null) return out
  const q = s.trunk
  const ground = ROOT[s.season]
  q.isCrowded = hides(texts, x, HALF, ground, TALL)
  if (q.up > 0) {
    const sway = q.shook > 0 ? Math.round(Math.sin(q.shook * 30)) * G : 0
    const kids = dissolved(drawingOf(s.season), q.up).map(r => (sway && r.y < -30 ? { ...r, x: r.x + sway } : r))
    out.push({ key: 'trunk', x, y: s.h - ground, w: 0, h: 0, kids })
  }
  const n = q.nut
  if (n) out.push({ key: 'nut', x: Math.round(n.x / G) * G, y: Math.round((s.h - depthAt(s, n.x) - n.z) / G) * G, w: 0, h: 0, kids: [{ key: '0', x: -G, y: -3 * G, w: 3 * G, h: 3 * G, color: DARK }, { key: '1', x: -G, y: -3 * G, w: G, h: G, color: '#a9774f' }] })
  return out
}
