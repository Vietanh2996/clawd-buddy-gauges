// The katana, over the whole band. As in his own drawing (done.katana in crew-sprites.js) all goes dark but for his outline and
// the cuts; here the dark takes in the band from end to end. His cuts go on in it, out of his frame, more of them come from
// where he turns up for a moment, and the small Clawds are two grey shapes with white eyes that have to get out of the way. Then
// the light is back, the cuts still hang in the air, and as the sword clicks home all of it comes apart.
// It is worked out from how long ago the strike set out, and the snow draws him too while it is dark: his own drawing is
// told (mode 'dark') and gives way, or, if that comes late, shows the same outline in the same place.
import { merged } from './fit'
import { spriteOf, type Kid, type Pose } from './snow-kids'
import { type Area, type Rect, type Sim } from './snow-sim'

export const BEAT = 0.115 // seconds a frame of his look takes
/** beats from where the strike sets out (LOOKS in snow-wide.ts) to the dark, then how long that is, and to the click of the sword */
export const LEAD = 2
export const CUTTING = 15
const DARK = 2 + CUTTING + 1 // the flash, the first cut, the rest, and the last flash
export const CLICK = (LEAD + DARK + 2) * BEAT
const PX = 3 // one pixel of him, that look being drawn larger

const INK = '#1C1B1A' // as the dark in his own drawing
const WHITE = '#FFFFFF'
const BLUE = '#6A9BCC'
const GOLD = '#F2C14E'
const HIM = '#4B4844'
const GHOST = '#35507A'
const FAINT = '#3A3734'
const GREY = '#7D7972'
const CLOTH = '#5F5B55'
const PINK = '#F49AB8'

type Slash = { t: number; seed: number }
const slashOf = (s: Sim): Slash | undefined => s.wide.strikes.findLast(q => q.kind === 'slash')
/** which beat of the dark it is, and how far into it, or null in the light */
export const darkAt = (s: Sim): { n: number; at: number; q: Slash } | null => {
  const q = slashOf(s)
  const at = q ? q.t / BEAT - LEAD : -1
  return q && at >= 0 && at < DARK ? { n: Math.floor(at), at, q } : null
}
/** his own drawing is to give way: told a moment before, for it takes that long to get there */
export const isDarkSoon = (s: Sim) => {
  const q = slashOf(s)
  return !!q && q.t < (LEAD + DARK - 1) * BEAT
}

const dice = (seed: number, i: number) => {
  const n = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453
  return n - Math.floor(n)
}

// Everything is on the pixels of his frame, carried on over the band: column 0 at the band's right, counting to the left, as the
// look is drawn turned round; row 17 on the ground, counting up
type Box = [col: number, row: number, w: number, h: number, color: string]
const lastCol = (s: Sim) => Math.ceil((s.w - 24) / PX)
const toRect = (s: Sim, [col, row, w, h, color]: Box): Rect => ({ key: '', x: s.w - 24 - (col + w) * PX, y: s.h - (18 - row) * PX, w: w * PX, h: h * PX, color })

/** a line through two pixels of his frame, on to both ends of the band; `u`: so much of its way from him */
const through = (s: Sim, x0: number, y0: number, x1: number, y1: number, color: string, u = 1): Box[] => {
  const slope = (y1 - y0) / (x1 - x0)
  const [from, to, top] = [-8, Math.round(lastCol(s) * u), 17 - Math.ceil(s.h / PX)]
  const out: Box[] = []
  if (Math.abs(slope) > 1) {
    for (let y = 17; y > top; y--) {
      const x = Math.round(x0 + (y - y0) / slope)
      if (x >= from && x <= to) out.push([x, y, 1, 1, color])
    }
    return out
  }
  for (let x = from; x <= to; ) {
    const y = Math.round(y0 + slope * (x - x0))
    let n = 1
    while (x + n <= to && Math.round(y0 + slope * (x + n - x0)) === y) n += 1
    if (y <= 17 && y > top) out.push([x, y, n, 1, color])
    x += n
  }
  return out
}

