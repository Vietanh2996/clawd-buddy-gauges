// One game for (nearly) every look of the big Clawd, most of them with him in it: he shoots and they rebound, he tosses food
// and they catch it, he holds the other end of the rope. snow-bits.ts says which look has which.
// `t` is seconds they have been at it; the front one is the one nearer to him. Everything is in art pixels: on the stage from
// the middle between the two, in their hands from the middle of their feet, up being less than 0.
import type { Pose } from './snow-kids'

export type Part = [x: number, y: number, w: number, h: number, color: string]
export type Act = {
  hat?: string[]
  place?: (isFront: boolean) => { off: number; way: number } // px from the middle between them
  pose: (isFront: boolean, t: number) => Pose | null
  lift?: (isFront: boolean, t: number) => number // px off the snow
  held?: (isFront: boolean, t: number) => Part[]
  behind?: (isFront: boolean, t: number) => Part[]
  stage?: (t: number) => Part[]
}

export const WOOD = '#7A5A45'
export const STEEL = '#C9D6E6'
export const GREY = '#8A8F98'
export const DARK = '#3D3D3A'
export const SNOW = '#FFFFFF'
export const ICE = '#C3D8EC'
export const BLUE = '#6A9BCC'
export const RED = '#E0524A'
export const GOLD = '#F2C14E'
export const FLAME = '#F2A33A'
export const GREEN = '#5E8C4A'
const PINK = '#F0A0B4'
const SPARK = '#FFE08A'
const CLAWD = '#D97757'
const LIME = '#6FE08A'
const NIGHT = '#3B4E86'
const DRIFT = '#E3E8F0' // snow that lies there, and what is dark in it
const SHADOW = '#B3C0D6'
const COLORS = [GOLD, BLUE, RED, GREEN]

export const beat = (t: number, n: number) => Math.floor(t * n) % 2 === 0
export const rising = (t: number, i: number, x: number, from: number, far: number) => [x + Math.round(Math.sin(t * 2 + i * 2)), from - (Math.floor(t * 5 + (i * far) / 3) % far)] as const

// ---------------------------------------------------------------- what goes to and fro

type Spot = readonly [x: number, y: number]
const HIM: Spot = [47, -10] // his near hand: what gets there goes behind him
const FRONT: Spot = [16, -13]
const BACK: Spot = [-16, -13]

/** from stop to stop, `leg` seconds each, `highs` over the straight way; null once it is at the last, till `every` is up */
const along = (t: number, leg: number, stops: Spot[], highs: number | number[], every: number) => {
  const c = t % every
  const i = Math.floor(c / leg)
  const [from, to] = [stops[i], stops[i + 1]]
  if (!from || !to) return null
  const u = (c / leg) % 1
  const high = typeof highs === 'number' ? highs : highs[i] ?? 0
  return { x: Math.round(from[0] + (to[0] - from[0]) * u), y: Math.round(from[1] + (to[1] - from[1]) * u - high * 4 * u * (1 - u)), i }
}
/** a hop that is at its highest at `at`, of every `every` seconds */
const hop = (t: number, at: number, every: number, high = 7, long = 0.4) => {
  const d = (((t - at + long / 2) % every) + every) % every
  return d < long ? high * Math.sin((d / long) * Math.PI) : 0
}
const round = (x: number, y: number, color: string, dot = DARK): Part[] => [[x - 1, y - 2, 3, 5, color], [x - 2, y - 1, 5, 3, color], [x, y, 1, 1, dot]]
const ring = (x: number, y: number, r: number, color: string, t = 0): Part[] => Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2 + t
  return [x + Math.round(Math.cos(a) * r * 0.7), y + Math.round(Math.sin(a) * r), 2, 2, i % 3 ? color : SPARK] as Part
})
const isOdd = (isFront: boolean, t: number, n = 5) => beat(t + (isFront ? 0 : 0.1), n)
const runs = (isFront: boolean, t: number, n = 8): Pose => (isOdd(isFront, t, n) ? 'walkA' : 'walkB')
const facing = (off: number) => (isFront: boolean) => (isFront ? { off, way: -1 } : { off: -off, way: 1 })
/** over the eyes, which sit lower when it does */
const glasses = (y: number, left: string, right: string): Part[] => [[-2, y, 3, 1, left], [1, y, 3, 1, right]]

const BAND = ['..............', '...oooooooo...', '...rrrrrrrr...']
const CHEF = ['....wwwwww....', '...wwwwwwww...', '....wwwwww....']
const HOOD = ['...KKKKKKKK...', '...KKKKKKKK...', '.rrrrrrrrrr...']
const STRAW = ['.....ssss.....', '....ssssss....', '..ssssssssss..']
const HELMET = ['.....rrrr.....', '....rrrrrr....', '...rrrrrrrrr..']
const SPIKES = ['...y..y..y.y..', '...yyyyyyyy...', '...yyyyyyyy...']
const COWL = ['...K......K...', '...KKKKKKKK...', '...KKKKKKKK...']

// ---------------------------------------------------------------- sport

const PASSES = [HIM, FRONT, BACK, FRONT, HIM]
const waveAt = (x: number, t: number) => 5 + Math.round(3 * Math.sin(x * 0.16 + t * 3))
const cactusAt = (t: number) => 44 - Math.round(((t % 1.9) / 1.9) * 84)