/** the cuts his own drawing has, the same five over and over, and the wild ones between: through anywhere, never steep */
type Cut = [x0: number, y0: number, x1: number, y1: number]
export const HIS: Cut[][] = [[[0, 15, 22, 1]], [[2, 1, 22, 13]], [[0, 6, 23, 6]], [[5, 16, 18, 0], [13, 0, 23, 9]], []]
export const LOW = 6 // the beat of the one along the ground: they have to jump
const wild = (s: Sim, q: Slash, i: number): Cut => {
  const x = lastCol(s) * ((i * 0.37 + dice(q.seed, i) * 0.3) % 1)
  const y = 12 - dice(q.seed, i + 30) * 22
  const slope = (0.12 + dice(q.seed, i + 60) * 0.3) * (i % 2 ? 1 : -1)
  return [x, y, x + 10, y + slope * 10]
}
const cutsAt = (s: Sim, q: Slash, m: number): Cut[] => {
  // (the second one straight across is over their heads as they jump)
  const out = [...(m === 7 ? [[0, -5, 23, -5] as Cut] : HIS[m % 5]!), wild(s, q, m), wild(s, q, m + 20)]
  if (m === LOW || m === 12) out.push([0, 16, 23, 16])
  // and one for each of them: aside!
  if (m === 9 || m === 10) for (const k of s.kids) if (k.id === m - 9) {
    const col = (s.w - 24 - k.x) / PX
    out.push([col, 10, col + 5, 18])
  }
  return out
}
/** the ones that still hang there when the light is back */
const hanging = (s: Sim, q: Slash): Cut[] => [[0, 15, 23, 2], [0, 6, 23, 6], ...[1, 2, 4].map(i => wild(s, q, i))]

const FEET = (x: number, ...cols: number[]): [number, number, number, number][] => cols.map(c => [x + c, 16, 1, 2])
/** him, as his own drawing has him at each of these */
const outline = (n: number, dx = 0, color = HIM, eye = WHITE): Box[] => {
  const [x, y, boxes, eyes, feet] = n === 0 ? [8, 9, [[-2, 1], [-1, 0]], [4, 8], [1, 3, 6, 8]] as const : n === 1 ? [11, 9, [[-2, 1], [-1, 0]], [4, 8], [1, 3, 6, 8]] as const : [13, 10, [[-2, 1], [-1, 0]], [4, 7], [1, 3, 6, 8]] as const
  const [w, h] = n < 2 ? [10, 7] : [9, 6]
  return [
    [x + dx, y, w, h, color],
    ...boxes.map(([a, b]): Box => [x + dx + a, y + b, 1, 1, color]),
    ...FEET(x + dx, ...feet).map(([a, b, c, d]): Box => [a, b, c, n < 2 ? d : 1, color]),
    [x + dx + eyes[0], y + 2, 1, 1, eye],
    [x + dx + eyes[1], y + 2, 1, 1, n < 2 ? eye : GOLD],
  ]
}
/** where along the band he turns up, cut after cut */
const PLACES = [0.72, 0.3, 0.55, 0.88, 0.16, 0.44, 0.64]

type Dodge = { pose: Pose; dx: number; up: number; way?: number }
/** how they get out of the way, `at` beats into the cutting */
export const dodge = (at: number, id: number): Dodge => {
  const hop = (from: number, to: number) => Math.sin(Math.PI * Math.min(1, Math.max(0, (at - from) / (to - from))))
  // what was that?
  if (at < 1.4) return { pose: 'stand', dx: 0, up: 0, way: Math.floor(at * 2 + 4 + id) % 2 ? 1 : -1 }
  // over their heads
  if (at < 4.4) return { pose: 'prone', dx: 0, up: 0 }
  // under their feet
  if (at < 5.2) return { pose: 'sit', dx: 0, up: 0 }
  if (at < 8.2) return { pose: at < 7 ? 'liftA' : 'liftB', dx: 0, up: 34 * hop(5.2, 8.2) }
  // aside, each to its own side
  const side = id ? 1 : -1
  if (at < 11.2) {
    const u = Math.min(1, Math.max(0, (at - 8.6 - id) / 0.7))
    return { pose: u > 0 && u < 1 ? 'walkA' : 'stand', dx: side * 30 * u, up: 8 * Math.sin(Math.PI * u), way: side }
  }
  // between two of them, flat in the air
  if (at < 13.6) return { pose: 'prone', dx: side * 30, up: 15 * Math.min(1, 2 * hop(11.2, 13.6)) }
  return { pose: 'sit', dx: side * 30 + (Math.floor(at * 3) % 2 ? 2 : 0), up: 0 }
}
const HIDDEN: Kid['act'][] = ['sleep', 'rolled', 'ride']