const SPORT = {
  // three of them keep it up: he, the front one, the back one, and back
  ball: {
    pose: (f, t) => ((f ? hop(t, 1, 2) : hop(t, 2, 4)) > 1 ? 'cheer' : 'stand'),
    lift: (f, t) => (f ? hop(t, 1, 2) : hop(t, 2, 4)),
    stage: t => { const b = along(t, 1, PASSES, 9, 4); return b ? round(b.x, b.y, SNOW) : [] },
  },
  // he shoots, they jump about it and throw it back
  hoops: {
    hat: BAND,
    pose: (f, t) => (t % 4 > 1 && t % 4 < 2.2 ? 'cheer' : f && t % 4 > 2.6 && t % 4 < 3 ? 'pushA' : 'stand'),
    lift: (f, t) => (t % 4 > 1 && t % 4 < 2.2 ? Math.abs(7 * Math.sin(t * 8 + (f ? 0 : 1))) : 0),
    stage: t => {
      const b = along(t, 0.9, [HIM, [1, -19], [1, -3], [14, -9], HIM], [9, 0, 2, 8], 4)
      return [[-6, -20, 1, 20, GREY], [-5, -25, 1, 9, SNOW], [-4, -17, 7, 1, RED], ...(b ? round(b.x, b.y, FLAME, WOOD) : []), [-3, -16, 1, 4, ICE], [-1, -16, 1, 5, ICE], [1, -16, 1, 4, ICE]]
    },
  },
  // one tries it on its own board, the other gives marks
  skate: {
    pose: (f, t) => (f ? (hop(t, 1, 2.6, 24, 0.8) > 3 ? 'sled' : 'stand') : t % 2.6 > 1.3 ? 'liftA' : 'stand'),
    lift: (f, t) => (f ? 4 + hop(t, 1, 2.6, 24, 0.8) : 0),
    held: (f, t) => (f
      ? [[-7, 0, 14, 1, RED], [-5, 1, 2, 1, GREY], [3, 1, 2, 1, GREY]]
      : t % 2.6 > 1.3 ? [[4, -13, 1, 7, WOOD], [0, -20, 9, 7, SNOW], [2, -19, 1, 5, RED], [4, -19, 3, 5, RED], [5, -18, 1, 3, SNOW]] : []),
  },
  // a round against each other, and now and then one is down
  box: {
    hat: BAND, place: facing(18),
    pose: (f, t) => (!f && t % 7 > 5.4 ? 'fallen' : f && t % 7 > 5.4 ? 'cheer' : isOdd(f, t + (f ? 0 : 0.5), 2) ? 'pushA' : 'stand'),
    held: (f, t) => (t % 7 > 5.4 ? (f ? [[-8, -12, 3, 3, RED], [5, -12, 3, 3, RED]] : []) : isOdd(f, t + (f ? 0 : 0.5), 2) ? [[8, -7, 3, 3, RED], [4, -4, 3, 3, RED]] : [[5, -7, 3, 3, RED], [4, -4, 3, 3, RED]]),
    stage: t => (t % 7 > 5.4 ? [0, 1, 2].map(i => [-10 + Math.round(6 * Math.cos(t * 5 + i * 2)), -13 + Math.round(2 * Math.sin(t * 5 + i * 2)), 2, 2, GOLD] as Part) : []),
  },
  // on a mat each, till one tips over
  yoga: {
    pose: (f, t) => (!f && t % 6 > 4.6 ? 'fallen' : t % 6 < 2.3 ? 'nodB' : 'liftA'),
    lift: (f, t) => ((!f && t % 6 > 4.6) || t % 6 < 2.3 ? 0 : 2),
    stage: () => [[-24, -1, 16, 1, '#8E6BB0'], [8, -1, 16, 1, '#5FA0A3']],
  },
  stretch: {
    hat: BAND,
    pose: (_, t) => (['liftA', 'bend', 'liftB', 'sit'] as const)[Math.floor(t * 1.1) % 4]!,
    lift: (_, t) => (Math.floor(t * 1.1) % 2 ? 0 : 3),
  },
  // on the spot beside him, with a bottle for him
  jog: {
    hat: BAND,
    pose: (f, t) => (f && t % 3 < 0.35 ? 'pushA' : runs(f, t)),
    lift: (f, t) => Math.abs(3 * Math.sin(t * 12 + (f ? 0 : 1))),
    held: (f, t) => (f && t % 3 > 1.6 ? [[7, -9, 2, 1, SNOW], [6, -8, 4, 5, BLUE]] : [[-6, -10 - (Math.floor(t * 6) % 3), 1, 1, ICE]]),
    stage: t => { const b = along(t, 0.8, [[20, -9], HIM], 6, 3); return b ? [[b.x, b.y - 1, 2, 1, SNOW], [b.x - 1, b.y, 4, 5, BLUE]] : [] },
  },
  // his wave reaches them
  surf: {
    pose: (f, t) => (isOdd(f, t, 1.5) ? 'liftA' : 'sled'),
    lift: (f, t) => 2 * waveAt(f ? 16 : -16, t),
    held: f => [[-8, 0, 16, 1, f ? GOLD : RED], [-6, 1, 12, 1, f ? RED : GOLD]],
    stage: t => Array.from({ length: 15 }, (_, i) => i * 4 - 28).flatMap(x => { const h = waveAt(x, t); return [[x, -h, 4, 1, SNOW], [x, 1 - h, 4, h - 1, BLUE]] as Part[] }),
  },
  // out of his screen and at them: up, one after the other
  dino: {
    pose: (f, t) => (Math.abs(cactusAt(t) - (f ? 16 : -16)) < 11 ? 'cheer' : runs(f, t)),
    lift: (f, t) => { const off = Math.abs(cactusAt(t) - (f ? 16 : -16)); return off < 11 ? 26 * Math.cos((off / 11) * (Math.PI / 2)) : 0 },
    stage: t => { const x = cactusAt(t); return [[x, -9, 2, 9, GREEN], [x - 2, -6, 1, 3, GREEN], [x - 1, -4, 1, 1, GREEN], [x + 3, -7, 1, 3, GREEN], [x + 2, -5, 1, 1, GREEN]] },
  },
} satisfies Record<string, Act>

// ---------------------------------------------------------------- handing things on

const box = (x: number, y: number): Part[] => [[x - 3, y, 6, 5, '#A9794F'], [x - 1, y, 2, 5, GOLD]]
const CLOTHES: ((x: number, y: number) => Part[])[] = [
  (x, y) => [[x - 3, y, 7, 2, BLUE], [x - 2, y + 2, 5, 3, BLUE]],
  (x, y) => [[x, y, 2, 4, RED], [x, y + 3, 4, 2, RED]],
  (x, y) => [[x - 2, y, 5, 2, GREEN], [x - 2, y + 2, 2, 3, GREEN], [x + 1, y + 2, 2, 3, GREEN]],
]
const FOOD = [RED, GREEN, GOLD, FLAME]
const TOWER = 9
const lands = (t: number, every: number, at: number, long = 0.6) => t % every > at && t % every < at + long