const EYE = '#1C1B1A'
const SKIN = ['#D97757', '#B4583A']
/** a shape in the dark, its eyes white */
export const shade = (rects: Rect[], body: string, cloth: string): Rect[] => rects.map(r => ({ ...r, color: r.color === EYE ? WHITE : r.color && SKIN.includes(r.color) ? body : cloth }))

/** where the words of the chat are, with a little room */
export const wordsIn = (s: Sim, texts: Area[]): Rect[] => texts.map(t => ({ key: '', x: t.x - 4, y: s.h - t.z - t.h - 3, w: t.w + 8, h: t.h + 6 }))
/** what is left of a box beside the words of the chat */
export const beside = (r: Rect, words: Rect[]): Rect[] =>
  words.reduce<Rect[]>((all, t) => all.flatMap(p => {
    if (p.x >= t.x + t.w || p.x + p.w <= t.x || p.y >= t.y + t.h || p.y + p.h <= t.y) return [p]
    const [top, end] = [Math.max(p.y, t.y), Math.min(p.y + p.h, t.y + t.h)]
    return [
      { ...p, h: top - p.y }, { ...p, y: end, h: p.y + p.h - end },
      { ...p, y: top, h: end - top, w: t.x - p.x }, { ...p, y: top, h: end - top, x: t.x + t.w, w: p.x + p.w - t.x - t.w },
    ].filter(o => o.w > 0 && o.h > 0)
  }), [r])

const LINES = 330 // boxes for the cuts, at most: the oldest go first