const HANDS = {
  // a chain of three: he hands them on, the back one piles them up
  relay: {
    hat: ['.....yyyy.....', '....yyyyyy....', '...yyyyyyyyy..'],
    pose: (f, t) => (lands(t, 2.6, f ? 0.4 : 1.1, 0.8) ? 'liftA' : 'stand'),
    stage: t => {
      const b = along(t, 0.7, [HIM, [16, -15], [-16, -15], [-29, -5]], [4, 5, 3], 2.6)
      const n = Math.min(4, Math.floor((t + 0.5) / 2.6))
      return [...Array.from({ length: n }, (_, i) => box(-29, -5 * (i + 1))).flat(), ...(b ? box(b.x, b.y) : [])]
    },
  },
  // higher, higher, and down
  tower: {
    pose: (f, t) => (t % TOWER > 7.4 ? 'sulk' : t % TOWER > 6 ? 'splat' : isOdd(f, t, 1.4) ? 'liftA' : 'bend'),
    stage: t => {
      const c = t % TOWER
      const down = Math.max(0, c - 7.2)
      return Array.from({ length: Math.min(8, Math.floor(c * 1.4) + 1) }, (_, i) => {
        const sway = Math.round(Math.sin(t * 4) * i * i * (c > 5.5 ? 0.09 : 0.03))
        const x = down ? Math.round((i % 2 ? 1 : -1) * Math.min(1, down * 2) * i * 1.6) : sway
        return [x - 2, down ? Math.min(-3, Math.round(-3 * (i + 1) + down * down * 60)) : -3 * (i + 1), 5, 3, COLORS[i % 4]!] as Part
      })
    },
  },
  // three balls between the three of them
  juggle: {
    pose: (f, t) => (isOdd(f, t, 2.5) ? 'liftA' : 'liftB'),
    stage: t => [0, 1, 2].flatMap(i => { const b = along(t + i * 1.07, 0.8, PASSES, 8, 3.2); return b ? [[b.x - 1, b.y - 1, 3, 3, COLORS[i]!] as Part] : [] }),
  },
  // into his suitcase with it
  pack: {
    pose: (f, t) => (f ? (lands(t, 2, 0.4) ? 'liftA' : 'stand') : lands(t, 2, 0, 0.3) ? 'pushA' : 'bend'),
    stage: t => {
      const b = along(t, 0.7, [[-11, -8], [16, -15], HIM], 5, 2)
      const draw = CLOTHES[Math.floor(t / 2) % 3]!
      return [[-28, -2, 9, 2, BLUE], [-26, -4, 6, 2, RED], [-25, -5, 3, 1, GREEN], ...(b ? draw(b.x, b.y) : [])]
    },
  },
  // he serves, they are hungry
  dine: {
    place: facing(32),
    pose: (f, t) => (lands(t, 3.4, 0.9, 1.9) ? (isOdd(f, t, 5) ? 'nodA' : 'nodB') : isOdd(f, t, 4) ? 'tapA' : 'tapB'),
    held: (_, t) => (lands(t, 3.4, 0.9, 1.9) ? [] : [[6, -9, 1, 5, STEEL], [5, -10, 3, 1, STEEL]]),
    stage: t => {
      const b = along(t, 0.9, [HIM, [0, -8]], 10, 3.4)
      const [x, y] = b ? [b.x, b.y] : [0, -8]
      const isThere = b || t % 3.4 < 2.8
      return [[-8, -6, 17, 1, SNOW], [-8, -5, 17, 2, RED], [-6, -3, 1, 3, WOOD], [6, -3, 1, 3, WOOD], [x - 4, y + 1, 9, 1, STEEL], ...(isThere ? [[x - 2, y - 2, 5, 3, FOOD[Math.floor(t / 3.4) % 4]!], [x - 1, y - 3, 3, 1, SPARK]] as Part[] : [])]
    },
  },
  // out of his wok and into their bowls
  toss: {
    hat: CHEF,
    pose: (f, t) => (t % 1.6 > 1 === f ? 'cheer' : 'stand'),
    lift: (f, t) => (f ? hop(t, 0.75, 1.6, 5) : hop(t, 1.55, 1.6, 5)),
    held: () => [[5, -7, 7, 1, SNOW], [5, -6, 7, 2, RED], [6, -4, 5, 1, RED]],
    stage: t => [0, 1, 2, 3].flatMap(i => {
      const b = along(t + i * 0.4, 0.8, [HIM, i % 2 ? [24, -9] : [-7, -9]], i % 2 ? 9 : 14, 1.6)
      return b ? [[b.x, b.y, 2, 2, FOOD[i]!] as Part] : []
    }),
  },
  // a carrot over to him, and it comes back in slices
  chop: {
    hat: CHEF,
    pose: (f, t) => (f ? (lands(t, 2.8, 0, 0.35) ? 'pushA' : 'stand') : lands(t, 2.8, 1.9, 0.7) ? 'cheer' : 'bend'),
    stage: t => {
      const b = along(t, 0.8, [[20, -10], HIM], 7, 2.8)
      const n = Math.min(4, Math.floor((t + 0.7) / 2.8))
      return [
        ...(b ? [[b.x - 3, b.y, 6, 2, FLAME], [b.x + 3, b.y - 1, 2, 3, GREEN]] as Part[] : []),
        ...[0, 1, 2].flatMap(i => { const q = t % 2.8 > 1.1 + i * 0.15 ? along(t % 2.8 - 1.1 - i * 0.15, 0.8, [HIM, [i - 1, -6]], 12, 99) : null; return q ? [[q.x, q.y, 2, 2, FLAME] as Part] : [] }),
        ...Array.from({ length: n }, (_, i) => [-3 + (i % 3) * 2, -6 - Math.floor(i / 3), 2, 1, FLAME] as Part), [-5, -5, 11, 2, SNOW], [-4, -3, 9, 2, ICE], [-2, -1, 5, 1, GREY],
      ]
    },
  },
  // what he brings in goes in the basket
  harvest: {
    hat: STRAW, place: facing(28),
    pose: (f, t) => (lands(t, 1.8, 0.9) ? 'cheer' : isOdd(f, t, 2) ? 'stand' : 'bend'),
    stage: t => {
      const b = along(t, 0.9, [HIM, [0, -7]], 11, 1.8)
      const n = Math.min(6, Math.floor((t + 0.9) / 1.8))
      return [
        ...Array.from({ length: n }, (_, i) => [-5 + (i % 4) * 3, -7 - Math.floor(i / 4) * 2, 3, 3, FOOD[i % 4]!] as Part),
        [-6, -5, 13, 1, '#A9794F'], [-6, -4, 13, 3, WOOD], [-5, -1, 11, 1, WOOD], ...(b ? [[b.x - 1, b.y, 3, 3, FOOD[Math.floor(t / 1.8) % 4]!], [b.x, b.y - 1, 1, 1, GREEN]] as Part[] : []),
      ]
    },
  },
  // his notes, up on their board
  notes: {
    place: facing(34),
    pose: (f, t) => (lands(t, 1.4, 0.6, 0.5) === f ? 'liftA' : 'stand'),
    stage: t => {
      const n = Math.min(8, Math.floor((t + 0.6) / 1.4))
      const at = (i: number): Spot => [-8 + (i % 4) * 4, i < 4 ? -14 : -10]
      const b = n < 8 ? along(t, 0.8, [HIM, at(n)], 7, 1.4) : null
      return [[-10, -16, 20, 11, WOOD], [-9, -15, 18, 9, '#C9A57F'], [-8, -5, 1, 5, WOOD], [7, -5, 1, 5, WOOD], ...Array.from({ length: n }, (_, i) => [...at(i), 3, 3, [GOLD, PINK, BLUE, LIME][i % 4]!] as Part), ...(b ? [[b.x, b.y, 3, 3, [GOLD, PINK, BLUE, LIME][n % 4]!] as Part] : [])]
    },
  },
  // a new roll for him, quick
  queue: {
    pose: (f, t) => (f && lands(t, 3, 0, 0.35) ? 'pushA' : runs(f, t, 7)),
    lift: (f, t) => Math.abs(2 * Math.sin(t * 11 + (f ? 0 : 1))),
    held: (f, t) => (f && t % 3 > 1.6 ? [[6, -8, 4, 4, SNOW], [7, -7, 2, 2, GREY]] : f ? [] : [[-5, -11 - (Math.floor(t * 4) % 3), 1, 2, ICE]]),
    stage: t => {
      const b = along(t, 0.9, [[20, -8], HIM], 8, 3)
      return [...(b ? [1, 2, 3, 4].flatMap(i => { const q = t % 3 > i * 0.07 ? along(t % 3 - i * 0.07, 0.9, [[20, -8], HIM], 8, 99) : null; return q ? [[q.x - 1, q.y + 2, 3, 1, ICE] as Part] : [] }) : []), ...(b ? [[b.x - 2, b.y - 2, 4, 4, SNOW], [b.x - 1, b.y - 1, 2, 2, GREY]] as Part[] : [])]
    },
  },
} satisfies Record<string, Act>

// ---------------------------------------------------------------- music, and time off

const SWING = 6.2
const CLAW = 6.5
/** px the claw has the back one up */
const clawed = (t: number) => { const c = t % CLAW; return c < 1.6 ? 0 : c < 3 ? ((c - 1.6) / 1.4) * 26 : c < 4 ? 26 : c < 4.25 ? 26 * (1 - (c - 4) / 0.25) : 0 }

const FUN = {
  // he on the sax, one on the trumpet, one on the drum
  band: {
    pose: (f, t) => (beat(t, 3) === f ? 'walkB' : 'stand'),
    lift: (f, t) => Math.abs(3 * Math.sin(t * 9.4 + (f ? 0 : 1))),
    held: (f, t) => (f
      ? [[5, -7, 6, 1, GOLD], [6, -6, 3, 1, GOLD], [11, -9, 1, 5, GOLD], [12, -10, 1, 7, SPARK]]
      : [[3, -5, 9, 1, SNOW], [3, -4, 9, 4, RED], [3, -2, 9, 1, GOLD], [beat(t, 3) ? 4 : 5, beat(t, 3) ? -6 : -9, 1, 3, WOOD], [9, beat(t, 3) ? -9 : -6, 1, 3, WOOD]]),
    stage: t => notes(t, [0, 34, -6]),
  },
  // he conducts, they sing with their mouths wide open
  choir: {
    pose: () => 'stand',
    held: (f, t) => [[5, -7, 5, 3, SNOW], [7, -7, 1, 3, GREY], ...(isOdd(f, t, 2) ? [[0, -5, 2, 2, '#7A2E22'] as Part] : [])],
    stage: t => notes(t, [-20, 0, 12]),
  },
  disco: {
    pose: (f, t) => (['liftA', 'walkA', 'liftB', 'cheer'] as const)[(Math.floor(t * 3) + (f ? 0 : 2)) % 4]!,
    lift: (f, t) => Math.abs(6 * Math.sin(t * 9.4 + (f ? 0 : 1))),
    stage: t => [
      [0, -44, 1, 12, GREY], [-2, -32, 5, 7, STEEL], [-3, -31, 7, 5, STEEL], [beat(t, 6) ? -2 : 1, -30, 2, 2, SNOW], [beat(t, 6) ? 1 : -2, -28, 2, 2, BLUE],
      ...[0, 1, 2, 3, 4].map(i => [-26 + Math.round(((t * 14 + i * 11) % 56)), -1, 5, 1, COLORS[i % 4]!] as Part), ...[0, 1, 2, 3].map(i => [Math.round(20 * Math.sin(t * 1.4 + i * 1.6)), -20 + Math.round(5 * Math.cos(t + i)), 2, 2, COLORS[i]!] as Part),
    ],
  },
  // their feet up and a bag of popcorn: he is the film
  film: {
    pose: (_, t) => (t % 5 > 4.2 ? 'tapA' : 'sit'),
    held: (f, t) => [...glasses(-5, RED, BLUE), [6, -5, 5, 4, SNOW], [7, -5, 1, 4, RED], [9, -5, 1, 4, RED], [6, -6, 5, 1, SPARK], [7 + (Math.floor(t * 2) % 3), -7 - (isOdd(f, t, 4) ? 1 : 0), 1, 1, SPARK]],
  },
  // cheers: to him, and the two of them
  drink: {
    pose: (_, t) => (t % 3.2 < 1.2 ? 'liftA' : t % 3.2 < 2.4 ? 'nodB' : 'stand'),
    held: (f, t) => (t % 3.2 < 1.2 ? [[6, -14, 4, 4, ICE], [6, -13, 4, 3, f ? FLAME : BLUE]] : t % 3.2 < 2.4 ? [[4, -6, 4, 4, ICE]] : [[6, -7, 4, 4, ICE], [6, -5, 4, 2, f ? FLAME : BLUE]]),
    stage: t => (t % 3.2 > 0.3 && t % 3.2 < 0.7 ? [[27, -17, 1, 3, SPARK], [30, -15, 3, 1, SPARK], [23, -15, 3, 1, SPARK]] : []),
  },
  // the claw has the back one; the front one is at the stick
  claw: {
    pose: (f, t) => (f ? (t % CLAW > 4.2 && t % CLAW < 5.4 ? 'cheer' : isOdd(f, t, 3) ? 'tapA' : 'tapB') : clawed(t) > 2 ? (isOdd(f, t, 5) ? 'liftA' : 'liftB') : t % CLAW > 4.2 && t % CLAW < 5.4 ? 'splat' : 'sit'),
    lift: (f, t) => (f ? 0 : clawed(t)),
    held: f => (f ? [[7, -4, 5, 3, DARK], [9, -7, 1, 3, GREY], [8, -9, 3, 2, RED]] : []),
    stage: t => {
      const c = t % CLAW
      const y = c < 1.6 ? Math.round(-34 + (c / 1.6) * 21) : c < 4 ? -13 - Math.round(clawed(t) / 2) : Math.round(-26 - (c - 4) * 3)
      const wide = c > 1.5 && c < 4 ? 4 : 6
      return [[-16, -48, 1, 48 + y, GREY], [-18, y - 2, 5, 2, GOLD], [-16 - wide, y - 1, wide - 2, 1, GREY], [-13, y - 1, wide - 2, 1, GREY], [-16 - wide, y, 1, 5, GREY], [-15 + wide, y, 1, 5, GREY]]
    },
  },
  crab: {
    pose: (f, t) => (isOdd(f, t, 4) ? 'liftA' : 'liftB'),
    lift: (_, t) => Math.abs(3 * Math.sin(t * 8)),
    stage: t => {
      const x = Math.round(7 * Math.sin(t * 1.6))
      const up = beat(t, 4) ? 1 : 0
      return [[x - 3, -4, 7, 3, RED], [x - 2, -6, 1, 2, RED], [x + 2, -6, 1, 2, RED], [x - 6, -7 - up, 2, 3, RED], [x + 5, -8 + up, 2, 3, RED], [x - 4, -1, 1, 1, RED], [x - 2 + up, -1, 1, 1, RED], [x + 1 + up, -1, 1, 1, RED], [x + 4, -1, 1, 1, RED]]
    },
  },
  petals: {
    pose: (f, t) => (t % 3 < 1.2 ? 'bend' : f ? 'liftA' : 'cheer'),
    held: (_, t) => (t % 3 < 1.2 ? [[9, -5, 4, 5, RED], [10, -4, 2, 2, GOLD]] : [[6, -14, 4, 5, RED], [7, -13, 2, 2, GOLD]]),
    stage: t => Array.from({ length: 9 }, (_, i) => [((i * 17) % 60) - 26 + Math.round(3 * Math.sin(t * 2 + i)), -30 + (Math.floor(t * 7 + i * 11) % 30), 2, 1, i % 3 ? PINK : '#F7C6D2'] as Part),
  },
  tongue: {
    pose: (f, t) => (isOdd(f, t, 4) ? 'waveA' : 'waveB'),
    held: (f, t) => (isOdd(f, t, 2) ? [[0, -5, 2, 2, PINK]] : []),
  },
} satisfies Record<string, Act>
const notes = (t: number, from: number[]): Part[] => from.flatMap((from, i) => {
  const [x, y] = rising(t, i, from, -14, 12)
  const color = COLORS[i]!
  return [[x, y - 3, 1, 4, color], [x - 1, y, 1, 1, color], [x + 1, y - 3, 1, 1, color]] as Part[]
})