/** the band while it is dark: this and nothing else, or null */
export const drawDark = (s: Sim, texts: Area[], drawBall: (s: Sim, b: Sim['balls'][number]) => Rect): Rect[] | null => {
  const now = darkAt(s)
  if (!now) return null
  const { n, at, q } = now
  const words = wordsIn(s, texts)
  const m = n - 2 // which of the cuts
  const isWhite = n === 0 || n === DARK - 1
  const u = Math.min(1, (at - n) / 0.5 + 0.1)

  const back: Box[] = []
  const lines: Box[] = []
  const front: Box[] = []
  if (n === 0) {
    lines.push(...through(s, 0, 15, 23, 3, BLUE, u), ...through(s, 0, 14, 23, 2, INK, u))
    front.push(...outline(0, 0, INK))
  } else if (n === 1) {
    lines.push(...through(s, 0, 14, 23, 14, HIM), ...through(s, 0, 3, 23, 3, WHITE, u))
    front.push(...outline(1))
  } else if (isWhite) {
    for (const [x0, y0, x1, y1] of hanging(s, q)) lines.push(...through(s, x0, y0, x1, y1, INK))
    lines.push(...through(s, 0, 16, 23, 3, BLUE))
  } else {
    for (let age = Math.min(3, m); age >= 0; age--)
      for (const [x0, y0, x1, y1] of cutsAt(s, q, m - age)) {
        if (age === 0) lines.push(...through(s, x0, y0 + 1, x1, y1 + 1, BLUE, u))
        lines.push(...through(s, x0, y0, x1, y1, [WHITE, BLUE, HIM, FAINT][age]!, age ? 1 : u))
      }
    // from his own place first, then he is here and there, and at the end back again
    if (m < 4 || m > 12) front.push(...outline(2))
    else for (const [ago, color] of [[1, GHOST], [0, BLUE]] as const) {
      const i = m - 4 - ago
      if (i >= 0) back.push(...outline(2, Math.round(lastCol(s) * PLACES[i % PLACES.length]!) - 17, color))
    }
    if (m > 2) for (let i = 0; i < 9; i++) front.push([Math.round(dice(q.seed, i + 80) * lastCol(s) + at), Math.round(-18 + dice(q.seed, i + 90) * 26 + at * 0.7), 1, 1, PINK])
  }

  const sheet = beside({ key: '', x: 0, y: 0, w: s.w, h: s.h, color: isWhite ? WHITE : INK }, words)
  const cut = (boxes: Box[]) => boxes.map(b => toRect(s, b)).flatMap(r => {
    const x = Math.max(0, r.x)
    const w = Math.min(s.w, r.x + r.w) - x
    return w > 0 && r.y + r.h > 0 ? beside({ ...r, x, w }, words) : []
  })
  const name = (rects: Rect[], key: string) => rects.map((r, i) => ({ ...r, key: `${key}${i}` }))
  // what stands in the snow: the snowmen
  const things = s.balls.filter(b => s.held === null || (b.id !== s.held && b.on !== s.held)).map(b => {
    const r = drawBall(s, b)
    return { ...r, kids: name(merged((r.kids ?? []).map(k => ({ ...k, color: isWhite ? '#C8C3B9' : '#3A3734' }))), 'b') }
  })
  const kids = s.kids.filter(k => !HIDDEN.includes(k.act) && k.x > 0 && k.x < s.w).map(k => {
    const d = dodge(Math.max(0, at - 2), k.id)
    const G = 2
    const x = Math.min(s.w - 100, Math.max(16, k.x + d.dx))
    return { key: `kid${k.id}`, x: Math.round(x / G) * G, y: s.h - Math.round((k.z > 4 ? k.z : d.up) / G) * G, w: 0, h: 0, kids: name(shade(spriteOf(d.pose, d.way ?? k.way, k.id), isWhite ? INK : GREY, isWhite ? INK : CLOTH), 'k') }
  })
  const drawn = cut(lines)
  return [
    ...name(sheet, 'dark'), ...things, ...name(merged(cut(back)), 'he'),
    ...name(drawn.slice(-LINES), 'cut'), ...name(merged(cut(front)), 'him'), ...kids,
  ]
}

type Put = (x: number, z: number, w: number, h: number, color: string) => void
/** in the light again: the cuts hang there, then they burst, and petals come down */
export const drawAfter = (put: Put, s: Sim, q: Slash) => {
  const t = q.t - (LEAD + DARK) * BEAT
  if (t < 0) return
  const u = q.t - CLICK
  for (const [i, [x0, y0, x1, y1]] of hanging(s, q).entries()) {
    const all = through(s, x0, y0, x1, y1, i % 2 ? '#DCEBFA' : WHITE).map(b => toRect(s, b))
    if (u < 0) for (const r of all) put(r.x, s.h - r.y - r.h, r.w, 2, r.color!)
    else if (u < 0.55) for (let j = 0; j < 9; j++) {
      const r = all[Math.floor(dice(q.seed + i, j) * all.length)]
      if (!r) continue
      const long = Math.max(2, 14 * (1 - u / 0.55) * dice(q.seed + i, j + 9))
      put(r.x + dice(q.seed + i, j + 20) * r.w + (dice(q.seed + i, j + 30) - 0.5) * 150 * u, s.h - r.y + 60 * u * dice(q.seed + i, j + 40) - 260 * u * u, long, 2, j % 3 ? WHITE : BLUE)
    }
  }
  if (u > 0) for (let i = 0; i < 18; i++) {
    const z = 100 - dice(q.seed, i) * 50 - u * (18 + dice(q.seed, i + 40) * 22)
    if (z > 4) put(dice(q.seed, i + 20) * s.w - u * 34 + 6 * Math.sin(u * 3 + i), z, 2, 2, i % 3 ? PINK : '#F6C6DA')
  }
}
/** nobody moves in the dark, but for the one who cuts */
export const isTimeStopped = (s: Sim) => darkAt(s) !== null