// ---------------------------------------------------------------- at work, and when it goes wrong

const clone = (x: number): Part[] => [[x - 4, -10, 8, 3, NIGHT], [x - 5, -8, 10, 1, RED], [x - 4, -7, 8, 4, CLAWD], [x - 1, -7, 1, 1, DARK], [x + 2, -7, 1, 1, DARK], [x - 6, -5, 12, 1, CLAWD], [x - 3, -3, 2, 3, CLAWD], [x + 2, -3, 2, 3, CLAWD]]
const bugAt = (t: number, i: number) => Math.round(30 * Math.sin(t * (0.9 + i * 0.35) + i * 2))
const SNAIL = 11

const WORK = {
  leaf: {
    hat: HOOD,
    pose: (f, t) => runs(f, t, 9),
    lift: (f, t) => Math.abs(2 * Math.sin(t * 14 + (f ? 0 : 1))),
    held: (f, t) => (f ? [[7, -8, 6, 6, BLUE], [8, -7, 4, 4, ICE], [beat(t, 9) ? 8 : 10, beat(t, 7) ? -7 : -5, 2, 2, SNOW]] : [[7, -5, 3, 3, STEEL], [8, -4, 1, 1, DARK]]),
    stage: t => Array.from({ length: 7 }, (_, i) => [30 - (Math.floor(t * 34 + i * 23) % 64), -4 - ((i * 5) % 18) + Math.round(2 * Math.sin(t * 5 + i)), 3, 1, i % 2 ? GREEN : LIME] as Part),
  },
  // a puff, and there are five of them
  clones: {
    hat: HOOD,
    pose: (_, t) => (t % 4.5 < 0.8 ? 'bend' : 'stand'),
    stage: t => {
      const c = t % 4.5
      const puff = (x: number): Part[] => [[x - 6, -7, 12, 5, SNOW], [x - 4, -10, 8, 10, ICE], [x - 2, -9, 5, 7, SNOW]]
      return [-31, 0, 31].flatMap(x => (c < 0.8 ? [] : c < 1.15 || c > 4.1 ? puff(x) : clone(x)))
    },
  },
  // two bushes that were not there before
  sneak: {
    hat: HOOD,
    pose: (f, t) => (t % 3 < 1.2 ? runs(f, t, 6) : 'stand'),
    held: (f, t) => { const h = (t + (f ? 0 : 0.8)) % 3 > 1.6 ? 5 : 11; return [[-8, 1 - h, 16, h, DRIFT], [-6, -h, 12, 1, DRIFT], [-7, 1 - h, 5, 1, SNOW], [-5, -h, 10, 1, SNOW], [-4, 4 - h, 3, 1, SHADOW], [3, 5 - h, 3, 1, SHADOW]] },
  },
  dig: {
    hat: HELMET, place: facing(28),
    pose: (f, t) => (t % 7 > 5 ? 'cheer' : isOdd(f, t, 3) ? 'bend' : 'liftA'),
    held: (f, t) => (t % 7 > 5 ? [] : isOdd(f, t, 3) ? [[8, -6, 1, 5, WOOD], [7, -2, 3, 3, STEEL]] : [[6, -13, 1, 5, WOOD], [5, -15, 3, 3, STEEL]]),
    stage: t => {
      const c = t % 7
      if (c > 5) return [[-5, -5, 11, 5, WOOD], [-5, -8, 11, 2, WOOD], [-4, -6, 9, 1, GOLD], [0, -4, 1, 2, GOLD], [beat(t, 5) ? -6 : 5, -11, 1, 3, SPARK], [beat(t, 5) ? -7 : 4, -10, 3, 1, SPARK]]
      const deep = Math.min(4, Math.floor(c) + 1)
      return [[-deep - 2, -1, deep * 2 + 4, 1, WOOD], ...[0, 1, 2, 3].map(i => { const u = (t * 1.5 + i / 4) % 1; return [Math.round((i % 2 ? 1 : -1) * u * 10), Math.round(-14 * 4 * u * (1 - u)) - 2, 2, 2, i % 2 ? WOOD : ICE] as Part })]
    },
  },
  // what he has, they have a little of
  power: {
    hat: SPIKES,
    pose: (f, t) => (isOdd(f, t, 8) ? 'liftA' : 'liftB'),
    lift: (_, t) => Math.min(12, t * 3),
    behind: (_, t) => { const u = beat(t, 8) ? 1 : 0; return [[-9, -11 - u, 18, 12, SPARK], [-7, -14, 14, 3, SPARK], [-6 + u, -17, 2, 3, GOLD], [-1, -18 + u, 2, 4, GOLD], [4 - u, -17, 2, 3, GOLD], [-10, -8 + u, 1, 6, GOLD], [9, -8 - u, 1, 6, GOLD]] },
    stage: t => [0, 1, 2, 3, 4, 5].map(i => [((i * 13) % 52) - 24, -2 - (Math.floor(t * 12 + i * 5) % 22), 1, 2, i % 2 ? GOLD : ICE] as Part),
  },
  // he has the fire: they have marshmallows
  roast: {
    pose: (f, t) => (!f && t % 6 > 4.6 ? 'splat' : 'sit'),
    held: (f, t) => {
      const c = t % 6
      const color = c < 1.6 ? SNOW : c < 3.2 ? '#EBCF9A' : f || c < 4 ? '#B9803F' : '#3B2A22'
      return c > 5.2 ? [] : [[6, -5, 11, 1, WOOD], [16, -7, 3, 4, color], ...(!f && c > 4 ? [[16, -10 - (beat(t, 8) ? 1 : 0), 2, 3, FLAME] as Part] : [])]
    },
  },
  // hold on to something
  gale: {
    place: f => ({ off: f ? 34 : -20, way: -1 }),
    pose: () => 'prone',
    lift: (f, t) => 15 + 3 * Math.sin(t * 13 + (f ? 0 : 1)),
    stage: t => [[7, -14, 1, 14, WOOD], [6, -15, 3, 1, SNOW], [-20, -14, 1, 14, WOOD], [-21, -15, 3, 1, SNOW], ...Array.from({ length: 8 }, (_, i) => { const u = (t * 1.3 + i * 0.137) % 1; return [Math.round(-30 + u * u * 78), -3 - ((i * 7) % 17), 2 + Math.round(u * 4), 1, i % 3 ? SNOW : ICE] as Part })],
  },
  // he is smoking: water!
  hose: {
    hat: HELMET,
    pose: (f, t) => (f ? (beat(t, 6) ? 'pushA' : 'pushB') : beat(t, 3) ? 'bend' : 'liftA'),
    held: (f, _) => (f ? [[5, -7, 6, 2, GREY], [11, -8, 2, 4, GOLD]] : []),
    stage: t => [
      [-7, -8, 5, 8, RED], [-8, -6, 7, 2, RED], [-6, -10, 3, 2, GOLD], [-2, -2, 14, 1, WOOD], [11, -5, 1, 4, WOOD],
      ...[0, 1, 2, 3, 4, 5].flatMap(i => { const b = along(t + i * 0.1, 0.6, [[29, -8], [46, -13]], 5, 0.6); return b ? [[b.x, b.y, 3, 2, i % 2 ? BLUE : ICE] as Part] : [] }),
    ],
  },
  bugs: {
    pose: (f, t) => (isOdd(f, t, 2.5) ? 'liftA' : 'pushA'),
    lift: (f, t) => ([0, 1].some(i => Math.abs(bugAt(t, i) - (f ? 16 : -16)) < 6) ? 9 : 0),
    held: (f, t) => (isOdd(f, t, 2.5) ? [[7, -15, 1, 8, WOOD], [5, -19, 6, 5, ICE], [6, -18, 4, 3, STEEL]] : [[8, -6, 7, 1, WOOD], [14, -5, 5, 5, ICE], [15, -4, 3, 3, STEEL]]),
    stage: t => [0, 1].flatMap(i => { const x = bugAt(t, i); return [[x - 2, -3, 4, 2, i ? '#5A3E8C' : DARK], [x - 2 + (beat(t, 9) ? 1 : 0), -1, 1, 1, DARK], [x + (beat(t, 9) ? 1 : 0), -1, 1, 1, DARK], [x - 1, -4, 1, 1, RED]] as Part[] }),
  },
  mop: {
    pose: (f, t) => (isOdd(f, t, 4) ? 'pushA' : 'pushB'),
    held: (_, t) => { const x = beat(t, 2) ? 1 : 0; return [[7 + x, -12, 1, 10, WOOD], [5 + x, -2, 5, 2, SNOW]] },
    stage: t => { const w = Math.max(3, 24 - Math.floor((t % 9) * 2.6)); return [[-w, -1, w * 2 + 14, 1, '#8B5A3C'], [22, -4, 7, 4, BLUE], [22, -5, 7, 1, GREY], [Math.round(8 * Math.sin(t)), -4 - (Math.floor(t * 4) % 5), 2, 2, ICE]] },
  },
  // go on, go on, go on
  race: {
    place: f => ({ off: f ? 58 : -44, way: f ? -1 : 1 }),
    pose: (f, t) => (t % SNAIL > 9.6 ? 'cheer' : isOdd(f, t, 3) ? 'waveA' : 'waveB'),
    lift: (f, t) => (t % SNAIL > 9.6 ? Math.abs(7 * Math.sin(t * 9 + (f ? 0 : 1))) : 0),
    held: (f, t) => (t % SNAIL > 9.6 ? [] : [[6, -15, 1, 6, WOOD], [beat(t, 3) ? 7 : 2, -15, 4, 3, f ? RED : BLUE]]),
    stage: t => {
      const x = Math.round(-13 + Math.min(1, (t % SNAIL) / 9.6) * 22)
      return [[13, -12, 1, 12, WOOD], [14, -12, 2, 2, SNOW], [16, -12, 2, 2, DARK], [14, -10, 2, 2, DARK], [16, -10, 2, 2, SNOW], [x - 4, -2, 10, 2, '#C9A57F'], [x - 3, -6, 5, 4, PINK], [x - 2, -5, 2, 2, '#C2607A'], [x + 4, -4, 1, 2, '#C9A57F'], [x + 4, -5, 1, 1, DARK]]
    },
  },
  spy: {
    place: f => ({ off: f ? 26 : -26, way: f ? 1 : -1 }),
    pose: (f, t) => ((t + (f ? 0 : 1)) % 3 < 1.5 ? 'stand' : 'peer'),
    held: (f, t) => { const x = (t + (f ? 0 : 1)) % 3 < 1.5 ? 0 : 2; return [[1 + x, -8, 4, 3, DARK], [5 + x, -9, 3, 4, GREY], [8 + x, -9, 1, 4, t % 2 < 0.3 ? SNOW : BLUE]] },
  },
  firefly: {
    pose: (f, t) => (f ? 'stand' : isOdd(f, t, 1.6) ? 'liftA' : 'pushA'),
    lift: (f, t) => (f ? 0 : hop(t, 0.6, 1.9, 9, 0.5)),
    held: (f, t) => (f ? [[6, -9, 6, 1, WOOD], [6, -8, 6, 6, ICE], [7 + (Math.floor(t * 3) % 3), -7 + (Math.floor(t * 2) % 3), 2, 2, GOLD]] : isOdd(f, t, 1.6) ? [[7, -15, 1, 8, WOOD], [5, -19, 6, 5, ICE]] : [[8, -6, 7, 1, WOOD], [14, -7, 5, 5, ICE]]),
    stage: t => Array.from({ length: 7 }, (_, i) => [Math.round(6 + 32 * Math.sin(t * 0.6 + i * 1.9)), Math.round(-19 + 8 * Math.sin(t * 1.3 + i * 2.7)), 2, 2, (t * 1.5 + i * 0.4) % 1 < 0.6 ? SPARK : GREEN] as Part),
  },
  map: {
    place: facing(38),
    pose: (f, t) => (f ? (beat(t, 1.2) ? 'bend' : 'stand') : t % 4 > 3 ? 'cheer' : 'peer'),
    stage: t => [
      [-11, -15, 22, 13, '#E3C16F'], [-12, -16, 24, 1, WOOD], [-12, -2, 24, 1, WOOD], [-9, -13, 5, 3, GREEN], [2, -7, 7, 3, BLUE], [-10, -1, 1, 1, WOOD], [9, -1, 1, 1, WOOD],
      ...Array.from({ length: Math.min(6, Math.floor((t % 4) * 2.4)) }, (_, i) => [-9 + i * 3, -6 - Math.round(3 * Math.sin(i)), 2, 1, WOOD] as Part),
      ...(t % 4 > 2.6 ? [[7, -12, 1, 1, RED], [9, -12, 1, 1, RED], [8, -11, 1, 1, RED], [7, -10, 1, 1, RED], [9, -10, 1, 1, RED]] as Part[] : []),
    ],
  },
  // there is no snow
  matrix: {
    pose: (f, t) => ((t + (f ? 0 : 2)) % 4 > 3.2 ? 'sled' : 'stand'),
    held: (f, t) => ((t + (f ? 0 : 2)) % 4 > 3.2 ? [] : [...glasses(-6, DARK, DARK), [-6, -5, 2, 5, DARK], [4, -5, 2, 5, DARK]]),
    stage: t => Array.from({ length: 11 }, (_, i) => [i * 6 - 30, -30 + (Math.floor(t * (14 + (i % 4) * 4) + i * 13) % 30)] as const).flatMap(([x, y]) => [[x, y, 1, 2, SNOW], [x, y - 3, 1, 2, LIME], [x, y - 6, 1, 2, GREEN]] as Part[]),
  },
} satisfies Record<string, Act>

// ---------------------------------------------------------------- with the heroes

const PORTAL = 2.6
const ARROW = 4.2
const JUMP = 1.7
const bubble = (color: string): Part[] => [[-5, -15, 10, 1, color], [-8, -14, 3, 1, color], [5, -14, 3, 1, color], [-10, -12, 1, 9, color], [9, -12, 1, 9, color], [-9, -13, 1, 1, color], [8, -13, 1, 1, color], [-9, -3, 1, 2, color], [8, -3, 1, 2, color], [-7, -1, 14, 1, color], [-7, -11, 1, 3, SNOW]]
const ropeTurn = (t: number) => Math.sin(t * SWING)

const HEROES = {
  // in at the one by the back one, out of the other over the front one's head
  portal: {
    pose: (f, t) => (f ? (lands(t, PORTAL, 1.05) ? 'splat' : 'stand') : lands(t, PORTAL, 0, 0.35) ? 'pushA' : lands(t, PORTAL, 1.05, 0.9) ? 'cheer' : 'stand'),
    stage: t => {
      const c = t % PORTAL
      const b = c < 0.5 ? along(c, 0.5, [[-10, -9], [0, -7]], 2, 9) : c < 1.05 ? along(c - 0.5, 0.55, [[16, -25], [16, -12]], 0, 9) : null
      return [...ring(0, -8, 7, FLAME, t * 4), ...ring(16, -26, 5, FLAME, -t * 4), ...(b ? [[b.x - 1, b.y - 1, 4, 4, SNOW] as Part] : [])]
    },
  },
  // small enough to be seen with a glass only
  ants: {
    place: facing(30),
    pose: (f, t) => (t % 3 < 2 === f ? 'bend' : 'peer'),
    held: () => [[8, -7, 4, 4, ICE], [7, -6, 1, 2, GREY], [12, -6, 1, 2, GREY], [11, -3, 1, 3, WOOD]],
    stage: t => Array.from({ length: 6 }, (_, i) => 44 - (Math.floor(t * 9 + i * 13) % 78)).flatMap((x, i) => [[x, -2, 3, 1, i % 2 ? DARK : RED], [x + (beat(t, 8) ? 0 : 1), -1, 1, 1, DARK], ...(i % 2 ? [[x, -5, 3, 3, i === 3 ? GOLD : LIME] as Part] : [])] as Part[]),
  },
  // one hangs from the web, one swings off the ground with it
  web: {
    pose: (f, t) => (f ? 'fallen' : beat(t, 2) ? 'liftA' : 'sled'),
    lift: (f, t) => (f ? 16 + 4 * Math.sin(t * 1.8) : 7 + 7 * Math.sin(t * 2.2)),
    stage: t => {
      const top = -18 - Math.round(2 * Math.sin(t * 1.8))
      return [[16, -48, 1, 48 + top, SNOW], ...Array.from({ length: 8 }, (_, i) => [-10 + i * 7, -12 - Math.round(7 * Math.sin((i / 7) * Math.PI)), 7, 1, i % 2 ? SNOW : ICE] as Part)]
    },
  },
  // not for anyone to lift
  thor: {
    place: facing(24),
    pose: (f, t) => (t % 6 > 5 ? 'splat' : isOdd(f, t, 3) ? 'bend' : 'pushA'),
    lift: (f, t) => (t % 6 > 5 ? 6 * Math.abs(Math.sin(t * 20 + (f ? 0 : 1))) : 0),
    held: (_, t) => (t % 6 > 5 ? [] : [[-6, -11 - (Math.floor(t * 5) % 3), 1, 2, ICE]]),
    stage: t => [[-4, -5, 9, 5, GREY], [-4, -5, 9, 1, STEEL], [0, -12, 1, 7, WOOD], [-1, -13, 3, 1, GOLD], ...(t % 6 > 5 && beat(t, 9) ? [[2, -44, 2, 10, SPARK], [0, -34, 3, 1, SPARK], [-1, -33, 2, 9, SPARK], [0, -24, 3, 1, SPARK], [1, -23, 1, 10, SPARK]] as Part[] : [])],
  },
  // it always comes back
  shield: {
    pose: (f, t) => { const c = t % 3.6; return f ? (Math.abs(c - 0.6) < 0.25 || Math.abs(c - 1.8) < 0.25 ? 'liftA' : 'stand') : Math.abs(c - 1.2) < 0.25 ? 'liftA' : 'stand' },
    stage: t => { const b = along(t, 0.6, [HIM, [16, -16], [-16, -16], [16, -16], HIM], 1, 3.6); return b ? [[b.x - 4, b.y, 9, 2, RED], [b.x - 3, b.y - 1, 7, 1, RED], [b.x - 2, b.y, 5, 1, SNOW], [b.x - 1, b.y, 3, 1, BLUE]] : [] },
  },
  // up they go, and all that lies about
  float: {
    pose: (f, t) => (isOdd(f, t, 2) ? 'sled' : 'liftA'),
    lift: (f, t) => 16 + 8 * Math.sin(t * 1.7 + (f ? 0 : 2)),
    stage: t => Array.from({ length: 6 }, (_, i) => [Math.round(30 * Math.cos(t * 0.9 + i)), Math.round(-16 + 9 * Math.sin(t * 0.9 + i))] as const).flatMap(([x, y], i) => [[x - 1, y - 1, 6, 6, '#C2374F'], [x, y, 4, 4, i % 3 ? SNOW : WOOD]] as Part[]),
  },
  bubble: {
    pose: (f, t) => (isOdd(f, t, 1) ? 'sit' : 'liftA'),
    lift: (f, t) => 13 + 8 * Math.sin(t * 1.5 + (f ? 0 : 2)),
    held: () => bubble(LIME),
  },
  // the apple on its head: he never misses
  target: {
    pose: (f, t) => (t % ARROW > 1.95 ? 'cheer' : f ? 'sit' : 'stand'),
    lift: (f, t) => (t % ARROW > 1.95 ? Math.abs(6 * Math.sin(t * 9 + (f ? 0 : 1))) : 0),
    held: (f, t) => (!f && t % ARROW < 1.8 ? [[-2, -13, 4, 3, RED], [0, -14, 1, 1, GREEN]] : []),
    stage: t => {
      const c = t % ARROW
      const x = c < 1.5 ? null : Math.max(-34, Math.round(44 - (c - 1.5) * 210))
      return [[-36, -16, 2, 9, SNOW], [-36, -14, 2, 5, RED], [-35, -7, 1, 7, WOOD], ...(x === null ? [] : [[x, -12, 9, 1, WOOD], [x - 1, -13, 2, 3, STEEL], [x + 8, -13, 2, 3, RED], ...(x < -14 ? [[x + 1, -13, 4, 3, RED] as Part] : [])] as Part[])]
    },
  },
  // as hard as they can, which is not very
  smash: {
    hat: ['..............', '....gggggg....', '...gggggggg...'],
    pose: (_, t) => (t % JUMP < 0.7 ? 'cheer' : t % JUMP < 1.1 ? 'bend' : 'stand'),
    lift: (_, t) => (t % JUMP < 0.7 ? 22 * Math.sin(((t % JUMP) / 0.7) * Math.PI) : 0),
    stage: t => { const u = t % JUMP - 0.7; return u > 0 && u < 0.6 ? [-1, 1].flatMap(way => [1, 2, 3].flatMap(i => [-16, 16].map(x => [x + Math.round(way * u * 11 * i), Math.min(-1, Math.round(-3 - 40 * u * (0.5 - u) * i)), 2, 2, i % 2 ? SNOW : ICE] as Part))) : [] },
  },
  bats: {
    hat: COWL,
    pose: (_, t) => (t % 4 < 3 ? 'stand' : 'peer'),
    behind: (_, t) => [[-7, -5, 4, 5, NIGHT], [beat(t, 4) ? -10 : -9, -3, 4, 3, NIGHT]],
    stage: t => [
      [-6, -40, 13, 9, SPARK], [-8, -38, 17, 5, SPARK], [-5, -37, 11, 2, DARK], [-1, -38, 3, 4, DARK],
      ...[0, 1, 2].flatMap(i => { const [x, y, up] = [Math.round(28 * Math.sin(t * 0.9 + i * 2.1)), Math.round(-22 + 5 * Math.sin(t * 2 + i)), beat(t + i * 0.1, 6) ? -1 : 1]; return [[x - 1, y, 3, 2, '#5B6275'], [x - 4, y + up, 3, 1, '#5B6275'], [x + 2, y + up, 3, 1, '#5B6275']] as Part[] }),
    ],
  },
  // he has one end of it, the back one the other, and the front one is in
  lasso: {
    pose: (f, t) => (f ? (ropeTurn(t) < -0.4 ? 'cheer' : 'stand') : beat(t, 2) ? 'pushA' : 'pushB'),
    lift: (f, t) => (f && ropeTurn(t) < 0 ? 16 * Math.sin(-ropeTurn(t) * (Math.PI / 2)) : 0),
    stage: t => {
      const turn = ropeTurn(t)
      return Array.from({ length: 14 }, (_, i) => { const u = i / 13; const far = 4 * u * (1 - u); return [-9 + i * 4, Math.min(-1, Math.round(-6 - far * (turn > 0 ? 17 * turn : 5 * turn))), 4, 1, i % 2 ? GOLD : SPARK] as Part })
    },
  },
} satisfies Record<string, Act>

export const ACTS = { ...SPORT, ...HANDS, ...FUN, ...WORK, ...HEROES }
export type ActName = keyof typeof ACTS
/** by a bit's name: null for the few in snow-bits.ts itself */
export const actOf = (bit: string): Act | null => (ACTS as Record<string, Act>)[bit] ?? null
