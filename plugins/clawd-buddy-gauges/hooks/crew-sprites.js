// Clawd pixel art from clawd-crew (https://github.com/hudcolighting/clawd-crew, GPL-3.0), copied unchanged,
// except the looks drawn for clawd-buddy-gauges and their entries in VARIANTS, which are our own.
// Clawd pixel art. Every animation is a list of frames, each frame a W x H
// grid of palette indices built from a few parts (body, eyes, arms, legs and
// one prop), so a state reads at a glance and both renderers (SVG on the
// remote surfaces, terminal cells) draw from the same grids.
//
// Proportions follow the CLI's own logo ( ▐▛███▜▌ ), whose quadrant pixels
// are twice as tall as wide: a 12 x 8 body, 1 x 2 eyes, 2 x 2 arms halfway
// down and four 1 x 2 legs.

import { gardenLooks } from './garden-sprites.js'
import { heroLooks } from './hero-sprites.js'

export const W = 24
export const H = 20

// Palette indices.
const B = 1 // body
const S = 2 // body shade
const K = 3 // ink
const WT = 4 // white
const G = 5 // gray
const D = 6 // dark gray
const BL = 7 // blue
const GR = 8 // green
const R = 9 // red
const Y = 10 // yellow
const L = 11 // light gray
const BR = 12 // brown
const MB = 13 // a small Clawd's body

export const PALETTE = [
  null,
  '#D97757',
  '#B4583A',
  '#1C1B1A',
  '#FFFFFF',
  '#8F8B84',
  '#4B4844',
  '#6A9BCC',
  '#6FAE5A',
  '#E0524A',
  '#F2C14E',
  '#C8C3B9',
  '#9A6B45',
  '#E8A084',
  '#CFDCEB', // snow in the shade
]

// The dark tile every Clawd stands on, and the floor line under his feet.
export const TILE = '#1b1a19'
export const FLOOR = '#2c2a27'

// Where the body's top-left corner sits when Clawd stands still; his legs
// reach the ground two rows under the body.
const BX = 6
const BY = 8
const BODY_W = 12
const BODY_H = 8
export const GROUND = BY + BODY_H + 2

// What a look draws past the grid's sides and top is kept beside it, for where there is room to show it (roomyFramesOf).
const SPILL = 13
const spills = new WeakMap()

const put = (g, x, y, c) => {
  if (x >= 0 && x < W && y >= 0 && y < H) g[y * W + x] = c
  else if (x >= -SPILL && x < W + SPILL && y >= -SPILL && y < GROUND) {
    if (!spills.has(g)) spills.set(g, new Map())
    spills.get(g).set(`${x},${y}`, c)
  }
}

const box = (g, x, y, w, h, c) => {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(g, x + i, y + j, c)
}

// Draws rows of characters, each mapped to a palette index; others are skipped.
const art = (g, x, y, rows, map) => {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const c = map[row[i]]
      if (c !== undefined) put(g, x + i, y + j, c)
    }
  })
}

// Each arm pose: rows from the body's top, and how tall.
const ARMS = { rest: [4, 2], mid: [2, 2], up: [-2, 3], down: [6, 2] }

const arm = (g, x, by, kind, c) => {
  if (kind === 'none') return
  const [dy, h] = ARMS[kind]
  box(g, x, by + dy, 2, h, c)
}

const eyes = (g, bx, by, bw, bh, kind) => {
  const xs = [bx + 2, bx + bw - 3]
  xs.forEach((x, side) => {
    const inward = side === 0 ? 0 : -1
    switch (kind) {
      case 'closed':
        box(g, x + inward, by + 3, 2, 1, K)
        break
      // Shut tight, halfway down however flat he has been pressed.
      case 'squished':
        box(g, x + inward, by + Math.floor((bh - 1) / 2), 2, 1, K)
        break
      // Open, on a body pressed too flat for his usual eyes.
      case 'dot':
        put(g, x, by + Math.floor((bh - 1) / 2), K)
        break
      // His left eye peeking open, the right still shut.
      case 'wink':
        if (side === 0) box(g, x, by + 2, 1, 2, K)
        else box(g, x + inward, by + 3, 2, 1, K)
        break
      case 'up':
        box(g, x, by + 1, 1, 2, K)
        break
      case 'upright':
        box(g, x + 1, by + 1, 1, 2, K)
        break
      case 'upleft':
        box(g, x - 1, by + 1, 1, 2, K)
        break
      case 'down':
        box(g, x, by + 3, 1, 2, K)
        break
      case 'downleft':
        box(g, x - 1, by + 3, 1, 2, K)
        break
      case 'downright':
        box(g, x + 1, by + 3, 1, 2, K)
        break
      case 'left':
        box(g, x - 1, by + 2, 1, 2, K)
        break
      case 'right':
        box(g, x + 1, by + 2, 1, 2, K)
        break
      case 'wide':
        box(g, x, by + 1, 1, 3, K)
        break
      // Big shiny pleading eyes, a glint in each.
      case 'plead':
        box(g, x + inward, by + 1, 2, 3, K)
        put(g, x + inward + 1, by + 1, WT)
        break
      // Screwed up tight, > <, pushing hard.
      case 'squeeze':
        put(g, side === 0 ? x - 1 : x + 1, by + 1, K)
        put(g, x, by + 2, K)
        put(g, side === 0 ? x - 1 : x + 1, by + 3, K)
        break
      // Glaring, a brow slanting down to his nose: powered up.
      case 'fierce':
        box(g, x, by + 2, 1, 2, K)
        put(g, side === 0 ? x + 1 : x - 1, by + 1, K)
        put(g, x, by + 1, K)
        break
      case 'happy':
        put(g, x - 1, by + 3, K)
        put(g, x, by + 2, K)
        put(g, x + 1, by + 3, K)
        break
      case 'wince': {
        // Pinched >.< eyes: inward-pointing chevrons.
        const outer = side === 0 ? x - 1 : x + 1
        put(g, outer, by + 1, K)
        put(g, x, by + 2, K)
        put(g, outer, by + 3, K)
        break
      }
      case 'x':
        put(g, x - 1, by + 1, K)
        put(g, x + 1, by + 1, K)
        put(g, x, by + 2, K)
        put(g, x - 1, by + 3, K)
        put(g, x + 1, by + 3, K)
        break
      default:
        box(g, x, by + 2, 1, 2, K)
    }
  })
}

// Red polka-dot briefs (`briefs` on a frame): a band round his hips and a
// V below it, white dots scattered over them.
const briefs = (g, bx, by, bw, bh) => {
  if (bh < 7) return
  const mid = bx + Math.floor(bw / 2)
  box(g, bx, by + bh - 2, bw, 1, R)
  box(g, mid - 3, by + bh - 1, 6, 1, R)
  for (let x = bx + 2; x < bx + bw - 1; x += 4) put(g, x, by + bh - 2, WT)
  put(g, mid, by + bh - 1, WT)
}

// Clawd himself. `dy` moves him and his legs (a hop), `breathe` sinks the
// body a row onto shortened legs, `squash` trades height for width, `lie`
// rests the squashed body on the ground with the legs tucked under.
const clawd = (g, o) => {
  const sq = o.squash ?? o.lie ?? 0
  const bw = BODY_W + 2 * sq
  const bh = BODY_H - sq
  const bx = BX + (o.dx ?? 0) - sq
  const by = o.lie !== undefined ? GROUND - bh : BY + (o.dy ?? 0) + sq + (o.breathe ? 1 : 0)
  const c = o.color ?? B
  const legs = o.lie !== undefined ? 'none' : (o.legs ?? 'stand')
  if (legs !== 'none') {
    const ground = GROUND + (o.dy ?? 0)
    const top = by + bh
    ;[bx + 1, bx + 3, bx + bw - 4, bx + bw - 2].forEach((x, i) => {
      if ((legs === 'kickL' && i === 0) || (legs === 'kickR' && i === 3)) {
        box(g, legs === 'kickL' ? x - 2 : x, top, 3, 1, c)
        return
      }
      let bottom = legs === 'tuck' ? top + 1 : ground
      if (legs === 'walkA' && i % 2 === 0) bottom -= 1
      if (legs === 'walkB' && i % 2 === 1) bottom -= 1
      for (let y = top; y < bottom; y++) put(g, x, y, c)
    })
  }
  box(g, bx, by, bw, bh, c)
  if (o.briefs) briefs(g, bx, by, bw, bh)
  arm(g, bx - 2, by, o.armL ?? 'rest', c)
  arm(g, bx + bw, by, o.armR ?? 'rest', c)
  eyes(g, bx, by, bw, bh, o.eyes ?? 'open')
}

const INK = { o: G, w: WT }

// A rounded white bubble over his right shoulder, its tail pointing at him.
const bubble = g => {
  art(g, 14, 0, ['.ooooooo.', 'owwwwwwwo', 'owwwwwwwo', 'owwwwwwwo', 'owwwwwwwo', '.ooooooo.'], INK)
  put(g, 15, 6, G)
  put(g, 14, 7, G)
}

// A thought cloud over his right shoulder, and the puffs trailing to it.
const cloud = g => art(g, 15, 0, ['.oooooo.', 'owwwwwwo', 'owwwwwwo', 'owwwwwwo', '.oooooo.'], INK)
const puffs = g => {
  put(g, 15, 6, G)
  put(g, 14, 7, G)
}

const GLYPHS = {
  '?': ['###', '..#', '.##', '...', '.#.'],
  '!': ['#', '#', '#', '.', '#'],
  z: ['###', '..#', '.#.', '###'],
  Z: ['####', '...#', '..#.', '.#..', '####'],
  '+': ['.#.', '###', '.#.'],
}

const glyph = (g, ch, x, y, c) => art(g, x, y, GLYPHS[ch], { '#': c })

// A small Clawd standing at column `x`: a 5 x 3 body, an arm each side and
// four legs, a little paler than the big one. `side` is which side of the
// big Clawd he stands on: he looks toward him and salutes with the outer arm.
// `lift` stands him that many rows higher, on another's head.
const mini = (g, x, pose, side, lift = 0) => {
  const y = (pose === 'hop' ? 13 : 14) - lift
  box(g, x + 1, y, 5, 3, MB)
  const outer = side === 'left' ? x : x + 6
  const inner = side === 'left' ? x + 6 : x
  put(g, inner, y + 2, MB)
  if (pose === 'salute') {
    put(g, outer, y, MB)
    put(g, outer, y - 1, MB)
  } else {
    put(g, outer, y + 2, MB)
  }
  const look = side === 'left' ? 1 : -1
  put(g, x + 2 + look, y + 1, K)
  put(g, x + 4 + look, y + 1, K)
  const legs = { walkA: [1, 4], walkB: [2, 5], hop: [2, 4] }[pose] ?? [1, 2, 4, 5]
  for (const leg of legs) put(g, x + leg, y + 3, MB)
}

// A small Clawd of a crowd, the top-left of its 5 x 3 body at (x, y), on four
// legs, an arm each side. Poses: 'stand', 'hop' (a row up), 'cheer'
// (both arms up off its top corners), 'stepA' and 'stepB' (marching, a pair
// of legs lifted).
const member = (g, x, y, pose) => {
  const top = pose === 'hop' ? y - 1 : y
  box(g, x, top, 5, 3, MB)
  put(g, x + 1, top + 1, K)
  put(g, x + 3, top + 1, K)
  const legs = { stepA: [0, 3], stepB: [1, 4], hop: [1, 3] }[pose] ?? [0, 1, 3, 4]
  for (const leg of legs) put(g, x + leg, top + 3, MB)
  // Arms: up off its top corners to cheer, else at its sides, where a
  // neighbor's arm meets it, hand in hand.
  if (pose === 'cheer') {
    put(g, x, top - 1, MB)
    put(g, x + 4, top - 1, MB)
  } else {
    put(g, x - 1, top + 2, MB)
    put(g, x + 5, top + 2, MB)
  }
}

// Where the crowd stands, left to right: one beside the podium, four in a row
// on the floor in front of it, one beside it on the other side.
const CROWD = [
  [0, 9],
  [0, 14],
  [6, 14],
  [12, 14],
  [18, 14],
  [19, 9],
]

// How high the podium lifts him, and the podium itself under his feet.
const PODIUM_LIFT = -6
const podium = g => {
  box(g, 5, GROUND + PODIUM_LIFT, 14, 1, L)
  box(g, 5, GROUND + PODIUM_LIFT + 1, 14, 1, D)
}

// Props: drawn behind Clawd unless HELD lists them, each taking a step that
// advances once per frame of its animation.
const PROPS = {
  // A thought cloud filling with dots; at step -1 only its trail of puffs.
  dots: (g, n) => {
    puffs(g)
    if (n < 0) return
    cloud(g)
    for (let i = 0; i < n; i++) put(g, 17 + i * 2, 2, K)
  },
  // The cloud holding a lit bulb: an idea. Odd steps add its rays.
  idea: (g, n) => {
    puffs(g)
    cloud(g)
    art(g, 17, 1, ['.yy.', 'yyyy', '.gg.'], { y: Y, g: G })
    if (n % 2 === 1) {
      put(g, 16, 2, Y)
      put(g, 21, 2, Y)
    }
  },
  // A speech bubble whose two lines grow; steps 0-6 write one reply, 7-13
  // the next, with lines of other lengths.
  speech: (g, n) => {
    bubble(g)
    const step = n % 7
    let left = step === 0 ? 0 : step * 2 - 1
    const lines = n < 7 ? [5, 5] : [3, 5]
    lines.forEach((max, i) => {
      const width = Math.min(left, max)
      if (width > 0) box(g, 16, 2 + i * 2, width, 1, D)
      left -= width
    })
  },
  ask: (g, n) => {
    bubble(g)
    glyph(g, '?', 17, n % 2 === 0 ? 1 : 0, K)
  },
  alert: (g, n) => {
    bubble(g)
    glyph(g, '!', 18, n % 2 === 0 ? 1 : 0, B)
  },
  // The back of a laptop lid with a steady glowing logo, `glow` its color,
  // its base below.
  laptop: (g, glow = WT) => {
    box(g, BX + 1, BY + 4, 10, 4, G)
    box(g, BX + 1, BY + 4, 10, 1, L)
    box(g, BX + 5, BY + 6, 2, 1, glow)
    box(g, BX, BY + 8, 12, 1, D)
  },
  // A book held up in front of him with its covers to us, so only his eyes
  // peek over the pages' edge. `turn` is a page flipping over the top: 1
  // lifting on the right, 2 upright at the spine, 3 falling to the left.
  book: (g, { turn = 0 } = {}) => {
    art(g, BX - 1, BY + 4, ['wwwwww.wwwwww', 'cccccckcccccc', 'cyyyyckcccccc', 'cccccckcccccc', 'cccccckcccccc'], {
      w: WT,
      c: BL,
      k: D,
      y: Y,
    })
    if (turn === 1) box(g, BX + 7, BY + 3, 2, 1, WT)
    if (turn === 2) box(g, BX + 5, BY + 2, 1, 2, WT)
    if (turn === 3) box(g, BX + 3, BY + 3, 2, 1, WT)
  },
  // A magnifying glass in his right hand: `level` 0 held low, 1 at his
  // shoulder, 2 raised high; a glint crosses the lens.
  magnifier: (g, { level = 1, glint = 0 } = {}) => {
    const y = [7, 5, 1][level]
    const hand = [BY + 4, BY + 2, BY - 2][level]
    art(g, 19, y, ['.ooo.', 'obbbo', 'obbbo', 'obbbo', '.ooo.'], { o: G, b: BL })
    put(g, 20 + (glint % 3), y + 1, WT)
    for (let row = y + 5; row <= hand; row++) put(g, 20, row, BR)
  },
  terminal: (g, n) => {
    box(g, 15, 0, 9, 7, D)
    box(g, 15, 0, 9, 1, L)
    put(g, 16, 0, R)
    put(g, 17, 0, Y)
    put(g, 18, 0, GR)
    art(g, 16, 2, ['#.', '.#', '#.'], { '#': GR })
    const typed = n % 4
    if (typed > 0) box(g, 19, 3, typed, 1, L)
    if (n % 2 === 0) box(g, 19 + typed, 4, 2, 1, WT)
  },
  // A globe whose continents scroll past as it spins.
  globe: (g, n) => {
    const disc = ['..###..', '.#####.', '#######', '#######', '#######', '.#####.', '..###..']
    const land = ['.....##.......', '..####.....#..', '.###....##.##.', '..##.....####.', '....#.....##..', '..........#...', '..............']
    disc.forEach((row, j) => {
      for (let i = 0; i < 7; i++) {
        if (row[i] === '#') put(g, 16 + i, j, land[j][(i + n) % 14] === '#' ? GR : BL)
      }
    })
  },
  // A clipboard held at his right side, a tick appearing by each line in turn.
  clipboard: (g, n) => {
    box(g, 19, 7, 5, 8, BR)
    box(g, 20, 8, 3, 6, WT)
    box(g, 20, 6, 2, 2, G)
    for (let i = 0; i < 3; i++) {
      const row = 9 + i * 2
      if (i < n) put(g, 20, row, GR)
      box(g, 21, row, 2, 1, G)
    }
  },
  // Two gears turning, and a wrench in his right hand working the lower one.
  workshop: (g, n) => {
    const a = ['.#.#.', '#####', '##.##', '#####', '.#.#.']
    const b = ['#.#.#', '.###.', '##.##', '.###.', '#.#.#']
    const turn = Math.floor(n / 2) % 2
    art(g, 14, 0, turn === 0 ? a : b, { '#': L })
    art(g, 18, 2, turn === 0 ? b : a, { '#': G })
    const wrench = turn === 0 ? ['#.#', '###', '.#.', '.#.'] : ['.#.#', '.###', '.#..', '#...']
    art(g, 19, 7, wrench, { '#': L })
  },
  // Two small Clawds at his feet taking orders; each step names their poses.
  minis: (g, { a = 'stand', b = 'stand' } = {}) => {
    mini(g, 0, a, 'left')
    mini(g, 17, b, 'right')
  },
  // He stands on a podium before a crowd of small Clawds; the step is each
  // one's pose, in the order CROWD lists them.
  crowd: (g, poses) => {
    podium(g)
    CROWD.forEach(([x, y], i) => member(g, x, y, poses[i] ?? 'stand'))
  },
  // Z's rising off him as he sleeps, a new one every other step, each
  // growing as it floats up and away. A negative step shows none.
  zz: (g, t) => {
    if (t < 0) return
    const levels = [
      () => glyph(g, 'z', 16, 8, G),
      () => glyph(g, 'z', 18, 5, L),
      () => glyph(g, 'Z', 19, 1, L),
    ]
    levels.forEach((draw, k) => {
      if ((((t - k) % 2) + 2) % 2 === 0) draw()
    })
  },
  // Three stars circling over his head while he is dizzy; the nearer ones,
  // low on the ring, are drawn bigger.
  dizzy: (g, n) => {
    for (let i = 0; i < 3; i++) {
      const angle = ((n % 6) / 6 + i / 3) * Math.PI * 2
      const x = Math.round(BX + 6 + Math.cos(angle) * 6)
      const y = Math.round(5 + Math.sin(angle) * 1.5)
      if (Math.sin(angle) > 0.3) glyph(g, '+', x - 1, y - 1, Y)
      else put(g, x, y, Y)
    }
  },
  // A bead of sweat running down beside his head.
  sweat: (g, n) => {
    put(g, BX + BODY_W, BY - 1 + n, BL)
    put(g, BX + BODY_W, BY + n, BL)
  },
  sparkles: (g, n) => {
    const spots = [
      [1, 5],
      [19, 2],
      [21, 10],
      [0, 12],
      [17, 6],
      [4, 1],
    ]
    spots.forEach(([x, y], i) => {
      if ((i + n) % 2 === 0) glyph(g, '+', x, y, Y)
      else put(g, x + 1, y + 1, Y)
    })
  },
  // A hydraulic press: its housing at the top, a rod down to a steel plate
  // with a hazard-striped edge. The step is the row the plate's top is on.
  press: (g, top) => {
    box(g, 8, 0, 8, 2, D)
    box(g, 8, 0, 8, 1, G)
    if (top > 2) box(g, 11, 2, 2, top - 2, L)
    box(g, 3, top, 18, 1, G)
    for (let x = 3; x < 21; x++) put(g, x, top + 1, Math.floor((x - 3) / 2) % 2 === 0 ? Y : D)
  },
  oops: (g, n) => {
    glyph(g, '!', 18, 1 + (n % 2), R)
    glyph(g, '!', 20, 2 - (n % 2), R)
  },
}

const HELD = new Set(['laptop', 'book', 'clipboard', 'magnifier', 'press', 'minis', 'crowd', 'workshop'])

const range = n => Array.from({ length: n }, (_, i) => i)

// A run of typing: the hands take turns on the keys, the eyes stay on them.
const typed = (count, extra = {}) =>
  range(count).map(i => ({ eyes: 'down', armL: i % 2 === 0 ? 'mid' : 'rest', armR: i % 2 === 0 ? 'rest' : 'mid', prop: ['laptop'], ...extra }))

// Each frame is Clawd's pose and a prop with its step, or several as `props`.
const ANIMS = {
  // Waiting for a prompt, but not still: he breathes, glances around, blinks,
  // shuffles a step, stretches and taps a foot. No wave or hop: those mean
  // "needs you" and "done".
  idle: {
    ms: 260,
    frames: [
      {},
      {},
      { breathe: 1 },
      { breathe: 1 },
      { eyes: 'left' },
      { eyes: 'left' },
      { eyes: 'left' },
      {},
      { eyes: 'right' },
      { eyes: 'right' },
      { eyes: 'right' },
      {},
      { eyes: 'closed' },
      {},
      { dx: -1, legs: 'walkA', eyes: 'left' },
      { dx: -1, legs: 'walkB', eyes: 'left' },
      { dx: -1 },
      { legs: 'walkA' },
      {},
      { squash: -1, armL: 'up', armR: 'up', eyes: 'closed' },
      { squash: -1, armL: 'up', armR: 'up', eyes: 'closed' },
      { armL: 'mid', armR: 'mid' },
      {},
      { breathe: 1 },
      { breathe: 1 },
      {},
      { legs: 'walkA' },
      {},
      { legs: 'walkA' },
      {},
    ],
  },
  // Ten seconds of sleep: slow breaths under a stream of Z's; he twitches
  // an arm, peeks out with one eye (the Z's pause), and shifts over.
  sleeping: {
    ms: 500,
    frames: range(20).map(f => {
      const frame = { lie: [2, 2, 3, 3][f % 4], eyes: 'closed', prop: ['zz', f] }
      if (f === 6 || f === 7) frame.armR = 'mid'
      if (f === 12 || f === 13) Object.assign(frame, { eyes: 'wink', prop: ['zz', -1] })
      if (f === 16 || f === 17) frame.dx = 1
      return frame
    }),
  },
  // Hand on his chin under a filling thought cloud: he looks about, shifts
  // his weight, taps a foot, and now and then a bulb lights up.
  thinking: {
    ms: 350,
    frames: [
      { eyes: 'up', armL: 'mid', prop: ['dots', 0] },
      { eyes: 'up', armL: 'mid', prop: ['dots', 0] },
      { eyes: 'up', armL: 'mid', prop: ['dots', 1] },
      { eyes: 'up', armL: 'mid', prop: ['dots', 2] },
      { eyes: 'up', armL: 'mid', prop: ['dots', 3] },
      { eyes: 'upleft', armL: 'mid', prop: ['dots', 3] },
      { eyes: 'upleft', armL: 'mid', breathe: 1, prop: ['dots', 3] },
      { eyes: 'closed', armL: 'mid', breathe: 1, prop: ['dots', 3] },
      { eyes: 'upright', armL: 'mid', prop: ['dots', 1] },
      { eyes: 'upright', armL: 'mid', prop: ['dots', 2] },
      { eyes: 'upright', armL: 'mid', prop: ['dots', 3] },
      { eyes: 'up', armL: 'mid', dx: 1, prop: ['dots', 3] },
      { eyes: 'up', armL: 'mid', dx: 1, legs: 'walkA', prop: ['dots', 3] },
      { eyes: 'up', armL: 'mid', dx: 1, prop: ['dots', 3] },
      { eyes: 'up', armL: 'mid', dx: 1, legs: 'walkA', prop: ['dots', 3] },
      { eyes: 'left', armL: 'mid', prop: ['dots', 2] },
      { eyes: 'left', armL: 'mid', breathe: 1, prop: ['dots', 3] },
      { eyes: 'wide', prop: ['idea', 0] },
      { eyes: 'wide', armR: 'up', prop: ['idea', 1] },
      { eyes: 'happy', armR: 'up', prop: ['idea', 0] },
      { eyes: 'happy', armR: 'mid', prop: ['idea', 1] },
      { eyes: 'up', armL: 'mid', prop: ['dots', 0] },
      { eyes: 'up', armL: 'mid', breathe: 1, prop: ['dots', 0] },
      { eyes: 'closed', armL: 'mid', prop: ['dots', 0] },
    ],
  },
  // He talks with his hands while a reply fills the bubble line by line,
  // pauses, and starts on the next.
  responding: {
    ms: 300,
    frames: [
      ...[0, 1, 2, 3, 4, 5, 6, 6, 6].map((n, i) => ({ breathe: i % 2, armR: i % 3 === 1 ? 'mid' : 'rest', prop: ['speech', n] })),
      { eyes: 'closed', prop: ['speech', 6] },
      { prop: ['speech', 6] },
      { eyes: 'right', prop: ['speech', 6] },
      ...[7, 8, 9, 10, 11, 12, 13, 13, 13].map((n, i) => ({
        breathe: i % 2,
        armL: i % 3 === 0 ? 'mid' : 'rest',
        armR: i % 3 === 2 ? 'mid' : 'rest',
        dx: i >= 3 && i < 7 ? 1 : 0,
        prop: ['speech', n],
      })),
      { eyes: 'happy', prop: ['speech', 13] },
      { eyes: 'happy', armR: 'mid', prop: ['speech', 13] },
      { eyes: 'closed', prop: ['speech', 13] },
      { prop: ['speech', 0] },
      { breathe: 1, prop: ['speech', 0] },
      { eyes: 'left', prop: ['speech', 0] },
      { prop: ['speech', 0] },
    ],
  },
  // Ten seconds at the laptop: bursts of typing between a look at the
  // screen, a think, a blink and a sit back.
  typing: {
    ms: 250,
    frames: [
      ...typed(8),
      { eyes: 'downright', prop: ['laptop'] },
      { eyes: 'downright', prop: ['laptop'] },
      { eyes: 'down', prop: ['laptop'] },
      ...typed(6),
      { eyes: 'up', prop: ['laptop'] },
      { eyes: 'up', breathe: 1, prop: ['laptop'] },
      { eyes: 'upright', prop: ['laptop'] },
      ...typed(8),
      { eyes: 'closed', prop: ['laptop'] },
      { eyes: 'down', prop: ['laptop'] },
      ...typed(6),
      { eyes: 'down', breathe: 1, prop: ['laptop'] },
      { eyes: 'down', breathe: 1, prop: ['laptop'] },
      ...typed(2),
    ],
  },
  // From behind the book: his eyes go down the left page, then the right,
  // and a page flips over the top as he turns it.
  reading: {
    ms: 340,
    frames: [
      ...range(4).map(() => ({ eyes: 'downleft', prop: ['book', {}] })),
      ...range(4).map(() => ({ eyes: 'downright', prop: ['book', {}] })),
      { eyes: 'closed', prop: ['book', {}] },
      { eyes: 'downright', armR: 'mid', prop: ['book', { turn: 1 }] },
      { eyes: 'down', armR: 'mid', prop: ['book', { turn: 2 }] },
      { eyes: 'downleft', prop: ['book', { turn: 3 }] },
      ...range(4).map(() => ({ eyes: 'downleft', prop: ['book', {}] })),
      ...range(4).map(() => ({ eyes: 'downright', prop: ['book', {}] })),
      { eyes: 'downright', breathe: 1, prop: ['book', {}] },
      { eyes: 'downright', armR: 'mid', prop: ['book', { turn: 1 }] },
      { eyes: 'down', armR: 'mid', prop: ['book', { turn: 2 }] },
      { eyes: 'downleft', prop: ['book', { turn: 3 }] },
      { eyes: 'down', prop: ['book', {}] },
      { eyes: 'closed', prop: ['book', {}] },
      { eyes: 'down', prop: ['book', {}] },
      { eyes: 'downleft', prop: ['book', {}] },
    ],
  },
  // He raises the magnifying glass high and lowers it again, peering through.
  searching: {
    ms: 280,
    frames: [
      [0, 0],
      [0, 1],
      [1, 1],
      [2, 0],
      [2, 1],
      [2, 2],
      [1, 2],
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 0],
      [2, 1],
      [2, 2],
      [2, 0],
      [1, 1],
      [0, 2],
      [0, 0],
      [1, 1],
    ].map(([level, glint]) => ({ eyes: level === 2 ? 'upright' : 'right', armR: ['rest', 'mid', 'up'][level], prop: ['magnifier', { level, glint }] })),
  },
  running: {
    ms: 110,
    frames: range(8).map(n => ({
      legs: n % 2 === 0 ? 'walkA' : 'walkB',
      dy: n % 2 === 0 ? 0 : -1,
      armL: n % 2 === 0 ? 'mid' : 'down',
      armR: n % 2 === 0 ? 'down' : 'mid',
      eyes: 'upright',
      prop: ['terminal', Math.floor(n / 2)],
    })),
  },
  // Beside a spinning globe: he points at it, sways, hops with his arms up,
  // taps a foot and reaches for it.
  browsing: {
    ms: 200,
    frames: range(28).map(n => {
      const pose =
        n < 7
          ? { eyes: 'upright', armR: 'mid' }
          : n < 12
            ? { eyes: 'up', armL: 'mid', dx: n % 2 === 0 ? -1 : 0 }
            : n < 16
              ? { eyes: 'happy', armL: 'up', armR: 'up', dy: n % 2 === 0 ? -1 : 0, legs: n % 2 === 0 ? 'tuck' : 'stand' }
              : n < 22
                ? { eyes: 'right', armR: 'up', legs: n % 2 === 0 ? 'walkA' : 'stand' }
                : { eyes: 'upright', armR: n % 2 === 0 ? 'mid' : 'rest', breathe: n % 2 }
      return { ...pose, prop: ['globe', n] }
    }),
  },
  // The big Clawd gives orders to two small ones at his feet: they salute in
  // turn, march in place, and hop to it.
  delegating: {
    ms: 260,
    frames: [
      { eyes: 'left', armL: 'mid', prop: ['minis', {}] },
      { eyes: 'left', armL: 'up', prop: ['minis', {}] },
      { eyes: 'left', armL: 'up', prop: ['minis', { a: 'salute' }] },
      { eyes: 'left', armL: 'mid', prop: ['minis', { a: 'salute' }] },
      { eyes: 'right', armR: 'mid', prop: ['minis', {}] },
      { eyes: 'right', armR: 'up', prop: ['minis', {}] },
      { eyes: 'right', armR: 'up', prop: ['minis', { b: 'salute' }] },
      { eyes: 'right', armR: 'mid', prop: ['minis', { b: 'salute' }] },
      { eyes: 'down', armL: 'mid', armR: 'mid', prop: ['minis', { a: 'walkA', b: 'walkB' }] },
      { eyes: 'down', armL: 'up', armR: 'up', prop: ['minis', { a: 'walkB', b: 'walkA' }] },
      { eyes: 'down', armL: 'mid', armR: 'mid', prop: ['minis', { a: 'walkA', b: 'walkB' }] },
      { eyes: 'down', armL: 'up', armR: 'up', prop: ['minis', { a: 'walkB', b: 'walkA' }] },
      { eyes: 'happy', prop: ['minis', { a: 'hop' }] },
      { eyes: 'happy', prop: ['minis', { b: 'hop' }] },
      { eyes: 'happy', prop: ['minis', { a: 'hop' }] },
      { breathe: 1, prop: ['minis', {}] },
    ],
  },
  // A big job: up on a podium he conducts a crowd of small Clawds. A wave
  // runs through them, left to right, as he waves them on; they cheer one by
  // one; then everyone marches in place while he keeps the beat.
  rallying: {
    ms: 220,
    frames: [
      ...range(8).map(n => ({
        dy: PODIUM_LIFT,
        eyes: n < 4 ? 'downleft' : 'downright',
        armL: n % 4 < 2 ? 'up' : 'mid',
        armR: n % 4 < 2 ? 'mid' : 'up',
        prop: ['crowd', CROWD.map((_, i) => (n === i || n === i + 1 ? 'hop' : 'stand'))],
      })),
      ...range(8).map(n => ({
        dy: PODIUM_LIFT,
        eyes: n < 6 ? 'down' : 'happy',
        armL: 'up',
        armR: 'up',
        prop: ['crowd', CROWD.map((_, i) => (i <= n ? 'cheer' : 'stand'))],
      })),
      ...range(8).map(n => ({
        dy: PODIUM_LIFT,
        eyes: n % 4 < 2 ? 'down' : 'happy',
        armL: n % 2 === 0 ? 'mid' : 'rest',
        armR: n % 2 === 0 ? 'rest' : 'mid',
        prop: ['crowd', CROWD.map((_, i) => ((i + n) % 2 === 0 ? 'stepA' : 'stepB'))],
      })),
    ],
  },
  // A clipboard at his side: he reads it, ticks lines off, nods, looks up to
  // think, and starts a fresh page.
  planning: {
    ms: 330,
    frames: [
      { eyes: 'right', armR: 'mid', prop: ['clipboard', 0] },
      { eyes: 'downright', armR: 'mid', prop: ['clipboard', 0] },
      { eyes: 'downright', armR: 'mid', prop: ['clipboard', 1] },
      { eyes: 'right', armR: 'mid', breathe: 1, prop: ['clipboard', 1] },
      { eyes: 'downright', armR: 'mid', prop: ['clipboard', 1] },
      { eyes: 'downright', armR: 'mid', prop: ['clipboard', 2] },
      { eyes: 'right', armR: 'mid', breathe: 1, prop: ['clipboard', 2] },
      { eyes: 'up', armR: 'mid', prop: ['clipboard', 2] },
      { eyes: 'upleft', armR: 'mid', prop: ['clipboard', 2] },
      { eyes: 'downright', armR: 'mid', prop: ['clipboard', 2] },
      { eyes: 'downright', armR: 'mid', prop: ['clipboard', 3] },
      { eyes: 'happy', armR: 'mid', prop: ['clipboard', 3] },
      { eyes: 'happy', armR: 'mid', armL: 'mid', prop: ['clipboard', 3] },
      { eyes: 'closed', armR: 'mid', prop: ['clipboard', 3] },
      { eyes: 'right', armR: 'mid', prop: ['clipboard', 3] },
      { eyes: 'right', armR: 'mid', prop: ['clipboard', 0] },
    ],
  },
  // Wrench in hand, he turns the lower of two gears a notch at a time.
  tooling: {
    ms: 220,
    frames: range(16).map(n => ({
      eyes: n % 8 < 6 ? 'upright' : 'right',
      armR: 'mid',
      prop: ['workshop', n],
    })),
  },
  // He waves, taps a foot, hops with both arms up to be seen, waves the other
  // arm and looks around, while his bubble asks and then exclaims.
  waiting: {
    ms: 280,
    frames: [
      ...range(6).map(n => ({ eyes: 'wide', armR: n % 2 === 0 ? 'up' : 'mid', prop: ['ask', n] })),
      ...range(6).map(n => ({ eyes: n % 3 === 2 ? 'closed' : 'open', legs: n % 2 === 0 ? 'walkA' : 'stand', prop: ['ask', 0] })),
      ...range(4).map(n => ({
        eyes: 'wide',
        armL: 'up',
        armR: 'up',
        dy: n % 2 === 0 ? -2 : 0,
        legs: n % 2 === 0 ? 'tuck' : 'stand',
        prop: ['alert', n],
      })),
      ...range(6).map(n => ({ eyes: 'wide', armL: n % 2 === 0 ? 'up' : 'mid', prop: ['alert', n] })),
      ...range(4).map(n => ({ eyes: n < 2 ? 'left' : 'right', dx: n < 2 ? -1 : 1, prop: ['ask', n] })),
      ...range(4).map(n => ({ eyes: 'wide', armR: n % 2 === 0 ? 'up' : 'mid', breathe: n % 2, prop: ['ask', n] })),
    ],
  },
  done: {
    ms: 130,
    frames: [
      { squash: 1, eyes: 'happy', prop: ['sparkles', 0] },
      { dy: -2, legs: 'tuck', armL: 'up', armR: 'up', eyes: 'happy', prop: ['sparkles', 1] },
      { dy: -4, legs: 'tuck', armL: 'up', armR: 'up', eyes: 'happy', prop: ['sparkles', 0] },
      { dy: -5, legs: 'tuck', armL: 'up', armR: 'up', eyes: 'happy', prop: ['sparkles', 1] },
      { dy: -4, legs: 'tuck', armL: 'up', armR: 'up', eyes: 'happy', prop: ['sparkles', 0] },
      { dy: -2, armL: 'mid', armR: 'mid', eyes: 'happy', prop: ['sparkles', 1] },
      { squash: 1, eyes: 'happy', prop: ['sparkles', 0] },
      { eyes: 'happy', prop: ['sparkles', 1] },
      { eyes: 'happy', prop: ['sparkles', 0] },
      { eyes: 'happy', prop: ['sparkles', 1] },
    ],
  },
  // The shock (shaking, dark and X-eyed under a red "!!") and a dizzy spell
  // with stars circling his head, over and over while the error shows.
  error: {
    ms: 140,
    frames: [
      ...range(8).map(n => ({ color: S, eyes: 'x', dx: [0, -1, 0, 1][n % 4], armL: 'down', armR: 'down', prop: ['oops', n] })),
      ...range(24).map(n => ({
        color: S,
        eyes: 'x',
        breathe: 1,
        dx: [0, 0, -1, -1, 0, 0, 1, 1][n % 8],
        armL: 'down',
        armR: 'down',
        prop: ['dizzy', Math.floor(n / 2)],
      })),
    ],
  },
  // A hydraulic press comes down and squashes him flat, presses him flatter
  // still, and lifts; he lies flat a moment, comes to, and pops back up. The
  // press step is its plate's row.
  compacting: {
    ms: 150,
    frames: [
      { eyes: 'up', prop: ['press', 2] },
      { eyes: 'up', prop: ['press', 4] },
      { eyes: 'wide', prop: ['press', 6] },
      { squash: 2, eyes: 'closed', armL: 'mid', armR: 'mid', prop: ['press', 8] },
      { squash: 4, eyes: 'squished', armL: 'mid', armR: 'mid', prop: ['press', 10] },
      { squash: 5, eyes: 'squished', armL: 'none', armR: 'none', prop: ['press', 11] },
      { lie: 6, eyes: 'squished', prop: ['press', 14] },
      { lie: 6, eyes: 'squished', prop: ['press', 14] },
      { lie: 7, eyes: 'squished', prop: ['press', 15] },
      { lie: 7, eyes: 'squished', prop: ['press', 15] },
      { lie: 7, eyes: 'squished', prop: ['press', 15] },
      { lie: 6, eyes: 'squished', prop: ['press', 14] },
      { lie: 6, eyes: 'squished', prop: ['press', 11] },
      { lie: 6, eyes: 'squished', prop: ['press', 7] },
      { lie: 6, eyes: 'squished', prop: ['press', 2] },
      { lie: 6, eyes: 'dot', prop: ['press', 2] },
      { lie: 5, eyes: 'dot', prop: ['press', 2] },
      { squash: -2, armL: 'up', armR: 'up', eyes: 'happy', prop: ['press', 2] },
      { dy: -2, legs: 'tuck', armL: 'up', armR: 'up', eyes: 'happy', prop: ['press', 2] },
      { dy: -1, armL: 'mid', armR: 'mid', eyes: 'happy', prop: ['press', 2] },
      { squash: 1, eyes: 'happy', prop: ['press', 2] },
      { prop: ['press', 2] },
      { eyes: 'up', prop: ['press', 2] },
      { eyes: 'up', prop: ['press', 2] },
    ],
  },
}

// ------------------------------------------------- more to pick from --
//
// Two more animations for every mood, each a routine of five to fifteen
// seconds: the person picks which one a mood uses in the pane's settings.
// A frame may hold several props as `props`, drawn in order, those HELD lists
// in front of him.

const NOTE = ['.##', '.#.', '.#.', '##.']
const CUP = ['y....y', 'yyyyyy', '.yyyy.', '..yy..', '..yy..', '.yyyy.']

// Whether cell (x, y) is in the triangle with corners p, q and r.
const inTriangle = (x, y, [px, py], [qx, qy], [rx, ry]) => {
  const d1 = (x - qx) * (py - qy) - (px - qx) * (y - qy)
  const d2 = (x - rx) * (qy - ry) - (qx - rx) * (y - ry)
  const d3 = (x - px) * (ry - py) - (rx - px) * (y - py)
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))
}

// The sea's surface at column x, `n` steps into its roll: a swell between
// rows 11 and 17.
const swellAt = (x, n) => 14 - Math.round(3 * Math.sin(((x + n * 2) / 24) * Math.PI * 2))

// A crate, its top-left corner at (x, y).
const crate = (g, x, y) => {
  box(g, x, y, 3, 2, BR)
  put(g, x + 1, y, Y)
}

Object.assign(PROPS, {
  // A mug of coffee, steam curling off it: `at` his hand, `near` on its way
  // up, `lips` to his face for a sip.
  mug: (g, { at = 'hand', steam = 0 } = {}) => {
    const [x, y] = { hand: [20, 9], near: [18, 9], lips: [15, 10] }[at]
    art(g, x, y, ['bbb', 'www', 'www'], { b: BR, w: WT })
    ;[y - 1, y - 2, y - 3].forEach((sy, k) => put(g, x + ((steam + k) % 3), sy, k === 2 ? L : G))
  },
  // Two notes drifting up and away from him as he hums.
  notes: (g, n) => {
    ;[0, 1].forEach(k => {
      const t = (n + k * 4) % 8
      art(g, 12 + k * 5 + (t % 2), 5 - t, NOTE, { '#': k === 0 ? Y : BL })
    })
  },
  // The night over him: a crescent moon, and stars twinkling in turn.
  night: (g, n) => {
    art(g, 1, 0, ['.yy', 'y..', 'y..', '.yy'], { y: Y })
    ;[
      [7, 1],
      [12, 4],
      [18, 1],
      [21, 5],
      [15, 0],
    ].forEach(([x, y], i) => {
      const phase = (i + n) % 3
      if (phase !== 0) put(g, x, y, phase === 1 ? WT : L)
    })
  },
  // A striped blanket over him as he lies asleep, up to just under his eyes.
  blanket: (g, { lie = 2, dx = 0 } = {}) => {
    const bx = BX + dx - lie
    const bw = BODY_W + 2 * lie
    const by = GROUND - (BODY_H - lie)
    for (let y = by + 4; y < GROUND; y++) {
      for (let x = bx - 1; x <= bx + bw; x++) put(g, x, y, Math.floor((x - bx + 1) / 2) % 2 === 0 ? BL : WT)
    }
  },
  // A question mark bobbing over his head.
  qmark: (g, n) => glyph(g, '?', 11, 1 + (n % 2), Y),
  // A puzzle cube in his hands, three squares a side, two pixels each:
  // `cells` their colors row by row, `y` its top row, and `twist` a row
  // (0-2) or a column (3-5) caught turning, a pixel out of line.
  cube: (g, { cells = [], y = 11, twist = -1 } = {}) => {
    const x = BX + 3
    cells.forEach((c, i) => {
      const row = Math.floor(i / 3)
      const col = i % 3
      const shift = twist === row ? 1 : 0
      const lift = twist === col + 3 ? 1 : 0
      box(g, x + col * 2 + shift, y + row * 2 - lift, 2, 2, c)
    })
  },
  // A sheet of paper before him, written on line by line: `n` letters down,
  // the pen at the last.
  letter: (g, n) => {
    box(g, BX + 1, BY + 4, 10, 5, WT)
    let left = n
    let tip = [BX + 2, BY + 5]
    for (const [y, width] of [
      [BY + 5, 8],
      [BY + 7, 6],
    ]) {
      const w = Math.min(Math.max(left, 0), width)
      if (w > 0) box(g, BX + 2, y, w, 1, D)
      if (left >= 0) tip = [BX + 2 + w, y]
      left -= width
    }
    const [x, y] = tip
    put(g, x, y, K)
    put(g, x + 1, y - 1, Y)
    put(g, x + 2, y - 2, Y)
  },
  // A whiteboard at his upper left: `n` strokes of it drawn.
  board: (g, n) => {
    box(g, 0, 0, 11, 7, G)
    box(g, 1, 1, 9, 5, WT)
    let left = n
    for (const [x, y, c, width] of [
      [2, 2, BL, 6],
      [2, 4, R, 4],
      [7, 4, GR, 2],
    ]) {
      const w = Math.min(Math.max(left, 0), width)
      if (w > 0) box(g, x, y, w, 1, c)
      left -= width
    }
  },
  // Green code raining down behind him, as in a hacker film: in each column
  // a bright head and a fading trail.
  matrix: (g, n) => {
    ;[0, 2, 3, 5, 8, 11, 14, 18, 20, 21, 23].forEach((x, k) => {
      const head = ((n * (1 + (k % 2)) + k * 7) % 26) - 4
      for (let t = 0; t < 5; t++) {
        const y = head - t
        if (y >= 0 && y < GROUND) put(g, x, y, t === 0 ? WT : t < 3 ? GR : D)
      }
    })
  },
  // Dark glasses over his eyes, a glint crossing them now and then.
  shades: (g, glint = 0) => {
    box(g, BX + 1, BY + 2, 4, 2, K)
    box(g, BX + 7, BY + 2, 4, 2, K)
    box(g, BX + 5, BY + 2, 2, 1, K)
    if (glint % 6 === 0) put(g, BX + 2, BY + 2, WT)
    if (glint % 6 === 3) put(g, BX + 8, BY + 2, WT)
  },
  // A monitor at his upper right, code scrolling up it.
  monitor: (g, n) => {
    box(g, 14, 0, 10, 7, D)
    box(g, 15, 1, 8, 5, K)
    const code = [
      [0, 4, GR],
      [1, 6, L],
      [0, 3, Y],
      [2, 5, BL],
      [1, 4, L],
      [0, 6, GR],
      [2, 3, Y],
      [1, 5, L],
    ]
    for (let row = 0; row < 5; row++) {
      const [indent, w, c] = code[(row + n) % code.length]
      box(g, 16 + indent, 1 + row, Math.min(w, 6 - indent), 1, c)
    }
    box(g, 18, 7, 2, 1, G)
  },
  // A keyboard in front of him, its keys lighting as he types.
  keyboard: (g, n) => {
    box(g, BX, BY + 6, BODY_W, 2, D)
    for (let k = 0; k < 5; k++) put(g, BX + 1 + k * 2 + (n % 2), BY + 6 + (k % 2), (n + k) % 3 === 0 ? WT : L)
  },
  // A newspaper held up before him, his eyes over its top; `turn` lifts a
  // corner, then the page, as he turns it.
  newspaper: (g, { turn = 0 } = {}) => {
    box(g, 4, 11, 16, 6, L)
    box(g, 11, 11, 1, 6, G)
    box(g, 5, 12, 5, 1, K)
    box(g, 13, 12, 3, 1, D)
    for (const y of [14, 15]) {
      box(g, 5, y, 5, 1, G)
      box(g, 13, y, 6, 1, G)
    }
    if (turn === 1) {
      box(g, 18, 11, 2, 1, WT)
      put(g, 19, 12, WT)
    }
    if (turn === 2) box(g, 12, 10, 5, 1, WT)
  },
  // A tablet in his hands, its screen toward him: we see its back, its
  // camera and its logo.
  tablet: g => {
    box(g, BX + 2, BY + 4, 8, 5, G)
    box(g, BX + 2, BY + 4, 8, 1, L)
    put(g, BX + 8, BY + 5, K)
    box(g, BX + 5, BY + 6, 2, 2, L)
  },
  // A flashlight in his raised right hand pointed out over his head, its
  // beam sweeping the dark: `dir` 0 low, 1 level, 2 high, past the top. The
  // cone is lit in a checker, solid where it lands; the flashlight points
  // along it, its lens at the cone's tip.
  flashlight: (g, dir = 1) => {
    const [lens, a, b] = [
      [
        [14, 6],
        [0, 2],
        [0, 7],
      ],
      [
        [14, 4],
        [0, 0],
        [0, 6],
      ],
      [
        [14, 2],
        [0, -4],
        [0, 1],
      ],
    ][dir]
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < W; x++) {
        if (!inTriangle(x, y, lens, a, b)) continue
        if (x <= 1 || (x + y) % 2 === 0) put(g, x, y, Y)
      }
    }
    const [lx, ly] = lens
    if (dir === 2) {
      // Tilted up: the tube climbs from his hand to the lens.
      put(g, 17, 5, G)
      put(g, 16, 4, G)
      put(g, 16, 3, G)
      put(g, 15, 3, G)
      put(g, 15, 2, G)
    } else box(g, lx + 1, ly, 3, 2, G)
    put(g, lx, ly, WT)
    put(g, lx, ly + 1, WT)
  },
  // Binoculars held to his eyes, big barrels and lenses, a glint crossing a
  // lens: `low` rows lower on their way down to his chest (5), and `dy`
  // lifting them with him when he hops.
  binoculars: (g, { dx = 0, glint = 0, low = 0, dy = 0 } = {}) => {
    const x = BX + dx
    const y = BY + low + dy
    box(g, x, y, 4, 4, D)
    box(g, x + 8, y, 4, 4, D)
    box(g, x + 4, y + 1, 4, 2, D)
    box(g, x + 1, y + 1, 2, 2, BL)
    box(g, x + 9, y + 1, 2, 2, BL)
    if (glint % 4 === 0) put(g, x + 1, y + 1, WT)
    if (glint % 4 === 2) put(g, x + 9, y + 1, WT)
  },
  // A treadmill: its belt running under his feet, its console ahead of him.
  treadmill: (g, n) => {
    for (let x = 2; x < 22; x++) put(g, x, GROUND, (x + n) % 4 === 0 ? L : D)
    box(g, 21, 9, 1, 9, G)
    box(g, 20, 7, 4, 3, D)
    put(g, 21, 8, n % 2 === 0 ? GR : Y)
    put(g, 22, 8, GR)
  },
  // A progress bar across the top: `n` cells of 20 filled; past full, it
  // flashes.
  progress: (g, n) => {
    box(g, 1, 1, 22, 4, G)
    box(g, 2, 2, 20, 2, D)
    const fill = Math.min(20, n)
    if (fill > 0) box(g, 2, 2, fill, 2, n > 20 && n % 2 === 1 ? Y : GR)
  },
  // A big swell rolling in under him, filled down to the bottom: foam along
  // its face, a lip curling off the crest, spray flying; and his surfboard,
  // two pixels thick, riding its face, `board` the two ends of its deck.
  waves: (g, { n = 0, board: [x0, y0, x1, y1] = [5, 15, 19, 15] } = {}) => {
    for (let x = 0; x < W; x++) {
      const top = swellAt(x, n)
      for (let y = top; y <= GROUND; y++) put(g, x, y, y === top ? WT : BL)
      if (top === 11) {
        put(g, x - 1, top - 1, WT)
        if ((x + n) % 2 === 0) put(g, x - 2, top - 3, WT)
      }
    }
    for (let x = x0; x <= x1; x++) {
      const y = Math.round(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0))
      put(g, x, y, x === x0 || x === x1 ? BR : Y)
      put(g, x, y + 1, BR)
    }
  },
  // A browser window at his upper right loading a page: `n` 0-3 a spinner,
  // then a picture and its lines of text one by one.
  browser: (g, n) => {
    box(g, 11, 0, 13, 7, WT)
    box(g, 11, 0, 13, 1, L)
    put(g, 12, 0, R)
    put(g, 13, 0, Y)
    put(g, 14, 0, GR)
    if (n < 4) {
      const ring = [
        [16, 2],
        [17, 2],
        [18, 3],
        [17, 4],
        [16, 4],
        [15, 3],
      ]
      ring.forEach(([x, y], i) => {
        if ((i - n * 2 + 12) % 6 < 3) put(g, x, y, BL)
      })
      return
    }
    box(g, 12, 2, 5, 4, BL)
    box(g, 12, 5, 5, 1, GR)
    put(g, 15, 3, Y)
    ;[
      [18, 2, 5],
      [18, 3, 3],
      [18, 5, 4],
    ].forEach(([x, y, w], i) => {
      if (n >= 5 + i) box(g, x, y, w, 1, G)
    })
  },
  // A stack of crates on the floor at his right, the work to hand out.
  stack: g => {
    crate(g, 20, 16)
    crate(g, 21, 14)
    crate(g, 20, 12)
  },
  // A crate held at [x, y].
  crate: (g, [x, y] = [0, 0]) => crate(g, x, y),
  // Small Clawds on the move: each { x, pose, side, lift, carry }, the
  // carriers with a crate on their heads.
  walkers: (g, list = []) => {
    for (const { x, pose = 'stand', side = 'left', lift = 0, carry = false } of list) {
      mini(g, x, pose, side, lift)
      if (carry) crate(g, x + 2, (pose === 'hop' ? 13 : 14) - lift - 2)
    }
  },
  // A star, its center at [x, y].
  star: (g, [x, y] = [21, 2]) => {
    glyph(g, '+', x - 1, y - 1, Y)
    put(g, x, y, WT)
  },
  // An endless file of small Clawds marching off to the right below the
  // podium, `n` steps along.
  line: (g, n) => {
    podium(g)
    for (let k = 0; k < 5; k++) member(g, ((k * 6 + n) % 30) - 6, 14, (n + k) % 2 === 0 ? 'stepA' : 'stepB')
  },
  // Small Clawds, each [x, y, pose].
  members: (g, list = []) => {
    for (const [x, y, pose] of list) member(g, x, y, pose)
  },
  // A map held open before him, a dotted path traced across it: `n` dots
  // drawn, then its X, flashing past six.
  map: (g, n) => {
    box(g, 4, 12, 16, 5, BR)
    box(g, 5, 13, 14, 3, L)
    put(g, 9, 14, BL)
    put(g, 10, 14, BL)
    const path = [
      [6, 15],
      [8, 14],
      [11, 15],
      [13, 14],
      [15, 15],
      [16, 13],
    ]
    path.slice(0, Math.min(n, path.length)).forEach(([x, y]) => put(g, x, y, R))
    if (n >= path.length) {
      const c = n > path.length && n % 2 === 1 ? Y : R
      put(g, 17, 13, c)
      put(g, 18, 14, c)
      put(g, 18, 13, c)
      put(g, 17, 14, c)
    }
  },
  // A cork board at his upper left, `n` sticky notes up on it.
  stickies: (g, n) => {
    box(g, 0, 0, 12, 7, BR)
    ;[
      [1, 1, Y],
      [4, 1, GR],
      [7, 1, BL],
      [1, 4, R],
      [4, 4, Y],
      [7, 4, GR],
      [10, 2, BL],
    ]
      .slice(0, n)
      .forEach(([x, y, c]) => box(g, x, y, 2, 2, c))
  },
  // A block of wood at his right with a nail in it, `nail` 0-3 how far in,
  // and a hammer in his right hand: `up` raised, else struck down on the
  // nail, `hit` with sparks.
  hammer: (g, { up = false, nail = 0, hit = false } = {}) => {
    box(g, 19, 15, 5, 3, BR)
    const h = 3 - nail
    if (h > 0) box(g, 21, 15 - h, 1, h, L)
    if (up) {
      box(g, 19, 3, 3, 2, G)
      box(g, 20, 5, 1, 1, BR)
      return
    }
    const top = 13 - h
    box(g, 20, top, 3, 2, G)
    for (let y = Math.min(11, top); y <= Math.max(11, top); y++) put(g, 19, y, BR)
    if (hit) {
      put(g, 19, top + 2, Y)
      put(g, 23, top + 2, Y)
      put(g, 23, top - 1, Y)
    }
  },
  // A toolbox on the floor at his right, `open` or shut, with `tool` held up
  // out of it: 1 a wrench, 2 a screwdriver.
  toolbox: (g, { open = false, tool = 0 } = {}) => {
    box(g, 18, 14, 6, 4, R)
    box(g, 18, 15, 6, 1, D)
    box(g, 20, 13, 2, 1, D)
    if (open) box(g, 19, 14, 4, 1, K)
    if (tool === 1) art(g, 18, 2, ['#.#', '###', '.#.', '.#.'], { '#': L })
    if (tool === 2) {
      box(g, 19, 1, 1, 3, L)
      box(g, 19, 4, 1, 2, Y)
    }
  },
  // A sign on a stick in his right hand, `glyph` on its white face in a gray
  // frame: `y` the top row of the frame, raised high over him (-3 or -2) or
  // lowered to his shoulder (1); `tilt` leans it.
  sign: (g, { glyph: ch = '?', y = -2, tilt = 0 } = {}) => {
    const x = 15 + tilt
    box(g, x, y, 9, 7, G)
    box(g, x + 1, y + 1, 7, 5, WT)
    glyph(g, ch, ch === '!' ? x + 4 : x + 3, y + 1, ch === '!' ? R : B)
    const hand = y < 0 ? 6 : 10
    for (let sy = y + 7; sy < hand; sy++) put(g, 19, sy, BR)
  },
  // A desk bell at his right; `ring` draws its sound.
  bell: (g, ring = false) => {
    box(g, 19, 16, 5, 2, D)
    art(g, 19, 13, ['.###.', '#####', '#####'], { '#': L })
    put(g, 21, 12, K)
    if (ring) {
      put(g, 18, 11, Y)
      put(g, 19, 10, Y)
      put(g, 23, 10, Y)
      put(g, 23, 12, Y)
    }
  },
  // A gold cup: `high` held up over his head, else before him; `dy` lifts it
  // with him when he hops.
  trophy: (g, { high = true, dy = 0 } = {}) => {
    const y = (high ? 1 : 10) + dy
    art(g, 9, y, CUP, { y: Y })
    put(g, 10, y + 1, WT)
  },
  // Confetti falling all around him.
  confetti: (g, n) => {
    const colors = [Y, R, BL, GR, MB, WT]
    for (let k = 0; k < 12; k++) put(g, ((k * 7 + 3) % W) + ((n + k) % 3 === 0 ? 1 : 0), (n + k * 5) % 19, colors[k % colors.length])
  },
  // Puffs of smoke rising off him.
  smoke: (g, n) => {
    for (let k = 0; k < 3; k++) {
      const t = (n + k * 3) % 9
      art(g, 9 + k * 2 + (t % 2), 6 - t, ['.##.', '####', '.##.'], { '#': t < 3 ? D : G })
    }
  },
  // A dark cloud over him and the rain from it; `flash` lights it up as
  // lightning leaves it, the rain held.
  rain: (g, { n = 0, flash = false } = {}) => {
    art(g, 5, 0, ['..####......', '.########...', '############', '.##########.'], { '#': flash ? L : D })
    if (flash) return
    ;[6, 9, 12, 15, 8, 14].forEach((x, k) => put(g, x, 4 + ((n + k * 2) % 4), BL))
  },
  // A bolt of lightning from the cloud down onto his head: `n` 0 the whole
  // bolt with sparks off him, 1 its top fading, 2 the sparks alone.
  bolt: (g, n = 0) => {
    const path = [
      [12, 4],
      [11, 5],
      [12, 6],
      [11, 7],
    ]
    path.slice(0, n === 0 ? path.length : n === 1 ? 2 : 0).forEach(([x, y]) => {
      put(g, x, y, Y)
      put(g, x + 1, y, WT)
    })
    if (n !== 1) {
      ;[
        [8, 7],
        [16, 7],
        [9, 6],
        [15, 6],
      ].forEach(([x, y]) => put(g, x, y, Y))
    }
  },
  // A stick vacuum in his right hand, its head on the floor beside him,
  // sucking up the bits that roll and hop into it, a streak behind each and
  // the air rushing in; a negative step, switched off with nothing left.
  vacuum: (g, n) => {
    box(g, 16, 13, 2, 2, G)
    put(g, 16, 12, n < 0 ? D : R)
    put(g, 17, 15, D)
    put(g, 17, 16, D)
    box(g, 16, 17, 4, 1, D)
    if (n < 0) return
    put(g, 20 + (n % 2), 15 + ((n + 1) % 2), L)
    put(g, 21 - (n % 2), 16 - ((n + 1) % 2), L)
    ;[Y, R, BL].forEach((c, k) => {
      const x = 20 + ((((k * 4 - n) % 12) + 12) % 12)
      if (x > 23) return
      const y = x <= 21 ? 16 : 17
      box(g, x, y, 2, 1, c)
      if (x + 2 < W) put(g, x + 2, y, L)
    })
  },
})

for (const prop of ['mug', 'blanket', 'cube', 'letter', 'shades', 'keyboard', 'newspaper', 'tablet', 'binoculars', 'crate', 'walkers', 'star', 'line', 'members', 'map', 'hammer', 'sign', 'trophy', 'vacuum']) {
  HELD.add(prop)
}

const loop = (count, make) => range(count).map(make)

// A puzzle cube's faces on the way from scrambled to solved, a row or a
// column turned between each, and the line turned to reach the next.
const CUBE = [
  [R, Y, BL, GR, WT, R, Y, BL, GR],
  [Y, BL, R, GR, WT, R, Y, BL, GR],
  [Y, BL, R, R, GR, WT, Y, BL, GR],
  [GR, BL, R, GR, GR, WT, GR, BL, GR],
  [GR, GR, R, GR, GR, WT, GR, GR, GR],
  [GR, GR, GR, GR, GR, GR, GR, GR, GR],
]
const CUBE_TURNS = [0, 1, 3, 4, 5]

// The two small Clawds handing work on, by step of a 24-step round: walking
// in from the left, stopping in front of him for a crate, and walking off
// to the right with it.
const carrier = f => {
  const x = f < 6 ? -7 + f * 2 : f < 9 ? 3 : 3 + (f - 8) * 2
  if (x > W) return undefined
  const isWalking = f < 6 || f >= 9
  return { x, pose: isWalking ? (f % 2 === 0 ? 'walkA' : 'walkB') : f === 8 ? 'salute' : 'stand', side: 'left', carry: f >= 6 }
}

// A horde of small Clawds: where each of them ends up, in the order they
// pile on, on the floor, clinging to his sides, on his head, in his face.
const HORDE = [
  [0, 14],
  [19, 14],
  [1, 10],
  [18, 10],
  [6, 5],
  [13, 5],
  [9, 2],
  [7, 11],
  [12, 11],
  [16, 1],
  [2, 1],
]
const hordeAt = n => {
  if (n < 4) {
    const step = n % 2 === 0 ? 'stepA' : 'stepB'
    return [
      [Math.min(0, -6 + (n + 1) * 2), 14, step],
      [Math.max(19, 25 - (n + 1) * 2), 14, step],
    ]
  }
  if (n >= 24) return []
  if (n >= 20) {
    const fling = (n - 19) * 3
    return HORDE.map(([x, y]) => [x + (x < 10 ? -fling : fling), y - fling, 'cheer'])
  }
  const count = Math.min(HORDE.length, n - 1)
  return HORDE.slice(0, count).map(([x, y], i) => [x, y, i === count - 1 && n < 12 ? 'hop' : n >= 12 && (n + i) % 2 === 0 ? 'cheer' : 'stand'])
}

// The tower: one small Clawd climbs onto the other to reach a star he
// points at, jumps for it, and brings it down to him. Each step: the
// climber's [x, lift, pose, side], the one below's [x, pose], and where
// the star is.
const TOWER = [
  [[0, 0, 'stand', 'left'], [17, 'stand'], [21, 2]],
  [[0, 0, 'stand', 'left'], [17, 'stand'], [21, 2]],
  [[0, 0, 'salute', 'left'], [17, 'salute'], [21, 2]],
  [[0, 0, 'stand', 'left'], [17, 'stand'], [21, 2]],
  [[3, 0, 'walkA', 'left'], [17, 'stand'], [21, 2]],
  [[5, 0, 'walkB', 'left'], [17, 'stand'], [21, 2]],
  [[8, 0, 'walkA', 'left'], [17, 'stand'], [21, 2]],
  [[10, 0, 'walkB', 'left'], [17, 'stand'], [21, 2]],
  [[12, 0, 'walkA', 'left'], [17, 'stand'], [21, 2]],
  [[14, 2, 'hop', 'left'], [17, 'stand'], [21, 2]],
  [[17, 4, 'stand', 'right'], [17, 'stand'], [21, 2]],
  [[17, 4, 'salute', 'right'], [17, 'stand'], [21, 2]],
  [[18, 4, 'salute', 'right'], [18, 'stand'], [21, 2]],
  [[16, 4, 'salute', 'right'], [16, 'stand'], [21, 2]],
  [[17, 4, 'salute', 'right'], [17, 'stand'], [21, 2]],
  [[17, 8, 'salute', 'right'], [17, 'stand'], [22, 4]],
  [[17, 4, 'stand', 'right'], [17, 'stand'], [20, 8]],
  [[17, 4, 'stand', 'right'], [17, 'stand'], [20, 8]],
  [[14, 2, 'hop', 'right'], [17, 'stand'], [17, 10]],
  [[11, 0, 'stand', 'right'], [17, 'stand'], [14, 12]],
  [[11, 0, 'hop', 'right'], [17, 'hop'], [14, 11]],
  [[11, 0, 'stand', 'right'], [17, 'stand'], [14, 12]],
  [[11, 0, 'hop', 'right'], [17, 'hop'], [14, 11]],
  [[11, 0, 'stand', 'right'], [17, 'stand'], [14, 12]],
  [[9, 0, 'walkA', 'right'], [17, 'stand'], [16, 9]],
  [[6, 0, 'walkB', 'right'], [17, 'stand'], [18, 6]],
  [[3, 0, 'walkA', 'right'], [17, 'stand'], [20, 4]],
  [[0, 0, 'stand', 'left'], [17, 'stand'], [21, 2]],
]

Object.assign(ANIMS, {  // A coffee break: steam curling off the mug in his hand, he brings it up
  // to his face for a sip, savors it, looks about, and sips again.
  'idle.coffee': {
    ms: 300,
    frames: [
      ...loop(6, n => ({ armR: 'mid', breathe: n % 4 < 2 ? 0 : 1, eyes: n === 4 ? 'closed' : 'right', prop: ['mug', { steam: n }] })),
      { armR: 'mid', eyes: 'right', prop: ['mug', { at: 'near', steam: 6 }] },
      ...loop(4, n => ({ armR: 'mid', eyes: 'closed', prop: ['mug', { at: 'lips', steam: 7 + n }] })),
      { armR: 'mid', eyes: 'happy', prop: ['mug', { at: 'near', steam: 11 }] },
      ...loop(5, n => ({ armR: 'mid', eyes: 'happy', breathe: n % 2, prop: ['mug', { steam: 12 + n }] })),
      ...loop(6, n => ({ armR: 'mid', eyes: n < 3 ? 'left' : 'upright', prop: ['mug', { steam: 17 + n }] })),
      { armR: 'mid', eyes: 'right', prop: ['mug', { at: 'near', steam: 23 }] },
      ...loop(3, n => ({ armR: 'mid', eyes: 'closed', prop: ['mug', { at: 'lips', steam: 24 + n }] })),
      { armR: 'mid', eyes: 'happy', prop: ['mug', { at: 'near', steam: 27 }] },
      ...loop(3, n => ({ armR: 'mid', eyes: n === 1 ? 'closed' : 'open', legs: n === 2 ? 'walkA' : 'stand', prop: ['mug', { steam: 28 + n }] })),
    ],
  },
  // He hums a tune, swaying side to side and keeping time, notes drifting off.
  'idle.tune': {
    ms: 280,
    frames: loop(30, n => ({
      dx: [0, 1, 1, 0, -1, -1][n % 6],
      eyes: n % 10 < 7 ? 'happy' : 'closed',
      armL: n % 4 < 2 ? 'mid' : 'rest',
      armR: n % 4 < 2 ? 'rest' : 'mid',
      legs: n % 6 === 1 || n % 6 === 4 ? 'walkA' : 'stand',
      prop: ['notes', n],
    })),
  },
  // Tucked in under a striped blanket beneath the moon and twinkling stars:
  // he breathes slowly, peeks out once, and rolls over a little.
  'sleeping.blanket': {
    ms: 500,
    frames: loop(20, f => {
      const lie = [1, 1, 2, 2][f % 4]
      const dx = f >= 14 && f < 18 ? 1 : 0
      return { lie, dx, eyes: f === 8 || f === 9 ? 'wink' : 'closed', props: [['night', f], ['blanket', { lie, dx }]] }
    }),
  },
  // Dozing off on his feet: he nods, startles awake, sweats a bead, looks
  // about, and drifts off again.
  'sleeping.doze': {
    ms: 400,
    frames: [
      ...loop(14, f => ({ eyes: 'closed', breathe: f % 4 < 2 ? 0 : 1, armL: 'down', armR: 'down', prop: ['zz', f] })),
      { eyes: 'wide', armL: 'up', armR: 'up', dy: -1, legs: 'tuck' },
      { eyes: 'wide', armL: 'mid', armR: 'mid' },
      ...loop(4, n => ({ eyes: n < 2 ? 'left' : 'right', prop: ['sweat', n] })),
      { eyes: 'wink' },
      { eyes: 'closed' },
      { eyes: 'wink' },
      ...loop(2, f => ({ eyes: 'closed', breathe: 1, armL: 'down', armR: 'down', prop: ['zz', f] })),
    ],
  },
  // He paces back and forth, stops to scratch his head over a question, and
  // then the bulb lights.
  'thinking.pace': {
    ms: 300,
    frames: [
      ...[0, 1, 2, 3, 3, 2, 1, 0, -1, -2, -3, -3, -2, -1, 0].map((dx, i) => ({
        dx,
        legs: i % 2 === 0 ? 'walkA' : 'walkB',
        eyes: i < 4 || i > 10 ? 'right' : 'left',
        armL: 'mid',
        prop: ['dots', Math.min(3, Math.floor(i / 4))],
      })),
      { eyes: 'up', armL: 'up', prop: ['qmark', 0] },
      { eyes: 'up', armL: 'mid', prop: ['qmark', 1] },
      { eyes: 'up', armL: 'up', prop: ['qmark', 0] },
      { eyes: 'upleft', armL: 'mid', prop: ['qmark', 1] },
      { eyes: 'upright', armL: 'mid', breathe: 1, prop: ['qmark', 0] },
      ...loop(5, n => ({ eyes: 'up', armL: 'mid', prop: ['dots', 1 + Math.min(2, n)] })),
      { eyes: 'wide', armR: 'up', prop: ['idea', 1] },
      { eyes: 'happy', armR: 'up', prop: ['idea', 0] },
      { eyes: 'happy', armR: 'mid', prop: ['idea', 1] },
      { eyes: 'happy', prop: ['idea', 0] },
      { eyes: 'up', armL: 'mid', breathe: 1, prop: ['dots', 0] },
    ],
  },
  // A puzzle cube in his hands: he studies it and turns it a row or a column
  // at a time until every square matches, holds it up, hops, and scrambles
  // it again.
  'thinking.cube': {
    ms: 300,
    frames: [
      ...CUBE.slice(0, -1).flatMap((cells, i) => [
        { eyes: 'down', armL: 'mid', armR: 'mid', prop: ['cube', { cells }] },
        { eyes: i % 2 === 0 ? 'downleft' : 'downright', armL: 'mid', armR: 'mid', breathe: 1, prop: ['cube', { cells }] },
        { eyes: 'down', armL: 'rest', armR: 'mid', prop: ['cube', { cells, twist: CUBE_TURNS[i] }] },
      ]),
      { eyes: 'wide', armL: 'mid', armR: 'mid', prop: ['cube', { cells: CUBE[5] }] },
      { eyes: 'happy', armL: 'up', armR: 'up', prop: ['cube', { cells: CUBE[5], y: 1 }] },
      { eyes: 'happy', armL: 'up', armR: 'up', dy: -2, legs: 'tuck', prop: ['cube', { cells: CUBE[5], y: -1 }] },
      { eyes: 'happy', armL: 'up', armR: 'up', prop: ['cube', { cells: CUBE[5], y: 1 }] },
      { eyes: 'happy', armL: 'mid', armR: 'mid', prop: ['cube', { cells: CUBE[5] }] },
      { eyes: 'down', dx: -1, armL: 'mid', armR: 'mid', prop: ['cube', { cells: CUBE[2] }] },
      { eyes: 'down', dx: 1, armL: 'mid', armR: 'mid', prop: ['cube', { cells: CUBE[1] }] },
      { eyes: 'down', armL: 'mid', armR: 'mid', prop: ['cube', { cells: CUBE[0] }] },
    ],
  },
  // He writes his reply out on a sheet of paper, reads it over pleased, and
  // starts the next.
  'responding.letter': {
    ms: 260,
    frames: [
      ...loop(15, n => ({ eyes: 'down', armR: n % 2 === 0 ? 'rest' : 'mid', breathe: n % 5 === 4 ? 1 : 0, prop: ['letter', n] })),
      { eyes: 'downright', prop: ['letter', 14] },
      { eyes: 'happy', prop: ['letter', 14] },
      { eyes: 'happy', armR: 'mid', prop: ['letter', 14] },
      { eyes: 'closed', prop: ['letter', 14] },
      ...loop(13, n => ({ eyes: 'down', armR: n % 2 === 0 ? 'mid' : 'rest', prop: ['letter', n] })),
    ],
  },
  // At a whiteboard: he draws his answer out stroke by stroke, turns to
  // explain it, and wipes it for the next.
  'responding.board': {
    ms: 300,
    frames: [
      ...loop(12, n => ({ eyes: 'upleft', armL: n % 2 === 0 ? 'up' : 'mid', prop: ['board', n + 1] })),
      ...loop(8, n => ({
        eyes: n % 4 === 3 ? 'closed' : 'open',
        armR: n % 2 === 0 ? 'mid' : 'rest',
        armL: n < 4 ? 'up' : 'rest',
        breathe: n % 2,
        prop: ['board', 12],
      })),
      { eyes: 'happy', armL: 'up', prop: ['board', 12] },
      { eyes: 'happy', armL: 'up', armR: 'up', prop: ['board', 12] },
      { eyes: 'happy', prop: ['board', 12] },
      ...loop(5, () => ({ eyes: 'upleft', armL: 'mid', prop: ['board', 0] })),
    ],
  },
  // Hacker mode: dark glasses on and green code raining down behind him, he
  // types flat out, the logo on his laptop glowing green; he pushes his
  // glasses up and gets back to it.
  'typing.matrix': {
    ms: 150,
    frames: [
      ...loop(28, n => ({
        armL: n % 2 === 0 ? 'mid' : 'rest',
        armR: n % 2 === 0 ? 'rest' : 'mid',
        breathe: n % 10 === 9 ? 1 : 0,
        props: [['matrix', n], ['laptop', GR], ['shades', n]],
      })),
      ...loop(4, n => ({ armR: 'up', props: [['matrix', 28 + n], ['laptop', GR], ['shades', n === 1 ? 0 : 1]] })),
      ...loop(8, n => ({
        armL: n % 2 === 0 ? 'mid' : 'rest',
        armR: n % 2 === 0 ? 'rest' : 'mid',
        props: [['matrix', 32 + n], ['laptop', GR], ['shades', 1]],
      })),
    ],
  },
  // At a desk: code scrolls up his monitor as he types on the keyboard, a
  // glance at the keys, a sit back.
  'typing.desk': {
    ms: 250,
    frames: [
      ...loop(10, n => ({
        eyes: 'upright',
        armL: n % 2 === 0 ? 'down' : 'rest',
        armR: n % 2 === 0 ? 'rest' : 'down',
        props: [['monitor', n], ['keyboard', n]],
      })),
      ...loop(3, () => ({ eyes: 'down', props: [['monitor', 10], ['keyboard', 0]] })),
      ...loop(10, n => ({
        eyes: 'upright',
        armL: n % 2 === 0 ? 'down' : 'rest',
        armR: n % 2 === 0 ? 'rest' : 'down',
        props: [['monitor', 10 + n], ['keyboard', n]],
      })),
      { eyes: 'up', breathe: 1, props: [['monitor', 20], ['keyboard', 0]] },
      { eyes: 'closed', breathe: 1, props: [['monitor', 20], ['keyboard', 0]] },
      { eyes: 'happy', props: [['monitor', 20], ['keyboard', 0]] },
      ...loop(6, n => ({
        eyes: 'upright',
        armL: n % 2 === 0 ? 'down' : 'rest',
        armR: n % 2 === 0 ? 'rest' : 'down',
        props: [['monitor', 20 + n], ['keyboard', n]],
      })),
    ],
  },
  // Behind a newspaper: his eyes run across the columns, and he turns the
  // page.
  'reading.paper': {
    ms: 340,
    frames: [
      ...loop(5, () => ({ eyes: 'upleft', prop: ['newspaper', {}] })),
      ...loop(5, () => ({ eyes: 'upright', prop: ['newspaper', {}] })),
      { eyes: 'up', breathe: 1, prop: ['newspaper', {}] },
      { eyes: 'upright', armR: 'mid', prop: ['newspaper', { turn: 1 }] },
      { eyes: 'up', armR: 'mid', prop: ['newspaper', { turn: 2 }] },
      { eyes: 'upleft', prop: ['newspaper', {}] },
      ...loop(5, () => ({ eyes: 'upleft', prop: ['newspaper', {}] })),
      ...loop(4, () => ({ eyes: 'upright', prop: ['newspaper', {}] })),
      { eyes: 'closed', prop: ['newspaper', {}] },
      { eyes: 'up', breathe: 1, prop: ['newspaper', {}] },
      { eyes: 'upleft', prop: ['newspaper', {}] },
    ],
  },
  // Reading on a tablet held toward him, so we see its back: his eyes on it,
  // and a swipe of his hand now and then.
  'reading.tablet': {
    ms: 300,
    frames: loop(28, n => ({
      eyes: n % 14 === 13 ? 'closed' : 'down',
      armR: n % 7 === 6 ? 'mid' : 'rest',
      breathe: n % 10 === 9 ? 1 : 0,
      prop: ['tablet'],
    })),
  },
  // A flashlight held high, its beam sweeping the dark, his eyes after it.
  'searching.flashlight': {
    ms: 260,
    frames: [0, 0, 0, 1, 1, 2, 2, 2, 1, 1, 0, 0, 1, 2, 2, 1, 0, 0, 0, 1, 1, 1, 2, 2, 2, 1, 1, 0].map((dir, n) => ({
      eyes: ['left', 'left', 'upleft'][dir],
      armR: 'up',
      legs: n % 7 === 3 ? 'walkA' : 'stand',
      prop: ['flashlight', dir],
    })),
  },
  // Binoculars to his eyes, scanning side to side; he lowers them to his
  // chest, spots something, hops, and lifts them to look again.
  'searching.binoculars': {
    ms: 280,
    frames: [
      ...[0, 0, -1, -1, -1, 0, 0, 1, 1, 1, 0, 0, -1, -1, 0, 1, 1, 0].map((dx, n) => ({
        dx,
        armL: 'mid',
        armR: 'mid',
        prop: ['binoculars', { dx, glint: n }],
      })),
      { eyes: 'down', armL: 'rest', armR: 'rest', prop: ['binoculars', { low: 3 }] },
      { eyes: 'wide', armL: 'rest', armR: 'rest', prop: ['binoculars', { low: 5 }] },
      { eyes: 'wide', armL: 'rest', armR: 'rest', dy: -1, legs: 'tuck', prop: ['binoculars', { low: 5, dy: -1 }] },
      { eyes: 'happy', armL: 'rest', armR: 'rest', prop: ['binoculars', { low: 5 }] },
      { eyes: 'right', armL: 'rest', armR: 'rest', prop: ['binoculars', { low: 5 }] },
      { eyes: 'left', armL: 'rest', armR: 'rest', prop: ['binoculars', { low: 5 }] },
      { eyes: 'up', armL: 'mid', armR: 'mid', prop: ['binoculars', { low: 2 }] },
      ...loop(3, n => ({ armL: 'mid', armR: 'mid', prop: ['binoculars', { glint: n }] })),
    ],
  },
  // Running on a treadmill, its belt racing under him, until he breaks a
  // sweat.
  'running.treadmill': {
    ms: 150,
    frames: loop(40, n => ({
      legs: n % 2 === 0 ? 'walkA' : 'walkB',
      dy: n % 2 === 0 ? 0 : -1,
      armL: n % 2 === 0 ? 'mid' : 'down',
      armR: n % 2 === 0 ? 'down' : 'mid',
      eyes: n % 20 === 19 ? 'closed' : 'right',
      props: [['treadmill', n], ...(n >= 20 ? [['sweat', (n - 20) % 4]] : [])],
    })),
  },
  // He watches a progress bar fill, pumping his fists as it nears the end,
  // and cheers when it is done.
  'running.progress': {
    ms: 250,
    frames: [
      ...loop(20, n => ({
        eyes: n % 8 === 7 ? 'closed' : 'up',
        armL: n >= 14 && n % 2 === 0 ? 'mid' : 'rest',
        armR: n >= 14 && n % 2 === 1 ? 'mid' : 'rest',
        legs: n % 5 === 4 ? 'walkA' : 'stand',
        prop: ['progress', n + 1],
      })),
      ...loop(6, n => ({
        eyes: 'happy',
        armL: 'up',
        armR: 'up',
        dy: n % 2 === 0 ? -2 : 0,
        legs: n % 2 === 0 ? 'tuck' : 'stand',
        prop: ['progress', 21 + n],
      })),
      ...loop(4, n => ({ eyes: 'happy', breathe: n % 2, prop: ['progress', 0] })),
    ],
  },
  // Surfing the web on a big swell: he rides up and down its face, leaning
  // into it, arms out, and catches air off the crests.
  'browsing.surf': {
    ms: 200,
    frames: loop(36, n => {
      const y0 = swellAt(5, n) - 2
      const y1 = swellAt(19, n) - 2
      const isAir = n % 12 === 4 || n % 12 === 5
      const lean = y0 < y1 ? 1 : y0 > y1 ? -1 : 0
      return {
        dy: Math.round((y0 + y1) / 2) - GROUND - (isAir ? 3 : 0),
        legs: isAir ? 'tuck' : 'stand',
        armL: lean > 0 ? 'up' : lean < 0 ? 'down' : 'mid',
        armR: lean > 0 ? 'down' : lean < 0 ? 'up' : 'mid',
        eyes: isAir ? 'happy' : 'right',
        prop: ['waves', { n, board: [5, y0 - (isAir ? 3 : 0), 19, y1 - (isAir ? 3 : 0)] }],
      }
    }),
  },
  // A page loading in a browser window: he clicks, waits on the spinner,
  // watches it fill in, and clicks on.
  'browsing.window': {
    ms: 280,
    frames: [
      { eyes: 'upright', armR: 'up', prop: ['browser', 0] },
      { eyes: 'upright', armR: 'mid', prop: ['browser', 0] },
      ...loop(6, n => ({ eyes: 'upright', breathe: n % 2, legs: n % 3 === 2 ? 'walkA' : 'stand', prop: ['browser', n % 4] })),
      ...loop(5, n => ({ eyes: 'upright', prop: ['browser', 4 + n] })),
      { eyes: 'happy', armR: 'up', prop: ['browser', 9] },
      { eyes: 'happy', armR: 'mid', prop: ['browser', 9] },
      ...loop(6, n => ({ eyes: n % 3 === 0 ? 'up' : 'upright', prop: ['browser', 9] })),
      { eyes: 'closed', prop: ['browser', 9] },
      { eyes: 'upright', armR: 'up', prop: ['browser', 9] },
      ...loop(5, n => ({ eyes: 'upright', prop: ['browser', n % 4] })),
    ],
  },
  // Handing out the work: small Clawds walk up one after another, each takes
  // a crate from him and carries it off to the right, while he fetches the
  // next from the stack.
  'delegating.handoff': {
    ms: 250,
    frames: loop(24, n => {
      const t = n % 12
      const isHolding = t < 6 || t === 11
      return {
        eyes: t === 9 || t === 10 ? 'downright' : t === 7 || t === 8 ? 'happy' : 'downleft',
        armL: t === 6 ? 'down' : isHolding ? 'mid' : 'rest',
        armR: t === 9 || t === 10 ? 'down' : isHolding ? 'mid' : 'rest',
        props: [['stack'], ['walkers', [carrier(n), carrier((n + 12) % 24)].filter(Boolean)], ...(isHolding ? [['crate', [10, 11]]] : [])],
      }
    }),
  },
  // He points up at a star out of reach: one small Clawd climbs onto the
  // other, stretches, jumps for it, and brings it down to him, and they
  // cheer; it floats back up.
  'delegating.tower': {
    ms: 260,
    frames: TOWER.map(([[x, lift, pose, side], [bx, bpose], at], f) => ({
      eyes: f < 4 || (f >= 11 && f < 15) || f >= 24 ? 'upright' : f === 15 ? 'wide' : f >= 19 && f < 24 ? 'happy' : 'downright',
      armR: f < 4 || (f >= 11 && f < 15) ? 'up' : f >= 19 && f < 24 ? 'up' : 'rest',
      armL: f >= 19 && f < 24 ? 'up' : 'rest',
      props: [
        [
          'walkers',
          [
            { x: bx, pose: bpose, side: 'right' },
            { x, pose, side, lift },
          ],
        ],
        ['star', at],
      ],
    })),
  },
  // An endless file of small Clawds marching off to the right at his orders,
  // he up on the podium waving them on.
  'rallying.line': {
    ms: 200,
    frames: loop(30, n => ({
      dy: PODIUM_LIFT,
      eyes: n % 10 < 7 ? 'downright' : 'right',
      armR: n % 6 < 3 ? 'mid' : 'up',
      armL: n % 12 < 6 ? 'rest' : 'mid',
      prop: ['line', n],
    })),
  },
  // A horde of small Clawds swarms in from both sides and piles onto him
  // until he is buried, arms flailing; he bursts free, flinging them off, and
  // catches his breath.
  'rallying.horde': {
    ms: 220,
    frames: loop(32, n => {
      const frame = { prop: ['members', hordeAt(n)] }
      if (n < 4) return { ...frame, eyes: n < 2 ? 'left' : 'right' }
      if (n < 12) return { ...frame, eyes: 'wide', dx: [0, -1, 0, 1][n % 4], armL: n % 2 === 0 ? 'up' : 'mid', armR: n % 2 === 0 ? 'mid' : 'up' }
      if (n < 20) return { ...frame, eyes: 'wide', dx: [0, 1][n % 2], armL: 'up', armR: 'up' }
      if (n === 20) return { ...frame, eyes: 'wide', dy: -2, legs: 'tuck', armL: 'up', armR: 'up' }
      if (n === 21) return { ...frame, eyes: 'happy', dy: -1, armL: 'up', armR: 'up' }
      if (n < 24) return { ...frame, eyes: 'happy', squash: n === 22 ? 1 : 0 }
      return { ...frame, eyes: n % 4 === 3 ? 'closed' : 'open', breathe: n % 2, props: [['members', []], ['sweat', (n - 24) % 4]] }
    }),
  },
  // He traces a route across a map, dot by dot, to the X, and starts again.
  'planning.map': {
    ms: 300,
    frames: [
      ...loop(14, n => ({ eyes: n % 2 === 0 ? 'down' : 'downright', breathe: n % 7 === 6 ? 1 : 0, prop: ['map', Math.floor(n / 2)] })),
      ...loop(6, n => ({ eyes: n < 3 ? 'happy' : 'down', armR: n % 2 === 0 ? 'mid' : 'rest', prop: ['map', 7 + n] })),
      ...loop(8, n => ({ eyes: n === 4 ? 'closed' : 'downleft', prop: ['map', 0] })),
    ],
  },
  // Sticky notes going up on a cork board one by one; he steps back pleased,
  // and clears it for the next plan.
  'planning.stickies': {
    ms: 300,
    frames: [
      ...loop(21, n => {
        const isPlacing = n % 3 === 0
        return {
          eyes: isPlacing ? 'upleft' : n % 3 === 1 ? 'up' : 'upright',
          armL: isPlacing ? 'up' : 'mid',
          prop: ['stickies', Math.floor(n / 3) + 1],
        }
      }),
      ...loop(4, n => ({ eyes: 'happy', breathe: n % 2, prop: ['stickies', 7] })),
      ...loop(3, () => ({ eyes: 'upleft', armL: 'up', prop: ['stickies', 0] })),
    ],
  },
  // He hammers a nail into a block, blow by blow with sparks, admires it, and
  // sets up the next.
  'tooling.hammer': {
    ms: 180,
    frames: [
      ...[0, 1, 2].flatMap(nail => [
        { eyes: 'downright', armR: 'up', prop: ['hammer', { up: true, nail }] },
        { eyes: 'downright', armR: 'up', prop: ['hammer', { up: true, nail }] },
        { eyes: 'downright', armR: 'mid', prop: ['hammer', { nail: nail + 1, hit: true }] },
        { eyes: 'downright', armR: 'mid', prop: ['hammer', { nail: nail + 1 }] },
        { eyes: 'downright', armR: 'mid', prop: ['hammer', { nail: nail + 1 }] },
      ]),
      ...loop(6, n => ({ eyes: 'happy', armR: n % 2 === 0 ? 'up' : 'mid', breathe: n % 2, prop: ['hammer', { up: n % 2 === 0, nail: 3 }] })),
      ...loop(4, () => ({ eyes: 'downright', armR: 'mid', prop: ['hammer', { nail: 3 }] })),
      ...loop(6, () => ({ eyes: 'right', armR: 'mid', prop: ['hammer', { nail: 0 }] })),
    ],
  },
  // Rummaging in a toolbox: out comes a wrench, not the one, back it goes;
  // out comes a screwdriver, and he is pleased.
  'tooling.toolbox': {
    ms: 260,
    frames: [
      ...loop(6, n => ({ eyes: 'downright', armR: n % 2 === 0 ? 'down' : 'rest', prop: ['toolbox', { open: true }] })),
      ...loop(5, n => ({ eyes: n < 3 ? 'upright' : n === 3 ? 'left' : 'right', armR: 'up', prop: ['toolbox', { open: true, tool: 1 }] })),
      ...loop(4, n => ({ eyes: 'downright', armR: n % 2 === 0 ? 'down' : 'rest', prop: ['toolbox', { open: true }] })),
      ...loop(6, n => ({ eyes: n < 2 ? 'upright' : 'happy', armR: 'up', prop: ['toolbox', { open: true, tool: 2 }] })),
      ...loop(6, n => ({ eyes: 'happy', armR: n % 2 === 0 ? 'up' : 'mid', breathe: n % 2, prop: ['toolbox', { tool: n % 2 === 0 ? 2 : 0 }] })),
      ...loop(5, () => ({ eyes: 'downright', prop: ['toolbox', {}] })),
    ],
  },
  // He pumps a sign up and down on its stick, a question on it, then an
  // exclamation, hopping to be seen.
  'waiting.sign': {
    ms: 260,
    frames: [
      ...loop(12, n => {
        const y = [-3, -3, -2, 1, 1, -2][n % 6]
        return {
          eyes: 'wide',
          armR: y < 0 ? 'up' : 'mid',
          legs: n % 6 === 3 ? 'walkA' : 'stand',
          prop: ['sign', { glyph: '?', y, tilt: n % 6 === 1 ? 1 : n % 6 === 4 ? -1 : 0 }],
        }
      }),
      ...loop(6, n => ({ eyes: n % 3 === 2 ? 'closed' : 'open', armR: 'mid', breathe: n % 2, prop: ['sign', { glyph: '?', y: 1 }] })),
      ...loop(12, n => {
        const y = [-3, -2, 1, -2][n % 4]
        return {
          eyes: 'wide',
          armR: y < 0 ? 'up' : 'mid',
          armL: n % 2 === 0 ? 'up' : 'mid',
          legs: n % 4 === 0 ? 'walkA' : 'stand',
          prop: ['sign', { glyph: '!', y }],
        }
      }),
    ],
  },
  // He taps a desk bell, ding ding, and waits, looking out at you, and taps
  // it again.
  'waiting.bell': {
    ms: 240,
    frames: [
      { eyes: 'downright', armR: 'down', prop: ['bell', true] },
      { eyes: 'downright', armR: 'rest', prop: ['bell', false] },
      { eyes: 'downright', armR: 'down', prop: ['bell', true] },
      { eyes: 'wide', armR: 'rest', prop: ['bell', false] },
      ...loop(8, n => ({ eyes: n % 4 === 3 ? 'closed' : 'wide', legs: n % 2 === 0 ? 'walkA' : 'stand', prop: ['bell', false] })),
      ...loop(4, n => ({ eyes: n < 2 ? 'left' : 'right', prop: ['bell', false] })),
      { eyes: 'downright', armR: 'down', prop: ['bell', true] },
      { eyes: 'downright', armR: 'rest', prop: ['bell', false] },
      ...loop(6, n => ({ eyes: 'wide', armL: n % 2 === 0 ? 'up' : 'mid', prop: ['bell', false] })),
      { eyes: 'downright', armR: 'down', prop: ['bell', true] },
      { eyes: 'downright', armR: 'rest', prop: ['bell', true] },
      { eyes: 'downright', armR: 'down', prop: ['bell', true] },
      ...loop(5, n => ({ eyes: 'wide', breathe: n % 2, prop: ['bell', false] })),
    ],
  },
  // A trophy held high over his head, hopping, sparkles all around; he
  // lowers it to admire it, and lifts it again.
  'done.trophy': {
    ms: 220,
    frames: [
      ...loop(8, n => {
        const dy = n % 4 === 1 ? -2 : 0
        return { eyes: 'happy', armL: 'up', armR: 'up', dy, legs: dy ? 'tuck' : 'stand', props: [['sparkles', n], ['trophy', { dy }]] }
      }),
      ...loop(8, n => ({ eyes: n % 4 === 3 ? 'closed' : 'happy', armL: 'mid', armR: 'mid', props: [['sparkles', n], ['trophy', { high: false }]] })),
      ...loop(12, n => {
        const dy = n % 6 === 2 ? -2 : 0
        return { eyes: 'happy', armL: 'up', armR: 'up', dy, legs: dy ? 'tuck' : 'stand', props: [['sparkles', n], ['trophy', { dy }]] }
      }),
    ],
  },
  // A happy dance, side to side with his arms up in turn, under falling
  // confetti.
  'done.dance': {
    ms: 200,
    frames: loop(30, n => {
      const beat = n % 8
      return {
        dx: [0, -1, -1, 0, 0, 1, 1, 0][beat],
        dy: beat === 3 || beat === 7 ? -1 : 0,
        legs: beat % 2 === 0 ? 'walkA' : 'walkB',
        armL: beat < 4 ? 'up' : 'mid',
        armR: beat < 4 ? 'mid' : 'up',
        eyes: 'happy',
        prop: ['confetti', n],
      }
    }),
  },
  // Something burnt out: dark and X-eyed with smoke pouring off him under a
  // red "!!", then coughing and fanning at it, the smoke still coming.
  'error.smoke': {
    ms: 260,
    frames: [
      ...loop(8, n => ({ color: S, eyes: 'x', dx: [0, -1, 0, 1][n % 4], armL: 'down', armR: 'down', props: [['smoke', n], ['oops', n]] })),
      ...loop(16, n => ({
        color: S,
        eyes: n % 5 < 3 ? 'closed' : 'x',
        squash: n % 5 === 2 ? 1 : 0,
        armR: n % 2 === 0 ? 'up' : 'mid',
        prop: ['smoke', n + 8],
      })),
    ],
  },
  // A rain cloud of his own, dark and drooping under it, until lightning
  // strikes him: a white flash, and he is left charred and smoking, shaking,
  // then dazed in the rain, twitching with the odd spark.
  'error.rain': {
    ms: 300,
    frames: [
      ...loop(12, n => ({
        color: S,
        eyes: n % 6 === 5 ? 'closed' : 'down',
        breathe: n % 4 < 2 ? 1 : 0,
        armL: 'down',
        armR: 'down',
        prop: ['rain', { n }],
      })),
      { color: S, eyes: 'up', armL: 'down', armR: 'down', prop: ['rain', { n: 12 }] },
      { color: WT, eyes: 'x', armL: 'up', armR: 'up', props: [['rain', { flash: true }], ['bolt', 0]] },
      { color: D, eyes: 'x', armL: 'up', armR: 'up', props: [['rain', { flash: true }], ['bolt', 1]] },
      ...loop(4, n => ({
        color: D,
        eyes: 'x',
        dx: [-1, 1, -1, 0][n],
        armL: 'down',
        armR: 'down',
        props: [['rain', { n: 13 + n }], ['smoke', n]],
      })),
      ...loop(8, n => {
        const isTwitch = n === 2 || n === 5
        return {
          color: D,
          eyes: 'x',
          breathe: isTwitch ? 0 : 1,
          armL: isTwitch ? 'up' : 'down',
          armR: isTwitch ? 'up' : 'down',
          props: [['rain', { n: 17 + n }], ['smoke', 4 + n], ...(isTwitch ? [['bolt', 2]] : [])],
        }
      }),
      ...loop(6, n => ({ color: S, eyes: 'down', breathe: 1, armL: 'down', armR: 'down', prop: ['rain', { n: 25 + n }] })),
    ],
  },
  // He squishes himself down flat, all the way, holds it, and springs back
  // up tall; a quick shallow one, and a deep one held long.
  'compacting.squeeze': {
    ms: 200,
    frames: [
      { eyes: 'up' },
      { eyes: 'up', breathe: 1 },
      { squash: 1, eyes: 'closed', armL: 'mid', armR: 'mid' },
      { squash: 2, eyes: 'closed', armL: 'mid', armR: 'mid' },
      { squash: 3, eyes: 'squished', armL: 'none', armR: 'none' },
      { squash: 4, eyes: 'squished', armL: 'none', armR: 'none' },
      { squash: 5, eyes: 'squished', armL: 'none', armR: 'none' },
      { squash: 5, eyes: 'squished', armL: 'none', armR: 'none' },
      { squash: 4, eyes: 'squished', armL: 'none', armR: 'none' },
      { squash: 2, eyes: 'closed', armL: 'mid', armR: 'mid' },
      { squash: -1, eyes: 'wide', armL: 'up', armR: 'up' },
      { squash: -2, eyes: 'happy', armL: 'up', armR: 'up' },
      { squash: -1, eyes: 'happy', armL: 'mid', armR: 'mid' },
      {},
      { squash: 2, eyes: 'closed', armL: 'mid', armR: 'mid' },
      { squash: 3, eyes: 'squished', armL: 'none', armR: 'none' },
      { squash: 2, eyes: 'closed', armL: 'mid', armR: 'mid' },
      { squash: -1, eyes: 'open', armL: 'up', armR: 'up' },
      {},
      { squash: 1, eyes: 'closed', armL: 'mid', armR: 'mid' },
      { squash: 3, eyes: 'squished', armL: 'none', armR: 'none' },
      { squash: 5, eyes: 'squished', armL: 'none', armR: 'none' },
      { squash: 6, eyes: 'squished', armL: 'none', armR: 'none' },
      { squash: 6, eyes: 'squished', armL: 'none', armR: 'none' },
      { squash: 6, eyes: 'squished', armL: 'none', armR: 'none' },
      { squash: 4, eyes: 'squished', armL: 'none', armR: 'none' },
      { squash: 1, eyes: 'wide', armL: 'mid', armR: 'mid' },
      { squash: -2, eyes: 'happy', armL: 'up', armR: 'up' },
      { dy: -2, legs: 'tuck', eyes: 'happy', armL: 'up', armR: 'up' },
      { squash: 1, eyes: 'happy' },
    ],
  },
  // A stick vacuum in his hand, its head on the floor beside him: the bits
  // roll and hop into it, the air rushing in, until the floor is clean.
  'compacting.vacuum': {
    ms: 160,
    frames: [
      ...loop(36, n => ({
        dx: -3,
        eyes: n % 12 < 9 ? 'downright' : 'right',
        armR: 'down',
        breathe: n % 6 === 5 ? 1 : 0,
        legs: n % 12 === 6 ? 'walkA' : 'stand',
        prop: ['vacuum', n],
      })),
      ...loop(6, n => ({ dx: -3, eyes: 'happy', armR: 'down', armL: n % 2 === 0 ? 'up' : 'mid', prop: ['vacuum', -1] })),
    ],
  },
})


// ---------------------------------------------- drawn for clawd-buddy-gauges --
//
// Eighteen more, drawn here from the same parts, some after ideas seen in
// other Clawd pets (juggling, conducting, sweeping...): no art copied, only
// the ideas.

const BALLS = [R, Y, BL]
const BUG = [
  ['k..k', '.rr.', 'krrk'],
  ['.kk.', 'krrk', 'k..k'],
]

Object.assign(PROPS, {
  // Three balls in a shower: each flies over his head from his left hand to
  // his right, and is passed back low in front of him.
  balls: (g, n) => {
    BALLS.forEach((c, k) => {
      const p = ((n + k * 4) % 12) / 12
      let x = 0
      let y = 0
      if (p < 0.75) {
        const q = p / 0.75
        x = Math.round(12 - 8 * Math.cos(Math.PI * q))
        y = Math.round(6 - 6 * Math.sin(Math.PI * q))
      } else {
        x = Math.round(19 - 14 * ((p - 0.75) / 0.25))
        y = 12
      }
      box(g, x - 1, y, 2, 2, c)
    })
  },
  // A conductor's baton in his right hand, the arm's pose, its tip gold.
  baton: (g, pose = 'mid') => {
    const tip = {
      up: [[20, 5], [21, 4], [22, 3]],
      mid: [[20, 10], [21, 9], [22, 8]],
      rest: [[20, 12], [21, 11], [22, 10]],
    }[pose]
    tip.forEach(([x, y], i) => put(g, x, y, i === 2 ? Y : WT))
  },
  // A broom swept at his right, `s` its swish (-1 to 1); `dust` how many of
  // the four specks it has pushed into the pile, `moving` the one on its way.
  broom: (g, { s = 0, dust = 0, moving = -1, f = 0, up = false } = {}) => {
    const specks = [1, 7, 11, 13]
    specks.forEach((x, i) => {
      if (i < dust) return
      if (i === moving) put(g, Math.round(x + ((22 - x) * f) / 4), 17, L)
      else put(g, x, 17, G)
    })
    const pile = [[], [[22, 17]], [[22, 17], [23, 17]], [[22, 17], [23, 17], [22, 16]], [[21, 17], [22, 17], [23, 17], [22, 16], [23, 16]]][dust]
    pile.forEach(([x, y]) => put(g, x, y, y === 16 ? L : G))
    if (up) {
      ;[[16, 9], [17, 8], [18, 7]].forEach(([x, y]) => put(g, x, y, BR))
      box(g, 18, 5, 3, 2, Y)
      return
    }
    ;[[16, 11], [16, 12], [17, 13], [17 + s, 14], [18 + s, 15]].forEach(([x, y]) => put(g, x, y, BR))
    box(g, 17 + s, 16, 4, 1, Y)
    for (let x = 17 + s; x <= 20 + s; x++) put(g, x, 17, (x - s) % 2 === 0 ? Y : BR)
    if (s === 1) {
      put(g, 22, 14, L)
      put(g, 23, 13, G)
    }
  },
  // A pointed wizard's hat with a gold star, on his head however he sits.
  hat: (g, dy = 0) => {
    art(
      g,
      BX - 1,
      1 + dy,
      ['........bb....', '.......bbb....', '......bbbbb...', '.....bbybbb...', '....bbbbbbbb..', '...bbbbbbbbbb.', 'dddddddddddddd'],
      { b: BL, y: Y, d: D },
    )
  },
  // A wand in his right hand, held `up` or at his shoulder, its tip
  // twinkling; `burst` throws a ring of sparks off it.
  wand: (g, { up = false, n = 0, burst = false } = {}) => {
    const line = up ? [[20, 5], [21, 4]] : [[20, 10], [21, 9]]
    line.forEach(([x, y]) => put(g, x, y, BR))
    const [tx, ty] = up ? [22, 3] : [22, 8]
    put(g, tx, ty, n % 2 === 0 ? Y : WT)
    if (burst) {
      glyph(g, '+', tx - 1, ty - 4, Y)
      glyph(g, '+', tx - 5, ty - 2, WT)
      put(g, tx + 1, ty + 2, Y)
      put(g, tx - 3, ty + 3, WT)
      put(g, tx + 1, ty - 1, WT)
    }
  },
  // A glow around him as he thinks hard: an outline `r` cells out from his
  // body and arms, in `c`, lifted `dy` with him.
  aura: (g, { r = 0, c = Y, dy = 0 } = {}) => {
    const x0 = BX - 3 - r
    const x1 = BX + BODY_W + 2 + r
    const y0 = BY - 1 - r + dy
    for (let x = x0 + 1; x < x1; x++) put(g, x, y0, c)
    for (let y = y0 + 1; y < GROUND; y++) {
      if ((y + r) % 2 === 0 || y < y0 + 3) {
        put(g, x0, y, c)
        put(g, x1, y, c)
      }
    }
  },
  // His mouth open in a yawn, `size` rows tall; `sq` how far he is stretched.
  mouth: (g, { size = 1, sq = 0 } = {}) => {
    if (size > 0) box(g, BX + 5, BY + sq + 4, 2, size, K)
  },
  // Pincers on his raised arms, `open` or snapped shut, `dx` with him.
  claws: (g, { dx = 0, open = false } = {}) => {
    const bx = BX + dx
    for (const x of [bx - 2, bx + BODY_W]) {
      if (open) {
        put(g, x - 1, 5, B)
        put(g, x - 1, 4, B)
        put(g, x + 2, 5, B)
        put(g, x + 2, 4, B)
      } else {
        put(g, x, 5, B)
        put(g, x + 1, 5, B)
        put(g, x + 1, 4, B)
      }
    }
  },
  // A big parcel `dx` with him: held `high` over his head on both hands,
  // else low in front of him; `sweat` runs a bead down his brow.
  parcel: (g, { dx = 0, high = true, sweat = -1 } = {}) => {
    const bx = BX + dx
    if (high) {
      box(g, bx - 2, 2, 16, 4, BR)
      box(g, bx + 5, 2, 2, 4, Y)
    } else {
      box(g, bx - 1, 12, 14, 5, BR)
      box(g, bx + 5, 12, 2, 5, Y)
    }
    if (sweat >= 0) {
      put(g, bx + BODY_W + (high ? 2 : 0), BY + (sweat % 3), BL)
      put(g, bx + BODY_W + (high ? 2 : 0), BY + 1 + (sweat % 3), BL)
    }
  },
  // A brick wall going up at his right, `count` of its eight bricks laid,
  // one more `held` in his raised hand; `shake` jiggles it, `gone` leaves only
  // dust where it stood.
  wall: (g, { count = 0, held = false, shake = 0, gone = false } = {}) => {
    if (gone) {
      ;[[18, 16], [20, 14], [22, 17], [19, 12], [23, 15], [21, 11]].forEach(([x, y], i) => put(g, x, y, i % 2 ? L : G))
      return
    }
    for (let i = 0; i < count; i++) {
      const course = Math.floor(i / 2)
      box(g, 18 + (i % 2) * 3 + shake, 16 - course * 2, 3, 2, (i + course) % 2 === 0 ? R : S)
    }
    if (held) box(g, 15, 7, 3, 2, R)
  },
  // A bug on the floor at column `x`, `step` its legs; `flat` once swatted.
  bug: (g, { x = 23, step = 0, flat = false } = {}) => {
    if (flat) {
      put(g, x - 1, 17, K)
      box(g, x, 17, 4, 1, R)
      put(g, x + 4, 17, K)
      return
    }
    art(g, x, 15, BUG[step % 2], { k: K, r: R })
  },
  // A fly swatter in his right hand, raised `up` or slammed on the floor.
  swatter: (g, { up = false, hit = false } = {}) => {
    if (up) {
      box(g, 15, 0, 4, 3, G)
      put(g, 16, 1, L)
      put(g, 17, 1, L)
      put(g, 16, 3, BR)
      put(g, 16, 4, BR)
      put(g, 16, 5, BR)
      return
    }
    box(g, 18, 15, 4, 3, G)
    put(g, 19, 16, L)
    put(g, 20, 16, L)
    put(g, 17, 15, BR)
    if (hit) {
      put(g, 17, 13, Y)
      put(g, 22, 13, Y)
      put(g, 23, 16, Y)
      put(g, 20, 13, WT)
    }
  },
})

for (const prop of ['balls', 'baton', 'broom', 'hat', 'wand', 'mouth', 'claws', 'parcel', 'wall', 'bug', 'swatter']) HELD.add(prop)

// The crab's walk: steps out to his right and back, then to his left and back.
const CRAB = [0, 1, 2, 3, 4, 3, 2, 1, 0, -1, -2, -3, -4, -3, -2, -1]

Object.assign(ANIMS, {  // A big yawn: he stretches up tall, arms over his head, mouth wide, then
  // settles back with a blink.
  'idle.yawn': {
    ms: 220,
    frames: [
      ...loop(4, n => ({ breathe: n % 4 < 2 ? 0 : 1 })),
      ...loop(2, n => ({ eyes: 'closed', armL: 'mid', armR: 'mid', prop: ['mouth', { size: n + 1 }] })),
      ...loop(6, n => ({ eyes: 'closed', squash: -1, armL: 'up', armR: 'up', prop: ['mouth', { size: n < 2 ? 2 : 3, sq: -1 }] })),
      ...loop(2, () => ({ eyes: 'closed', armL: 'mid', armR: 'mid', prop: ['mouth', { size: 2 }] })),
      ...loop(3, n => ({ eyes: 'closed', breathe: 1, prop: ['mouth', { size: n === 0 ? 1 : 0 }] })),
      { eyes: 'wink' },
      { eyes: 'closed' },
      ...loop(7, n => ({ breathe: n % 4 < 2 ? 0 : 1 })),
    ],
  },
  // A crab's walk: sideways out to the right and back, then to the left,
  // his claws up and snapping, and a snap at the end.
  'idle.crab': {
    ms: 180,
    frames: [
      ...CRAB.map((dx, i) => ({
        dx,
        legs: i % 2 === 0 ? 'walkA' : 'walkB',
        armL: 'up',
        armR: 'up',
        eyes: i < 4 || i >= 12 ? 'right' : 'left',
        prop: ['claws', { dx, open: i % 4 < 2 }],
      })),
      ...loop(6, n => ({ armL: 'up', armR: 'up', eyes: 'happy', breathe: n % 2, prop: ['claws', { open: n % 2 === 0 }] })),
    ],
  },
  // A wizard at work: the wand twinkles, he winds up, casts, sparks fly and
  // an idea lights up.
  'thinking.wizard': {
    ms: 220,
    frames: [
      ...loop(6, n => ({ eyes: 'upright', armR: 'mid', breathe: n % 4 < 2 ? 0 : 1, props: [['hat', n % 4 < 2 ? 0 : 1], ['wand', { n }]] })),
      ...loop(4, n => ({ eyes: 'upright', armR: 'up', props: [['hat', 0], ['wand', { up: true, n }]] })),
      ...loop(3, n => ({ eyes: 'wide', armR: 'mid', props: [['hat', 0], ['wand', { n, burst: true }]] })),
      ...loop(8, n => ({ eyes: 'happy', armR: 'mid', breathe: n % 2, props: [['idea', n], ['hat', n % 2]] })),
      ...loop(3, n => ({ eyes: 'right', armR: 'mid', props: [['hat', 0], ['wand', { n }]] })),
    ],
  },
  // Thinking very hard: eyes shut, a glow grows around him, he lifts off the
  // floor in sparks, then lands with the answer.
  'thinking.ultrathink': {
    ms: 150,
    frames: [
      ...loop(8, n => ({ eyes: 'closed', breathe: n % 4 < 2 ? 0 : 1, props: [['aura', { r: 0, c: n % 2 ? S : G }]] })),
      ...loop(8, n => ({ eyes: 'closed', dy: -1, props: [['aura', { r: 1, c: n % 2 ? Y : WT, dy: -1 }]] })),
      ...loop(10, n => {
        const dy = n % 2 === 0 ? -2 : -1
        return { eyes: 'closed', dy, armL: 'mid', armR: 'mid', props: [['aura', { r: 2, c: n % 2 ? Y : WT, dy }], ['sparkles', n]] }
      }),
      ...loop(4, n => ({ eyes: 'wide', props: [['idea', n]] })),
      ...loop(6, n => ({ eyes: 'happy', breathe: n % 2, props: [['idea', n]] })),
    ],
  },
  // Juggling three balls, his eyes on them, then a bow.
  'delegating.juggle': {
    ms: 140,
    frames: [
      ...loop(36, n => ({
        eyes: n % 4 < 2 ? 'upleft' : 'upright',
        armL: n % 4 < 2 ? 'up' : 'mid',
        armR: n % 4 === 1 || n % 4 === 2 ? 'up' : 'mid',
        prop: ['balls', n],
      })),
      ...loop(6, n => ({ eyes: 'happy', breathe: n < 4 ? 1 : 0 })),
      ...loop(2, () => ({})),
    ],
  },
  // Conducting two small Clawds in song: a four-beat with his baton, the
  // little ones hopping on the beat, a finale and a bow.
  'rallying.conduct': {
    ms: 200,
    frames: [
      ...loop(32, n => {
        const beat = n % 4
        const armR = ['up', 'mid', 'rest', 'mid'][beat]
        return {
          eyes: n % 8 < 4 ? 'closed' : 'happy',
          armR,
          armL: ['mid', 'up', 'mid', 'rest'][beat],
          props: [['notes', n], ['minis', { a: beat === 0 ? 'hop' : 'stand', b: beat === 2 ? 'hop' : 'stand' }], ['baton', armR]],
        }
      }),
      ...loop(4, n => ({ eyes: 'wide', armL: 'up', armR: 'up', props: [['minis', { a: 'salute', b: 'salute' }], ['baton', 'up'], ['sparkles', n]] })),
      ...loop(4, () => ({ eyes: 'closed', breathe: 1, props: [['minis', {}], ['baton', 'rest']] })),
    ],
  },
  // Hauling a big parcel over his head across the floor, setting it down to
  // catch his breath, and back the other way.
  'running.carry': {
    ms: 200,
    frames: [
      ...[1, -1].flatMap(dir => [
        ...loop(9, i => {
          const dx = dir * (-4 + i)
          return { dx, legs: i % 2 === 0 ? 'walkA' : 'walkB', eyes: dir > 0 ? 'right' : 'left', armL: 'up', armR: 'up', prop: ['parcel', { dx, sweat: i > 4 ? i : -1 }] }
        }),
        ...loop(2, () => ({ dx: dir * 4, eyes: 'down', armL: 'down', armR: 'down', prop: ['parcel', { dx: dir * 4, high: false }] })),
        ...loop(4, n => ({ dx: dir * 4, eyes: 'closed', breathe: n % 2, armL: 'down', armR: 'down', prop: ['parcel', { dx: dir * 4, high: false, sweat: n }] })),
        ...loop(2, () => ({ dx: dir * 4, eyes: 'up', armL: 'mid', armR: 'mid', prop: ['parcel', { dx: dir * 4 }] })),
      ]),
    ],
  },
  // Laying a brick wall: brick by brick up to four courses, a proud look,
  // then it wobbles and crumbles to start again.
  'tooling.build': {
    ms: 200,
    frames: [
      ...range(8).flatMap(i => [
        { dx: -3, eyes: 'downright', armR: 'down', prop: ['wall', { count: i }] },
        { dx: -3, eyes: i < 4 ? 'right' : 'upright', armR: 'up', prop: ['wall', { count: i, held: true }] },
        { dx: -3, eyes: i < 4 ? 'right' : 'upright', armR: 'mid', prop: ['wall', { count: i + 1 }] },
      ]),
      ...loop(6, n => ({ dx: -3, eyes: 'happy', breathe: n % 2, armL: n % 2 ? 'up' : 'mid', prop: ['wall', { count: 8 }] })),
      ...loop(3, n => ({ dx: -3, eyes: 'wide', prop: ['wall', { count: 8, shake: n % 2 === 0 ? 1 : -1 }] })),
      ...loop(3, () => ({ dx: -3, eyes: 'x', prop: ['wall', { gone: true }] })),
      ...loop(2, () => ({ dx: -3, eyes: 'right', prop: ['wall', {}] })),
    ],
  },
  // A bug crawls in; he spots it, raises a swatter, smacks it flat, is
  // pleased, and here comes another.
  'error.debug': {
    ms: 160,
    frames: [
      ...loop(6, i => ({ dx: -3, eyes: i < 3 ? 'right' : 'downright', prop: ['bug', { x: 23 - i, step: i }] })),
      ...loop(2, n => ({ dx: -3, eyes: 'wide', props: [['bug', { x: 18, step: n }], ['oops', n]] })),
      ...loop(3, n => ({ dx: -3, eyes: 'downright', armR: 'up', props: [['bug', { x: 18, step: n }], ['swatter', { up: true }]] })),
      { dx: -3, eyes: 'closed', armR: 'down', breathe: 1, props: [['swatter', { hit: true }]] },
      ...loop(3, () => ({ dx: -3, eyes: 'downright', armR: 'down', props: [['swatter', {}]] })),
      ...loop(6, n => ({ dx: -3, eyes: 'happy', breathe: n % 2, prop: ['bug', { x: 18, flat: true }] })),
      ...loop(3, i => ({ dx: -3, eyes: 'wide', props: [['bug', { x: 18, flat: true }], ['bug', { x: 24 - i, step: i }]] })),
    ],
  },
  // Sweeping up: each swish pushes a speck along the floor into a pile at
  // his right, then he lifts the broom, pleased.
  'compacting.sweep': {
    ms: 180,
    frames: [
      ...range(4).flatMap(c =>
        [-1, 0, 1, 0].map((s, f) => ({ dx: -4, eyes: 'downright', armR: 'mid', breathe: s === 1 ? 1 : 0, prop: ['broom', { s, dust: c, moving: c, f: f + 1 }] })),
      ),
      ...loop(6, n => ({ dx: -4, eyes: 'happy', armR: 'up', armL: n % 2 ? 'up' : 'mid', props: [['broom', { dust: 4, up: true }]] })),
      ...loop(2, () => ({ dx: -4, eyes: 'right', armR: 'mid', prop: ['broom', { dust: 4 }] })),
    ],
  },
})

// ------------------------------------------- cheeky, but clean ---------

const HEART = ['.#.#.', '#####', '#####', '.###.', '..#..']
const HEART_S = ['#.#', '###', '.#.']

Object.assign(PROPS, {
  // Turned away from us: his eyes painted over, the line of his bottom, and
  // `peek` one eye looking back over his shoulder.
  back: (g, { dx = 0, peek = false } = {}) => {
    const bx = BX + dx
    box(g, bx + 1, BY + 1, BODY_W - 2, 4, B)
    for (let y = BY + 5; y < BY + BODY_H; y++) put(g, bx + 6, y, S)
    if (peek) box(g, bx + BODY_W - 2, BY + 2, 1, 2, K)
  },
  // A green cloud let out behind him, `n` steps on: it swells, drifts up and
  // fades, a fly buzzing round it.
  gas: (g, n) => {
    const c = n < 10 ? GR : G
    const puffs = [[2, 14], [0, 11], [3, 9], [1, 6]].slice(0, Math.min(4, 1 + Math.floor(n / 2)))
    puffs.forEach(([x, y], k) => art(g, x + ((n + k) % 2), y - Math.floor(n / 4), ['.##.', '####', '.##.'], { '#': c }))
    if (n >= 4) {
      const a = (n / 3) * Math.PI
      put(g, Math.round(3 + Math.cos(a) * 3), Math.round(9 - Math.floor(n / 4) + Math.sin(a) * 2), K)
    }
  },
  // Hearts floating up off him: a big one, and a small one after it.
  hearts: (g, n) => {
    art(g, 17, 7 - n, HEART, { '#': R })
    if (n >= 3) art(g, 20, 9 - (n - 3), HEART_S, { '#': MB })
  },
  // Pink cheeks, `dx` with him.
  blush: (g, dx = 0) => {
    box(g, BX + dx + 1, BY + 4, 2, 1, MB)
    box(g, BX + dx + BODY_W - 3, BY + 4, 2, 1, MB)
  },
  // His tongue stuck out at us, wagging `w` a cell either way.
  tongue: (g, { dx = 0, w = 0 } = {}) => {
    const x = BX + dx + 5
    box(g, x - 1, BY + 4, 4, 1, K)
    box(g, x + w, BY + 5, 2, 2, R)
    put(g, x + w, BY + 6, MB)
  },
})

for (const prop of ['back', 'hearts', 'blush', 'tongue']) HELD.add(prop)

Object.assign(ANIMS, {  // A sly look, then he turns his back and wiggles his bottom at us, peeking
  // over his shoulder now and then, and turns back pleased with himself.
  'waiting.butt': {
    ms: 170,
    frames: [
      ...loop(3, () => ({ eyes: 'right' })),
      { eyes: 'happy' },
      ...loop(18, n => {
        const dx = n % 2 === 0 ? -1 : 1
        return { dx, legs: n % 2 === 0 ? 'walkA' : 'walkB', armL: 'mid', armR: 'mid', prop: ['back', { dx, peek: n % 8 >= 5 }] }
      }),
      ...loop(5, n => ({ eyes: 'happy', breathe: n % 2, prop: ['blush', 0] })),
    ],
  },
  // He strains, a little hop, out comes a green cloud; he looks away and
  // whistles, then glances at it as it drifts off with a fly.
  'error.fart': {
    ms: 180,
    frames: [
      ...loop(3, () => ({})),
      ...loop(4, n => ({ eyes: 'closed', squash: 1, prop: ['sweat', n % 2] })),
      { eyes: 'wide', dy: -1, prop: ['gas', 0] },
      ...loop(12, n => ({ eyes: 'right', armR: 'mid', props: [['gas', n + 1], ['notes', n]] })),
      ...loop(6, n => ({ eyes: n < 3 ? 'left' : 'downleft', props: [['gas', n + 13]] })),
      ...loop(2, () => ({ eyes: 'right' })),
    ],
  },
  // A wink and a finger-gun, blushing, as hearts float up.
  'done.wink': {
    ms: 200,
    frames: [
      ...loop(3, n => ({ eyes: 'happy', breathe: n % 2 })),
      ...loop(2, () => ({ eyes: 'wink', armR: 'mid', prop: ['blush', 0] })),
      ...loop(10, n => ({ eyes: n < 4 ? 'wink' : 'happy', armR: n < 4 ? 'mid' : 'rest', breathe: n % 2, props: [['hearts', n], ['blush', 0]] })),
      ...loop(3, () => ({ eyes: 'happy' })),
    ],
  },
  // Something broke; he blows a raspberry at it, tongue wagging, head
  // shaking, and grins.
  'error.tongue': {
    ms: 160,
    frames: [
      ...loop(4, n => ({ eyes: n < 2 ? 'wide' : 'right', prop: ['oops', n] })),
      ...loop(14, n => {
        const dx = [0, -1, 0, 1][n % 4]
        return { dx, eyes: 'closed', armL: n % 2 ? 'up' : 'mid', armR: n % 2 ? 'mid' : 'up', prop: ['tongue', { dx, w: n % 2 ? 1 : 0 }] }
      }),
      ...loop(5, n => ({ eyes: 'happy', breathe: n % 2 })),
    ],
  },
  // Nodding off at the keyboard: he types, his eyes droop, he snores, his
  // face hits the keys, he jolts awake, looks round, and types fast.
  'typing.nod': {
    ms: 200,
    frames: [
      ...typed(8),
      ...loop(4, () => ({ eyes: 'down', prop: ['laptop'] })),
      ...loop(8, n => ({ eyes: 'closed', breathe: n % 4 < 2 ? 1 : 0, props: [['zz', n], ['laptop']] })),
      { eyes: 'closed', squash: 1, prop: ['laptop'] },
      { eyes: 'wide', dy: -2, armL: 'up', armR: 'up', props: [['oops', 0], ['laptop']] },
      { eyes: 'left', prop: ['laptop'] },
      { eyes: 'right', prop: ['laptop'] },
      ...typed(8, { breathe: 0 }).map((f, i) => ({ ...f, armL: i % 2 ? 'mid' : 'rest', armR: i % 2 ? 'rest' : 'mid' })),
    ],
  },
})

// ------------------------------------------------------- at the gym --

Object.assign(PROPS, {
  // A barbell, its bar on row `y` from x0 to x1 with a plate at each end;
  // `bend` sags the ends a row under the weight.
  barbell: (g, { y = 15, x0 = 1, x1 = 22, bend = false } = {}) => {
    for (let x = x0; x <= x1; x++) put(g, x, bend && (x < x0 + 3 || x > x1 - 3) ? y + 1 : y, L)
    const py = y - 1 + (bend ? 1 : 0)
    for (const x of [x0, x1 - 1]) {
      box(g, x, py, 2, 4, D)
      put(g, x, py, G)
    }
  },
  // A sweatband round his head, `dy` with him.
  band: (g, { dx = 0, dy = 0 } = {}) => box(g, BX + dx, BY + dy, BODY_W, 1, R),
  // Speed lines streaming off behind him, and dust kicked up at his heels.
  dash: (g, n) => {
    ;[[0, 9, 3], [1, 12, 2], [0, 14, 3]].forEach(([x, y, w], k) => box(g, x + ((n + k) % 2), y, w, 1, k === 1 ? L : G))
    put(g, 5 - (n % 3), 17, G)
    put(g, 3 - (n % 2), 16, L)
  },
  // A syringe of green stuff jabbed into his left arm (`dx = 2` keeps the
  // entire plunger visible on screen), `left` how much juice remains (0-3).
  syringe: (g, { gap = 0, left = 3 } = {}) => {
    const x = 1 - gap
    put(g, x, 10, BR)
    put(g, x + 1, 10, D)
    box(g, x + 2, 9, 4, 3, L)
    if (left > 0) box(g, x + 6 - left, 10, left, 1, GR)
    put(g, x + 6, 10, WT)
    put(g, x + 7, 10, WT)
  },
  // Body-builder flex (`level` 1 swells traps/lats; `level` 2 adds full V-taper
  // chest, 4-pack abs, bulging inward-curled double-biceps, thick quads, vein &
  // pop sparks). Tracks `breathe` / `pump` so shoulders never detach from head.
  buff: (g, { level = 1, dx = 0, breathe = 0, pump = 0, vein = false, pop = false } = {}) => {
    const bx = BX + dx
    const by = BY + (breathe ? 1 : 0) - pump
    if (level === 1) {
      for (let y = by; y < by + BODY_H; y++) {
        put(g, bx - 1, y, B)
        put(g, bx + BODY_W, y, B)
      }
      put(g, bx + 1, by - 1, B)
      put(g, bx + BODY_W - 2, by - 1, B)
      art(g, bx + 2, by + 4, ['sss..sss', 'sBBssBBs'], { s: S, B })
      return
    }

    // Thick muscular quads (`2px` outer thighs) synced to torso height.
    for (const lx of [bx + 1, bx + 2, bx + BODY_W - 3, bx + BODY_W - 2]) {
      for (let y = by + BODY_H; y < GROUND; y++) put(g, lx, y, B)
    }

    // Traps rising cleanly above shoulders & V-taper lats widening sides
    // without overwriting Clawd's eyes (`by + 1..3`, `bx + 1..10`).
    box(g, bx, by - 1, 3, 1, B)
    box(g, bx + BODY_W - 3, by - 1, 3, 1, B)
    box(g, bx - 2, by, 2, 5, B)
    box(g, bx + BODY_W, by, 2, 5, B)
    box(g, bx - 1, by + 5, 1, 1, B)
    box(g, bx + BODY_W, by + 5, 1, 1, B)
    // Shaded deltoid edges & side lats.
    box(g, bx - 2, by + 1, 1, 3, S)
    box(g, bx + BODY_W + 1, by + 1, 1, 3, S)

    // Chiseled pectoral crease + 4-pack abs (`S` grooves separating `B` muscle blocks).
    art(g, bx + 2, by + 4, [
      'sss..sss',
      'sBBssBBs',
      'ssssssss',
      'sBBssBBs',
    ], { s: S, B })

    // Curved Arnold double-biceps: deltoid cap -> bicep peak -> forearm/fist hooked INWARD!
    const lArm = [
      '.sBB....',
      '.BBBs...',
      'BMBs....',
      'BBBB....',
      'BBBB....',
      '.sBB....',
    ]
    const rArm = lArm.map(row => [...row].reverse().join(''))
    const armInk = { B, s: S, M: MB }
    art(g, bx - 6, by - 4, lArm, armInk)
    art(g, bx + BODY_W - 2, by - 4, rArm, armInk)

    // Throbbing red strain vein on brow & bicep flex pop sparks.
    if (vein) {
      put(g, bx + 5, by, R)
      put(g, bx + 6, by + 1, R)
    }
    if (pop) {
      put(g, 0, by - 5, Y)
      put(g, 23, by - 5, Y)
      put(g, 1, by - 5, WT)
      put(g, 22, by - 5, WT)
    }
  },
})

for (const prop of ['barbell', 'band', 'syringe', 'buff']) HELD.add(prop)

// One squat: how low he sinks, frame by frame.
const SQUAT = [0, 1, 2, 3, 3, 3, 2, 1, 0, 0]

Object.assign(ANIMS, {  // Jogging on the spot in a sweatband, bobbing, arms pumping, speed lines
  // streaming off him; a glance at his watch, and on he goes.
  'running.jog': {
    ms: 110,
    frames: [
      ...loop(24, n => {
        const dy = n % 2 === 0 ? 0 : -1
        return {
          dy,
          legs: n % 2 === 0 ? 'walkA' : 'walkB',
          eyes: 'right',
          armL: n % 2 === 0 ? 'mid' : 'rest',
          armR: n % 2 === 0 ? 'rest' : 'mid',
          props: [['dash', n], ['band', { dy }], ...(n > 12 ? [['sweat', n % 4]] : [])],
        }
      }),
      ...loop(4, n => ({ eyes: 'downleft', armL: 'mid', legs: n % 2 === 0 ? 'walkA' : 'walkB', prop: ['band', {}] })),
    ],
  },
  // Squats with a loaded bar on his shoulders: down slow, up hard, three
  // times, then he racks it, beaming.
  'running.squat': {
    ms: 170,
    frames: [
      ...range(3).flatMap(rep =>
        SQUAT.map(sq => ({
          squash: sq,
          eyes: sq >= 2 ? 'closed' : 'right',
          armL: 'up',
          armR: 'up',
          props: [['barbell', { y: BY - 1 + sq, x0: 0, x1: 23, bend: sq === 3 }], ...(rep > 0 && sq === 3 ? [['sweat', rep]] : [])],
        })),
      ),
      ...loop(5, n => ({ eyes: 'happy', breathe: n % 2, props: [['barbell', { y: 15 }]] })),
    ],
  },
  // A jab of glowing green juice in the arm: he winces, shakes as it surges,
  // explodes into a shredded V-taper double-biceps flex, then deflates flat.
  'done.roid': {
    ms: 160,
    frames: [
      ...loop(3, n => ({ dx: 2, eyes: 'left', armL: 'mid', prop: ['syringe', { gap: 2 - n }] })),
      ...loop(4, n => ({ dx: 2, eyes: 'wince', armL: 'mid', props: [['syringe', { left: 3 - n }], ['sweat', n % 2]] })),
      ...loop(4, n => ({ dx: n % 2 ? 1 : -1, color: n % 2 ? GR : undefined, eyes: n < 2 ? 'wince' : 'wide' })),
      ...loop(2, () => ({ eyes: 'wide', armL: 'mid', armR: 'mid', prop: ['buff', { level: 1 }] })),
      ...loop(10, n => {
        const pump = n % 2
        return {
          dy: -pump,
          eyes: n % 4 < 2 ? 'wince' : 'squeeze',
          armL: 'none',
          armR: 'none',
          prop: ['buff', { level: 2, pump, vein: n % 2 === 0, pop: n === 0 || n === 4 || n === 8 }],
        }
      }),
      ...loop(2, () => ({ eyes: 'wide', armL: 'mid', armR: 'mid', prop: ['buff', { level: 1 }] })),
      { squash: 1, eyes: 'dot' },
      { breathe: 1, eyes: 'down' },
    ],
  },
})

// A football drawn in front of Clawd while it crosses his body.
PROPS.football = (g, { x, y }) => art(g, x - 2, y - 1, ['.ww.', 'wDww', '.ll.'], { w: WT, D, l: L })
HELD.add('football')

const keepUp = (x, y, pose = {}) => ({
  armL: 'mid', armR: 'mid', ...pose, prop: ['football', { x, y }],
})

// A basketball hoop on the right edge of the stage (6 px rim, 4-row net);
// `net` flares wide when the ball swishes through.
PROPS.hoop = (g, { net = 'still', spark = false } = {}) => {
  box(g, 22, 0, 2, 8, WT)
  box(g, 22, 2, 1, 4, R)
  box(g, 23, 8, 1, 10, D)
  box(g, 16, 6, 6, 1, R)
  const mesh = net === 'swish'
    ? ['w....w', '.w..w.', 'w.ww.w', '.w..w.']
    : ['w.w.w.', '.w.w.w', 'w.w.w.', '.w..w.']
  art(g, 16, 7, mesh, { w: L })
  if (spark) {
    put(g, 15, 5, Y)
    put(g, 16, 4, Y)
  }
}

PROPS.bball = (g, { x, y }) => art(g, x, y, ['.yy.', 'yDry', '.rr.'], { y: Y, r: R, D })
HELD.add('bball')

// Chill boat fishing that turns dramatic: Clawd sits far right on the
// wooden bow (slightly cropped at edge) so a long 10-px rod can bow deeply.
PROPS.rod = (g, { wave = 0, bob = 0, pose = 'rest', bobY = 14, fish, splash = 0, sweat = -1, pop = false } = {}) => {
  box(g, 0, 17, 24, 1, BL)
  for (let x = 0; x < 24; x++) {
    if ((x + wave) % 4 === 0) put(g, x, 16, BL)
    if ((x + wave) % 7 === 1) put(g, x, 17, WT)
  }
  const by = 12 + bob
  art(g, 8, by, [
    '.bbbbbbbbbbbbbbb',
    'dddddddddddddddd',
    '..bbbbbbbbbbbbbb',
    '...ddddddddddddd',
  ], { b: BR, d: D })
  if (pose === 'strain1' || pose === 'strain2') {
    // Long rod starts cleanly at his left claw (9 or 10, 8) and bows deeply.
    const dip = pose === 'strain2' ? 1 : 0
    const sx = pose === 'strain2' ? 10 : 9
    const pts = [
      [sx, 8 + bob], [sx - 1, 7 + bob], [sx - 3, 6 + bob + dip], [sx - 5, 6 + bob + dip],
      [4, 7 + bob + dip], [3, 8 + bob + dip], [2, 10 + bob + dip], [1, 11 + bob + dip],
    ]
    for (const [rx, ry] of pts) put(g, rx, ry, BR)
    for (let y = 12 + bob + dip; y <= 16; y++) put(g, 1, y, L)
    put(g, 0, 10 + bob + dip, WT)
    if (pose === 'strain2') {
      put(g, 5, 5 + bob, Y)
      put(g, 2, 15, WT)
    }
  } else if (pose === 'snap') {
    for (let i = 0; i < 5; i++) put(g, 10 - i, 4 - i, BR)
    put(g, 5, 1, L)
    put(g, 4, 2, L)
    put(g, 3, 3, L)
  } else if (pose === 'yank') {
    for (let i = 0; i < 6; i++) put(g, 10 - i, 5 + bob - Math.floor(i * 0.8), BR)
    put(g, 4, 2 + bob, L)
    put(g, 3, 3 + bob, L)
  } else {
    for (let i = 0; i < 10; i++) put(g, 10 - i, 7 + bob - Math.floor(i * 0.55), BR)
    const tipY = 2 + bob
    for (let y = tipY; y <= bobY; y++) put(g, 1, y, L)
    if (bobY >= 13) {
      put(g, 1, bobY, R)
      put(g, 1, bobY + 1, WT)
    }
  }
  if (fish) art(g, fish.x, fish.y, ['..rr..', '.yyy.r', 'ywkyy.', '.yyy.r'], { y: Y, r: R, w: WT, k: K })
  if (pop) {
    put(g, 0, 12, Y)
    put(g, 5, 11, Y)
    put(g, 3, 9, WT)
  }
  if (splash >= 1) {
    put(g, 0, 14, WT)
    put(g, 2, 13, WT)
    put(g, 4, 14, WT)
    put(g, 5, 15, BL)
  }
  if (splash >= 2) {
    put(g, 1, 11, WT)
    put(g, 3, 10, BL)
    put(g, 4, 12, WT)
    put(g, 0, 12, BL)
  }
  // A clean sweat bead right above his brow while straining.
  if (sweat >= 0) {
    put(g, 20, 4 + sweat, BL)
    put(g, 20, 5 + sweat, BL)
    put(g, 19, 4 + sweat, WT)
  }
}
HELD.add('rod')

// A translucent snot bubble growing from Clawd's face as he breathes out in his sleep.
PROPS.snot = (g, stage) => {
  if (stage === 1) art(g, 12, 13, ['wb', 'bb'], { b: BL, w: WT })
  else if (stage === 2) art(g, 12, 12, ['.b.', 'w.b', '.b.'], { b: BL, w: WT })
  else if (stage === 3) art(g, 12, 11, ['.bb.', 'w..b', 'b..b', '.bb.'], { b: BL, w: WT })
  else if (stage === 4) art(g, 12, 10, ['.bbb.', 'w...b', 'b...b', 'b...b', '.bbb.'], { b: BL, w: WT })
  else if (stage === 'pop') art(g, 11, 9, ['.b...b.', 'w.....b', '.......', 'b.....b', '.b...b.'], { b: BL, w: WT })
}
HELD.add('snot')

// An overstuffed leather suitcase sitting on the floor; `level` goes 3 (bursting) -> 0 (latched).
PROPS.suitcase = (g, { level = 3, flash = false, poke = false } = {}) => {
  const top = [13, 13, 12, 11][level]
  if (level >= 2) {
    art(g, 4, top, [
      '.rr..yy..bb..w.',
      'rrwyyyybbbbwwrr',
    ], { r: R, y: Y, b: BL, w: WT })
  } else if (level === 1) {
    box(g, 5, top, 2, 1, Y)
    box(g, 16, top, 2, 1, R)
  }
  const lidY = top + (level >= 2 ? 2 : 1)
  box(g, 5, lidY, 14, 18 - lidY, BR)
  box(g, 5, lidY, 14, 1, D)
  box(g, 8, lidY, 1, 18 - lidY, D)
  box(g, 15, lidY, 1, 18 - lidY, D)
  const clasp = flash ? WT : Y
  put(g, 8, lidY + 1, clasp)
  put(g, 15, lidY + 1, clasp)
  if (poke) box(g, 19, 15, 2, 1, R)
}

// Parallax skate scene drawn behind Clawd: dashed road, scrolling dark-green
// trees (car-window camera effect), and a red-and-white traffic cone obstacle.
PROPS.skateRoad = (g, { scroll = 0, obsX = null, knocked = false } = {}) => {
  // Ground / sidewalk with scrolling dashes.
  box(g, 0, 17, 24, 1, D)
  for (let x = 0; x < 24; x++) {
    if ((x + scroll) % 7 === 0) put(g, x, 17, G)
  }
  // Passing trees every 14 px, dim so orange Clawd pops in the foreground.
  for (let base = -((scroll % 14 + 14) % 14); base < 24; base += 14) {
    const tx = base + 8
    art(g, tx, 8, [
      '.gGg.',
      'dDDDd',
      'DDDDD',
      'dDDDd',
      '..D..',
      '..D..',
      '..D..',
      '..D..',
      '..D..',
    ], { D, d: G, g: D, G: GR })
  }
  // Traffic cone obstacle (upright or knocked over after a crash).
  if (obsX !== null) {
    if (knocked) {
      art(g, obsX, 15, [
        'drr.',
        'dwwr',
      ], { r: R, w: WT, d: D })
    } else {
      art(g, obsX, 13, [
        '.rr.',
        '.ww.',
        'rrrr',
        'dddd',
      ], { r: R, w: WT, d: D })
    }
  }
}

// A 9-px skateboard drawn in front when needed: `flip` 0..3 performs a true
// nose-to-tail barrel roll (grip top -> maple bottom rolling toward camera ->
// wheels up -> grip rolling back over -> upright).
PROPS.skateboard = (g, { x, y = 16, flip = 0, tilt = null, sparks = false } = {}) => {
  if (tilt === 'pop') {
    for (let i = 0; i < 9; i++) {
      const py = i < 3 ? y + 1 : i < 6 ? y : y - 1
      put(g, x + i, py, i === 0 || i === 8 ? R : D)
    }
    put(g, x + 2, y + 1, WT)
    put(g, x + 6, y, WT)
  } else if (tilt === 'crash') {
    for (let i = 0; i < 9; i++) {
      const py = i < 4 ? y - 1 : i < 7 ? y : y + 1
      put(g, x + i, py, i === 0 || i === 8 ? R : Y)
    }
    put(g, x + 1, y - 2, WT)
    put(g, x + 6, y - 1, WT)
  } else if (flip === 1) {
    // 90° barrel roll: bright maple underside facing the camera, wheels mid-rail.
    art(g, x, y, ['ryyyyyyyr', '.w.rrr.w.'], { r: R, y: Y, w: WT })
  } else if (flip === 2) {
    // 180° upside down: wheels pointing straight up over maple deck.
    art(g, x, y, ['.w.....w.', 'ryyyyyyyr'], { w: WT, r: R, y: Y })
  } else if (flip === 3) {
    // 270° barrel roll: dark grip rolling back up.
    art(g, x, y, ['rdddddddr', '.l.ddd.l.'], { r: R, d: D, l: L })
  } else {
    art(g, x, y, ['rdddddddr', '.w.....w.'], { r: R, d: D, w: WT })
  }
  if (sparks) {
    put(g, x + 1, y + 1, Y)
    put(g, x + 7, y + 1, Y)
    put(g, x, y, WT)
    put(g, x + 8, y, WT)
  }
}
HELD.add('skateboard')

// A glowing swirling dimensional portal that transforms Clawd on exit.
PROPS.portal = (g, { x = 16, size = 2, spin = 0, flash = false } = {}) => {
  const ink = { g: GR, b: BL, w: WT }
  if (size === 0) {
    art(g, x, 10, ['.g.', 'gwg', 'gbg', 'gwg', '.g.'], ink)
    return
  }
  if (size === 1) {
    art(g, x, 6, [
      '.gg.', 'gbbg', 'gbwg', 'gwbg', 'gbwg',
      'gwbg', 'gbwg', 'gbbg', 'gbbg', '.gg.',
    ], ink)
    return
  }
  const rows = spin % 2 === 0
    ? [
        '.ggg.', 'gbbbg', 'gbwbg', 'gbbwg', 'gwbbg', 'gbwbg', 'gbbwg',
        'gwbbg', 'gbwbg', 'gbbwg', 'gwbbg', 'gbbbg', 'gbbbg', '.ggg.',
      ]
    : [
        '.ggg.', 'gbbbg', 'gbbwg', 'gwbbg', 'gbwbg', 'gbbwg', 'gwbbg',
        'gbwbg', 'gbbwg', 'gwbbg', 'gbwbg', 'gbbbg', 'gbbbg', '.ggg.',
      ]
  art(g, x, 3, rows, ink)
  if (flash) {
    box(g, x + 1, 2, 3, 15, WT)
    put(g, x - 1, 8, Y)
    put(g, x + 5, 9, Y)
    put(g, x, 4, WT)
    put(g, x + 4, 14, WT)
  }
}
HELD.add('portal')

// RTX-ON anatomical realistic crab: domed shaded carapace, eyestalks on top,
// snapping curved pincers (open/shut), and six jointed scuttling legs.
PROPS.realCrab = (g, { x = 6, claw = 'open', eyes = 'lookL', step = 0 } = {}) => {
  const ink = { r: R, B, s: S, d: DR, w: WT, k: K }
  if (claw === 'shut') {
    art(g, x, 7, ['..rr..........rr..', '.rrr..s....s..rrr.'], ink)
  } else {
    art(g, x, 7, ['.r.r..........r.r.', 'rr.r..s....s..r.rr'], ink)
  }

  // Eyestalks drawn after claw row so lookDown pupils stay visible.
  if (eyes === 'wide') art(g, x + 6, 6, ['ww..ww', 'wk..kw'], ink)
  else if (eyes === 'lookDown') art(g, x + 6, 7, ['ww..ww', 'kk..kk'], ink)
  else art(g, x + 6, 7, ['kw..kw'], ink)

  // Shaded rounded dome carapace + lower body.
  art(g, x, 9, [
    '.rrrRRRRRRRRRRrrr.',
    '..rRRwwBBBBBBBRRr.',
    '...rBBBBBBBBBBBs..',
    '..s.sddddddddds.s.',
  ], ink)

  // Six articulated crab legs (3 per side) with alternating step height.
  const legs = [
    [[2, 12], [1, 13], [0, 14], [0, 15], [0, step === 1 ? 15 : 16]],
    [[3, 13], [2, 14], [2, 15], [2, 16], [2, step === 0 ? 16 : 17]],
    [[5, 13], [5, 14], [4, 15], [4, 16], [4, step === 1 ? 16 : 17]],
  ]
  for (const pts of legs) {
    for (const [lx, ly] of pts) {
      put(g, x + lx, ly, S)
      put(g, x + 17 - lx, ly, S)
    }
  }
}
HELD.add('realCrab')

// Up on his hind legs (`dy` rows taller), a big toothy grin, clapping: his
// claws `phase` 0 out wide, 1 halfway, 2 meeting in front of him with a clap.
// Arms in front of his body are drawn in the shade, so they show against it.
PROPS.clapper = (g, { phase = 0, dy = -2, b = 0, grin = true } = {}) => {
  const by = BY + dy + b
  for (const x of [BX + 1, BX + 3, BX + BODY_W - 4, BX + BODY_W - 2]) box(g, x, GROUND + dy, 1, -dy, B)
  if (grin) art(g, BX + 2, by + 4, ['wwwwwwww', '.wlwwlw.'], { w: WT, l: L })
  if (phase === null) return
  const cy = by + 6
  const mid = BX + BODY_W / 2
  const gap = [6, 3, 0][phase]
  // a thin arm from the shoulder, then the claw taller than it, so the two
  // claws read as two even pressed together (an ink seam between them)
  for (const side of [-1, 1]) {
    const shoulder = side < 0 ? BX - 1 : BX + BODY_W
    // spread wide, each claw stands a pixel clear of his side (the body sits
    // a pixel left of `mid`, so the left one goes a pixel further out)
    const claw = side < 0 ? mid - gap - 2 - (phase === 0 ? 1 : 0) : mid + gap + 1
    const from = Math.min(shoulder, claw)
    const to = Math.max(shoulder, claw + 1)
    for (let x = from; x <= to; x++) put(g, x, cy + 1, inBody(x) ? S : B)
    for (const x of [claw, claw + 1]) box(g, x, cy - 1, 1, 3, inBody(x) ? S : B)
  }
  if (phase === 2) box(g, mid, cy - 1, 1, 3, K)
}

// After the clapping: a claw over his mouth, eyes darting side to side, a
// sneaky snicker (`b` sinks him a row, with the frame's `breathe`). Kept as
// plain as his other arms: a shaded arm across him, a block on the mouth.
PROPS.hush = (g, { b = 0, dy = -2 } = {}) => {
  const by = BY + dy + b
  for (const x of [BX + 1, BX + 3, BX + BODY_W - 4, BX + BODY_W - 2]) box(g, x, GROUND + dy, 1, -dy - b, B)
  box(g, BX + BODY_W, by + 5, 1, 2, B)
  box(g, BX + 7, by + 6, BODY_W - 7, 1, S)
  box(g, BX + 3, by + 4, 4, 3, S)
  // the claw's seam runs along its top, the pincer laid flat over his mouth
  box(g, BX + 3, by + 4, 3, 1, K)
}
HELD.add('hush')

// Then his right claw held out in front of him to you for a handshake, and
// the grin.
PROPS.offer = (g, { dy = -2, b = 0 } = {}) => {
  const by = BY + dy + b
  for (const x of [BX + 1, BX + 3, BX + BODY_W - 4, BX + BODY_W - 2]) box(g, x, GROUND + dy, 1, -dy - b, B)
  art(g, BX + 2, by + 4, ['wwwwwwww', '.wlwwlw.'], { w: WT, l: L })
  // the right arm comes across in front of him, in the shade, and the claw
  // pokes out toward you below his chin, hanging over his legs
  // drawn like a clapping claw: a thin shaded arm, the claw taller than it,
  // an ink edge where it meets him
  // the arm starts at one fixed point on his right side, at mouth height,
  // and climbs in a pixel every two toward the claw, raised at a slant
  const mid = BX + BODY_W / 2
  for (let x = mid + 1; x < BX + BODY_W; x++) put(g, x, by + 5 - ((BX + BODY_W - 1 - x) >> 1), S)
  const cy = by + 3
  box(g, mid - 1, cy - 1, 2, 3, S)
  box(g, mid - 2, cy - 1, 1, 3, K)
}
HELD.add('offer')
const inBody = x => x >= BX && x < BX + BODY_W
HELD.add('clapper')

// Sat up on the toilet, seen from the front, the whole thing behind him:
// the tank rising over his head, the seat's rim either side of his bottom,
// the bowl showing between his dangling legs and its pedestal on the floor
// under them, and a roll of paper on the wall to his right.
PROPS.toilet = g => {
  // the tank, wider than him so it shows either side of his head, under a
  // lid that overhangs it with rounded corners
  art(g, BX - 3, 0, [
    '..llllllllllllll..',
    '.lwwwwwwwwwwwwwwl.',
    'lwwwwwwwwwwwwwwwwl',
    '.llllllllllllllll.',
    '.lwwwwwwwwwwwwwwl.',
    '.lwwwwwwwwwwwwwwl.',
    '.lwwwwwwwwwwwwwwl.',
    '.lwwwwwwwwwwwwwwl.',
    '.lwwwwwwwwwwwwwwl.',
    '..llllllllllllll..',
  ], { l: L, w: WT })
  box(g, BX - 1, GROUND - 7, BODY_W + 2, 2, L)
  box(g, BX, GROUND - 5, BODY_W, 2, WT)
  box(g, BX + 3, GROUND - 3, BODY_W - 6, 2, WT)
  box(g, BX + 2, GROUND - 1, BODY_W - 4, 1, L)
  art(g, 20, 9, ['ww', 'wl', 'ww', 'w.', 'w.'], { w: WT, l: L })
}
const SEAT = -3
const seat = () => ['toilet', 0]
// A lit bulb by his head, no cloud: the idea. Odd steps add its rays.
PROPS.bulb = (g, n) => {
  art(g, 20, 4, ['.yy.', 'yyyy', '.gg.'], { y: Y, g: G })
  if (n % 2 === 1) {
    put(g, 20, 3, Y)
    put(g, 23, 3, Y)
  }
}

// Both claws clasped together in front of his chest, as if in prayer, his
// arms in the shade across him. `strain` adds his effort: marks by his head,
// a bead of sweat.
PROPS.clasp = (g, { dy = 1, b = 0, strain = 0 } = {}) => {
  const by = BY + dy + b
  const mid = BX + BODY_W / 2
  // arms in a V from his sides up to his chest, claws pressed together pointing up
  box(g, BX - 1, by + 5, 1, 2, B)
  box(g, BX + BODY_W, by + 5, 1, 2, B)
  for (const [x, y] of [[0, 6], [1, 6], [2, 5], [3, 5]]) {
    put(g, BX + x, by + y, S)
    put(g, BX + BODY_W - 1 - x, by + y, S)
  }
  box(g, mid - 2, by + 4, 4, 1, S)
  box(g, mid - 1, by + 2, 2, 2, S)
  if (!strain) return
  for (const [x, y] of [[BX - 1, by - 1], [BX + 1, by - 2], [BX + BODY_W, by - 1], [BX + BODY_W - 2, by - 2]]) put(g, x, y, L)
  if (strain > 1) art(g, BX + BODY_W + 1, by + 1, ['b', 'b'], { b: BL })
}
HELD.add('clasp')

// Off to the flower market for Tết: a green step-through motorbike parked
// behind him on his left, an electric pole on his right papered with little
// ads. `sway` tips the top of the peach branch he holds up in his left claw.
PROPS.market = (g, { sway = 0 } = {}) => {
  // the pole, its ads in red and ink
  box(g, 21, 0, 3, H, L)
  box(g, 23, 0, 1, H, G)
  for (const [x, y, c] of [[21, 2, R], [22, 2, R], [21, 4, K], [22, 4, K], [22, 7, R], [21, 9, WT], [22, 9, WT], [21, 12, K], [22, 13, R], [21, 15, R], [22, 15, R], [21, 17, K]]) put(g, x, y, c)
  // the motorbike: front wheel, leg shield, basket, lamp, handlebar, back wheel
  art(g, 0, 8, [
    'kkk.....',
    '..kkkk..',
    '.y.g....',
    'lllgg...',
    'l.lgg...',
    'lllggg..',
    '..ggggg.',
    '.kkkgggg',
    'k..kgggg',
    'k.dk.gg.',
    'k..k....',
    '.kk.....',
  ], { k: D, y: Y, g: GR, l: L, d: G })
  art(g, 15, 15, ['..ddd', '.d..d', 'd...d', 'd...d', '.ddd.'], { d: D })
  // the peach branch, held up, its top swaying, blossoms on the twigs
  const t = sway
  art(g, 0 + t, 0, [
    'p.q..p.',
    '.x.pxq.',
    'p.x.x..',
    'qp.xx.p',
    '...x.xq',
    '....x..',
  ], { x: BR, p: PK, q: PD })
  art(g, 4, 6, ['x', 'x'], { x: BR })
}

// In his áo dài with blossom spots, the peach branch's stem in his left claw
// and his right arm straight out, claw flat on the pole. `fall` drops a petal.
PROPS.marketFront = (g, { fall = -1 } = {}) => {
  const by = BY
  for (let y = by + 4; y < by + BODY_H; y++) for (let x = BX; x < BX + BODY_W; x++) {
    const c = g[y * W + x]
    if (c === B) g[y * W + x] = R
    else if (c === S) g[y * W + x] = DR
  }
  for (const [x, y] of [[BX + 2, by + 5], [BX + 6, by + 4], [BX + 9, by + 6], [BX + 4, by + 7], [BX + 10, by + 4]]) if (g[y * W + x] === R) g[y * W + x] = PK
  box(g, BX - 2, by - 1, 2, 5, R)
  box(g, BX - 2, by - 2, 2, 1, B)
  put(g, BX - 1, by - 3, BR)
  box(g, BX + BODY_W, by + 2, 3, 2, R)
  box(g, BX + BODY_W + 3, by + 1, 1, 4, B)
  if (fall >= 0) put(g, 3 + (fall % 2), 7 + fall * 2, PK)
}
HELD.add('marketFront')

// Out of usage, begging for lì xì: his right claw held out, open and
// upturned for the envelope, and a red envelope in his thought cloud. `bow`
// dips him a row, `rub` gives the open claw a little hopeful jiggle.
PROPS.lixi = (g, { bow = 0, rub = 0, wish = true } = {}) => {
  const by = BY + bow
  const x = BX + BODY_W
  box(g, x, by + 4 - rub, 4, 2, B)
  art(g, x + 3, by + 2 - rub, ['B.B', 'BBB'], { B })
  if (!wish) return
  puffs(g)
  cloud(g)
  art(g, 17, 1, ['rrrr', 'ryyr', 'rrrr'], { r: R, y: Y })
}
HELD.add('lixi')

// A glass of water in his hand, drunk down a row at each sip: `level` rows
// of water left (3 full), `at` his hand, `near` on its way up, `lips` to drink.
PROPS.glass = (g, { at = 'hand', level = 3 } = {}) => {
  const [x, y] = { hand: [20, 8], near: [18, 8], lips: [15, 9] }[at]
  const rows = ['l..l', ...[3, 2, 1].map(r => (level >= r ? 'lbbl' : 'l..l')), '.ll.']
  art(g, x, y, rows, { l: L, b: BL })
}
HELD.add('glass')

// The clapping cat stands on his own short legs, and bobs down a row onto
// them on every clap.
const UP = 0
const clapBeat = phase => {
  const b = phase === 2 ? 1 : 0
  return { dy: UP, breathe: b, armL: 'none', armR: 'none', eyes: 'wide', prop: ['clapper', { phase, dy: UP, b }] }
}

Object.assign(ANIMS, {  'idle.keepie-ups': {
    ms: 110,
    frames: [
      // Two alternating taps, low enough to stay in easy reach.
      keepUp(4, 16, { eyes: 'downleft', armL: 'rest', armR: 'rest' }),
      keepUp(4, 16, { eyes: 'downleft' }),
      keepUp(4, 14, { eyes: 'downleft', legs: 'kickL' }),
      keepUp(6, 11, { eyes: 'left' }),
      keepUp(9, 9, { eyes: 'upleft' }),
      keepUp(12, 8, { eyes: 'up' }),
      keepUp(15, 9, { eyes: 'upright' }),
      keepUp(17, 11, { eyes: 'right' }),
      keepUp(19, 14, { eyes: 'downright', legs: 'kickR' }),
      keepUp(17, 11, { eyes: 'right' }),
      keepUp(14, 9, { eyes: 'upright' }),
      keepUp(11, 8, { eyes: 'up' }),
      keepUp(8, 9, { eyes: 'upleft' }),
      keepUp(6, 11, { eyes: 'left' }),
      // The third tap sails wide. He scuttles after it and saves it.
      keepUp(4, 14, { eyes: 'downleft', legs: 'kickL' }),
      keepUp(6, 9, { eyes: 'wide' }),
      keepUp(9, 5, { eyes: 'upleft' }),
      keepUp(12, 3, { eyes: 'up' }),
      keepUp(15, 2, { eyes: 'upright' }),
      keepUp(18, 3, { dx: 1, legs: 'walkA', eyes: 'upright' }),
      keepUp(20, 5, { dx: 2, legs: 'walkB', eyes: 'upright' }),
      keepUp(22, 9, { dx: 3, eyes: 'right' }),
      keepUp(22, 14, { dx: 3, eyes: 'downright', legs: 'kickR' }),
      // A softer touch sends the ball back to where he started.
      keepUp(20, 12, { dx: 3, eyes: 'right' }),
      keepUp(17, 11, { dx: 2, legs: 'walkA', eyes: 'right' }),
      keepUp(14, 12, { dx: 1, legs: 'walkB', eyes: 'down' }),
      keepUp(11, 14, { eyes: 'down' }),
      keepUp(8, 16, { eyes: 'downleft', armL: 'rest', armR: 'rest' }),
      keepUp(6, 16, { eyes: 'downleft', armL: 'rest', armR: 'rest' }),
      keepUp(5, 16, { eyes: 'downleft', armL: 'rest', armR: 'rest' }),
      ...loop(4, () => keepUp(4, 16, { eyes: 'happy', armL: 'rest', armR: 'rest' })),
    ],
  },
  // Shooting hoops: two dribbles, a swish through the bigger 6 px net, then
  // a second shot that clanks off the rim right back onto his head.
  'idle.hoops': {
    ms: 130,
    frames: [
      { dx: -4, armR: 'mid', eyes: 'downright', props: [['hoop', {}], ['bball', { x: 12, y: 11 }]] },
      { dx: -4, armR: 'down', eyes: 'downright', props: [['hoop', {}], ['bball', { x: 12, y: 15 }]] },
      { dx: -4, armR: 'mid', eyes: 'downright', props: [['hoop', {}], ['bball', { x: 12, y: 11 }]] },
      { dx: -4, armR: 'down', eyes: 'downright', props: [['hoop', {}], ['bball', { x: 12, y: 15 }]] },
      { dx: -4, squash: 1, armR: 'mid', eyes: 'upright', props: [['hoop', {}], ['bball', { x: 12, y: 10 }]] },
      { dx: -4, dy: -1, legs: 'tuck', armR: 'up', eyes: 'upright', props: [['hoop', {}], ['bball', { x: 13, y: 5 }]] },
      { dx: -4, armR: 'up', eyes: 'upright', props: [['hoop', {}], ['bball', { x: 15, y: 2 }]] },
      { dx: -4, armR: 'mid', eyes: 'right', props: [['hoop', {}], ['bball', { x: 17, y: 1 }]] },
      { dx: -4, eyes: 'right', props: [['hoop', {}], ['bball', { x: 17, y: 3 }]] },
      { dx: -4, eyes: 'right', props: [['hoop', {}], ['bball', { x: 17, y: 5 }]] },
      { dx: -4, eyes: 'happy', armL: 'mid', armR: 'mid', props: [['hoop', { net: 'swish' }], ['bball', { x: 17, y: 8 }]] },
      { dx: -4, eyes: 'happy', armL: 'mid', armR: 'mid', props: [['hoop', { net: 'swish' }], ['bball', { x: 17, y: 12 }]] },
      { dx: -4, eyes: 'happy', props: [['hoop', {}], ['bball', { x: 17, y: 15 }]] },
      { dx: -4, eyes: 'downright', props: [['hoop', {}], ['bball', { x: 14, y: 15 }]] },
      { dx: -4, squash: 1, armR: 'mid', eyes: 'upright', props: [['hoop', {}], ['bball', { x: 12, y: 10 }]] },
      { dx: -4, dy: -1, legs: 'tuck', armR: 'up', eyes: 'upright', props: [['hoop', {}], ['bball', { x: 13, y: 5 }]] },
      { dx: -4, armR: 'up', eyes: 'upright', props: [['hoop', {}], ['bball', { x: 15, y: 2 }]] },
      { dx: -4, eyes: 'right', props: [['hoop', { spark: true }], ['bball', { x: 15, y: 4 }]] },
      { dx: -4, eyes: 'wide', props: [['hoop', {}], ['bball', { x: 12, y: 2 }]] },
      { dx: -4, eyes: 'up', props: [['hoop', {}], ['bball', { x: 8, y: 4 }]] },
      { dx: -4, squash: 2, eyes: 'wince', props: [['hoop', {}], ['bball', { x: 6, y: 7 }]] },
      { dx: -4, squash: 2, eyes: 'wince', props: [['hoop', {}], ['bball', { x: 2, y: 12 }]] },
      { dx: -4, eyes: 'downleft', props: [['hoop', {}], ['bball', { x: 1, y: 15 }]] },
      { dx: -4, eyes: 'down', props: [['hoop', {}], ['bball', { x: 5, y: 15 }]] },
      { dx: -4, eyes: 'downright', props: [['hoop', {}], ['bball', { x: 9, y: 15 }]] },
      { dx: -4, armR: 'mid', eyes: 'downright', props: [['hoop', {}], ['bball', { x: 12, y: 13 }]] },
    ],
  },
  // Tracking-camera skateboarding: trees & dashes scroll past behind Clawd as he
  // cruises at dx -4, spots a cone, pops a true barrel-roll kickflip over it,
  // lands with sparks — then clips a second cone, freezing the world while
  // momentum throws him forward into a faceplant!
  'idle.kickflip': {
    ms: 115,
    frames: [
      { dx: -4, dy: -2, eyes: 'right', props: [['skateRoad', { scroll: 0 }], ['skateboard', { x: 3 }]] },
      { dx: -4, dy: -2, eyes: 'right', props: [['skateRoad', { scroll: 2, obsX: 21 }], ['skateboard', { x: 3 }]] },
      { dx: -4, dy: -2, eyes: 'right', props: [['skateRoad', { scroll: 4, obsX: 18 }], ['skateboard', { x: 3 }]] },
      { dx: -4, dy: -2, squash: 1, armL: 'down', armR: 'down', eyes: 'downright', props: [['skateRoad', { scroll: 6, obsX: 15 }], ['skateboard', { x: 3, tilt: 'pop' }]] },
      // Kickflip over Cone 1 as it passes cleanly underneath.
      { dx: -4, dy: -5, legs: 'tuck', armL: 'up', armR: 'up', eyes: 'wide', props: [['skateRoad', { scroll: 8, obsX: 12 }], ['skateboard', { x: 3, y: 12, flip: 1 }]] },
      { dx: -4, dy: -6, legs: 'tuck', armL: 'mid', armR: 'up', eyes: 'down', props: [['skateRoad', { scroll: 10, obsX: 9 }], ['skateboard', { x: 3, y: 11, flip: 2 }]] },
      { dx: -4, dy: -6, legs: 'tuck', armL: 'up', armR: 'mid', eyes: 'down', props: [['skateRoad', { scroll: 12, obsX: 6 }], ['skateboard', { x: 3, y: 11, flip: 3 }]] },
      { dx: -4, dy: -4, armL: 'mid', armR: 'mid', eyes: 'down', props: [['skateRoad', { scroll: 14, obsX: 3 }], ['skateboard', { x: 3, y: 13, flip: 0 }]] },
      { dx: -4, dy: -2, squash: 1, armL: 'mid', armR: 'mid', eyes: 'happy', props: [['skateRoad', { scroll: 16, obsX: 0 }], ['skateboard', { x: 3, sparks: true }]] },
      { dx: -4, dy: -2, eyes: 'happy', props: [['skateRoad', { scroll: 18 }], ['skateboard', { x: 3 }], ['sparkles', 0]] },
      { dx: -4, dy: -2, eyes: 'happy', props: [['skateRoad', { scroll: 20, obsX: 21 }], ['skateboard', { x: 3 }], ['sparkles', 1]] },
      { dx: -4, dy: -2, eyes: 'right', props: [['skateRoad', { scroll: 22, obsX: 17 }], ['skateboard', { x: 3 }]] },
      { dx: -4, dy: -2, eyes: 'right', props: [['skateRoad', { scroll: 24, obsX: 13 }], ['skateboard', { x: 3 }]] },
      // WHAM! Front wheel clips Cone 2 at x=10 -> scrolling freezes, Clawd flies forward!
      { dx: -2, dy: -3, armL: 'up', armR: 'up', eyes: 'wide', props: [['skateRoad', { scroll: 26, obsX: 10 }], ['skateboard', { x: 2, tilt: 'crash' }]] },
      { dx: 1, dy: -3, legs: 'tuck', armL: 'up', armR: 'up', eyes: 'wide', props: [['skateRoad', { scroll: 26, obsX: 6, knocked: true }], ['skateboard', { x: 0, y: 15, flip: 2 }]] },
      { dx: 4, dy: -1, legs: 'tuck', armL: 'mid', armR: 'mid', eyes: 'wide', props: [['skateRoad', { scroll: 26, obsX: 5, knocked: true }], ['skateboard', { x: 0, y: 16, flip: 2 }]] },
      { dx: 4, lie: 2, eyes: 'wince', props: [['skateRoad', { scroll: 26, obsX: 5, knocked: true }], ['skateboard', { x: 0, y: 16, flip: 2 }]] },
      { dx: 4, lie: 2, eyes: 'wince', props: [['skateRoad', { scroll: 26, obsX: 5, knocked: true }], ['skateboard', { x: 0, y: 16, flip: 2 }]] },
      { dx: 4, lie: 2, eyes: 'wink', props: [['skateRoad', { scroll: 26, obsX: 5, knocked: true }], ['skateboard', { x: 0, y: 16, flip: 2 }]] },
      // Gets up, walks back, flips the board upright and pushes off again.
      { dx: 1, dy: -1, legs: 'walkA', armL: 'mid', eyes: 'downleft', props: [['skateRoad', { scroll: 26 }], ['skateboard', { x: 0, y: 16, flip: 2 }]] },
      { dx: -2, dy: -1, legs: 'walkB', armL: 'mid', eyes: 'downleft', props: [['skateRoad', { scroll: 26 }], ['skateboard', { x: 1, y: 16, flip: 1 }]] },
      { dx: -4, dy: -2, legs: 'tuck', armL: 'mid', armR: 'mid', eyes: 'down', props: [['skateRoad', { scroll: 27 }], ['skateboard', { x: 3, y: 16, flip: 0 }]] },
      { dx: -4, dy: -2, eyes: 'right', props: [['skateRoad', { scroll: 28 }], ['skateboard', { x: 3 }]] },
    ],
  },
  // Realistic Crab Portal: a sci-fi gate opens, boxy Clawd steps in and
  // emerges RTX-ON as an anatomical shaded crab with eyestalks, 6 jointed
  // legs and snapping pincers — realizes what happened and dives back through!
  'idle.real-crab': {
    ms: 145,
    frames: [
      { dx: -4, eyes: 'right', prop: ['portal', { x: 17, size: 0 }] },
      { dx: -4, eyes: 'right', prop: ['portal', { x: 16, size: 1 }] },
      { dx: -4, armR: 'mid', eyes: 'right', prop: ['portal', { x: 16, size: 2, spin: 0 }] },
      { dx: -4, armR: 'mid', eyes: 'right', prop: ['portal', { x: 16, size: 2, spin: 1 }] },
      { dx: -1, legs: 'walkA', armR: 'mid', eyes: 'right', prop: ['portal', { x: 16, size: 2, spin: 0 }] },
      { dx: 2, legs: 'walkB', eyes: 'right', prop: ['portal', { x: 16, size: 2, spin: 1 }] },
      { hide: true, prop: ['portal', { x: 9, size: 2, flash: true }] },
      // Camera pans left with portal at x=0: out steps the realistic crab!
      { hide: true, props: [['realCrab', { x: 4, claw: 'open', eyes: 'lookL', step: 0 }], ['portal', { x: 0, size: 2, spin: 0 }]] },
      { hide: true, props: [['realCrab', { x: 6, claw: 'open', eyes: 'lookL', step: 1 }], ['portal', { x: 0, size: 2, spin: 1 }]] },
      { hide: true, props: [['realCrab', { x: 6, claw: 'shut', eyes: 'lookL', step: 0 }], ['portal', { x: 0, size: 2, spin: 0 }]] },
      { hide: true, props: [['realCrab', { x: 6, claw: 'open', eyes: 'lookL', step: 0 }], ['portal', { x: 0, size: 2, spin: 1 }]] },
      { hide: true, props: [['realCrab', { x: 6, claw: 'shut', eyes: 'lookDown', step: 0 }], ['portal', { x: 0, size: 2, spin: 0 }]] },
      { hide: true, props: [['realCrab', { x: 6, claw: 'open', eyes: 'wide', step: 0 }], ['portal', { x: 0, size: 2, spin: 1 }]] },
      { hide: true, props: [['realCrab', { x: 6, claw: 'open', eyes: 'wide', step: 0 }], ['portal', { x: 0, size: 2, spin: 0 }]] },
      { hide: true, props: [['realCrab', { x: 4, claw: 'open', eyes: 'wide', step: 1 }], ['portal', { x: 0, size: 2, spin: 1 }]] },
      { hide: true, props: [['realCrab', { x: 1, claw: 'shut', eyes: 'wide', step: 0 }], ['portal', { x: 0, size: 2, spin: 0 }]] },
      { hide: true, prop: ['portal', { x: 9, size: 2, flash: true }] },
      // Pops back out as good old boxy Clawd and checks his stubby 2x2 claws.
      { dx: -1, dy: -1, legs: 'tuck', armL: 'up', armR: 'up', eyes: 'wide', prop: ['portal', { x: 16, size: 2, spin: 1 }] },
      { dx: -3, armL: 'mid', armR: 'mid', eyes: 'down', prop: ['portal', { x: 16, size: 1 }] },
      { dx: -4, armL: 'mid', armR: 'mid', eyes: 'happy', prop: ['portal', { x: 17, size: 0 }] },
      { dx: -4, eyes: 'happy' },
      { dx: -4, eyes: 'open' },
    ],
  },
  // Claw machine: Clawd sits inside an arcade plushie cabinet while the claw
  // aims, hoists him toward the chute, slips, and drops him into the pile.
  'idle.claw-machine': {
    ms: 145,
    frames: [
      { dy: -3, eyes: 'open', props: [['clawCabinet', { n: 0, joy: -1 }], ['clawGantry', { cx: 5, top: 2, pose: 'park' }]] },
      { dy: -3, eyes: 'upleft', props: [['clawCabinet', { n: 1, joy: 1 }], ['clawGantry', { cx: 7, top: 2, pose: 'park' }]] },
      { dy: -3, eyes: 'upleft', props: [['clawCabinet', { n: 2, joy: 0, btn: true }], ['clawGantry', { cx: 10, top: 2, pose: 'open' }]] },
      { dy: -3, eyes: 'up', props: [['clawCabinet', { n: 3, joy: 0, btn: true }], ['clawGantry', { cx: 12, top: 2, pose: 'open' }]] },
      { dy: -3, eyes: 'wide', props: [['clawCabinet', { n: 4 }], ['clawGantry', { cx: 12, top: 3, pose: 'open' }]] },
      { dy: -3, squash: 1, eyes: 'wide', props: [['clawCabinet', { n: 5 }], ['clawGantry', { cx: 12, top: 4, pose: 'open', extra: 1 }]] },
      { dy: -3, squash: 1, eyes: 'wince', props: [['clawCabinet', { n: 6 }], ['clawGantry', { cx: 12, top: 4, pose: 'grip', extra: 1 }]] },
      // Hoisted above the plushies, legs kicking!
      { dy: -4, legs: 'walkA', armL: 'down', armR: 'down', eyes: 'wide', props: [['clawCabinet', { n: 7 }], ['clawGantry', { cx: 12, top: 3, pose: 'grip' }]] },
      { dy: -5, legs: 'walkB', armL: 'mid', armR: 'mid', eyes: 'wide', props: [['clawCabinet', { n: 8 }], ['clawGantry', { cx: 12, top: 2, pose: 'grip' }]] },
      { dy: -5, legs: 'tuck', armL: 'down', armR: 'down', eyes: 'down', props: [['clawCabinet', { n: 9 }], ['clawGantry', { cx: 12, top: 2, pose: 'grip' }]] },
      // Carried left toward the prize chute...
      { dx: -1, dy: -5, legs: 'walkA', armL: 'mid', armR: 'down', eyes: 'wince', props: [['clawCabinet', { n: 10 }], ['clawGantry', { cx: 11, top: 2, pose: 'grip' }]] },
      { dx: -2, dy: -5, legs: 'walkB', armL: 'down', armR: 'mid', eyes: 'wince', props: [['clawCabinet', { n: 11 }], ['clawGantry', { cx: 10, top: 2, pose: 'grip' }]] },
      { dx: -2, dy: -5, legs: 'walkA', armL: 'mid', armR: 'down', eyes: 'down', props: [['clawCabinet', { n: 12 }], ['clawGantry', { cx: 10, top: 2, pose: 'grip' }]] },
      // SLIP! Hangs a beat in shock, then drops back into the plushie pile.
      { dx: -2, dy: -5, legs: 'tuck', armL: 'mid', armR: 'mid', eyes: 'wide', props: [['clawCabinet', { n: 13 }], ['clawGantry', { cx: 10, top: 2, pose: 'slip' }]] },
      { dx: -2, dy: -2, legs: 'tuck', armL: 'mid', armR: 'mid', eyes: 'wide', props: [['clawCabinet', { n: 14 }], ['clawGantry', { cx: 9, top: 2, pose: 'park' }]] },
      { dx: -1, dy: -1, legs: 'tuck', armL: 'up', armR: 'up', eyes: 'wince', props: [['clawCabinet', { n: 15 }], ['clawGantry', { cx: 7, top: 2, pose: 'park' }]] },
      { dy: -1, squash: 2, legs: 'none', armL: 'rest', armR: 'rest', eyes: 'wince', props: [['clawCabinet', { n: 16, bounce: 1 }], ['clawGantry', { cx: 5, top: 2, pose: 'park', dust: true }]] },
      { dy: -1, squash: 2, legs: 'none', armL: 'rest', armR: 'rest', eyes: 'wince', props: [['clawCabinet', { n: 17, bounce: 1 }], ['clawGantry', { cx: 5, top: 2, pose: 'park' }]] },
      { dy: -2, squash: 1, legs: 'none', armL: 'mid', armR: 'mid', eyes: 'wink', props: [['clawCabinet', { n: 18 }], ['clawGantry', { cx: 5, top: 2, pose: 'park' }]] },
      { dy: -3, eyes: 'upleft', props: [['clawCabinet', { n: 19 }], ['clawGantry', { cx: 5, top: 2, pose: 'park' }]] },
      { dy: -3, eyes: 'upleft', props: [['clawCabinet', { n: 20 }], ['clawGantry', { cx: 5, top: 2, pose: 'park' }]] },
      { dy: -3, breathe: 1, eyes: 'closed', props: [['clawCabinet', { n: 21 }], ['clawGantry', { cx: 5, top: 2, pose: 'park' }]] },
      { dy: -3, eyes: 'open', props: [['clawCabinet', { n: 22 }], ['clawGantry', { cx: 5, top: 2, pose: 'park' }]] },
      { dy: -3, eyes: 'open', props: [['clawCabinet', { n: 23 }], ['clawGantry', { cx: 5, top: 2, pose: 'park' }]] },
    ],
  },
  // Chill boat fishing that turns explosive: Clawd sits far right on the bow
  // with a long rod, strains with a deeply bowed arc until "BỤP!" launches
  // the golden fish sky-high in a huge arc before it splashes back into the sea.
  'idle.fishing': {
    ms: 190,
    frames: [
      { dx: 6, dy: -3, legs: 'none', armL: 'mid', armR: 'none', eyes: 'left', prop: ['rod', { wave: 0, bob: 0, bobY: 14 }] },
      { dx: 6, dy: -3, legs: 'none', armL: 'mid', armR: 'none', eyes: 'left', prop: ['rod', { wave: 1, bob: 0, bobY: 14 }] },
      { dx: 6, dy: -2, legs: 'none', armL: 'mid', armR: 'none', eyes: 'downleft', prop: ['rod', { wave: 2, bob: 1, bobY: 15 }] },
      { dx: 6, dy: -2, legs: 'none', armL: 'mid', armR: 'none', eyes: 'closed', prop: ['rod', { wave: 3, bob: 1, bobY: 15 }] },
      { dx: 6, dy: -3, legs: 'none', armL: 'mid', armR: 'none', eyes: 'left', prop: ['rod', { wave: 4, bob: 0, bobY: 14 }] },
      { dx: 6, dy: -2, legs: 'none', armL: 'mid', armR: 'none', eyes: 'wide', prop: ['rod', { wave: 5, bob: 1, bobY: 16, splash: 1 }] },
      // Straining hard: shakes back and forth (dx 5 <-> 6), >.< wince eyes, sweating, long rod bowed down.
      { dx: 5, dy: -2, legs: 'none', squash: 1, armL: 'mid', armR: 'none', eyes: 'wince', prop: ['rod', { wave: 6, bob: 1, pose: 'strain1', splash: 1, sweat: 0 }] },
      { dx: 6, dy: -2, legs: 'none', squash: 1, armL: 'mid', armR: 'none', eyes: 'wince', prop: ['rod', { wave: 7, bob: 1, pose: 'strain2', splash: 1, sweat: 1 }] },
      { dx: 5, dy: -2, legs: 'none', squash: 1, armL: 'mid', armR: 'none', eyes: 'wince', prop: ['rod', { wave: 8, bob: 1, pose: 'strain1', splash: 2, sweat: 0 }] },
      { dx: 6, dy: -3, legs: 'none', squash: 1, armL: 'mid', armR: 'none', eyes: 'wince', prop: ['rod', { wave: 9, bob: 0, pose: 'strain2', splash: 1, sweat: 1 }] },
      // "BỤP!" Tension snaps: Clawd recoils, long rod whips up, fish rockets out of the sea.
      { dx: 7, dy: -3, legs: 'none', armL: 'up', armR: 'none', eyes: 'wide', prop: ['rod', { wave: 10, bob: 0, pose: 'snap', fish: { x: 0, y: 8 }, splash: 2, pop: true }] },
      { dx: 6, dy: -3, legs: 'none', armL: 'up', armR: 'none', eyes: 'upleft', prop: ['rod', { wave: 11, bob: 0, pose: 'snap', fish: { x: 3, y: 2 }, splash: 2 }] },
      { dx: 6, dy: -3, legs: 'none', armL: 'up', armR: 'none', eyes: 'up', prop: ['rod', { wave: 12, bob: 0, pose: 'yank', fish: { x: 9, y: 0 }, splash: 1 }] },
      { dx: 6, dy: -2, legs: 'none', armL: 'mid', armR: 'none', eyes: 'upright', prop: ['rod', { wave: 13, bob: 1, pose: 'yank', fish: { x: 14, y: 2 } }] },
      // Bonk right on top of his crown, then dives back into the waves.
      { dx: 5, dy: -2, legs: 'none', squash: 2, armR: 'none', eyes: 'wince', prop: ['rod', { wave: 14, bob: 1, pose: 'yank', fish: { x: 12, y: 4 } }] },
      { dx: 6, dy: -3, legs: 'none', armL: 'mid', armR: 'none', eyes: 'wide', prop: ['rod', { wave: 15, bob: 0, bobY: 11, fish: { x: 5, y: 8 } }] },
      { dx: 6, dy: -3, legs: 'none', armL: 'mid', armR: 'none', eyes: 'downleft', prop: ['rod', { wave: 16, bob: 0, bobY: 14, fish: { x: 0, y: 12 } }] },
      { dx: 6, dy: -2, legs: 'none', armL: 'mid', armR: 'none', eyes: 'wide', prop: ['rod', { wave: 17, bob: 1, bobY: 15, splash: 2 }] },
      { dx: 6, dy: -2, legs: 'none', armL: 'mid', armR: 'none', eyes: 'closed', prop: ['rod', { wave: 18, bob: 1, bobY: 15, splash: 1 }] },
      { dx: 6, dy: -3, legs: 'none', armL: 'mid', armR: 'none', eyes: 'left', prop: ['rod', { wave: 19, bob: 0, bobY: 14 }] },
    ],
  },
  // Fast asleep with a translucent snot bubble that swells as he exhales,
  // wobbles huge, and pops with a tiny startle before he drifts back to Z's.
  'sleeping.snot-bubble': {
    ms: 340,
    frames: [
      { lie: 2, eyes: 'closed', prop: ['zz', 0] },
      { lie: 2, eyes: 'closed', prop: ['zz', 1] },
      { lie: 1, eyes: 'closed', prop: ['zz', 2] },
      { lie: 1, eyes: 'closed', prop: ['zz', 3] },
      { lie: 1, eyes: 'closed', prop: ['snot', 1] },
      { lie: 2, eyes: 'closed', prop: ['snot', 2] },
      { lie: 2, eyes: 'closed', prop: ['snot', 3] },
      { lie: 1, eyes: 'closed', prop: ['snot', 2] },
      { lie: 2, eyes: 'closed', prop: ['snot', 3] },
      { lie: 2, eyes: 'closed', prop: ['snot', 4] },
      { lie: 3, eyes: 'closed', prop: ['snot', 4] },
      { lie: 3, eyes: 'closed', prop: ['snot', 4] },
      { lie: 1, armL: 'mid', eyes: 'squished', prop: ['snot', 'pop'] },
      { lie: 2, eyes: 'wink' },
      { lie: 2, eyes: 'wink' },
      { lie: 2, eyes: 'closed' },
      { lie: 2, eyes: 'closed', prop: ['zz', 0] },
      { lie: 2, eyes: 'closed', prop: ['zz', 1] },
      { lie: 1, eyes: 'closed', prop: ['zz', 2] },
      { lie: 1, eyes: 'closed', prop: ['zz', 3] },
    ],
  },
  // Cramming an overflowing suitcase: three big jumps onto the lid squash it
  // flat until the gold clasps snap shut — then one red sock peeks back out.
  'compacting.suitcase': {
    ms: 170,
    frames: [
      { dy: -5, legs: 'tuck', armL: 'mid', armR: 'mid', eyes: 'down', prop: ['suitcase', { level: 3 }] },
      { dy: -6, legs: 'tuck', armL: 'up', armR: 'up', eyes: 'down', prop: ['suitcase', { level: 3 }] },
      { dy: -3, squash: 2, eyes: 'closed', prop: ['suitcase', { level: 2 }] },
      { dy: -3, squash: 2, eyes: 'closed', prop: ['suitcase', { level: 2 }] },
      { dy: -5, legs: 'tuck', armL: 'mid', armR: 'mid', eyes: 'down', prop: ['suitcase', { level: 2 }] },
      { dy: -6, legs: 'tuck', armL: 'up', armR: 'up', eyes: 'down', prop: ['suitcase', { level: 2 }] },
      { dy: -2, squash: 2, eyes: 'closed', prop: ['suitcase', { level: 1 }] },
      { dy: -2, squash: 2, eyes: 'closed', prop: ['suitcase', { level: 1 }] },
      { dy: -5, legs: 'tuck', armL: 'mid', armR: 'mid', eyes: 'down', prop: ['suitcase', { level: 1 }] },
      { dy: -6, legs: 'tuck', armL: 'up', armR: 'up', eyes: 'down', prop: ['suitcase', { level: 1 }] },
      { dy: -1, squash: 2, eyes: 'squished', prop: ['suitcase', { level: 0, flash: true }] },
      { dy: -2, squash: 1, eyes: 'happy', armL: 'mid', armR: 'mid', props: [['suitcase', { level: 0 }], ['sparkles', 0]] },
      { dy: -2, squash: 1, eyes: 'happy', armL: 'mid', armR: 'mid', props: [['suitcase', { level: 0 }], ['sparkles', 1]] },
      { dy: -2, squash: 1, eyes: 'happy', props: [['suitcase', { level: 0 }], ['sparkles', 2]] },
      { dy: -2, eyes: 'downright', prop: ['suitcase', { level: 0, poke: true }] },
      { dy: -2, eyes: 'downright', prop: ['suitcase', { level: 0, poke: true }] },
      { dy: -2, eyes: 'wide', prop: ['suitcase', { level: 0, poke: true }] },
      { dy: -3, squash: 1, eyes: 'closed', prop: ['suitcase', { level: 2 }] },
    ],
  },
  // A morning stretch: arms up, taller on his toes, a lean to each side with
  // his eyes shut, then a shake and back to himself, bright eyed.
  // A drink of water: the glass up to his lips three times, a row gone each
  // time, then a happy, sparkly, watered Clawd.
  // That clapping cat: up on his short hind legs with a huge grin, clapping fast and bobbing,
  // a pause to stare, then more.
  'done.clap': { ms: 110, frames: [
    { armL: 'none', armR: 'none', eyes: 'wide', prop: ['clapper', { dy: 0, b: 1, grin: false }], breathe: 1 },
    ...loop(3, () => ({ dy: UP, armL: 'none', armR: 'none', eyes: 'wide', prop: ['clapper', { dy: UP }] })),
    ...loop(3, () => [0, 1, 2, 1].map(clapBeat)).flat(),
    ...loop(5, () => ({ dy: UP, armL: 'none', armR: 'none', eyes: 'wide', prop: ['clapper', { phase: 0, dy: UP }] })),
    ...loop(4, () => [0, 1, 2, 1].map(clapBeat)).flat(),
    ...loop(3, () => ({ dy: UP, armL: 'none', armR: 'none', eyes: 'wide', prop: ['clapper', { dy: UP }] })),
    // then a claw over the mouth, a shifty look around, snickering
    ...loop(14, n => ({ dy: UP, armL: 'rest', armR: 'none', eyes: ['left', 'left', 'left', 'right', 'right', 'right', 'left', 'right', 'closed', 'closed', 'closed', 'closed', 'right', 'wide'][n], breathe: n >= 8 && n < 12 ? n % 2 : 0, prop: ['hush', { dy: UP, b: n >= 8 && n < 12 ? n % 2 : 0 }] })),
    // and the claw held straight out at you, still, waiting for you to shake it, a little bounce now and then
    ...loop(20, n => { const b = n % 5 === 4 ? 1 : 0; return { dy: UP, breathe: b, armL: 'rest', armR: 'none', eyes: n % 10 < 8 ? 'wide' : 'happy', prop: ['offer', { dy: UP, b }] } }),
  ] },
  // Thinking it over on the toilet: claws clasped, eyes up as the thought
  // cloud fills, then a long hard push, red in the face and sweating, a
  // shiver, relief, and the idea comes.
  'thinking.toilet': { ms: 260, frames: [
    ...['up', 'up', 'upleft', 'upleft', 'upright', 'upright', 'up', 'closed'].map(eyes => ({ dy: SEAT, armL: 'none', armR: 'none', eyes, props: [seat(), ['clasp', { dy: SEAT }]] })),
    ...loop(10, n => ({ dy: SEAT, armL: 'none', armR: 'none', eyes: 'squeeze', breathe: n % 2, color: n >= 6 ? R : undefined, props: [seat(), ['clasp', { dy: SEAT, b: n % 2, strain: n >= 4 ? 2 : 1 }]] })),
    ...loop(3, () => ({ dy: SEAT, armL: 'none', armR: 'none', eyes: 'closed', breathe: 1, props: [seat(), ['clasp', { dy: SEAT, b: 1 }]] })),
    ...loop(3, () => ({ dy: SEAT, armL: 'none', armR: 'none', eyes: 'happy', props: [seat(), ['clasp', { dy: SEAT }]] })),
    ...loop(4, n => ({ dy: SEAT, armL: 'none', armR: 'none', eyes: 'wide', props: [seat(), ['clasp', { dy: SEAT }], ['bulb', n]] })),
  ] },
  // That Tết photo: in his áo dài by the motorbike, a peach branch held high,
  // one claw on the electric pole, posing; the branch sways, a petal falls.
  'idle.peach': { ms: 300, frames: loop(16, n => ({
    armL: 'none', armR: 'none',
    eyes: n === 9 ? 'closed' : n >= 12 ? 'right' : 'wide',
    props: [['market', { sway: n % 8 < 4 ? 0 : 1 }], ['marketFront', { fall: n >= 4 && n < 9 ? n - 4 : -1 }]],
  })) },
  // Out of usage: a claw held out, pleading eyes, bowing and jiggling it
  // for a lì xì to tide him over till the limit resets.
  'idle.lixi': { ms: 260, frames: [
    ...loop(8, n => ({ armR: 'none', eyes: 'plead', breathe: n % 4 >= 2 ? 1 : 0, prop: ['lixi', { bow: n % 4 >= 2 ? 1 : 0 }] })),
    ...loop(6, n => ({ armR: 'none', eyes: n % 2 ? 'closed' : 'happy', prop: ['lixi', { rub: n % 2 }] })),
    ...loop(4, () => ({ armR: 'none', eyes: 'plead', prop: ['lixi', {}] })),
  ] },
  'idle.drink': { ms: 200, frames: [
    ...loop(3, n => ({ armR: 'mid', eyes: 'right', breathe: n % 2, prop: ['glass', {}] })),
    ...[2, 1, 0].flatMap(level => [
      { armR: 'mid', eyes: 'right', prop: ['glass', { at: 'near', level: level + 1 }] },
      ...loop(3, n => ({ armR: 'mid', eyes: 'closed', prop: ['glass', { at: 'lips', level: n < 2 ? level + 1 : level }] })),
      { armR: 'mid', eyes: 'happy', prop: ['glass', { at: 'near', level }] },
      ...loop(2, n => ({ armR: 'mid', eyes: 'happy', breathe: n % 2, prop: ['glass', { level }] })),
    ]),
    ...loop(4, n => ({ armR: 'mid', eyes: 'happy', breathe: n % 2, props: [['sparkles', n], ['glass', { level: 0 }]] })),
    ...loop(3, n => ({ breathe: n % 2 })),
  ] },
  'idle.stretch': {
    ms: 200,
    frames: [
      ...loop(3, n => ({ breathe: n % 2 })),
      { eyes: 'closed', armL: 'mid', armR: 'mid' },
      ...loop(4, () => ({ eyes: 'closed', squash: -1, armL: 'up', armR: 'up' })),
      ...loop(3, () => ({ dx: -1, eyes: 'closed', squash: -1, armL: 'up', armR: 'up' })),
      ...loop(3, () => ({ dx: 1, eyes: 'closed', squash: -1, armL: 'up', armR: 'up' })),
      { eyes: 'closed', armL: 'mid', armR: 'mid' },
      ...loop(2, n => ({ dx: n % 2 ? 1 : -1, eyes: 'happy' })),
      ...loop(4, n => ({ eyes: 'happy', breathe: n % 2, prop: ['sparkles', n] })),
      ...loop(4, n => ({ breathe: n % 2 })),
    ],
  },
})

// What each mood can be drawn as, its own animation first, each with the
// short name the settings show.
export const VARIANTS = {
  idle: [
    ['idle', 'Classic'],
    ['idle.coffee', 'Coffee'],
    ['idle.tune', 'Humming'],
  ],
  sleeping: [
    ['sleeping', 'Classic'],
    ['sleeping.blanket', 'Tucked in'],
    ['sleeping.doze', 'Dozing'],
  ],
  thinking: [
    ['thinking', 'Classic'],
    ['thinking.pace', 'Pacing'],
    ['thinking.cube', 'Cube'],
  ],
  responding: [
    ['responding', 'Classic'],
    ['responding.letter', 'Letter'],
    ['responding.board', 'Board'],
  ],
  typing: [
    ['typing', 'Classic'],
    ['typing.matrix', 'Matrix'],
    ['typing.desk', 'Desk'],
  ],
  reading: [
    ['reading', 'Classic'],
    ['reading.paper', 'Paper'],
    ['reading.tablet', 'Tablet'],
  ],
  searching: [
    ['searching', 'Classic'],
    ['searching.flashlight', 'Torch'],
    ['searching.binoculars', 'Binocs'],
  ],
  running: [
    ['running', 'Classic'],
    ['running.treadmill', 'Treadmill'],
    ['running.progress', 'Progress'],
  ],
  browsing: [
    ['browsing', 'Classic'],
    ['browsing.surf', 'Surfing'],
    ['browsing.window', 'Browser'],
  ],
  delegating: [
    ['delegating', 'Classic'],
    ['delegating.handoff', 'Hand-off'],
    ['delegating.tower', 'Tower'],
  ],
  rallying: [
    ['rallying', 'Classic'],
    ['rallying.line', 'Line'],
    ['rallying.horde', 'Horde'],
  ],
  planning: [
    ['planning', 'Classic'],
    ['planning.map', 'Map'],
    ['planning.stickies', 'Stickies'],
  ],
  tooling: [
    ['tooling', 'Classic'],
    ['tooling.hammer', 'Hammer'],
    ['tooling.toolbox', 'Toolbox'],
  ],
  waiting: [
    ['waiting', 'Classic'],
    ['waiting.sign', 'Sign'],
    ['waiting.bell', 'Bell'],
  ],
  done: [
    ['done', 'Classic'],
    ['done.trophy', 'Trophy'],
    ['done.dance', 'Dance'],
  ],
  error: [
    ['error', 'Classic'],
    ['error.smoke', 'Smoke'],
    ['error.rain', 'Rain'],
  ],
  compacting: [
    ['compacting', 'Classic'],
    ['compacting.squeeze', 'Squeeze'],
    ['compacting.vacuum', 'Vacuum'],
  ],
}


// The variants drawn for clawd-buddy-gauges, after each mood's own three.
;[
  ['idle', 'idle.yawn', 'Yawn'], ['idle', 'idle.crab', 'Crab'],
  ['thinking', 'thinking.wizard', 'Wizard'], ['thinking', 'thinking.ultrathink', 'Ultrathink'],
  ['delegating', 'delegating.juggle', 'Juggle'], ['delegating', 'delegating.bunshin', 'Bunshin'], ['searching', 'searching.stealth', 'Stealth'], ['rallying', 'rallying.conduct', 'Conduct'],
  ['running', 'running.carry', 'Carry'], ['tooling', 'tooling.build', 'Build'],
  ['error', 'error.debug', 'Debug'], ['compacting', 'compacting.sweep', 'Sweep'],
  ['waiting', 'waiting.butt', 'Wiggle'], ['error', 'error.fart', 'Toot'], ['done', 'done.wink', 'Wink'],
  ['error', 'error.tongue', 'Raspberry'], ['typing', 'typing.nod', 'Nod off'],
  ['running', 'running.jog', 'Jog'], ['running', 'running.squat', 'Squat'], ['running', 'running.gatling', 'Gatling'], ['running', 'running.bazooka', 'Bazooka'], ['running', 'running.naruto', 'Naruto'],
  ['done', 'done.roid', 'Juiced'], ['idle', 'idle.stretch', 'Stretch'], ['idle', 'idle.drink', 'Water'], ['done', 'done.clap', 'Clap'], ['thinking', 'thinking.toilet', 'Toilet'], ['idle', 'idle.peach', 'Peach'], ['idle', 'idle.lixi', 'Lì xì'], ['thinking', 'thinking.power', 'Power up'],
  ['idle', 'idle.keepie-ups', 'Keepie-ups'], ['idle', 'idle.hoops', 'Hoops'], ['idle', 'idle.fishing', 'Fishing'], ['idle', 'idle.kickflip', 'Kickflip'], ['idle', 'idle.real-crab', 'Real crab'], ['idle', 'idle.claw-machine', 'Claw machine'], ['idle', 'idle.boxing', 'Boxing'], ['idle', 'idle.yoga', 'Yoga'],
  ['thinking', 'thinking.cooking', 'Cooking'],
  ['reading', 'reading.recipe', 'Recipe'],
  ['tooling', 'tooling.chop', 'Chop'],
  ['tooling', 'tooling.chop-front', 'Chop (Front)'],
  ['responding', 'responding.serve', 'Serve'],
  ['running', 'running.wok', 'Wok'],
  ['responding', 'responding.sax', 'Saxophone'],
  ['browsing', 'browsing.dino', 'Dino'],
  ['done', 'done.katana', 'Katana'],
  ['error', 'error.flamethrower', 'Flamethrower'],
  ['error', 'error.spill', 'Spill'],
  ['sleeping', 'sleeping.snot-bubble', 'Snot bubble'], ['compacting', 'compacting.suitcase', 'Suitcase'],
].forEach(([mood, anim, label]) => VARIANTS[mood].push([anim, label]))


// ---------------------------------------- blender, drawn for clawd-buddy-gauges --
//
// /compact as a smoothie: a blender on the floor beside him, its jar heaped
// with odd lumps of every colour. He thumbs the button, the jar shakes and
// churns, the lumps sink into one smooth green layer a third as tall, and he
// pops a straw in it, pleased.

const LUMPS = [R, Y, BL, WT, GR, BR]
PROPS.blender = (g, { level = 7, mix = -1, smooth = 0, shake = 0, lit = false, straw = false } = {}) => {
  const x0 = 16 + shake
  // the base and its button
  box(g, x0, 15, 6, 3, D)
  box(g, x0 + 1, 14, 4, 1, G)
  put(g, x0 + 1, 16, lit ? GR : R)
  // the glass: two walls, a lid
  const top = 6
  box(g, x0, top + 1, 1, 7, L)
  box(g, x0 + 5, top + 1, 1, 7, L)
  box(g, x0, top, 6, 1, D)
  box(g, x0 + 2, top - 1, 2, 1, D)
  // what's in it, filled from the bottom (row 13) up `level` rows
  for (let r = 0; r < level; r++) {
    const y = 13 - r
    for (let c = 0; c < 4; c++) {
      let col
      if (r < smooth) col = GR
      else if (mix < 0) col = LUMPS[((c >> 1) * 4 + (r >> 1) * 5 + ((r + c) >> 2)) % LUMPS.length]
      else col = LUMPS[(c * 7 + r * 5 + mix * 3 + ((c + mix) >> 1)) % LUMPS.length]
      put(g, x0 + 1 + c, y, col)
    }
  }
  if (straw) {
    box(g, x0 + 3, 3, 1, 11 - level, R)
    put(g, x0 + 2, 3, R)
  }
  // a whirr when it runs
  if (mix >= 0) {
    put(g, x0 + 7, 8 + (mix % 2) * 2, L)
    put(g, x0 + 7, 11 - (mix % 2) * 2, L)
  }
}

Object.assign(ANIMS, {  'compacting.blender': {
    ms: 150,
    frames: [
      // a look at the heaped jar
      ...loop(4, n => ({ dx: -4, eyes: n < 2 ? 'right' : 'upright', prop: ['blender', {}] })),
      // a claw to the button: on
      { dx: -4, eyes: 'downright', armR: 'mid', prop: ['blender', {}] },
      { dx: -4, eyes: 'downright', armR: 'mid', prop: ['blender', { lit: true }] },
      // whirr: the jar rattles, he shakes with it, the heap sinks and smooths
      ...loop(16, n => ({
        dx: -4 + (n % 2 ? 0 : -1),
        eyes: n < 12 ? 'squeeze' : 'wide',
        armR: 'mid',
        prop: ['blender', { lit: true, mix: n, shake: n % 2, level: 7 - Math.floor(n / 4), smooth: Math.floor(n / 4) }],
      })),
      // off: one smooth layer, three rows deep
      ...loop(3, () => ({ dx: -4, eyes: 'wide', prop: ['blender', { level: 3, smooth: 3 }] })),
      // the straw in, and a happy wriggle
      ...loop(6, n => ({ dx: -4, eyes: 'happy', armL: n % 2 ? 'up' : 'mid', breathe: n % 2, prop: ['blender', { level: 3, smooth: 3, straw: true }] })),
    ],
  },
})
VARIANTS.compacting.push(['compacting.blender', 'Blender'])


// ------------------------------------------- pole, drawn for clawd-buddy-gauges --
//
// Done, and a victory spin round a pole: he takes hold, swings up off the
// floor and round it twice (behind it, out the other side, past the front),
// hooks his legs over and hangs upside down swaying, strikes a pose up top with a wink, and slides down to a sparkly landing.

const POLE_X = 12
const drawPole = g => {
  box(g, POLE_X - 1, 0, 3, 1, D)
  box(g, POLE_X, 1, 1, 16, L)
  box(g, POLE_X - 1, 17, 3, 1, D)
}
PROPS.pole = drawPole
PROPS.poleFront = drawPole
HELD.add('poleFront')

// The tips, as he slides down: hearts floating up past the pole, and bills
// tossed in from above that flutter down and land flat on the floor.
// where each lands: two side by side on the floor, the later ones on top of them
const TOSSES = [
  { x: 16, at: 0, floor: 17 },
  { x: 20, at: 2, floor: 17 },
  { x: 18, at: 4, floor: 16 },
  { x: 19, at: 6, floor: 15 },
]
PROPS.tips = (g, n) => {
  // three hearts on their way up, one starting every few frames
  for (const [k, x] of [[0, 15], [1, 20], [2, 17]]) {
    const t = n - k * 3
    if (t < 0) continue
    const y = 12 - t
    if (y < 0) continue
    art(g, x, y, HEART_S, { '#': k === 1 ? MB : R })
  }
  // the bills, a 3x2 note fluttering left and right as it falls, flat once down
  for (const { x, at, floor } of TOSSES) {
    const t = n - at
    if (t < 0) continue
    const y = t * 3
    if (y >= floor - 1) {
      box(g, x - 1, floor, 3, 1, GR)
      put(g, x, floor, Y)
    } else {
      const sx = x + (t % 2 ? 1 : -1)
      box(g, sx - 1, y, 3, 2, GR)
      put(g, sx, y, Y)
    }
  }
}

// one turn round the pole, eight steps: left of it, behind, right, in front
const SPIN = [
  { dx: -6, armR: 'up', armL: 'mid', front: false },
  { dx: -3, armR: 'up', armL: 'up', front: true },
  { dx: 0, armR: 'up', armL: 'up', front: true },
  { dx: 3, armR: 'up', armL: 'up', front: true },
  { dx: 6, armL: 'up', armR: 'mid', front: true },
  { dx: 3, armL: 'up', armR: 'rest', front: false },
  { dx: 0, armL: 'mid', armR: 'mid', front: false },
  { dx: -3, armR: 'up', armL: 'rest', front: false },
]
const spinStep = (st, n) => ({
  dx: st.dx, dy: -3, legs: 'tuck', armL: st.armL, armR: st.armR,
  eyes: st.front ? 'closed' : n % 4 < 2 ? 'happy' : 'wide',
  prop: [st.front ? 'poleFront' : 'pole'],
})

Object.assign(ANIMS, {  'done.pole': {
    ms: 140,
    // all of it in red polka-dot briefs
    frames: [
      // walks up, eyes it, takes hold
      ...loop(3, n => ({ dx: -6, eyes: 'right', legs: n % 2 ? 'walkA' : 'stand', prop: ['pole'] })),
      { dx: -6, eyes: 'upright', armR: 'up', prop: ['pole'] },
      { dx: -6, eyes: 'wink', armR: 'up', squash: 1, prop: ['pole'] },
      // up and round, twice
      ...loop(2, () => SPIN).flat().map(spinStep),
      // and over: hooked on by his legs, hanging upside down behind the pole, swaying
      { dx: -6, dy: -6, legs: 'tuck', armR: 'up', armL: 'up', eyes: 'wide', prop: ['pole'] },
      ...loop(10, n => ({ flip: true, dx: -6 + [0, 0, -1, -1][n % 4], dy: -2, legs: 'tuck', armL: n % 2 ? 'mid' : 'up', armR: 'up', eyes: n % 5 === 4 ? 'closed' : 'wide', prop: ['poleFront'] })),
      // up top, a pose and a wink
      ...loop(5, n => ({ dx: -6, dy: -6, legs: 'tuck', armR: 'up', armL: n % 2 ? 'up' : 'mid', eyes: n < 3 ? 'wink' : 'happy', props: [['pole'], ['sparkles', n % 3]] })),
      // slide down, to hearts and a rain of bills
      ...[-5, -4, -3, -2, -1].map((dy, n) => ({ dx: -6, dy, legs: 'tuck', armR: 'up', eyes: 'happy', props: [['pole'], ['tips', n]] })),
      { dx: -6, squash: 2, armR: 'up', eyes: 'closed', props: [['pole'], ['tips', 5]] },
      ...loop(8, n => ({ dx: -6, armR: 'up', armL: n % 2 ? 'up' : 'mid', eyes: n % 4 === 3 ? 'wink' : 'happy', props: [['pole'], ['tips', 6 + n]] })),
    ].map(f => ({ ...f, briefs: true })),
  },
})
VARIANTS.done.push(['done.pole', 'Pole dance'])


// ------------------------------------------- hats, drawn for clawd-buddy-gauges --
//
// Worn over any animation: framesOf('idle.coffee+santa'). Each hat is rows of
// characters, its last row sitting on the top of his head, centred on him.

const DR = PALETTE.push('#A8322C') - 1 // dark red
const OR = PALETTE.push('#EE8B2E') - 1 // pumpkin
const OD = PALETTE.push('#C0631A') - 1 // pumpkin's ridges
const NV = PALETTE.push('#4F6FA8') - 1 // nightcap blue
const PK = PALETTE.push('#F49AB8') - 1 // peach blossom
const PD = PALETTE.push('#D9577F') - 1 // its heart
const GD = PALETTE.push('#E8B33A') - 1 // gold thread

const HAT_INK = { r: R, d: DR, j: GD, c: B, w: WT, y: Y, b: BL, g: GR, o: OR, O: OD, n: NV, k: K, x: BR }

export const HATS = {
  // Father Christmas's, its tip and bobble flopping over to his left.
  santa: [
    '........rrww',
    '......rrrrww',
    '....rrrrrr..',
    '..rrrrrrrr..',
    '.wwwwwwwwww.',
  ],
  // A striped party cone with a star on top, for the new year.
  party: [
    '...y...',
    '..yyy..',
    '...b...',
    '..byb..',
    '..yby..',
    '.bybyb.',
  ],
  // A pumpkin balanced on his head, two eyes cut in it.
  pumpkin: [
    '....xg..',
    '...xx...',
    '.oOoOoO.',
    'oOkoOkoO',
    'oOoOoOoO',
    '.oOoOoO.',
  ],
  // For Tết nothing on his head: the áo dài is the whole of it (see dressTet).
  tet: [],
  // A striped nightcap, its bobble hanging by his ear.
  nightcap: [
    '...nwnw.....',
    '..nwnwnwn...',
    '.nwnwnwnwnn.',
    '.wwwwwwwwwnw',
    '..........ww',
  ],
}

// already wearing something on his head, or not quite himself
const HATLESS = new Set(['thinking.wizard', 'running.jog', 'thinking.cube', 'rallying.horde', 'delegating.tower'])

// where his body is in this frame, as clawd() works it out
const bodyOf = o => {
  const sq = o.squash ?? o.lie ?? 0
  const bw = BODY_W + 2 * sq
  const bh = BODY_H - sq
  const bx = BX + (o.dx ?? 0) - sq
  const by = o.lie !== undefined ? GROUND - bh : BY + (o.dy ?? 0) + sq + (o.breathe ? 1 : 0)
  return { bx, by, bw, bh }
}

const wearHat = (g, o, rows) => {
  const { bx, by, bw } = bodyOf(o)
  const w = Math.max(...rows.map(r => r.length))
  const last = rows.length - 1
  // the last row (a brim) sits on his head, all but the nightcap's bobble, which hangs beside it
  const lift = rows === HATS.nightcap ? 1 : 0
  art(g, bx + Math.floor((bw - w) / 2), by - last - 1 + lift, rows, HAT_INK)
}

// Tết: below his eyes his body and sleeves turn to a red áo dài with gold
// roundels, over whatever he is doing.
const dressTet = (g, o) => {
  const { bx, by, bw, bh } = bodyOf(o)
  const top = by + Math.min(4, bh - 2)
  for (let y = top; y < Math.min(H, by + bh + 1); y++) {
    for (let x = Math.max(0, bx - 2); x < Math.min(W, bx + bw + 2); x++) {
      const c = g[y * W + x]
      if (c === B) g[y * W + x] = R
      else if (c === S) g[y * W + x] = DR
    }
  }
  // the stand-up collar and a few gold roundels on the red
  for (const [x, y] of [[bx + bw / 2 - 1, top], [bx + bw / 2, top], [bx + 2, top + 2], [bx + bw - 3, top + 1], [bx + bw / 2 - 2, top + 3]]) {
    if (g[y * W + x] === R) g[y * W + x] = GD
  }
}

// Powering up: he crouches and strains, a glow flickering round him, then
// bursts into spiky golden hair inside a blazing aura.
const HG = PALETTE.push('#F6B91C') - 1 // golden hair
const AU = PALETTE.push('#FFF1A8') - 1 // aura
const AF = PALETTE.push('#FFF7D1') - 1 // aura's pale outer flicker

// Spiky golden hair standing up off his head, a few locks over his brow.
PROPS.hair = (g, { dy = 0 } = {}) => {
  const by = BY + dy
  art(g, BX - 1, by - 5, [
    '...h.....h....',
    '..hh....hh..h.',
    '.hhho..hhho.hd',
    '.hhhhdhhhhhdhh',
    'hhhhhhhhhhhhhh',
    '.hd.hh..hd.hd.',
  ], { h: HG, d: OR, o: GD })
}

// The aura, drawn last so it can trace him: a ring hugging his outline, a
// paler flickering ring outside it, and flames licking up off the top.
// `level` 1 is the faint glow while he strains, 2 the full blaze.
PROPS.aura = (g, { n = 0, level = 2 } = {}) => {
  const filled = (x, y) => x >= 0 && x < W && y >= 0 && y < H && g[y * W + x] && g[y * W + x] !== AU && g[y * W + x] !== AF
  const near = (x, y, r) => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dy) <= r && filled(x + dx, y + dy)) return true
    return false
  }
  const ring1 = [], ring2 = []
  for (let y = 0; y < GROUND; y++) for (let x = 0; x < W; x++) {
    if (g[y * W + x]) continue
    if (near(x, y, 1)) ring1.push([x, y])
    else if (near(x, y, 2)) ring2.push([x, y])
  }
  const flick = (x, y) => (x * 7 + y * 3 + n * 5) % 4
  for (const [x, y] of ring1) if (level > 1 || flick(x, y) < 2) put(g, x, y, AU)
  if (level < 2) return
  for (const [x, y] of ring2) if (flick(x, y) !== 0) put(g, x, y, AF)
  // flames: from the top of each column, a tongue of 1-3 rising, shifting each step
  for (let x = 0; x < W; x++) {
    let top = -1
    for (let y = 0; y < GROUND; y++) if (g[y * W + x] === AU || g[y * W + x] === AF) { top = y; break }
    if (top < 1) continue
    const len = (x * 5 + n * 3) % 4
    for (let k = 1; k <= len; k++) put(g, x, top - k, k === 1 ? AU : AF)
  }
}
HELD.add('hair')
HELD.add('aura')
HATLESS.add('thinking.power')

// Full arcade plushie claw machine cabinet (background shell + plushies +
// console deck + prize chute), drawn behind Clawd.
PROPS.clawCabinet = (g, { n = 0, joy = 0, btn = false, bounce = 0 } = {}) => {
  // Chasing marquee crown & overhead steel gantry rail track.
  box(g, 2, 0, 20, 1, R)
  for (let x = 3; x <= 19; x += 2) put(g, x, 0, (x + n) % 4 === 1 ? WT : Y)
  put(g, 1, 1, R)
  put(g, 22, 1, R)
  box(g, 2, 1, 20, 1, D)
  put(g, 2, 1, G)
  put(g, 21, 1, G)

  // Cabinet red glass pillars & inner dark corner brackets.
  box(g, 1, 2, 1, 13, R)
  box(g, 22, 2, 1, 13, R)
  put(g, 2, 2, D)
  put(g, 21, 2, D)

  // Plushie pile along the cabinet floor (jostles up 1px when Clawd crashes).
  const py = bounce ? -1 : 0
  art(g, 2, 11 + py, ['p..p', 'pppp', 'pkpk', 'pwwp'], { p: PK, k: K, w: WT })
  art(g, 6, 13 + py, ['yyoy', 'yyyy'], { y: Y, o: OR })
  art(g, 10, 13 + py, ['gkgk', 'gwwg'], { g: GR, k: K, w: WT })
  art(g, 14, 13 + py, ['rxrr', 'rrrr'], { r: BR, x: WT })
  art(g, 18, 11 + py, ['b..b', 'bbbb', 'kbkb', 'bwwb'], { b: BL, k: K, w: WT })

  // Arcade control deck, red front housing, prize chute, joystick & coin slot.
  put(g, 1, 15, R)
  put(g, 22, 15, R)
  box(g, 2, 15, 20, 1, D)
  box(g, 3, 15, 4, 1, G)
  put(g, 11 + joy, 15, R)
  put(g, 14, 15, btn ? Y : GR)

  box(g, 1, 16, 22, 2, R)
  put(g, 1, 17, DR)
  put(g, 22, 17, DR)
  box(g, 3, 16, 4, 1, G)
  box(g, 3, 17, 4, 1, K)
  put(g, 11, 16, L)
  box(g, 18, 16, 2, 2, L)
  put(g, 18, 16, D)
  put(g, 19, 17, Y)
}

// Overhead claw trolley, steel cable, articulated prongs and impact puffs
// operating inside the glass chamber, drawn in front of Clawd.
PROPS.clawGantry = (g, { cx = 12, top = 2, pose = 'open', extra = 0, dust = false } = {}) => {
  box(g, cx - 2, 1, 4, 1, L)
  put(g, cx - 1, 1, Y)
  put(g, cx, 1, Y)
  if (top > 2) box(g, cx - 1, 2, 2, top - 2, G)
  art(g, cx - 2, top, ['LLLL'], { L })

  // Subtle glass chamber glints in the top inner corners.
  put(g, 2, 4, BL)
  put(g, 2, 5, G)
  put(g, 21, 4, BL)

  const reach = (pose === 'park' ? 3 : pose === 'grip' ? 7 : 8) + extra
  const shoulderOffset = pose === 'park' ? 2 : pose === 'grip' ? 4 : 5
  const left = pose === 'park'
    ? [[cx - 2, top + 1], [cx - 3, top + 2], [cx - 2, top + 3]]
    : [
        [cx - shoulderOffset, top + 1],
        [cx - reach, top + 2],
        [cx - reach, top + 3],
        [cx - reach + 1, top + 4],
      ]
  const right = pose === 'park'
    ? [[cx + 1, top + 1], [cx + 2, top + 2], [cx + 1, top + 3]]
    : [
        [cx + shoulderOffset - 1, top + 1],
        [cx + reach - 1, top + 2],
        [cx + reach - 1, top + 3],
        [cx + reach - 2, top + 4],
      ]
  for (const [px, py] of [...left, ...right]) put(g, px, py, L)
  if (pose === 'slip') {
    put(g, cx - 9, top + 1, Y)
    put(g, cx + 8, top + 1, Y)
  }
  if (dust) {
    put(g, 3, 10, WT)
    put(g, 20, 10, WT)
  }
}
HELD.add('clawGantry')

Object.assign(ANIMS, {  'thinking.power': { ms: 150, frames: [
    ...loop(3, () => ({ eyes: 'open' })),
    ...loop(3, n => ({ eyes: 'closed', breathe: 1, armL: 'down', armR: 'down' })),
    ...loop(8, n => ({ dx: n % 2 ? 1 : -1, eyes: 'squeeze', breathe: 1, armL: 'down', armR: 'down', color: n >= 4 ? R : undefined, props: [['aura', { n, level: 1 }]] })),
    { eyes: 'wide', armL: 'up', armR: 'up', props: [['hair', {}], ['aura', { n: 0 }]] },
    ...loop(16, n => ({ eyes: 'fierce', breathe: n % 4 === 3 ? 1 : 0, armL: 'down', armR: 'down', props: [['hair', { dy: n % 4 === 3 ? 1 : 0 }], ['aura', { n }]] })),
    ...loop(3, n => ({ eyes: 'fierce', armL: 'down', armR: 'down', props: [['hair', {}], ['aura', { n, level: 1 }]] })),
  ] },
})

// Ceiling-hung dark leather punching bag swinging around a swivel mount
// (`swing` tilts it right after a punch or back left to smash Clawd; `mono`
// desaturates it for GTA WASTED slow-mo; `shakeX`/`shakeY` rattle on impact).
PROPS.punchBag = (g, { swing = 0, mono = false, shakeX = 0, shakeY = 0 } = {}) => {
  const px = 19 + shakeX
  const edge = mono ? L : G
  const band = mono ? L : Y
  box(g, 16 + shakeX, Math.max(0, shakeY), 7, 1, G)
  put(g, px, Math.max(0, shakeY), L)
  const theta = swing * 0.1
  const s = Math.sin(theta)
  const c = Math.cos(theta)
  for (let r = 1; r <= 3.5; r += 0.5) {
    put(g, Math.round(px + s * r), Math.round(c * r) + shakeY, Math.round(r) % 2 === 1 ? L : G)
  }
  for (let r = 4; r <= 12.5; r += 0.35) {
    const x = Math.round(px + s * r)
    const y = Math.round(c * r) + shakeY
    if (r < 5) {
      box(g, x - 1, y, 3, 1, L)
      put(g, x, y, band)
    } else if (r <= 11.5) {
      box(g, x - 2, y, 4, 1, D)
      put(g, x - 2, y, edge)
      if (r >= 6.5 && r <= 7.5) box(g, x - 2, y, 4, 1, band)
    } else {
      box(g, x - 1, y, 2, 1, D)
    }
  }
}

const WASTED_FONT = [
  '#.# .#. .## ### ### ##.',
  '#.# #.# #.. .#. #.. #.#',
  '#.# ### .#. .#. ##. #.#',
  '### #.# ..# .#. #.. #.#',
  '#.# #.# ##. .#. ### ##.',
]

// Two-handed boxing gloves, punch sparks & GTA WASTED slow-mo overlay on
// authentic Clawd (`clawd()` draws Clawd; this draws gloves + FX + banner).
PROPS.boxingGloves = (g, { dx = -3, dy = 0, sq = 0, lie, breathe = 0, stance = 'guard', hit = false, sweat, mono = false, wasted = false, shakeY = 0 } = {}) => {
  const effectiveSq = lie ?? sq
  const bw = BODY_W + 2 * effectiveSq
  const bh = BODY_H - effectiveSq
  const bx = BX + dx - effectiveSq
  const by = lie !== undefined ? GROUND - bh : BY + dy + effectiveSq + (breathe ? 1 : 0)

  const gMain = mono ? G : R
  const gDark = mono ? D : DR
  const gShine = mono ? L : WT
  const armC = mono ? G : B
  const sleeveC = mono ? D : S

  const glove = (gx, gy, w = 2, h = 2, shade = false) => {
    box(g, gx, gy, w, h, shade ? gDark : gMain)
    put(g, gx + w - 1, gy, gShine)
  }

  if (stance === 'guard') {
    glove(bx + bw, by + 2, 2, 3, true)
    box(g, bx + bw - 4, by + 5, 2, 2, sleeveC)
    glove(bx + bw - 2, by + 4, 2, 2)
  } else if (stance === 'jab') {
    box(g, bx + bw - 4, by + 5, 2, 2, sleeveC)
    glove(bx + bw - 2, by + 4, 2, 2)
    box(g, bx + bw, by + 3, 2, 2, armC)
    glove(bx + bw + 1, by + 2, 3, 3, true)
  } else if (stance === 'cross') {
    glove(bx + bw - 1, by + 2, 2, 2, true)
    box(g, bx + bw - 5, by + 4, 5, 2, sleeveC)
    box(g, bx + bw, by + 4, 2, 2, armC)
    glove(bx + bw + 1, by + 3, 3, 3)
  } else if (stance === 'cock') {
    glove(bx + bw, by + 2, 2, 2, true)
    const gx = Math.max(0, bx - 3)
    box(g, gx + 2, by + 3, Math.max(1, bx - gx - 1), 2, armC)
    glove(gx, by + 2, 3, 3)
    if (sweat !== undefined) put(g, Math.max(0, bx - 1), by - 1 + sweat, BL)
  } else if (stance === 'uppercut') {
    glove(bx + bw - 1, by + 3, 2, 2, true)
    box(g, bx + bw - 4, by + 3, 4, 2, sleeveC)
    box(g, bx + bw, by + 2, 2, 2, armC)
    glove(bx + bw + 1, by, 3, 3)
  } else if (stance === 'knockback') {
    glove(Math.max(0, bx - 1), Math.max(0, by - 2), 2, 2, true)
    glove(bx + bw - 1, Math.max(0, by - 2), 2, 2)
  } else if (stance === 'dazed') {
    glove(Math.max(0, bx - 1), Math.min(GROUND - 2, by + bh - 2), 2, 2, true)
    glove(bx + bw - 1, Math.min(GROUND - 2, by + bh - 2), 2, 2)
  }

  if (hit === true) {
    put(g, bx + bw + 4, by + 1, Y)
    put(g, bx + bw + 5, by + 5, WT)
  } else if (hit === 'big') {
    put(g, bx + bw + 2, Math.max(0, by - 2), WT)
    put(g, bx + bw + 4, Math.max(0, by - 1), Y)
    put(g, bx + bw + 6, by + 1, WT)
    put(g, bx + bw + 5, by + 4, Y)
    put(g, bx + bw + 2, by + 5, Y)
  } else if (hit === 'recoil') {
    put(g, bx + bw + 5, Math.max(0, by - 2), Y)
    put(g, bx + bw + 7, by + 2, WT)
  } else if (hit === 'bonk') {
    box(g, bx + bw - 1, Math.max(0, by), 2, 2, WT)
    put(g, bx + bw - 2, Math.max(0, by - 2), Y)
    put(g, bx + bw + 2, Math.max(0, by - 1), Y)
    put(g, bx + bw - 2, by + 3, Y)
    put(g, bx + bw + 2, by + 3, Y)
  } else if (hit === 'shock') {
    put(g, Math.max(0, bx - 1), Math.max(0, by - 1), WT)
    put(g, bx + bw + 1, Math.max(0, by - 1), Y)
    put(g, bx + bw + 2, by + 2, WT)
  }

  if (wasted) {
    const wy = 2 + shakeY
    box(g, 0, wy, W, 7, K)
    box(g, 0, wy, W, 1, D)
    box(g, 0, wy + 6, W, 1, D)
    art(g, 1, wy + 1, WASTED_FONT, { '#': R })
  }
}
HELD.add('boxingGloves')

Object.assign(ANIMS, {  // Boxing workout: authentic Clawd bobs eyeing the bag, throws a two-handed
  // jab -> cross -> leaping haymaker with impact shake, then gets blasted back
  // in desaturated slow-motion as GTA "WASTED" slams across the screen.
  'idle.boxing': {
    ms: 140,
    frames: [
      { dx: -3, eyes: 'right', armL: 'none', armR: 'none', props: [['punchBag', { swing: 0 }], ['boxingGloves', { dx: -3, stance: 'guard' }]] },
      { dx: -3, breathe: 1, eyes: 'right', armL: 'none', armR: 'none', props: [['punchBag', { swing: 0 }], ['boxingGloves', { dx: -3, breathe: 1, stance: 'guard' }]] },
      { dx: -3, eyes: 'closed', armL: 'none', armR: 'none', props: [['punchBag', { swing: 0 }], ['boxingGloves', { dx: -3, stance: 'guard' }]] },
      // Two-handed jab -> cross combo.
      { dx: -2, legs: 'walkA', eyes: 'right', armL: 'none', armR: 'none', props: [['punchBag', { swing: 1 }], ['boxingGloves', { dx: -2, stance: 'jab', hit: true }]] },
      { dx: -3, eyes: 'right', armL: 'none', armR: 'none', props: [['punchBag', { swing: 1 }], ['boxingGloves', { dx: -3, stance: 'guard' }]] },
      { dx: -2, legs: 'walkB', eyes: 'right', armL: 'none', armR: 'none', props: [['punchBag', { swing: 2 }], ['boxingGloves', { dx: -2, stance: 'cross', hit: true }]] },
      { dx: -3, eyes: 'right', armL: 'none', armR: 'none', props: [['punchBag', { swing: 1 }], ['boxingGloves', { dx: -3, stance: 'guard' }]] },
      // Wind-up crouch -> leaping haymaker uppercut + impact shake!
      { dx: -3, squash: 1, eyes: 'wince', armL: 'none', armR: 'none', props: [['punchBag', { swing: 0 }], ['boxingGloves', { dx: -3, sq: 1, stance: 'cock', sweat: 0 }]] },
      { dx: -3, squash: 1, eyes: 'wince', armL: 'none', armR: 'none', props: [['punchBag', { swing: 0 }], ['boxingGloves', { dx: -3, sq: 1, stance: 'cock', sweat: 1 }]] },
      { dx: 0, dy: -2, legs: 'tuck', eyes: 'right', armL: 'none', armR: 'none', props: [['punchBag', { swing: 3, shakeX: 1, shakeY: -1 }], ['boxingGloves', { dx: 0, dy: -2, stance: 'uppercut', hit: 'big' }]] },
      { dx: -2, dy: 0, legs: 'walkB', eyes: 'wide', armL: 'none', armR: 'none', props: [['punchBag', { swing: 4, shakeX: -1, shakeY: 1 }], ['boxingGloves', { dx: -2, dy: 0, stance: 'uppercut', hit: 'recoil' }]] },
      { dx: -3, eyes: 'happy', armL: 'none', armR: 'none', props: [['punchBag', { swing: 3 }], ['boxingGloves', { dx: -3, stance: 'guard' }]] },
      // Bag whips back left & SMACKS Clawd with hitstop + camera shake!
      { dx: -3, eyes: 'right', armL: 'none', armR: 'none', props: [['punchBag', { swing: 0 }], ['boxingGloves', { dx: -3, stance: 'guard' }]] },
      { dx: -3, eyes: 'wide', armL: 'none', armR: 'none', props: [['punchBag', { swing: -2 }], ['boxingGloves', { dx: -3, stance: 'guard' }]] },
      { dx: -2, dy: 1, squash: 2, eyes: 'wince', armL: 'none', armR: 'none', props: [['punchBag', { swing: -3, shakeX: 1, shakeY: 1 }], ['boxingGloves', { dx: -2, dy: 1, sq: 2, stance: 'dazed', hit: 'bonk' }]] },
      { dx: -5, dy: -1, squash: 1, eyes: 'wince', armL: 'none', armR: 'none', props: [['punchBag', { swing: -3, shakeX: -1, shakeY: -1 }], ['boxingGloves', { dx: -5, dy: -1, sq: 1, stance: 'knockback', hit: 'shock' }]] },
      // Slow-motion knockback left + desaturation ("bay màu")!
      { dx: -5, dy: -2, legs: 'tuck', armL: 'none', armR: 'none', color: L, eyes: 'wince', props: [['punchBag', { swing: -2, mono: true }], ['boxingGloves', { dx: -5, dy: -2, stance: 'knockback', mono: true }]] },
      { dx: -6, dy: -2, legs: 'walkB', armL: 'none', armR: 'none', color: G, eyes: 'wince', props: [['punchBag', { swing: -1, mono: true }], ['boxingGloves', { dx: -6, dy: -2, stance: 'knockback', mono: true }]] },
      { dx: -5, dy: -1, legs: 'tuck', armL: 'none', armR: 'none', color: G, eyes: 'wince', props: [['punchBag', { swing: 0, mono: true }], ['boxingGloves', { dx: -5, dy: -1, stance: 'knockback', mono: true }]] },
      // Ground slam thud + GTA "WASTED" freeze!
      { dx: -4, lie: 2, armL: 'none', armR: 'none', color: G, eyes: 'wince', props: [['punchBag', { swing: 0, mono: true, shakeY: 1 }], ['boxingGloves', { dx: -4, lie: 2, stance: 'dazed', mono: true, wasted: true, shakeY: 1 }]] },
      { dx: -4, lie: 2, armL: 'none', armR: 'none', color: G, eyes: 'x', props: [['punchBag', { swing: 0, mono: true }], ['boxingGloves', { dx: -4, lie: 2, stance: 'dazed', mono: true, wasted: true }]] },
      { dx: -4, lie: 2, armL: 'none', armR: 'none', color: G, eyes: 'x', props: [['punchBag', { swing: 0, mono: true }], ['boxingGloves', { dx: -4, lie: 2, stance: 'dazed', mono: true, wasted: true }]] },
      { dx: -4, lie: 2, armL: 'none', armR: 'none', color: G, eyes: 'x', props: [['punchBag', { swing: 0, mono: true }], ['boxingGloves', { dx: -4, lie: 2, stance: 'dazed', mono: true, wasted: true }]] },
      { dx: -4, lie: 2, armL: 'none', armR: 'none', color: G, eyes: 'x', props: [['punchBag', { swing: 0, mono: true }], ['boxingGloves', { dx: -4, lie: 2, stance: 'dazed', mono: true, wasted: true }]] },
      // Snap back to life in full color for round 2!
      { dx: -3, lie: 1, armL: 'none', armR: 'none', eyes: 'wink', props: [['punchBag', { swing: 0 }], ['boxingGloves', { dx: -3, lie: 1, stance: 'dazed' }]] },
      { dx: -3, breathe: 1, armL: 'none', armR: 'none', eyes: 'closed', props: [['punchBag', { swing: 0 }], ['boxingGloves', { dx: -3, breathe: 1, stance: 'guard' }]] },
      { dx: -3, armL: 'none', armR: 'none', eyes: 'right', props: [['punchBag', { swing: 0 }], ['boxingGloves', { dx: -3, stance: 'guard' }]] },
    ],
  },
})

// Chrome offline Dino runner backdrop: scrolling desert ground & clouds plus
// saguaro cacti; drawn behind Clawd.
PROPS.dinoTrack = (g, { scroll = 0, cactus, crash = false } = {}) => {
  // Drifting pixel cloud high in the offline sky (continuous 23-step wrap).
  const c1 = 18 - (scroll % 23)
  art(g, c1, 2, ['.ggg.', 'ggggg'], { g: crash ? D : G })

  // Scrolling desert sand track along the bottom edge.
  box(g, 0, 17, W, 1, D)
  for (let i = 0; i < 4; i++) {
    const px = ((i * 6 - scroll * 2) % W + W) % W
    put(g, px, 17, i % 2 === 0 ? L : G)
  }

  // Saguaro cactus obstacles (sm: 4x5, md: 5x5 twin, tall: 4x7).
  if (cactus) {
    const { x, size = 'sm' } = cactus
    const skin = { g: GR }
    if (size === 'sm') {
      art(g, x, 12, [
        '.g..',
        'ggg.',
        '.ggg',
        '.g..',
        '.g..',
      ], skin)
    } else if (size === 'md') {
      art(g, x, 12, [
        '.g.g.',
        'ggggg',
        '.g.g.',
        '.g.g.',
        '.g.g.',
      ], skin)
    } else if (size === 'tall') {
      art(g, x, 10, [
        '.g..',
        'gg.g',
        'gggg',
        '.gg.',
        '.g..',
        '.g..',
        '.g..',
      ], skin)
    }
  }
}

// Chrome offline impact flash and circular Replay button (`↻`) overlay.
PROPS.dinoFx = (g, { hit = false, replay = false } = {}) => {
  if (hit) {
    box(g, 11, 9, 2, 2, WT)
    put(g, 10, 8, Y)
    put(g, 13, 8, Y)
    put(g, 13, 11, Y)
  }
  if (replay) {
    const bg = replay === 'lit' ? Y : D
    const fg = replay === 'lit' ? K : WT
    box(g, 8, 1, 7, 7, bg)
    box(g, 8, 1, 7, 1, L)
    box(g, 8, 7, 7, 1, L)
    art(g, 9, 2, [
      '.###.',
      '#...#',
      '#..##',
      '#....',
      '.###.',
    ], { '#': fg })
  }
}
HELD.add('dinoFx')

Object.assign(ANIMS, {  // Chrome Dino meme: Clawd sprints across the scrolling desert horizon, hops
  // cleanly over small & twin cacti, then clips a tall saguaro and freezes under
  // the offline Replay button before tapping retry to sprint again.
  'browsing.dino': {
    ms: 130,
    frames: [
      { dx: -5, legs: 'walkA', armL: 'mid', armR: 'rest', eyes: 'right', props: [['dinoTrack', { scroll: 0, cactus: { x: 22, size: 'sm' } }]] },
      { dx: -5, legs: 'walkB', armL: 'rest', armR: 'mid', eyes: 'right', props: [['dinoTrack', { scroll: 1, cactus: { x: 18, size: 'sm' } }]] },
      { dx: -5, dy: -2, legs: 'tuck', armL: 'up', armR: 'up', eyes: 'upright', props: [['dinoTrack', { scroll: 2, cactus: { x: 14, size: 'sm' } }]] },
      { dx: -5, dy: -5, legs: 'tuck', armL: 'up', armR: 'up', eyes: 'happy', props: [['dinoTrack', { scroll: 3, cactus: { x: 8, size: 'sm' } }]] },
      { dx: -5, dy: -5, legs: 'tuck', armL: 'mid', armR: 'mid', eyes: 'happy', props: [['dinoTrack', { scroll: 4, cactus: { x: 2, size: 'sm' } }]] },
      { dx: -5, legs: 'walkB', armL: 'mid', armR: 'rest', eyes: 'right', props: [['dinoTrack', { scroll: 5, cactus: { x: -3, size: 'sm' } }]] },
      // Second jump: twin cactus!
      { dx: -5, legs: 'walkA', armL: 'rest', armR: 'mid', eyes: 'right', props: [['dinoTrack', { scroll: 6, cactus: { x: 21, size: 'md' } }]] },
      { dx: -5, dy: -3, legs: 'tuck', armL: 'up', armR: 'up', eyes: 'wide', props: [['dinoTrack', { scroll: 7, cactus: { x: 15, size: 'md' } }]] },
      { dx: -5, dy: -6, legs: 'tuck', armL: 'up', armR: 'up', eyes: 'happy', props: [['dinoTrack', { scroll: 8, cactus: { x: 9, size: 'md' } }]] },
      { dx: -5, dy: -5, legs: 'tuck', armL: 'mid', armR: 'mid', eyes: 'happy', props: [['dinoTrack', { scroll: 9, cactus: { x: 3, size: 'md' } }]] },
      { dx: -5, legs: 'walkA', armL: 'mid', armR: 'rest', eyes: 'right', props: [['dinoTrack', { scroll: 10, cactus: { x: -3, size: 'md' } }]] },
      // Surprise tall cactus -> late jump & bonk!
      { dx: -5, legs: 'walkB', armL: 'rest', armR: 'mid', eyes: 'right', props: [['dinoTrack', { scroll: 11, cactus: { x: 20, size: 'tall' } }]] },
      { dx: -5, legs: 'walkA', armL: 'mid', armR: 'rest', eyes: 'wide', props: [['dinoTrack', { scroll: 12, cactus: { x: 15, size: 'tall' } }]] },
      { dx: -5, dy: -2, legs: 'tuck', armL: 'up', armR: 'up', eyes: 'wide', props: [['dinoTrack', { scroll: 13, cactus: { x: 11, size: 'tall' } }]] },
      { dx: -5, squash: 1, armL: 'up', armR: 'up', eyes: 'x', props: [['dinoTrack', { scroll: 13, cactus: { x: 11, size: 'tall' }, crash: true }], ['dinoFx', { hit: true }]] },
      // Chrome offline Replay freeze!
      ...loop(4, () => ({ dx: -5, squash: 1, eyes: 'x', props: [['dinoTrack', { scroll: 13, cactus: { x: 12, size: 'tall' }, crash: true }], ['dinoFx', { replay: true }]] })),
      // Clicks retry -> hops cleanly back into sprint!
      { dx: -5, dy: -1, legs: 'tuck', armL: 'mid', armR: 'mid', eyes: 'wide', props: [['dinoTrack', { scroll: 19 }], ['dinoFx', { replay: 'lit' }]] },
      { dx: -5, dy: -2, legs: 'tuck', armL: 'up', armR: 'up', eyes: 'happy', props: [['dinoTrack', { scroll: 20 }]] },
      { dx: -5, legs: 'walkA', armL: 'mid', armR: 'rest', eyes: 'right', props: [['dinoTrack', { scroll: 21 }]] },
      { dx: -5, legs: 'walkB', armL: 'rest', armR: 'mid', eyes: 'right', props: [['dinoTrack', { scroll: 22 }]] },
    ],
  },
})

// Gas burner stove counter on the right, drawn behind Chef Clawd & flames.
PROPS.cookStove = (g, { n = 0 } = {}) => {
  box(g, 17, 15, 7, 3, D)
  box(g, 17, 14, 7, 1, G)
  put(g, 22, 16, R)
  put(g, 19, 16, L)
  // Blue gas burner pilot jets flickering under the skillet.
  for (let x = 18; x <= 21; x++) {
    put(g, x, 13, (x + n) % 2 === 0 ? BL : WT)
  }
}

// Chef toque hat, frying skillet, flipping sunny-side-up egg, sizzling drops
// and roaring flambé wok flames.
PROPS.chefGear = (g, { dx = -3, dy = 0, sq = 0, breathe = 0, panX = 0, panY = 11, tilt = 0, eggY = 10, spin = 0, flame = 'low', sizzle = 0, steam = 0 } = {}) => {
  const bw = BODY_W + 2 * sq
  const bx = BX + dx - sq
  const by = BY + dy + sq + (breathe ? 1 : 0)

  // Puffy pleated white chef hat centered on Clawd's head.
  art(g, bx + Math.floor((bw - 8) / 2), by - 5, [
    '..wwww..',
    '.wwwwww.',
    'wllwwllw',
    'wwwwwwww',
    '.llllll.',
  ], { w: WT, l: L })

  // Roaring wok flambé flames rising around the pan.
  if (flame === 'roar' || flame === 'peak') {
    const fRows = flame === 'peak'
      ? ['.yy..', 'roor.', 'rooyr', 'rroor', '.rrr.']
      : ['..y..', '.oor.', 'rooy.', '.rrr.']
    art(g, 18 + panX, flame === 'peak' ? 7 : 8, fRows, { r: R, o: OR, y: Y })
  }

  // Frying pan / skillet held from Clawd's right hand (`x = 15..22`).
  const sx = 17 + panX
  if (tilt) {
    put(g, 15, panY, L)
    put(g, 16, panY - 1, L)
    box(g, sx, panY - 1, 5, 1, D)
    put(g, sx + 5, panY - 2, D)
  } else {
    box(g, 15, panY, 2, 1, L)
    box(g, sx, panY + 1, 6, 1, D)
    put(g, sx, panY, D)
    put(g, sx + 5, panY, D)
  }

  // Sunny-side-up egg flipping upright -> edge -> upside-down -> catch.
  const ex = 18 + panX
  const eggInk = { y: Y, w: WT }
  if (spin === 1) art(g, ex, eggY, ['wyyw'], eggInk)
  else if (spin === 2) art(g, ex, eggY, ['wwww', '.yy.'], eggInk)
  else art(g, ex, eggY, ['.yy.', 'wwww'], eggInk)

  // Sizzling oil sparks & curling aroma steam puffs.
  if (sizzle) {
    put(g, 18 + ((sizzle + 1) % 3), panY - 2 - (sizzle % 2), Y)
    put(g, 21 - (sizzle % 2), panY - 2, WT)
  }
  if (steam) {
    put(g, 19 + (steam % 2), 8 - (steam % 2), WT)
    put(g, 20 - (steam % 2), 6 - (steam % 3), L)
  }
}
HELD.add('chefGear')
HATLESS.add('thinking.cooking')

Object.assign(ANIMS, {  // Let him cook! Chef Clawd shakes the sizzling skillet, whips a big flambé
  // egg flip sky-high over roaring flames, and catches it cleanly on the pan.
  'thinking.cooking': {
    ms: 145,
    frames: [
      { dx: -3, armL: 'rest', armR: 'mid', eyes: 'right', props: [['cookStove', { n: 0 }], ['chefGear', { dx: -3, panY: 11, eggY: 10, sizzle: 1, steam: 1 }]] },
      { dx: -3, breathe: 1, armL: 'rest', armR: 'mid', eyes: 'right', props: [['cookStove', { n: 1 }], ['chefGear', { dx: -3, breathe: 1, panX: 1, panY: 11, eggY: 10, sizzle: 2, steam: 2 }]] },
      { dx: -3, armL: 'rest', armR: 'mid', eyes: 'right', props: [['cookStove', { n: 2 }], ['chefGear', { dx: -3, panY: 11, eggY: 9, sizzle: 3, steam: 3 }]] },
      { dx: -3, breathe: 1, armL: 'mid', armR: 'mid', eyes: 'happy', props: [['cookStove', { n: 3 }], ['chefGear', { dx: -3, breathe: 1, panX: 1, panY: 11, eggY: 10, sizzle: 1, steam: 1 }]] },
      { dx: -3, armL: 'mid', armR: 'mid', eyes: 'happy', props: [['cookStove', { n: 4 }], ['chefGear', { dx: -3, panY: 11, eggY: 9, sizzle: 2, steam: 2 }]] },
      // Dip to load the pan flip...
      { dx: -3, squash: 1, armL: 'down', armR: 'mid', eyes: 'right', props: [['cookStove', { n: 5 }], ['chefGear', { dx: -3, sq: 1, panY: 12, eggY: 11, sizzle: 3 }]] },
      // WHIP TOSS + FLAMBÉ!!
      { dx: -3, dy: -1, armL: 'up', armR: 'up', eyes: 'wide', props: [['cookStove', { n: 6 }], ['chefGear', { dx: -3, dy: -1, panY: 10, tilt: 1, eggY: 7, spin: 1, flame: 'roar' }]] },
      { dx: -3, dy: -1, armL: 'mid', armR: 'up', eyes: 'upright', props: [['cookStove', { n: 7 }], ['chefGear', { dx: -3, dy: -1, panY: 10, tilt: 1, eggY: 4, spin: 2, flame: 'peak' }]] },
      { dx: -3, armL: 'mid', armR: 'up', eyes: 'up', props: [['cookStove', { n: 8 }], ['chefGear', { dx: -3, panY: 10, tilt: 1, eggY: 1, spin: 1, flame: 'peak' }]] },
      { dx: -3, armL: 'mid', armR: 'up', eyes: 'up', props: [['cookStove', { n: 9 }], ['chefGear', { dx: -3, panY: 10, eggY: 2, spin: 2, flame: 'roar' }]] },
      { dx: -3, armL: 'rest', armR: 'mid', eyes: 'upright', props: [['cookStove', { n: 10 }], ['chefGear', { dx: -3, panY: 11, eggY: 5, spin: 1, flame: 'roar' }]] },
      { dx: -3, armL: 'rest', armR: 'mid', eyes: 'right', props: [['cookStove', { n: 11 }], ['chefGear', { dx: -3, panY: 11, eggY: 8, spin: 0 }]] },
      // Nailed the catch! TSSSH!
      { dx: -3, squash: 1, armL: 'mid', armR: 'mid', eyes: 'happy', props: [['cookStove', { n: 12 }], ['chefGear', { dx: -3, sq: 1, panY: 12, eggY: 11, sizzle: 2, steam: 1 }]] },
      { dx: -3, armL: 'mid', armR: 'mid', eyes: 'happy', props: [['cookStove', { n: 13 }], ['chefGear', { dx: -3, panY: 11, eggY: 10, sizzle: 1, steam: 2 }]] },
      { dx: -3, armL: 'rest', armR: 'mid', eyes: 'wink', props: [['cookStove', { n: 14 }], ['chefGear', { dx: -3, panX: 1, panY: 11, eggY: 10, sizzle: 3, steam: 3 }]] },
      // Second snappy sizzle shake & chef savoring the aroma!
      { dx: -3, armL: 'rest', armR: 'mid', eyes: 'right', props: [['cookStove', { n: 15 }], ['chefGear', { dx: -3, panY: 11, eggY: 9, sizzle: 1, steam: 1 }]] },
      { dx: -3, breathe: 1, armL: 'rest', armR: 'mid', eyes: 'right', props: [['cookStove', { n: 16 }], ['chefGear', { dx: -3, breathe: 1, panX: 1, panY: 11, eggY: 10, sizzle: 2, steam: 2 }]] },
      { dx: -3, armL: 'mid', armR: 'mid', eyes: 'happy', props: [['cookStove', { n: 17 }], ['chefGear', { dx: -3, panY: 11, eggY: 9, sizzle: 3, steam: 3 }]] },
      { dx: -3, breathe: 1, armL: 'mid', armR: 'mid', eyes: 'closed', props: [['cookStove', { n: 18 }], ['chefGear', { dx: -3, breathe: 1, panY: 11, eggY: 10, sizzle: 1, steam: 1 }]] },
      { dx: -3, armL: 'rest', armR: 'mid', eyes: 'happy', props: [['cookStove', { n: 19 }], ['chefGear', { dx: -3, panX: 1, panY: 11, eggY: 10, sizzle: 2, steam: 2 }]] },
      { dx: -3, armL: 'rest', armR: 'mid', eyes: 'right', props: [['cookStove', { n: 20 }], ['chefGear', { dx: -3, panY: 11, eggY: 10, sizzle: 3, steam: 3 }]] },
      { dx: -3, breathe: 1, armL: 'rest', armR: 'mid', eyes: 'closed', props: [['cookStove', { n: 21 }], ['chefGear', { dx: -3, breathe: 1, panY: 11, eggY: 10, sizzle: 1, steam: 1 }]] },
      { dx: -3, armL: 'rest', armR: 'mid', eyes: 'right', props: [['cookStove', { n: 22 }], ['chefGear', { dx: -3, panY: 11, eggY: 10, sizzle: 2, steam: 2 }]] },
      { dx: -3, armL: 'rest', armR: 'mid', eyes: 'right', props: [['cookStove', { n: 23 }], ['chefGear', { dx: -3, panY: 11, eggY: 10, sizzle: 1, steam: 1 }]] },
    ],
  },
})

// Jazz club stage backdrop: dual overhead spotlights, diagonal beam cone,
// stage edge trim and pulsing club bulbs; drawn behind Clawd.
PROPS.jazzStage = (g, { beat = 0, solo = false } = {}) => {
  // Overhead stage truss lamps in left & right corners.
  box(g, 0, 0, 3, 1, D)
  put(g, 1, 1, solo ? (beat % 2 ? PK : BL) : Y)
  box(g, 21, 0, 3, 1, D)
  put(g, 22, 1, solo ? (beat % 2 ? Y : PK) : BL)

  // Soft diagonal spotlight cone pouring over Clawd (`x = 2..13`).
  for (let y = 2; y <= 15; y++) {
    const x0 = Math.max(0, 2 - Math.floor(y / 6))
    const x1 = Math.min(14, 4 + Math.floor(y * 0.7))
    for (let x = x0; x <= x1; x++) {
      if ((x + y + beat) % 3 === 0 || y >= 14) put(g, x, y, D)
    }
  }

  // Stage rim along floor edge with warm footlights.
  box(g, 0, 17, W, 1, D)
  put(g, 0, 17, solo && beat % 2 === 0 ? Y : DR)
  put(g, 23, 17, solo && beat % 2 === 1 ? BL : DR)
}

// Crisp J-shaped golden saxophone with hollow bow gap, reflective jazz shades,
// and bursting colorful eighth/beamed notes.
PROPS.sax = (g, { dx = -4, dy = 0, breathe = 0, tilt = 0, shades = 0, key = 0, notePhase, burst = false } = {}) => {
  const bx = BX + dx
  const by = BY + dy + (breathe ? 1 : 0)

  // Wayfarer jazz shades with distinct nose bridge & sliding lens shine.
  if (shades !== false) {
    box(g, bx + 1, by + 2, 4, 2, K)
    box(g, bx + 5, by + 2, 2, 1, K)
    box(g, bx + 7, by + 2, 4, 2, K)
    const shineC = tilt ? BL : WT
    if (shades === 1) {
      put(g, bx + 2, by + 2, shineC)
      put(g, bx + 8, by + 2, shineC)
    } else if (shades === 2) {
      put(g, bx + 3, by + 2, shineC)
      put(g, bx + 9, by + 2, shineC)
    }
  }

  // Both coral hands reaching forward to hold & finger the brass tube.
  box(g, bx + BODY_W - 3, by + 5, 4, 2, S)
  box(g, bx + BODY_W, by + 3, 2, 2, B)

  // Crisp J-shaped brass horn (`tilt` swings the bell skyward for the solo).
  const sx = bx + BODY_W - 2 // x = 12 at dx = -4
  const sy = by + 2 - (tilt ? 3 : 0)
  const brass = { k: K, y: Y, g: GD, o: OR, w: WT }
  if (tilt) {
    art(g, sx, sy, [
      '.......yyy',
      '......ywoy',
      '.....yyyo.',
      '..yy..yyo.',
      'kk.ywyo...',
      '...yyy....',
      '...oyo....',
    ], brass)
  } else {
    art(g, sx, sy, [
      '.......yoy',
      '..yy..y.yy',
      'kk..y..yo.',
      '....w..y..',
      '....y.yo..',
      '....yyy...',
      '.....o....',
    ], brass)
  }

  // Animated pearl finger-key twinkle along the vertical brass tube.
  put(g, sx + 4, sy + (tilt ? 4 : 2) + (key % 2), WT)

  // Bell sparkle burst on solo hits.
  const bellX = sx + 9
  const bellY = sy
  if (burst) {
    put(g, bellX, Math.max(0, bellY - 2), Y)
    put(g, Math.min(W - 1, bellX + 2), bellY, WT)
    put(g, Math.min(W - 1, bellX + 1), bellY + 2, Y)
  }

  // Colorful big jazz notes floating cleanly in the upper-right sky.
  if (notePhase !== undefined) {
    const t1 = notePhase % 5
    const t2 = (notePhase + 2) % 5
    const c1 = notePhase % 2 === 0 ? BL : Y
    const c2 = notePhase % 3 === 0 ? PK : GR
    art(g, Math.min(W - 3, 18 + (t1 % 2)), Math.max(0, 6 - t1), ['.cc', '.c.', 'cc.'], { c: c1 })
    if (tilt || t2 < 4) {
      art(g, Math.min(W - 4, 14 + t2), Math.max(0, 5 - t2), ['cccc', 'c..c', 'cc.c'], { c: c2 })
    }
  }
}
HELD.add('sax')

Object.assign(ANIMS, {  // Epic Sax Clawd: steps into a spotlight-lit jazz club, drops shades, rides
  // a smooth riff, then erupts into the lean-back skyward Epic Sax solo.
  'responding.sax': {
    ms: 145,
    frames: [
      { dx: -4, armL: 'none', armR: 'none', eyes: 'wink', props: [['jazzStage', { beat: 0 }], ['sax', { dx: -4, shades: false, key: 0 }]] },
      { dx: -4, breathe: 1, armL: 'none', armR: 'none', props: [['jazzStage', { beat: 1 }], ['sax', { dx: -4, breathe: 1, shades: 1, key: 0, notePhase: 0 }]] },
      { dx: -4, legs: 'walkA', armL: 'none', armR: 'none', props: [['jazzStage', { beat: 2 }], ['sax', { dx: -4, shades: 2, key: 1, notePhase: 1 }]] },
      { dx: -4, breathe: 1, armL: 'none', armR: 'none', props: [['jazzStage', { beat: 3 }], ['sax', { dx: -4, breathe: 1, shades: 0, key: 2, notePhase: 2 }]] },
      { dx: -3, legs: 'walkB', armL: 'none', armR: 'none', props: [['jazzStage', { beat: 4 }], ['sax', { dx: -3, shades: 0, key: 0, notePhase: 3 }]] },
      { dx: -3, breathe: 1, armL: 'none', armR: 'none', props: [['jazzStage', { beat: 5 }], ['sax', { dx: -3, breathe: 1, shades: 1, key: 1, notePhase: 4 }]] },
      { dx: -4, legs: 'walkA', armL: 'none', armR: 'none', props: [['jazzStage', { beat: 6 }], ['sax', { dx: -4, shades: 2, key: 2, notePhase: 5 }]] },
      { dx: -4, squash: 1, armL: 'none', armR: 'none', props: [['jazzStage', { beat: 7 }], ['sax', { dx: -4, shades: 0, key: 0, notePhase: 6 }]] },
      // THE EPIC SAX SOLO DROP — spotlight strobe + kick-out showman thrust!
      { dx: -5, dy: -1, legs: 'kickR', armL: 'none', armR: 'none', props: [['jazzStage', { beat: 8, solo: true }], ['sax', { dx: -5, dy: -1, tilt: 1, shades: 1, key: 1, notePhase: 7, burst: true }]] },
      { dx: -4, breathe: 1, legs: 'walkB', armL: 'none', armR: 'none', props: [['jazzStage', { beat: 9, solo: true }], ['sax', { dx: -4, breathe: 1, tilt: 1, shades: 2, key: 2, notePhase: 8 }]] },
      { dx: -5, dy: -1, legs: 'kickR', armL: 'none', armR: 'none', props: [['jazzStage', { beat: 10, solo: true }], ['sax', { dx: -5, dy: -1, tilt: 1, shades: 1, key: 0, notePhase: 9, burst: true }]] },
      { dx: -4, breathe: 1, legs: 'walkA', armL: 'none', armR: 'none', props: [['jazzStage', { beat: 11, solo: true }], ['sax', { dx: -4, breathe: 1, tilt: 1, shades: 2, key: 1, notePhase: 10 }]] },
      { dx: -5, dy: -1, legs: 'kickR', armL: 'none', armR: 'none', props: [['jazzStage', { beat: 12, solo: true }], ['sax', { dx: -5, dy: -1, tilt: 1, shades: 1, key: 2, notePhase: 11, burst: true }]] },
      { dx: -4, breathe: 1, legs: 'walkB', armL: 'none', armR: 'none', props: [['jazzStage', { beat: 13, solo: true }], ['sax', { dx: -4, breathe: 1, tilt: 1, shades: 2, key: 0, notePhase: 12 }]] },
      { dx: -5, dy: -1, legs: 'tuck', armL: 'none', armR: 'none', props: [['jazzStage', { beat: 14, solo: true }], ['sax', { dx: -5, dy: -1, tilt: 1, shades: 1, key: 1, notePhase: 13, burst: true }]] },
      { dx: -4, dy: -1, legs: 'tuck', armL: 'none', armR: 'none', props: [['jazzStage', { beat: 15, solo: true }], ['sax', { dx: -4, dy: -1, tilt: 1, shades: 2, key: 2, notePhase: 14 }]] },
      // Smooth cool outro & happy bow!
      { dx: -4, breathe: 1, legs: 'walkA', armL: 'none', armR: 'none', props: [['jazzStage', { beat: 16 }], ['sax', { dx: -4, breathe: 1, shades: 0, key: 0, notePhase: 15 }]] },
      { dx: -4, armL: 'none', armR: 'none', props: [['jazzStage', { beat: 17 }], ['sax', { dx: -4, shades: 0, key: 1, notePhase: 16 }]] },
      { dx: -3, breathe: 1, legs: 'walkB', armL: 'none', armR: 'none', props: [['jazzStage', { beat: 18 }], ['sax', { dx: -3, breathe: 1, shades: 1, key: 2, notePhase: 17 }]] },
      { dx: -4, armL: 'none', armR: 'none', props: [['jazzStage', { beat: 19 }], ['sax', { dx: -4, shades: 2, key: 0, notePhase: 18 }]] },
      { dx: -4, breathe: 1, legs: 'walkA', armL: 'none', armR: 'none', props: [['jazzStage', { beat: 20 }], ['sax', { dx: -4, breathe: 1, shades: 0, key: 1, notePhase: 19 }]] },
      { dx: -4, armL: 'none', armR: 'none', props: [['jazzStage', { beat: 21 }], ['sax', { dx: -4, shades: 0, key: 2, notePhase: 20 }]] },
      { dx: -4, armL: 'none', armR: 'none', eyes: 'happy', props: [['jazzStage', { beat: 22 }], ['sax', { dx: -4, shades: false, key: 0, notePhase: 21 }]] },
      { dx: -4, armL: 'none', armR: 'none', eyes: 'happy', props: [['jazzStage', { beat: 23 }], ['sax', { dx: -4, shades: false, key: 0 }]] },
    ],
  },
})

// Heavy underslung M134 Gatling gun carried across Clawd's hip: planted heavy
// gunner stance (no frantic vertical hop), top D-grip handlebar, 7px rotating
// overheated barrels, 4-phase morphing muzzle flash, 3px tracer rounds, brass
// shell fountain, and geometric sonic shockwave VFX.
PROPS.gatling = (g, { n = 0, dx = -5, gunDx = 0 } = {}) => {
  const bx = BX + dx
  const by = BY

  // Red Rambo headband with fluttering tail behind his head.
  box(g, bx, by, BODY_W, 1, R)
  if (bx > 0) put(g, bx - 1, by + (n % 3 === 0 ? 1 : 0), R)

  // Heavy underslung receiver & motor block slung across his waist (`x = 4..8`).
  const rx = bx + 3 + gunDx
  const ry = by + 4
  box(g, rx, ry, 5, 4, D)
  box(g, rx + 1, ry + 1, 3, 2, G)
  put(g, rx + 2, ry + 1, L)

  // Top chainsaw-style D-grip handlebar centered cleanly between his eyes.
  box(g, rx + 1, ry - 1, 3, 1, L)
  put(g, rx + 1, ry, L)
  put(g, rx + 3, ry, L)
  box(g, rx + 1, ry - 1, 2, 1, B)
  // Rear trigger arm gripping left back corner of receiver.
  box(g, Math.max(0, bx + 1), by + 5, 2, 2, S)
  box(g, rx - 1, ry + 1, 2, 2, B)

  // Olive ammo box + vibrating golden brass bullet belt feeding up into breech.
  const ax = rx + 1
  put(g, ax, ry + 4, n % 2 ? Y : OR)
  put(g, ax + 1, ry + 4, n % 2 ? OR : Y)
  box(g, ax - 1, ry + 5, 3, 1, GR)

  // 7px rotating 6-barrel cluster (`x = rx + 5 .. rx + 11`) with 2 clamp rings
  // and red-hot overheating barrel tips.
  const gx = rx + 5
  const spin = n % 3
  for (let row = 0; row < 3; row++) {
    const c = row === spin ? L : row === (spin + 1) % 3 ? G : D
    box(g, gx, ry + row, 7, 1, c)
  }
  box(g, gx + 2, ry, 1, 3, D)
  box(g, gx + 4, ry, 1, 3, D)
  box(g, gx + 5, ry, 2, 3, n % 2 === 0 ? R : OR)
  put(g, gx + 6, ry + spin, WT)

  // 3-phase strobing muzzle cone (big cone -> lance + ember rays -> tight snap)
  // against a clean dark background for unmistakable high-RPM flicker.
  const mx = gx + 7
  const phase = n % 3
  if (phase === 0) {
    box(g, mx, ry, 2, 3, WT)
    put(g, mx, ry + 1, WT)
    put(g, mx + 2, ry, Y)
    put(g, mx + 2, ry + 1, WT)
    put(g, mx + 2, ry + 2, Y)
    put(g, mx + 3, ry - 1, OR)
    put(g, mx + 3, ry + 1, Y)
    put(g, mx + 3, ry + 3, OR)
  } else if (phase === 1) {
    box(g, mx, ry + 1, 3, 1, WT)
    put(g, mx, ry, Y)
    put(g, mx, ry + 2, Y)
    put(g, mx + 2, ry - 1, OR)
    put(g, mx + 2, ry + 3, OR)
  } else {
    box(g, mx, ry + 1, 2, 1, WT)
    put(g, mx, ry, Y)
    put(g, mx, ry + 2, Y)
  }

  // Distinct 3px elongated tracer rounds (`[OR, Y, WT]`) streaming cleanly out.
  for (let k = 0; k < 2; k++) {
    const start = mx + 2 + ((n * 2 + k * 3) % 5)
    const ty = ry + ((n + k) % 3)
    const seg = [OR, Y, WT]
    for (let i = 0; i < 3; i++) {
      const tx = start + i
      if (tx >= mx + 3 && tx < W) put(g, tx, ty, seg[i])
    }
  }

  // Curling barrel heat smoke separated cleanly above mid-barrel (`x = gx + 2..4`),
  // plus 2px spent brass shell casings arcing back & down.
  const sy = ry - 2 - (n % 2)
  put(g, gx + 2, ry - 1, G)
  put(g, gx + 3 + (n % 2), sy, L)
  if (n % 2 === 0) put(g, gx + 4, sy - 1, G)

  const arc = [
    [rx + 1, by - 1],
    [bx + 1, by - 2],
    [0, by + 2],
    [0, 15],
  ]
  for (let i = 0; i < arc.length; i += 2) {
    const [sx, sy] = arc[(i + n) % arc.length]
    const c = (i + n) % 4 === 0 ? OR : Y
    put(g, sx, sy, c)
    if (sx + 1 < W) put(g, sx + 1, sy, c)
  }
}
HELD.add('gatling')

Object.assign(ANIMS, {  // Continuous full-auto Gatling spray: Clawd braces solidly with minimal
  // body jitter while the underslung M134 kicks in his hands, morphing blasts,
  // streaming 3px bullets, brass shells, and sonic shockwave VFX.
  'running.gatling': {
    ms: 100,
    frames: loop(12, n => {
      const gunDx = n % 2 ? -1 : 0
      const dx = (n >= 4 && n <= 6) || n >= 10 ? -6 : -5
      return {
        dx,
        legs: n % 4 < 2 ? 'stand' : 'walkA',
        armL: 'none',
        armR: 'none',
        eyes: n >= 4 && n <= 8 ? 'wince' : 'right',
        props: [['gatling', { n, dx, gunDx }]],
      }
    }),
  },
})

// 45-60 degree three-quarter Clawd (10x10 silhouette): preserves Clawd's
// iconic 2 eyes and 4-leg boxy charm while freeing right-side VFX room and
// separating shadowed side wall vs brightly fire-lit front face.
const draw34Clawd = (
  g,
  { x = 2, y = BY, sq = 0, lit = false, eyes = 'open', legs = 'stand', headband = false } = {},
) => {
  const bw = 10
  const bh = Math.max(5, BODY_H - sq)
  const bx = x
  const by = y + sq

  // Three clean cel-shaded planar regions (no noisy vertical stripes!):
  // cols 0..1 = side plane turned away (shadowed), cols 2..7 = main front torso,
  // cols 8..9 = leading edge plane facing fire/blast.
  const backC = lit === 'boom' ? D : lit ? DR : S
  const midC = lit === 'boom' ? S : B
  const rimC = lit ? MB : B

  if (legs !== 'none') {
    const legCols = legs === 'lunge' ? [0, 2, 7, 9] : [1, 3, 6, 8]
    const ground = GROUND
    const top = by + bh
    legCols.forEach((off, i) => {
      let bottom = legs === 'tuck' ? top + 1 : ground
      if (legs === 'walkA' && i % 2 === 0) bottom -= 1
      if (legs === 'walkB' && i % 2 === 1) bottom -= 1
      const lc = i < 2 ? backC : off >= 8 ? rimC : midC
      for (let ly = top; ly < bottom; ly++) put(g, bx + off, ly, lc)
    })
  }

  box(g, bx, by, 2, bh, backC)
  box(g, bx + 2, by, 6, bh, midC)
  box(g, bx + 8, by, 2, bh, rimC)

  // Warm corner catchlights facing intense flame / explosion.
  if (lit === 'fire' || lit === 'boom') {
    put(g, bx + 9, by, Y)
    put(g, bx + 9, by + bh - 1, Y)
    if (lit === 'boom') put(g, bx + 9, by + 1, WT)
  }

  if (headband) {
    box(g, bx, by, 2, 1, lit ? D : DR)
    box(g, bx + 2, by, 8, 1, R)
    if (lit) put(g, bx + 9, by, Y)
  }

  // Two perspective-shifted eyes (`bx + 4` near, `bx + 8` far) in 45-60 deg view.
  const ey = by + (sq > 0 ? 1 : 2)
  const ex0 = bx + 4
  const ex1 = bx + 8
  switch (eyes) {
    case 'closed':
      box(g, ex0, ey + 1, 2, 1, K)
      box(g, ex1 - 1, ey + 1, 2, 1, K)
      break
    case 'wide':
      box(g, ex0, ey, 1, Math.min(3, bh - 2), K)
      box(g, ex1, ey, 1, Math.min(3, bh - 2), K)
      break
    case 'shock':
      // Bugged-out white eyes with tiny pinpoint pupils for slapstick shock!
      box(g, ex0 - 1, ey, 2, 3, WT)
      put(g, ex0, ey + 1, K)
      box(g, ex1 - 1, ey, 2, 3, WT)
      put(g, ex1, ey + 1, K)
      break
    case 'fierce':
      box(g, ex0, ey, 1, 2, K)
      put(g, ex0 + 1, ey, K)
      box(g, ex1, ey, 1, 2, K)
      put(g, ex1 - 1, ey, K)
      break
    case 'wince':
      put(g, ex0 - 1, ey, K)
      put(g, ex0, ey + 1, K)
      put(g, ex0 - 1, ey + 2, K)
      put(g, ex1, ey, K)
      put(g, ex1 - 1, ey + 1, K)
      put(g, ex1, ey + 2, K)
      break
    case 'happy':
      put(g, ex0 - 1, ey + 1, K)
      put(g, ex0, ey, K)
      put(g, ex0 + 1, ey + 1, K)
      put(g, ex1 - 1, ey + 1, K)
      put(g, ex1, ey, K)
      break
    case 'wink':
      box(g, ex0, ey, 1, 2, K)
      box(g, ex1 - 1, ey + 1, 2, 1, K)
      break
    default:
      box(g, ex0, ey, 1, 2, K)
      box(g, ex1, ey, 1, 2, K)
  }
}

// 1) ERROR.FLAMETHROWER — 45-60 deg three-quarter Clawd with angled backpack tank,
// perforated pyro lance, rolling billowing napalm wave, and clean planar fire lighting.
PROPS.flamethrower = (
  g,
  { bx = 2, dy = 0, sq = 0, lit = false, eyes = 'open', legs = 'stand', fire = 0, bugX = 20, bugState = 'crawl', steam = 0, headFire = 0, headSmoke = 0, alert = false } = {},
) => {
  const topY = BY + dy
  const by = topY + sq
  const isFiring = fire > 0 && fire < 6

  // Angled fuel tank tucked cleanly behind Clawd's shadowed left shoulder (`x = 0..1`).
  const tx = Math.max(0, bx - 2)
  box(g, tx, by - 1, 2, 7, lit ? D : R)
  put(g, tx, by - 2, lit ? K : L)
  if (!lit) put(g, tx, by + 1, DR)
  box(g, tx + 1, by + 5, 4, 1, K)
  put(g, bx + 3, by + 4, K)

  draw34Clawd(g, { x: bx, y: topY, sq, lit, eyes, legs })

  // Meme head-crown fire & post-poof singed smoke tuft!
  if (headFire === 1) {
    put(g, bx + 5, by - 1, OR)
    put(g, bx + 6, by - 1, Y)
    put(g, bx + 6, by - 2, R)
  } else if (headFire === 2) {
    art(g, bx + 4, by - 3, ['.r..', 'ryr.', 'yoo.', 'yyo.'], { y: Y, o: OR, r: R })
  } else if (headFire === 3) {
    // Tall startled crown blaze (`y = by - 4 .. by - 1`) while leaping in shock!
    art(
      g,
      bx + 4,
      by - 4,
      [
        '..r..',
        '.ryr.',
        'rroor',
        'wyyoo',
      ],
      { w: WT, y: Y, o: OR, r: R },
    )
  } else if (headFire === 4) {
    // Whipped sideways flame putting itself out as he shakes mid-air.
    art(
      g,
      bx + 3,
      by - 3,
      [
        'r.r..',
        '.yoor',
        '.wyyo',
      ],
      { w: WT, y: Y, o: OR, r: R },
    )
  } else if (headSmoke === 1) {
    box(g, bx + 5, by, 3, 1, D)
    put(g, bx + 5, by - 1, G)
    put(g, bx + 6, by - 2, L)
    put(g, bx + 7, by - 3, G)
  } else if (headSmoke === 2) {
    put(g, bx + 5, by, D)
    put(g, bx + 6, by - 2, L)
  }

  if (alert) {
    glyph(g, '!', bx + 11, Math.max(0, by - 2), WT)
  }

  // Underslung heavy flamethrower gripped cleanly at waist (`y = by + 5`) below eyes.
  const gx = bx + 5
  const gy = by + 5
  box(g, bx + 4, gy - 1, 2, 2, lit ? S : B) // near rear trigger claw
  box(g, gx, gy, 7, 2, D)
  box(g, gx + 2, gy, 3, 1, lit ? B : L) // perforated cooling jacket
  box(g, bx + 10, gy - 1, 2, 2, lit ? MB : B) // far hand steadying barrel
  box(g, gx + 5, gy - 1, 2, 3, lit ? OR : G) // flared igniter bell (`x = bx + 10..11`)
  put(g, gx + 7, gy, isFiring || eyes === 'fierce' ? Y : OR) // live pilot spark

  // Green bug -> sizzling scorched shell -> smoking ash pile on the right (`x = 19..22`).
  if (bugState === 'crawl' || bugState === 'panic') {
    box(g, bugX, 15, 3, 2, GR)
    put(g, bugX, 14, GR)
    put(g, bugX + 2, 14, GR)
    put(g, bugX, 17, K)
    put(g, bugX + 2, 17, K)
    if (bugState === 'panic') {
      put(g, bugX + 1, 11, WT)
      put(g, bugX + 1, 13, WT)
    }
  } else if (bugState === 'toast') {
    box(g, bugX, 16, 3, 1, D)
    put(g, bugX + 1, 15, OR)
    put(g, bugX + 2, 17, R)
  } else if (bugState === 'ash') {
    box(g, bugX, 16, 3, 1, G)
    put(g, bugX + 1, 16, D)
    put(g, bugX + 1, 14 - (steam % 2), L)
    if (steam % 2 === 0) put(g, bugX + 2, 12, G)
  }

  // Rolling napalm fire stream strictly centered on nozzle bell (`y = gy-1..gy+1` = `13..15`).
  const fx = gx + 7
  if (fire === 1) {
    art(
      g,
      fx,
      gy - 3,
      [
        '......yy..',
        '..wwyyoor.',
        'wwwyyooorr',
        'wwwyyooorr',
        'wwyyooorr.',
        '....roor..',
      ],
      { w: WT, y: Y, o: OR, r: R },
    )
  } else if (fire >= 2 && fire <= 5) {
    const maps = [
      [
        '.......d.r.',
        '.....ddryo.',
        '....rryooor',
        '...yyoooor.',
        '...yyoooorr',
        '..wyyoooorr',
        '..wwyyyooor',
        '.wwwyyyooor',
        '.wwwyyyyoor',
        'wwwwyyyyoor',
        'wwwwyyyyoor',
        'wwwwyyyooor',
        '..wwyyooorr',
        '....rooorr.',
      ],
      [
        '......d..r.',
        '....dryoor.',
        '...rryooor.',
        '..yyoooorr.',
        '..wyyoooorr',
        '..wyyyooorr',
        '.wwwyyyooor',
        '.wwwyyyooor',
        'wwwwyyyyoor',
        'wwwwyyyyoor',
        'wwwwyyyooor',
        'wwyyoooorr.',
        '...rooorr..',
        '....rrr....',
      ],
      [
        '........d..',
        '.....drryo.',
        '....ryoooor',
        '...yyoooor.',
        '...yyoooorr',
        '..wyyoooorr',
        '.wwyyyooorr',
        '.wwwyyyooor',
        '.wwwyyyyoor',
        'wwwwyyyyoor',
        'wwwwyyyyoor',
        'wwwyyyooorr',
        '..wyyooorr.',
        '....roor...',
      ],
      [
        '.....d.r...',
        '....dryoor.',
        '...rryooorr',
        '..ryoooorr.',
        '..wyyoooorr',
        '.wwyyoooorr',
        '.wwwyyyooor',
        '.wwwyyyyoor',
        'wwwwyyyyoor',
        'wwwwyyyyoor',
        'wwwyyyooorr',
        '..wwyoooorr',
        '...rooorr..',
        '....rrr....',
      ],
    ]
    art(g, fx, 4, maps[(fire - 2) % maps.length], { w: WT, y: Y, o: OR, r: R, d: D })
    put(g, Math.min(23, fx + 8 + (fire % 3)), 2, OR)
    put(g, Math.min(23, fx + 6 + (fire % 4)), 17, R)
  } else if (fire === 6) {
    art(
      g,
      16,
      5,
      [
        '.d.d..',
        '..ooyo',
        '..oorr',
        '...ro.',
      ],
      { y: Y, o: OR, r: R, d: D },
    )
    put(g, fx + 1, gy - 1, L)
  } else if (steam) {
    put(g, fx + 1 + (steam % 2), gy - 1 - (steam % 2), L)
  }
}
HELD.add('flamethrower')
HATLESS.add('error.flamethrower')

// Helper to draw clean diagonal/horizontal manga slash lines across the dark canvas.
const drawSlashLine = (g, x0, y0, x1, y1, core, aura) => {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 0 : i / steps
    const x = Math.round(x0 + (x1 - x0) * t)
    const y = Math.round(y0 + (y1 - y0) * t)
    if (aura) put(g, x, y + 1, aura)
    if (core) put(g, x, y, core)
  }
}

// 2) DONE.KATANA — 45-60 deg 3/4 Samurai Clawd:
// focus & thumb pop -> radiant unsheathe aura flash -> inverted anime impact flicker
// -> pitch-dark sequential razor slashes -> clean front-space *SHING!* sheathe.
PROPS.katana = (
  g,
  { bx = 1, sq = 0, eyes = 'open', legs = 'stand', pose = 'draw', blade = 0, aura = false, glint = false, flash = '', darkSlash = 0, click = false, petalY } = {},
) => {
  // Inverted / strobe impact flashes ("toàn phần khung nhấp nháy, tối lại").
  if (flash === 'invert') {
    box(g, 0, 0, W, 18, WT)
    // Crisp black 3/4 Clawd silhouette with headband tail mid-dash + diagonal slash cleave.
    box(g, 8, 9, 10, 7, K)
    put(g, 6, 10, K)
    put(g, 7, 9, K)
    box(g, 9, 16, 1, 2, K)
    box(g, 11, 16, 1, 2, K)
    box(g, 14, 16, 1, 2, K)
    box(g, 16, 16, 1, 2, K)
    put(g, 12, 11, WT)
    put(g, 16, 11, WT)
    drawSlashLine(g, 0, 14, 23, 2, K, BL)
    return
  }
  if (flash === 'strobe') {
    box(g, 0, 0, W, 18, K)
    box(g, 1, 3, W - 2, 1, WT)
    box(g, 3, 14, W - 6, 1, D)
    box(g, 11, 9, 10, 7, D)
    put(g, 9, 10, D)
    put(g, 10, 9, D)
    box(g, 12, 16, 1, 2, D)
    box(g, 14, 16, 1, 2, D)
    box(g, 17, 16, 1, 2, D)
    box(g, 19, 16, 1, 2, D)
    put(g, 15, 11, WT)
    put(g, 19, 11, WT)
    return
  }
  if (flash === 'snap') {
    box(g, 0, 0, W, 18, WT)
    drawSlashLine(g, 0, 15, 23, 2, BL, K)
    return
  }

  // Pitch-dark manga sequence: razor cuts appear one by one while previous scars fade.
  if (darkSlash > 0) {
    box(g, 0, 0, W, 18, K)
    // Crouched 3/4 dark samurai silhouette in lower right (`x=13..22`), crisp proportions.
    box(g, 13, 10, 9, 6, D)
    put(g, 11, 11, D)
    put(g, 12, 10, D)
    put(g, 14, 16, D)
    put(g, 16, 16, D)
    put(g, 19, 16, D)
    put(g, 21, 16, D)
    put(g, 17, 12, WT)
    put(g, 20, 12, Y)

    if (darkSlash === 1) {
      drawSlashLine(g, 0, 15, 22, 1, WT, BL)
      put(g, 22, 1, Y)
    } else if (darkSlash === 2) {
      drawSlashLine(g, 0, 15, 22, 1, BL, 0)
      drawSlashLine(g, 2, 1, 22, 13, WT, BL)
      box(g, 10, 7, 2, 2, Y)
    } else if (darkSlash === 3) {
      drawSlashLine(g, 0, 15, 22, 1, D, 0)
      drawSlashLine(g, 2, 1, 22, 13, BL, 0)
      drawSlashLine(g, 0, 6, 23, 6, WT, BL)
      put(g, 0, 6, WT)
      put(g, 23, 6, WT)
    } else if (darkSlash === 4) {
      drawSlashLine(g, 0, 6, 23, 6, BL, 0)
      drawSlashLine(g, 5, 16, 18, 0, WT, BL)
      drawSlashLine(g, 13, 0, 23, 9, WT, Y)
      put(g, 14, 5, WT)
      put(g, 16, 4, Y)
    } else if (darkSlash >= 5) {
      drawSlashLine(g, 5, 16, 18, 0, BL, 0)
      drawSlashLine(g, 0, 6, 23, 6, D, 0)
      drawSlashLine(g, 13, 0, 23, 9, D, 0)
    }

    if (darkSlash >= 4) {
      put(g, 4, darkSlash === 4 ? 3 : 5, PK)
      put(g, 19, darkSlash === 4 ? 4 : 6, PK)
      if (darkSlash >= 5) {
        put(g, 8, 10, PK)
        put(g, 22, 11, PK)
      }
    }
    return
  }

  // Radiant unsheathe aura star burst right as the katana snaps free!
  if (aura) {
    box(g, bx + 9, 1, 1, 16, BL)
    box(g, bx + 10, 3, 1, 12, WT)
    box(g, 0, 11, 23, 1, BL)
    box(g, 2, 12, 19, 1, WT)
    drawSlashLine(g, bx + 3, 4, bx + 16, 16, BL, 0)
    drawSlashLine(g, bx + 16, 4, bx + 3, 16, BL, 0)
  }

  draw34Clawd(g, { x: bx, y: BY, sq, lit: aura ? 'fire' : false, eyes, legs, headband: true })

  // Trailing red headband ribbon tail behind 3/4 Clawd.
  const hy = BY + sq
  if (bx > 0) put(g, bx - 1, hy + (sq ? 0 : 1), R)
  if (bx > 1) put(g, bx - 2, hy + 1, R)

  const wy = hy + (sq ? 5 : 6)
  if (pose === 'draw') {
    // Scabbard angled cleanly across his waist (`x = bx-1..bx+7`), tsuba + hilt on right front.
    box(g, Math.max(0, bx - 1), wy, 7, 1, K)
    put(g, bx + 6, wy, Y) // gold tsuba guard
    if (blade > 0) {
      box(g, bx + 7, wy, blade, 1, WT)
    }
    box(g, bx + 7 + blade, wy, 2, 1, D)
    box(g, bx + 5, wy - 1, 2, 2, B)
    if (glint) {
      put(g, bx + 6, wy - 1, WT)
      put(g, bx + 7, wy - 2, Y)
    }
  } else if (pose === 'unsheathe') {
    // Swept forward high diagonal katana flashing at apex of the aura!
    box(g, Math.max(0, bx - 1), wy, 7, 1, K)
    drawSlashLine(g, bx + 9, wy - 1, bx + 16, wy - 8, WT, BL)
    put(g, bx + 8, wy, Y)
    box(g, bx + 7, wy - 1, 2, 2, MB)
  } else if (pose === 'sheathe') {
    // Calm on right (`bx = 12`), scabbard held at front hip (`x = 12..19`) while steel blade
    // slides in cleanly across open left space (`x = 7..11`) -> crisp *CLICK!* clear of eyes.
    box(g, bx, wy, 8, 1, K)
    put(g, bx, wy, Y) // gold tsuba right at leading front edge (`x = 12`)
    if (blade > 0) {
      box(g, Math.max(0, bx - blade), wy, blade, 1, WT)
      put(g, Math.max(0, bx - blade - 1), wy, BL)
    }
    box(g, bx + 1, wy - 1, 2, 2, B)
    if (click) {
      put(g, bx, wy - 2, WT)
      put(g, bx - 1, wy - 1, Y)
      put(g, bx + 1, wy - 1, Y)
      put(g, bx, wy, WT)
      put(g, bx, wy + 1, Y)
    }
  }

  if (petalY !== undefined) {
    put(g, 3, petalY, PK)
    put(g, 22, Math.min(16, petalY + 2), PK)
    put(g, 8, Math.min(16, petalY + 3), PK)
  }
}
HELD.add('katana')
HATLESS.add('done.katana')

// 3) RUNNING.BAZOOKA — 45-60 deg 3/4 Clawd fires RPG rocket completely off-screen,
// gets slammed straight onto the floor and rolls backwards across the ground via
// momentum (no balloon float or shape warp), pancakes flat, then lifts his chin
// peeking 1-eye-closed / 1-eye-open right as the distant explosion wave arrives.
const drawGroundRoll = (g, bx, roll) => {
  if (roll === 1) {
    // 90 deg CCW on ground (`8x8`, y=10..17): face tilted up-left, eyes stacked vertically on left!
    box(g, bx, 10, 8, 6, B)
    box(g, bx, 16, 8, 2, S)
    box(g, bx + 1, 11, 2, 1, K)
    box(g, bx + 1, 14, 2, 1, K)
    // Tucked foot bumps neatly along right side (`col 7`).
    put(g, bx + 7, 10, S)
    put(g, bx + 7, 17, S)
  } else if (roll === 2) {
    // 180 deg upside-down on ground (`8x8`, y=10..17): back shaded top, tucked feet at top edge!
    box(g, bx, 10, 8, 2, S)
    box(g, bx, 12, 8, 6, B)
    box(g, bx + 2, 15, 1, 2, K)
    box(g, bx + 5, 15, 1, 2, K)
    put(g, bx + 1, 9, S)
    put(g, bx + 6, 9, B)
  } else if (roll === 3) {
    // 270 deg on ground (`8x8`, y=10..17): eyes rotated onto front/right face!
    box(g, bx, 10, 8, 2, S)
    box(g, bx, 12, 8, 6, B)
    box(g, bx + 5, 11, 2, 1, K)
    box(g, bx + 5, 14, 2, 1, K)
    put(g, bx, 10, S)
    put(g, bx, 17, S)
  } else if (roll === 4) {
    // Final 360 deg ground skid (`9x7`, y=11..17) flattening forward onto belly!
    box(g, bx, 11, 2, 7, S)
    box(g, bx + 2, 11, 7, 7, B)
    put(g, bx + 3, 13, K)
    put(g, bx + 4, 14, K)
    put(g, bx + 7, 13, K)
    put(g, bx + 6, 14, K)
  }
}

const drawSplatClawd = (g, bx, splatMode, lit, eyes) => {
  // Pure pitch-black silhouette inside peak white-out shockwave (`lit === 'black'`).
  if (lit === 'black') {
    box(g, bx, 12, 10, 6, K)
    put(g, Math.max(0, bx - 1), 16, K)
    put(g, Math.max(0, bx - 1), 17, K)
    return
  }

  const backC = lit === 'charred' ? K : lit === 'dim' ? K : lit === 'boom' ? D : lit ? DR : S
  const midC = lit === 'charred' ? D : lit === 'dim' ? D : lit === 'boom' ? S : B
  const rimC = lit === 'charred' ? G : lit === 'dim' ? G : lit ? MB : B

  if (splatMode === 'flat') {
    box(g, bx, 13, 2, 5, backC)
    box(g, bx + 2, 13, 8, 5, midC)
    box(g, bx + 3, 15, 2, 1, K)
    box(g, bx + 7, 15, 2, 1, K)
    return
  }

  // Chest/chin propped up (`10x6`, y=12..17) preserving Clawd's clean rectangular form.
  box(g, bx, 12, 2, 6, backC)
  box(g, bx + 2, 12, 6, 6, midC)
  box(g, bx + 8, 12, 2, 6, rimC)
  if (lit === 'dim') {
    box(g, bx + 9, 12, 1, 6, WT)
    put(g, bx + 3, 14, L)
    put(g, bx + 4, 14, L)
    box(g, bx + 7, 13, 1, 2, WT)
    return
  }
  if (lit === 'charred') {
    // Stunned blinking white eyes on soot-darkened face!
    box(g, bx + 3, 13, 2, 2, WT)
    box(g, bx + 7, 13, 2, 2, WT)
    put(g, bx + 4, 14, K)
    put(g, bx + 8, 14, K)
    return
  }
  if (lit) box(g, bx, 12, 5, 1, lit === 'boom' ? D : DR)
  if (lit === 'fire' || lit === 'boom') {
    put(g, bx + 9, 12, Y)
    put(g, bx + 9, 17, Y)
    if (lit === 'boom') put(g, bx + 9, 13, WT)
  }

  if (eyes === 'peekUp') {
    box(g, bx + 3, 14, 2, 1, K)
    box(g, bx + 7, 13, 2, 2, K)
    put(g, bx + 8, 13, WT)
  } else if (eyes === 'wink') {
    box(g, bx + 3, 14, 2, 1, K)
    put(g, bx + 6, 14, K)
    put(g, bx + 7, 13, K)
    put(g, bx + 8, 14, K)
  }
}

const drawNuclearSky = (g, phase) => {
  // Huge-radius distant horizon light & shockwave wall centered far off-screen
  // (`cx = 40`) so wavefronts curve gently (~2px across 18 rows) instead of tight circles.
  const cx = 40
  const cy = 11
  for (let y = 0; y < 18; y++) {
    for (let x = 0; x < W; x++) {
      const d = Math.hypot(cx - x, (cy - y) * 0.85)
      if (phase === 1) {
        if (d < 18) put(g, x, y, WT)
        else if (d < 19.5) put(g, x, y, Y)
        else if (d < 21.5) put(g, x, y, OR)
        else if (d < 23.5) put(g, x, y, DR)
      } else if (phase === 2) {
        if (d < 21) put(g, x, y, WT)
        else if (d < 23.5) put(g, x, y, Y)
        else if (d < 25.5) put(g, x, y, OR)
        else if (d < 27.5) put(g, x, y, R)
        else if (d < 29.5) put(g, x, y, DR)
      } else if (phase === 3) {
        if (d < 29) put(g, x, y, WT)
        else if (d < 31.5) put(g, x, y, Y)
        else if (d < 34) put(g, x, y, OR)
        else if (d < 36) put(g, x, y, R)
        else if (d < 38) put(g, x, y, DR)
      } else if (phase === 4) {
        if (d < 39) put(g, x, y, WT)
        else if (d < 42) put(g, x, y, Y)
        else put(g, x, y, OR)
      } else if (phase === 5) {
        if (d < 20) put(g, x, y, OR)
        else if (d < 23) put(g, x, y, R)
        else if (d < 26) put(g, x, y, DR)
      }
    }
  }

  if (phase === 2) {
    // Broad gently-bowed leading shockwave crescent (`WT` + `BL`) sweeping leftward.
    for (let y = 0; y < 18; y++) {
      const rx = Math.round(13 + Math.pow((y - 10) / 10, 2) * 2.5)
      if (rx >= 0 && rx < W) {
        put(g, rx, y, WT)
        if (rx + 1 < W) put(g, rx + 1, y, BL)
      }
    }
  } else if (phase === 3) {
    // Broad distant Mach wave crest (`Y`/`WT`/`BL`) + kicked ground grit slamming past Clawd.
    for (let y = 0; y < 18; y++) {
      const sx = Math.round(7 + Math.pow((y - 10) / 10, 2) * 2.5)
      if (sx >= 0 && sx < W) {
        put(g, sx, y, WT)
        if (sx + 1 < W) put(g, sx + 1, y, BL)
        if (sx - 1 >= 0) put(g, sx - 1, y, Y)
      }
    }
    put(g, 5, 17, OR)
    put(g, 6, 16, Y)
    put(g, 11, 16, Y)
    put(g, 12, 17, OR)
  } else if (phase === 4) {
    box(g, 1, 3, 6, 1, Y)
    box(g, 10, 5, 7, 1, BL)
    box(g, 2, 8, 8, 1, OR)
    box(g, 13, 10, 8, 1, Y)
    box(g, 12, 15, 9, 1, BL)
    put(g, 0, 16, Y)
  } else if (phase === 5) {
    put(g, 21, 6, Y)
    put(g, 19, 11, OR)
    put(g, 22, 15, Y)
  }
}

PROPS.bazooka = (
  g,
  { bx = 8, y = BY, sq = 0, roll = 0, splat = '', lit = false, eyes = 'open', legs = 'stand', tube = 'shoulder', warhead = true, blast = false, rocketX, skyLight = 0, boom = 0, dust = 0 } = {},
) => {
  if (skyLight > 0) drawNuclearSky(g, skyLight)

  if (roll > 0) {
    drawGroundRoll(g, bx, roll)
  } else if (splat) {
    drawSplatClawd(g, bx, splat, lit, eyes)
  } else {
    draw34Clawd(g, { x: bx, y, sq, lit, eyes, legs })
  }

  if (tube === 'shoulder') {
    const tx = bx - 3
    const ty = y + sq - 2
    box(g, tx, ty, 2, 3, D)
    box(g, tx + 2, ty, 9, 2, GR)
    box(g, tx + 2, ty + 2, 9, 1, D)
    put(g, tx + 9, ty - 1, Y)
    box(g, bx + 4, ty + 2, 2, 2, lit ? MB : B)
    if (warhead) {
      box(g, tx + 11, ty + 1, 2, 1, L)
      box(g, tx + 12, ty, 2, 3, R)
      put(g, tx + 14, ty + 1, R)
    }
    if (blast) {
      put(g, tx + 11, ty + 1, WT)
      put(g, tx + 12, ty, Y)
      put(g, tx + 12, ty + 2, Y)
      art(
        g,
        0,
        ty - 2,
        [
          'rr...',
          'oorw.',
          'yoorw',
          'yyorw',
          'yoorw',
          'oorw.',
          'rr...',
        ],
        { w: WT, y: Y, o: OR, r: R },
      )
    }
  } else if (tube === 'withClawd') {
    // Still clutching the launcher across himself as knockback slams him backward!
    drawSlashLine(g, bx - 1, 13, bx + 6, 8, GR, D)
    box(g, bx - 2, 13, 2, 2, D)
    box(g, bx + 2, 11, 2, 2, B)
  } else if (tube === 'flyLeft') {
    // Hit dirt -> launcher whips backward & exits off the far-left edge!
    box(g, 0, 12, 3, 2, GR)
    box(g, 0, 14, 3, 1, D)
    put(g, 3, 12, G)
  } else if (tube === 'pullLeft') {
    // Reaches back left edge to hoist the RPG back up onto shoulder.
    box(g, 0, 12, 5, 2, GR)
    box(g, 0, 14, 5, 1, D)
    box(g, bx, 12, 2, 2, B)
  }

  // Speeding rocket ONLY on firing / exit beat before tumbling!
  if (rocketX !== undefined && rocketX < W) {
    box(g, rocketX, 6, 3, 2, WT)
    if (rocketX + 3 < W) {
      put(g, rocketX + 3, 6, R)
      put(g, rocketX + 3, 7, R)
    }
    if (rocketX - 1 >= 0) put(g, rocketX - 1, 6, Y)
    if (rocketX - 2 >= 0) put(g, rocketX - 2, 7, L)
  }

  // Ground dirt & rolling dust clouds (no anime speed-lines!).
  if (dust === 1) {
    // Dirt kicking up behind knockback launch onto floor.
    box(g, bx + 8, 16, 2, 2, G)
    put(g, bx + 9, 15, L)
    put(g, bx + 11, 17, BR)
  } else if (dust === 2) {
    // Heavy ground impact dirt burst as Clawd hits floor & gun flies off!
    box(g, bx + 7, 15, 3, 3, G)
    put(g, bx + 6, 14, L)
    put(g, bx + 8, 14, L)
    put(g, bx + 10, 16, L)
    put(g, bx + 11, 17, BR)
  } else if (dust === 3) {
    // Rolling skid dirt tumbling off the floor.
    box(g, bx + 8, 16, 2, 2, L)
    put(g, bx + 7, 15, G)
    put(g, bx + 10, 17, G)
  } else if (dust === 4) {
    // Pancake belly-slam dirt puffs kicking both sides.
    put(g, 0, 16, L)
    put(g, 10, 16, L)
    put(g, 11, 17, G)
  }

  // DISTANT RIGHT-EDGE HORIZON EXPLOSION (`x = 17..23`), smaller horizon scale
  // so it looks FAR AWAY, with shockwave wind skimming left toward Clawd!
  if (boom === 1) {
    art(
      g,
      19,
      6,
      [
        '..www',
        '.ywww',
        'yywww',
        'yywww',
        '.yyww',
        '..yww',
        '..yow',
        '.yoor',
        'ooorr',
      ],
      { w: WT, y: Y, o: OR, r: R },
    )
    put(g, 18, 9, WT)
    put(g, 17, 13, Y)
  } else if (boom === 2) {
    art(
      g,
      17,
      4,
      [
        '..yyyww',
        '.yoowww',
        'rooorww',
        'rroorrw',
        '.rrryyw',
        '...yyoo',
        '...yyow',
        '..yooor',
        '..ooorr',
        '.ooorrr',
        'rrrrrr.',
      ],
      { w: WT, y: Y, o: OR, r: R },
    )
    // Shockwave gust sweeping left across ground (`x = 12..15`).
    put(g, 15, 16, Y)
    put(g, 14, 17, OR)
    put(g, 12, 15, L)
  } else if (boom === 3) {
    art(
      g,
      17,
      3,
      [
        '..dddd.',
        '.doorrd',
        'drrorrd',
        'ddrrord',
        '.dddrrd',
        '...yor.',
        '..ryor.',
        '..roorr',
        '..drord',
        '.ddrorr',
        '.ddddrd',
      ],
      { y: Y, o: OR, r: R, d: D },
    )
    put(g, 15, 17, OR)
    put(g, 11, 14, L)
  } else if (boom === 4) {
    art(
      g,
      18,
      3,
      [
        '.ggddd',
        'gddrrd',
        'gdrrrd',
        '.gddd.',
        '..drd.',
        '..drd.',
        '..gdd.',
        '..gdg.',
        '.ggdg.',
        '.dddd.',
      ],
      { r: R, d: D, g: G },
    )
  } else if (boom === 5) {
    // Wispy embers & faint smoke tendrils drifting on right horizon.
    put(g, 20, 7, L)
    put(g, 22, 9, G)
    put(g, 21, 11, G)
    put(g, 23, 13, D)
    put(g, 22, 15, OR)
    put(g, 20, 16, G)
  }
}
HELD.add('bazooka')
HATLESS.add('running.bazooka')

// 4) IDLE.YOGA — Pure boxy Clawd yoga comedy: calm deep breath -> lowers into wide splits
// trying hard to grab his splayed feet -> snaps & flips headfirst into an accidental
// no-hands Headstand (`clawdFlipped`, arms mid-air, all 4 legs straight UP!).
const YOGA_MAP = { B, K, W: WT, L }

const YOGA_POSES = {
  // Frame 3: lowers onto mat starting wide splits, arms reaching outward, >.< strain.
  split1: [
    '........................',
    '........................',
    '......BBBBBBBBBBBB......',
    '......BBBBBBBBBBBB......',
    '......BBKBBBBBBKBB......',
    '......BBKBBBBBBKBB......',
    '....BBBBBBBBBBBBBBBB....',
    '....BBBBBBBBBBBBBBBB....',
    '......BBBBBBBBBBBB......',
    '....BBBB..B..B..BBBB....',
  ],
  // Frames 4-5: wide splits flat along the cyan mat, arms reaching down toward splayed feet.
  split2: [
    '........................',
    '........................',
    '......BBBBBBBBBBBB......',
    '......BKBBBBBBBBKB......',
    '......BBKBBBBBBKBB......',
    '......BKBBBBBBBBKB......',
    '....BBBBBBBBBBBBBBBB....',
    '....BBBBBBBBBBBBBBBB....',
    '......BBBBBBBBBBBB......',
    '....BBBB..B..B..BBBB....',
  ],
  // Frames 6-7: MAX splits stretch — arms reach all the way down to clutch splayed feet!
  split3: [
    '........................',
    '........................',
    '......BBBBBBBBBBBB......',
    '......BKBBBBBBBBKB......',
    '......BBKBBBBBBKBB......',
    '......BKBBBBBBBBKB......',
    '......BBBBBBBBBBBB......',
    '....BBBBBBBBBBBBBBBB....',
    '....BBBBBBBBBBBBBBBB....',
    '....BBBB..B..B..BBBB....',
  ],
  // Frame 8: *SNAP!* Springs up flipping inverted mid-air, 4 legs straight up, arms tucked mid-body!
  flop1: [
    '.......B.B....B.B.......',
    '.......B.B....B.B.......',
    '......BBBBBBBBBBBB......',
    '......BBBBBBBBBBBB......',
    '....BBBBBBBBBBBBBBBB....',
    '....BBBBBBBBBBBBBBBB....',
    '......BBKBBBBBBKBB......',
    '......BBKBBBBBBKBB......',
    '......BBBBBBBBBBBB......',
    '.......W........W.......',
  ],
  // Frame 9: slams cleanly crown-first onto cyan mat, all 4 legs straight up, NO hands on ground!
  flop2: [
    '........................',
    '.......B.B....B.B.......',
    '.......B.B....B.B.......',
    '......BBBBBBBBBBBB......',
    '......BBBBBBBBBBBB......',
    '....BBBBBBBBBBBBBBBB....',
    '....BBBBBBBBBBBBBBBB....',
    '......BBKBBBBBBKBB......',
    '......BBKBBBBBBKBB......',
    '.....LBBBBBBBBBBBBL.....',
  ],
}

PROPS.yoga = (
  g,
  {
    pose = 'mat',
    dx = 0,
    sweat = 0,
    alert = false,
    dizzy = 0,
    sparkle = 0,
    breath = false,
    thud = false,
  } = {},
) => {
  // Calm cyan yoga mat along floor (`y = 17`) with rolled bolster on left (`x = 2..3`).
  box(g, 4, 17, 16, 1, BL)
  box(g, 2, 16, 2, 2, NV)
  put(g, 2, 16, BL)

  if (breath) {
    put(g, 5, 5, L)
    put(g, 18, 5, L)
  }

  const rows = YOGA_POSES[pose]
  if (rows) art(g, dx, pose === 'flop1' ? 4 : 7, rows, YOGA_MAP)

  if (sweat >= 1) {
    put(g, 3 + dx, 10, BL)
    put(g, 20 + dx, 10, BL)
  }
  if (sweat >= 2) {
    put(g, 2 + dx, 12, BL)
    put(g, 21 + dx, 12, BL)
  }
  if (sweat >= 3) {
    put(g, 1 + dx, 14, BL)
    put(g, 22 + dx, 14, BL)
  }
  if (alert) glyph(g, '!', 20, 4, WT)
  if (thud) {
    put(g, 3, 16, L); put(g, 4, 15, WT)
    put(g, 19, 15, WT); put(g, 20, 16, L)
  }
  if (dizzy === 1) {
    put(g, 7, 4, Y); put(g, 16, 5, WT)
  } else if (dizzy === 2) {
    put(g, 11, 4, WT); put(g, 18, 5, Y)
  }
  if (sparkle === 1) {
    put(g, 4, 7, Y); put(g, 19, 8, WT); put(g, 12, 3, Y)
  } else if (sparkle === 2) {
    put(g, 5, 8, WT); put(g, 18, 7, Y); put(g, 12, 4, WT)
  }
}
HATLESS.add('idle.yoga')

Object.assign(ANIMS, {  // Error Flamethrower: 45-60 deg 3/4 Clawd roasts green bug with huge napalm wall,
  // smugly grins while an ember ignites his crown, then leaps sky-high in buggy-eyed shock!
  'error.flamethrower': {
    ms: 120,
    frames: [
      { hide: true, props: [['flamethrower', { bx: 2, eyes: 'open', bugX: 21, bugState: 'crawl' }]] },
      { hide: true, props: [['flamethrower', { bx: 2, eyes: 'open', bugX: 20, bugState: 'crawl' }]] },
      { hide: true, props: [['flamethrower', { bx: 2, eyes: 'fierce', bugX: 19, bugState: 'panic' }]] },
      { hide: true, props: [['flamethrower', { bx: 2, sq: 1, lit: 'fire', eyes: 'wince', fire: 1, bugX: 20, bugState: 'panic' }]] },
      ...loop(7, n => ({
        hide: true,
        props: [[
          'flamethrower',
          {
            bx: n % 2 ? 1 : 2,
            sq: 1,
            lit: 'fire',
            eyes: 'wince',
            fire: 2 + (n % 4),
            bugX: 20,
            bugState: n < 4 ? 'panic' : 'toast',
          },
        ]],
      })),
      { hide: true, props: [['flamethrower', { bx: 2, lit: 'warm', eyes: 'open', fire: 6, bugX: 20, bugState: 'ash', steam: 1 }]] },
      // Thinks the job is totally done: smug grin & relieved sigh while ash smokes cleanly.
      { hide: true, props: [['flamethrower', { bx: 2, eyes: 'happy', bugX: 20, bugState: 'ash', steam: 2 }]] },
      { hide: true, props: [['flamethrower', { bx: 2, eyes: 'closed', bugX: 20, bugState: 'ash', steam: 3 }]] },
      // Suddenly his own crown catches fire (`headFire: 1 -> 2`)!
      { hide: true, props: [['flamethrower', { bx: 2, eyes: 'wink', headFire: 1, bugX: 20, bugState: 'ash', steam: 4 }]] },
      { hide: true, props: [['flamethrower', { bx: 2, eyes: 'wide', headFire: 2, bugX: 20, bugState: 'ash', steam: 5 }]] },
      // GIANT STARTLED JUMP + BUGGED-OUT SHOCK EYES (`!`)!
      { hide: true, props: [['flamethrower', { bx: 2, dy: -3, legs: 'tuck', eyes: 'shock', headFire: 3, alert: true, bugX: 20, bugState: 'ash', steam: 1 }]] },
      { hide: true, props: [['flamethrower', { bx: 1, dy: -2, legs: 'tuck', eyes: 'shock', headFire: 4, alert: true, bugX: 20, bugState: 'ash', steam: 2 }]] },
      // Drops back to floor with a heavy thud & singed smoking crown!
      { hide: true, props: [['flamethrower', { bx: 2, sq: 1, eyes: 'shock', headSmoke: 1, bugX: 20, bugState: 'ash', steam: 3 }]] },
      { hide: true, props: [['flamethrower', { bx: 2, eyes: 'wince', headSmoke: 2, bugX: 22, bugState: 'crawl' }]] },
    ],
  },
  // Done Katana: 45-60 deg 3/4 samurai crouch -> thumb pop glint -> radiant
  // unsheathe aura -> inverted impact strobe -> pitch-dark sequential slashes -> *SHING!* sheathe.
  'done.katana': {
    ms: 115,
    frames: [
      { hide: true, props: [['katana', { bx: 1, eyes: 'open', pose: 'draw' }]] },
      { hide: true, props: [['katana', { bx: 1, sq: 1, eyes: 'closed', pose: 'draw' }]] },
      { hide: true, props: [['katana', { bx: 1, sq: 1, eyes: 'fierce', pose: 'draw', blade: 2, glint: true }]] },
      { hide: true, props: [['katana', { bx: 3, sq: 1, eyes: 'fierce', legs: 'lunge', pose: 'unsheathe', aura: true }]] },
      { hide: true, props: [['katana', { flash: 'invert' }]] },
      { hide: true, props: [['katana', { flash: 'strobe' }]] },
      { hide: true, props: [['katana', { darkSlash: 1 }]] },
      { hide: true, props: [['katana', { darkSlash: 2 }]] },
      { hide: true, props: [['katana', { darkSlash: 3 }]] },
      { hide: true, props: [['katana', { darkSlash: 4 }]] },
      { hide: true, props: [['katana', { darkSlash: 5 }]] },
      { hide: true, props: [['katana', { flash: 'snap' }]] },
      { hide: true, props: [['katana', { bx: 12, eyes: 'closed', pose: 'sheathe', blade: 5, petalY: 4 }]] },
      { hide: true, props: [['katana', { bx: 12, eyes: 'closed', pose: 'sheathe', blade: 2, petalY: 7 }]] },
      { hide: true, props: [['katana', { bx: 12, eyes: 'wink', pose: 'sheathe', blade: 0, click: true, petalY: 10 }]] },
      { hide: true, props: [['katana', { bx: 12, eyes: 'happy', pose: 'sheathe', blade: 0, click: true, petalY: 12 }]] },
      { hide: true, props: [['katana', { bx: 12, eyes: 'happy', pose: 'sheathe', blade: 0, petalY: 14 }]] },
      { hide: true, props: [['katana', { bx: 8, eyes: 'open', legs: 'walkA', pose: 'draw' }]] },
      { hide: true, props: [['katana', { bx: 4, eyes: 'open', legs: 'walkB', pose: 'draw' }]] },
      { hide: true, props: [['katana', { bx: 1, eyes: 'open', pose: 'draw' }]] },
    ],
  },
  // Running Bazooka: 45-60 deg 3/4 Clawd fires RPG rocket completely off-screen ->
  // gets knocked straight down onto the ground & rolls across the floor via inertia ->
  // pancakes flat -> lifts face 1-eye-closed/1-eye-open right as the distant blast wave arrives.
  'running.bazooka': {
    ms: 110,
    frames: [
      { hide: true, props: [['bazooka', { bx: 8, eyes: 'open', tube: 'shoulder', warhead: true }]] },
      { hide: true, props: [['bazooka', { bx: 8, sq: 1, eyes: 'fierce', tube: 'shoulder', warhead: true }]] },
      // Fires: big rear backblast + rocket exits right!
      { hide: true, props: [['bazooka', { bx: 7, y: 8, sq: 1, eyes: 'wince', legs: 'tuck', tube: 'shoulder', warhead: false, blast: true, rocketX: 20 }]] },
      // Knocked back onto dirt clutching launcher -> hits dirt & launcher flies off left edge!
      { hide: true, props: [['bazooka', { bx: 5, roll: 1, tube: 'withClawd', dust: 1 }]] },
      { hide: true, props: [['bazooka', { bx: 3, roll: 2, tube: 'flyLeft', dust: 2 }]] },
      { hide: true, props: [['bazooka', { bx: 2, roll: 3, tube: 'none', dust: 3 }]] },
      { hide: true, props: [['bazooka', { bx: 1, roll: 4, tube: 'none', dust: 3 }]] },
      { hide: true, props: [['bazooka', { bx: 1, roll: 2, tube: 'none', dust: 1 }]] },
      // Pancakes flat on dirt -> lifts chin peeking -> quiet dark beat!
      { hide: true, props: [['bazooka', { bx: 1, splat: 'flat', tube: 'none', dust: 4 }]] },
      { hide: true, props: [['bazooka', { bx: 1, splat: 'lift', eyes: 'peekUp', tube: 'none' }]] },
      // Cinematic nuclear horizon flash: dim glow right -> swelling flash -> blinding white-out
      // overtaking the sky as Clawd darkens into a crisp black silhouette in the shockwave!
      { hide: true, props: [['bazooka', { bx: 1, splat: 'lift', eyes: 'peekUp', tube: 'none', skyLight: 1 }]] },
      { hide: true, props: [['bazooka', { bx: 1, splat: 'lift', lit: 'boom', eyes: 'peekUp', tube: 'none', skyLight: 2 }]] },
      { hide: true, props: [['bazooka', { bx: 1, splat: 'lift', lit: 'dim', eyes: 'peekUp', tube: 'none', skyLight: 3 }]] },
      { hide: true, props: [['bazooka', { bx: 1, splat: 'lift', lit: 'black', tube: 'none', skyLight: 4 }]] },
      { hide: true, props: [['bazooka', { bx: 1, splat: 'lift', lit: 'charred', tube: 'none', skyLight: 5 }]] },
      // Sky settles dark with lingering distant smoke, Clawd shakes clean -> pulls RPG back!
      { hide: true, props: [['bazooka', { bx: 1, splat: 'lift', eyes: 'wink', tube: 'none', boom: 5 }]] },
      { hide: true, props: [['bazooka', { bx: 2, y: 8, sq: 1, eyes: 'happy', tube: 'pullLeft' }]] },
      { hide: true, props: [['bazooka', { bx: 5, y: 8, eyes: 'open', legs: 'walkA', tube: 'shoulder', warhead: true }]] },
      { hide: true, props: [['bazooka', { bx: 8, y: 8, eyes: 'open', tube: 'shoulder', warhead: true }]] },
    ],
  },
  // Idle Yoga: calm inhale -> kneeling backbend reaching both arms for rear feet ->
  // grip slips -> flops nose-first into a no-hands upside-down Headstand (`clawdFlipped`)!
  'idle.yoga': {
    ms: 125,
    frames: [
      { armL: 'rest', armR: 'rest', eyes: 'open', props: [['yoga', {}]] },
      { breathe: 1, armL: 'up', armR: 'up', eyes: 'closed', props: [['yoga', { breath: true }]] },
      { squash: 1, armL: 'mid', armR: 'mid', eyes: 'closed', props: [['yoga', {}]] },
      { hide: true, props: [['yoga', { pose: 'split1', sweat: 1 }]] },
      { hide: true, props: [['yoga', { pose: 'split2', sweat: 1 }]] },
      { hide: true, props: [['yoga', { pose: 'split2', dx: 1, sweat: 2 }]] },
      { hide: true, props: [['yoga', { pose: 'split3', sweat: 3 }]] },
      { hide: true, props: [['yoga', { pose: 'split3', dx: -1, sweat: 3, alert: true }]] },
      // Snap! Flips cleanly headfirst toward crown with NO hands bracing!
      { hide: true, props: [['yoga', { pose: 'flop1' }]] },
      { hide: true, props: [['yoga', { pose: 'flop2' }]] },
      // THUD! No-hands Headstand (`armL/R: 'rest'` stays mid-air off mat, 4 legs straight UP!)
      { flip: true, squash: 1, dy: -1, armL: 'rest', armR: 'rest', eyes: 'wince', props: [['yoga', { thud: true }]] },
      { flip: true, dy: -1, dx: -1, armL: 'down', armR: 'down', eyes: 'x', props: [['yoga', { dizzy: 1 }]] },
      { flip: true, dy: -1, dx: 1, armL: 'rest', armR: 'rest', eyes: 'wide', props: [['yoga', { dizzy: 2 }]] },
      // Realizes he nailed a no-hands Headstand -> proud zen vibes!
      { flip: true, dy: -1, armL: 'rest', armR: 'rest', eyes: 'happy', props: [['yoga', { sparkle: 1 }]] },
      { flip: true, dy: -1, armL: 'rest', armR: 'rest', eyes: 'happy', props: [['yoga', { sparkle: 2 }]] },
      { flip: true, dy: -1, armL: 'rest', armR: 'rest', eyes: 'happy', props: [['yoga', { sparkle: 1 }]] },
      { flip: true, dy: -1, armL: 'rest', armR: 'rest', eyes: 'wink', props: [['yoga', { breath: true }]] },
      // Drops upright back onto mat cleanly & bows ready to loop:
      { lie: 1, eyes: 'wince', props: [['yoga', {}]] },
      { squash: 1, armL: 'mid', armR: 'mid', eyes: 'happy', props: [['yoga', {}]] },
      { armL: 'rest', armR: 'rest', eyes: 'wink', props: [['yoga', {}]] },
      { armL: 'rest', armR: 'rest', eyes: 'open', props: [['yoga', {}]] },
      { armL: 'rest', armR: 'rest', eyes: 'open', props: [['yoga', {}]] },
    ],
  },
})

// 5) DELEGATING.BUNSHIN — Midnight-indigo Shinobi Clawd (`NJ_D`/`NJ`/`NJ_L` full-body cowl +
// suit so only a narrow orange `B` eye slit shows, accented with a slim crimson scarf & steel
// hitai-ate): hand seals -> smoke poof -> Boss + 2 identical mini Ninja clones running a scroll
// & shuriken relay -> *KAI!* dismisses clones cleanly back into smoke.
const NJ_D = PALETTE.push('#26324B') - 1 // shinobi midnight shadow
const NJ = PALETTE.push('#3A4D73') - 1 // shinobi indigo suit
const NJ_L = PALETTE.push('#556E9E') - 1 // shinobi 3/4 rim highlight

const drawNinjaEyes = (g, ex0, ex1, ey, kind) => {
  switch (kind) {
    case 'closed':
      box(g, ex0, ey + 1, 2, 1, K)
      box(g, ex1 - 1, ey + 1, 2, 1, K)
      break
    case 'fierce':
      box(g, ex0, ey, 1, 2, K)
      put(g, ex0 + 1, ey, K)
      box(g, ex1, ey, 1, 2, K)
      put(g, ex1 - 1, ey, K)
      break
    case 'left':
      box(g, ex0 - 1, ey, 1, 2, K)
      box(g, ex1 - 1, ey, 1, 2, K)
      break
    case 'right':
      box(g, ex0 + 1, ey, 1, 2, K)
      box(g, ex1 + 1, ey, 1, 2, K)
      break
    case 'upleft':
      box(g, ex0 - 1, ey, 1, 1, K)
      box(g, ex1 - 1, ey, 1, 1, K)
      break
    case 'upright':
      box(g, ex0 + 1, ey, 1, 1, K)
      box(g, ex1 + 1, ey, 1, 1, K)
      break
    case 'happy':
      put(g, ex0 - 1, ey + 1, K)
      put(g, ex0, ey, K)
      put(g, ex0 + 1, ey + 1, K)
      put(g, ex1 - 1, ey + 1, K)
      put(g, ex1, ey, K)
      put(g, ex1 + 1, ey + 1, K)
      break
    case 'wink':
      box(g, ex0, ey, 1, 2, K)
      box(g, ex1 - 1, ey + 1, 2, 1, K)
      break
    default:
      box(g, ex0, ey, 1, 2, K)
      box(g, ex1, ey, 1, 2, K)
  }
}

const drawNinjaClawd = (
  g,
  { bx = 7, sq = 0, eyes = 'open', arms = 'rest', scarf = 0, glint = false, chakra = 0, compactScarf = false } = {},
) => {
  const bw = 10
  const bh = BODY_H - sq
  const by = BY + sq

  // Four shinobi-clad legs grounded at row 18 (`NJ_D`/`NJ` + `D` tabi).
  for (const [i, off] of [1, 3, 6, 8].entries()) {
    const c = i < 2 ? NJ_D : off >= 8 ? NJ_L : NJ
    put(g, bx + off, by + bh, c)
    put(g, bx + off, GROUND - 1, D)
  }

  // Monolithic 3/4 cel-shaded shinobi suit (`NJ_D` back plane, `NJ` torso, `NJ_L` leading edge).
  box(g, bx, by, 2, bh, NJ_D)
  box(g, bx + 2, by, 6, bh, NJ)
  box(g, bx + 8, by, 2, bh, NJ_L)

  // Steel hitai-ate headband plate (`L`/`WT`) centered on forehead (`by + 1`).
  box(g, bx + 4, by + 1, 3, 1, L)
  put(g, bx + 5, by + 1, WT)
  if (glint) {
    put(g, bx + 5, by, WT)
    put(g, bx + 6, by - 1, Y)
  }

  // Narrow eye slit (`bx + 3 .. bx + 8`) exposing only Clawd's eyes inside the full hood!
  const ey = by + 2
  const slitH = sq > 0 ? 1 : 2
  box(g, bx + 3, ey, 6, slitH, B)
  put(g, bx + 3, ey, S)
  if (slitH === 2) put(g, bx + 3, ey + 1, S)
  if (slitH === 1) {
    // 1-row slit during crouch/focus: crisp dark eyes or fierce brow glint.
    if (eyes === 'closed') {
      box(g, bx + 4, ey, 2, 1, K)
      box(g, bx + 7, ey, 2, 1, K)
    } else {
      put(g, bx + 4, ey, K)
      put(g, bx + 7, ey, K)
      if (eyes === 'fierce') {
        put(g, bx + 5, ey, S)
        put(g, bx + 6, ey, S)
      }
    }
  } else {
    drawNinjaEyes(g, bx + 4, bx + 7, ey, eyes)
  }

  // Slim 1-px crimson neck scarf (`DR`/`R`) + fluttering tail behind left shoulder.
  const sy = by + 4
  box(g, bx, sy, 2, 1, DR)
  box(g, bx + 2, sy, 6, 1, R)
  box(g, bx + 8, sy, 2, 1, R)
  put(g, bx - 1, sy + (scarf ? 0 : 1), R)
  if (!compactScarf) {
    put(g, bx - 2, sy + (scarf ? 1 : 2), R)
    put(g, bx - 3, sy + (scarf ? 2 : 1), DR)
  }

  // Subtle dark belt sash (`D`) on lower tunic.
  const ty = by + bh - 2
  box(g, bx + 2, ty, 6, 1, D)
  put(g, bx + 8, ty, NJ_D)

  // Shinobi-clad arms (`NJ_D`/`NJ` sleeves, `D` wrist wraps).
  if (arms === 'seal') {
    box(g, bx + 2, sy + 1, 2, 2, NJ_L)
    box(g, bx + 6, sy + 1, 2, 2, NJ_L)
    put(g, bx + 4, sy + 1, B)
    put(g, bx + 5, sy + 1, B)
  } else if (arms === 'cross') {
    box(g, bx + 2, sy + 1, 3, 1, NJ_L)
    box(g, bx + 6, sy + 1, 3, 1, NJ_D)
  } else if (arms === 'pointL') {
    box(g, bx, by - 1, 2, 2, NJ_L)
    put(g, bx, by - 1, D)
    box(g, bx + bw, sy, 1, 2, NJ_L)
  } else if (arms === 'pointR') {
    box(g, bx - 1, sy, 1, 2, NJ_D)
    box(g, bx + bw - 2, by - 1, 2, 2, NJ_L)
    put(g, bx + bw - 1, by - 1, D)
  } else if (arms === 'kai') {
    box(g, bx - 1, by - 1, 2, 2, NJ_L)
    put(g, bx - 1, by - 1, D)
    box(g, bx + bw - 1, by - 1, 2, 2, NJ_L)
    put(g, bx + bw, by - 1, D)
  } else {
    box(g, bx - 1, sy, 1, 2, NJ_D)
    box(g, bx + bw, sy, 1, 2, NJ_L)
  }

  // Chakra burst sparks around hands (seal) or overhead (kai release).
  const cy = arms === 'kai' ? by - 2 : sy - 1
  if (chakra === 1) {
    put(g, bx + 4, cy, BL)
    put(g, bx + 5, cy, AU)
  } else if (chakra === 2) {
    put(g, bx + 3, cy, BL)
    put(g, bx + 4, cy - 1, WT)
    put(g, bx + 6, cy - 1, AU)
    put(g, bx + 7, cy, BL)
    put(g, bx + 5, by - 2, AU)
  }
}

const drawMiniNinja = (g, x, { pose = 'stand', dir = 'R', scroll = false, scarf = 0 } = {}) => {
  const y = pose === 'hop' ? 10 : 11
  // Full-body shinobi mini (`5x5` from `y..y+4`, legs `y+5..y+6`), matching Boss palette.
  // Row 0: Hood crown + steel plate (`L`).
  box(g, x, y, 5, 1, NJ)
  put(g, x, y, NJ_D)
  put(g, x + 2, y, L)
  put(g, x + 4, y, NJ_L)
  // Row 1: Narrow eye slit (`B` + `K` eyes) inside hood edges.
  put(g, x, y + 1, NJ_D)
  box(g, x + 1, y + 1, 3, 1, B)
  put(g, x + 1, y + 1, K)
  put(g, x + 3, y + 1, K)
  put(g, x + 4, y + 1, NJ_L)
  // Row 2: Covered lower face (`NJ`) + 1-px crimson scarf tie & fluttering tail.
  box(g, x, y + 2, 5, 1, NJ)
  put(g, x, y + 2, NJ_D)
  put(g, x + 2, y + 2, R)
  put(g, x + 4, y + 2, NJ_L)
  put(g, dir === 'R' ? x - 1 : x + 5, y + 2 + (scarf ? 1 : 0), R)
  // Row 3–4: Covered shinobi tunic + dark belt (`D`).
  box(g, x, y + 3, 5, 2, NJ)
  box(g, x, y + 3, 1, 2, NJ_D)
  box(g, x + 4, y + 3, 1, 2, NJ_L)
  box(g, x + 1, y + 4, 3, 1, D)
  // Legs (`NJ_D`/`NJ`).
  const l1 = pose === 'walkA' ? 1 : 2
  const l2 = pose === 'walkB' ? 1 : 2
  for (let i = 0; i < l1; i++) put(g, x + 1, y + 5 + i, NJ_D)
  for (let i = 0; i < l2; i++) put(g, x + 3, y + 5 + i, NJ)
  // Mini mission scroll held aloft.
  if (scroll) {
    box(g, x + 3, y - 2, 2, 2, WT)
    put(g, x + 3, y - 3, Y)
    put(g, x + 4, y - 2, R)
  }
}

const drawSmokePuff = (g, cx, cy, r, coreC, edgeC) => {
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const d = dx * dx + dy * dy
      if (d <= r * r) put(g, cx + dx, cy + dy, d <= (r - 1) * (r - 1) ? coreC : edgeC)
    }
  }
}

const drawShuriken = (g, cx, cy, rot, trailDir = 0) => {
  if (trailDir) {
    put(g, cx + trailDir * 2, cy, BL)
    put(g, cx + trailDir * 3, cy, D)
  }
  put(g, cx, cy, G)
  if (rot % 2 === 0) {
    put(g, cx, cy - 1, WT)
    put(g, cx, cy + 1, WT)
    put(g, cx - 1, cy, WT)
    put(g, cx + 1, cy, WT)
  } else {
    put(g, cx - 1, cy - 1, L)
    put(g, cx + 1, cy - 1, L)
    put(g, cx - 1, cy + 1, WT)
    put(g, cx + 1, cy + 1, WT)
  }
}

PROPS.bunshin = (
  g,
  {
    bx = 7,
    sq = 0,
    eyes = 'open',
    arms = 'rest',
    scarf = 0,
    glint = false,
    chakra = 0,
    smoke = 0,
    clones = false,
    cloneA = {},
    cloneB = {},
    shuriken = null,
    clonePoof = 0,
  } = {},
) => {
  if (smoke === 1) {
    drawSmokePuff(g, 11, 12, 5, WT, L)
    drawSmokePuff(g, 7, 13, 3, WT, L)
    drawSmokePuff(g, 16, 13, 3, WT, L)
    return
  }
  if (smoke === 2) {
    drawSmokePuff(g, 4, 12, 4, WT, L)
    drawSmokePuff(g, 11, 10, 4, L, G)
    drawSmokePuff(g, 19, 12, 4, WT, L)
    put(g, 2, 7, L); put(g, 21, 7, L); put(g, 11, 4, G)
    return
  }

  drawNinjaClawd(g, { bx, sq, eyes, arms, scarf, glint, chakra, compactScarf: clones })

  if (clones) {
    drawMiniNinja(g, 1, { dir: 'R', ...cloneA })
    drawMiniNinja(g, 18, { dir: 'L', ...cloneB })
  }

  if (smoke === 3) {
    for (const [sx, sy, c] of [[2, 8, L], [5, 6, G], [10, 4, L], [14, 5, G], [19, 7, L], [22, 8, G]]) {
      put(g, sx, sy, c)
    }
  }

  if (shuriken) drawShuriken(g, shuriken[0], shuriken[1], shuriken[2], shuriken[3] ?? 0)

  if (clonePoof === 1) {
    drawSmokePuff(g, 3, 14, 3, WT, L)
    drawSmokePuff(g, 20, 14, 3, WT, L)
  } else if (clonePoof === 2) {
    drawSmokePuff(g, 3, 13, 2, L, G)
    drawSmokePuff(g, 20, 13, 2, L, G)
  } else if (clonePoof === 3) {
    for (const [sx, sy, c] of [[2, 11, L], [4, 9, G], [19, 10, L], [21, 11, G]]) put(g, sx, sy, c)
  }
}
HELD.add('bunshin')
HATLESS.add('delegating.bunshin')

Object.assign(ANIMS, {  'delegating.bunshin': {
    ms: 120,
    frames: [
      { hide: true, props: [['bunshin', { eyes: 'open', arms: 'rest', scarf: 0 }]] },
      { hide: true, props: [['bunshin', { sq: 1, eyes: 'closed', arms: 'seal', scarf: 1 }]] },
      { hide: true, props: [['bunshin', { sq: 1, eyes: 'fierce', arms: 'seal', chakra: 1, glint: true, scarf: 1 }]] },
      { hide: true, props: [['bunshin', { sq: 1, eyes: 'fierce', arms: 'seal', chakra: 2, glint: true, scarf: 0 }]] },
      { hide: true, props: [['bunshin', { smoke: 1 }]] },
      { hide: true, props: [['bunshin', { smoke: 2 }]] },
      { hide: true, props: [['bunshin', { smoke: 3, clones: true, eyes: 'open', arms: 'pointL', cloneA: { pose: 'hop', scarf: 1 }, cloneB: { pose: 'hop', scarf: 1 } }]] },
      { hide: true, props: [['bunshin', { clones: true, eyes: 'left', arms: 'pointL', cloneA: { pose: 'walkA', scroll: true, scarf: 0 }, cloneB: { pose: 'walkB', scarf: 1 } }]] },
      { hide: true, props: [['bunshin', { clones: true, eyes: 'right', arms: 'pointR', cloneA: { pose: 'walkB', scroll: true, scarf: 1 }, cloneB: { pose: 'hop', scarf: 0 }, shuriken: [16, 7, 0, 1] }]] },
      { hide: true, props: [['bunshin', { clones: true, eyes: 'upright', arms: 'cross', cloneA: { pose: 'walkA', scroll: true, scarf: 0 }, cloneB: { pose: 'stand', scarf: 1 }, shuriken: [12, 4, 1, 1] }]] },
      { hide: true, props: [['bunshin', { clones: true, eyes: 'upleft', arms: 'cross', cloneA: { pose: 'walkB', scroll: true, scarf: 1 }, cloneB: { pose: 'walkA', scarf: 0 }, shuriken: [7, 3, 0, 1] }]] },
      { hide: true, props: [['bunshin', { clones: true, eyes: 'happy', arms: 'cross', cloneA: { pose: 'hop', scroll: true, scarf: 0 }, cloneB: { pose: 'walkB', scarf: 1 }, shuriken: [3, 6, 1, 1] }]] },
      { hide: true, props: [['bunshin', { clones: true, sq: 1, eyes: 'happy', arms: 'cross', cloneA: { pose: 'hop', scarf: 1 }, cloneB: { pose: 'hop', scarf: 1 } }]] },
      { hide: true, props: [['bunshin', { clones: true, eyes: 'closed', arms: 'kai', chakra: 1, cloneA: { pose: 'stand', scarf: 0 }, cloneB: { pose: 'stand', scarf: 0 } }]] },
      { hide: true, props: [['bunshin', { eyes: 'fierce', arms: 'kai', chakra: 2, clonePoof: 1 }]] },
      { hide: true, props: [['bunshin', { eyes: 'happy', arms: 'rest', clonePoof: 2, scarf: 1 }]] },
      { hide: true, props: [['bunshin', { eyes: 'happy', arms: 'rest', clonePoof: 3, scarf: 0 }]] },
      { hide: true, props: [['bunshin', { eyes: 'wink', arms: 'rest', scarf: 1 }]] },
      { hide: true, props: [['bunshin', { eyes: 'open', arms: 'rest', scarf: 0 }]] },
      { hide: true, props: [['bunshin', { eyes: 'open', arms: 'rest', scarf: 1 }]] },
    ],
  },
})

// 6) SEARCHING.STEALTH — Vertical camera-pan Shinobi heist (Mission Impossible):
// starts already hanging upside-down from ceiling kunai hook (`camY = 0`) -> sharp, snappy
// left/right/down recon -> rappels smoothly downward (`camY: 0 -> 16`) as the ceiling hook
// scrolls out of frame and an ancient Relic on a pedestal table rises into view -> reaches down,
// snatches the Relic, and zips back up to the ceiling hook!
const drawFlippedNinja = (
  g,
  { bx = 7, topY = 1, sq = 0, look = 'open', arms = 'tuck', scarf = 0, heldRelic = false } = {},
) => {
  const bw = 10
  const bh = BODY_H - sq
  const t = new Uint8Array(W * H)
  const by = BY + sq
  for (const [i, off] of [1, 3, 6, 8].entries()) {
    const c = i < 2 ? NJ_D : off >= 8 ? NJ_L : NJ
    put(t, bx + off, by + bh, c)
    put(t, bx + off, GROUND - 1, D)
  }
  box(t, bx, by, 2, bh, NJ_D)
  box(t, bx + 2, by, 6, bh, NJ)
  box(t, bx + 8, by, 2, bh, NJ_L)
  box(t, bx + 4, by + 1, 3, 1, L)
  put(t, bx + 5, by + 1, WT)

  // Narrow orange eye slit (`bx + 3 .. bx + 8`) with crisp, decisive horizontal & downward gaze.
  const ey = by + 2
  const slitH = sq > 0 ? 1 : 2
  box(t, bx + 3, ey, 6, slitH, B)
  if (slitH === 1) {
    if (look === 'left') {
      put(t, bx + 3, ey, K); put(t, bx + 6, ey, K)
    } else if (look === 'right') {
      put(t, bx + 5, ey, K); put(t, bx + 8, ey, K)
    } else {
      put(t, bx + 4, ey, K); put(t, bx + 7, ey, K)
    }
  } else {
    if (look === 'left') {
      box(t, bx + 3, ey, 1, 2, K)
      box(t, bx + 6, ey, 1, 2, K)
    } else if (look === 'right') {
      box(t, bx + 5, ey, 1, 2, K)
      box(t, bx + 8, ey, 1, 2, K)
    } else if (look === 'down') {
      // Looking downward toward the floor (`ey` flips to bottom row closest to floor!).
      put(t, bx + 4, ey, K)
      put(t, bx + 7, ey, K)
    } else if (look === 'fierce') {
      box(t, bx + 4, ey, 1, 2, K); put(t, bx + 5, ey + 1, K)
      box(t, bx + 7, ey, 1, 2, K); put(t, bx + 6, ey + 1, K)
    } else if (look === 'happy') {
      put(t, bx + 3, ey, K); put(t, bx + 4, ey + 1, K); put(t, bx + 5, ey, K)
      put(t, bx + 6, ey, K); put(t, bx + 7, ey + 1, K); put(t, bx + 8, ey, K)
    } else if (look === 'wink') {
      box(t, bx + 4, ey, 1, 2, K)
      box(t, bx + 6, ey, 2, 1, K)
    } else {
      put(t, bx + 3, ey, S); put(t, bx + 3, ey + 1, S)
      box(t, bx + 4, ey, 1, 2, K)
      box(t, bx + 7, ey, 1, 2, K)
    }
  }

  const sy = by + 4
  box(t, bx, sy, 2, 1, DR)
  box(t, bx + 2, sy, 6, 1, R)
  box(t, bx + 8, sy, 2, 1, R)

  const ty = by + bh - 2
  box(t, bx + 2, ty, 6, 1, D)
  put(t, bx + 8, ty, NJ_D)

  const srcTop = by
  const srcBot = GROUND - 1
  for (let y = srcTop; y <= srcBot; y++) {
    const dy = topY + (srcBot - y)
    if (dy < 0 || dy >= H) continue
    for (let x = 0; x < W; x++) {
      const c = t[y * W + x]
      if (c) g[dy * W + x] = c
    }
  }

  // Gravity-aware scarf hangs DOWNWARD toward the floor (`scarfY = topY + (srcBot - sy)`).
  const scarfY = topY + (srcBot - sy)
  if (scarfY >= 0 && scarfY + 2 < H) {
    put(g, bx - 1, scarfY + (scarf < 0 ? 0 : 1), R)
    put(g, bx - 2 + (scarf > 0 ? 1 : 0), scarfY + 2, DR)
  }

  // Inverted arms: `tuck` (tight ninja hang), `reach` (extending down to table), `grab` (snatch), `clutch` (holding relic).
  const armY = topY + 4
  if (arms === 'reach') {
    box(g, bx, topY + 6, 1, 4, NJ_D)
    put(g, bx + 1, topY + 10, B)
    box(g, bx + bw - 1, topY + 6, 1, 4, NJ_L)
    put(g, bx + bw - 2, topY + 10, B)
  } else if (arms === 'grab') {
    box(g, bx + 1, topY + 6, 1, 3, NJ_D)
    put(g, bx + 2, topY + 9, B)
    box(g, bx + bw - 2, topY + 6, 1, 3, NJ_L)
    put(g, bx + bw - 3, topY + 9, B)
  } else if (arms === 'clutch') {
    box(g, bx + 2, topY + 3, 2, 2, NJ_L)
    box(g, bx + 6, topY + 3, 2, 2, NJ_D)
    put(g, bx + 3, topY + 4, B)
    put(g, bx + 6, topY + 4, B)
  } else if (arms !== 'none') {
    if (armY >= 0 && armY + 1 < H) {
      box(g, bx - 1, armY, 1, 2, NJ_D)
      box(g, bx + bw, armY, 1, 2, NJ_L)
    }
  }

  // Glowing golden/cyan Relic: between grabbing hands (`'grab'`) or clutched against chest (`true`).
  if (heldRelic) {
    const ry = heldRelic === 'grab' ? topY + 8 : topY + 2
    if (ry >= 0 && ry + 2 < H) {
      put(g, bx + 4, ry, Y); put(g, bx + 5, ry, Y)
      put(g, bx + 4, ry + 1, BL); put(g, bx + 5, ry + 1, WT)
      put(g, bx + 4, ry + 2, AU); put(g, bx + 5, ry + 2, Y)
    }
  }
}

const drawRelicOnTable = (g, camY, showRelic, sparkle) => {
  // Pedestal table lives at worldY = 30..33; Relic sits on top at worldY = 27..29.
  const putW = (x, wy, c) => {
    const sy = wy - camY
    if (sy >= 0 && sy < 18) put(g, x, sy, c)
  }
  const boxW = (x, wy, w, h, c) => {
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) putW(x + dx, wy + dy, c)
  }

  // Chamber floor line at worldY = 33.
  boxW(0, 33, W, 1, D)

  // Table top (`worldY = 30`), apron (`31`), and sturdy legs (`32..33`).
  boxW(6, 30, 12, 1, BR)
  boxW(7, 30, 10, 1, GD)
  boxW(7, 31, 10, 1, S)
  boxW(7, 32, 2, 2, BR)
  boxW(15, 32, 2, 2, S)
  putW(7, 33, D); putW(8, 33, D); putW(15, 33, D); putW(16, 33, D)

  if (showRelic) {
    // Ancient golden chalice/reliquary with gleaming cyan jewel (`worldY = 27..29`, `x = 10..13`).
    putW(11, 27, AU); putW(12, 27, Y)
    putW(10, 28, Y); putW(11, 28, WT); putW(12, 28, BL); putW(13, 28, Y)
    boxW(10, 29, 4, 1, GD)
    putW(10, 29, BR); putW(13, 29, BR)
    if (sparkle === 1) {
      putW(9, 26, WT); putW(14, 27, AU)
    } else if (sparkle === 2) {
      putW(11, 25, AU); putW(14, 26, WT)
    }
  }
}

PROPS.stealth = (
  g,
  {
    camY = 0,
    worldTop = 3,
    sq = 0,
    look = 'open',
    arms = 'tuck',
    scarf = 0,
    showRelic = true,
    sparkle = 0,
    heldRelic = false,
    grabFlash = false,
    stashGlint = false,
  } = {},
) => {
  // Subtle stone masonry notches along far edges scrolling upward as `camY` increases!
  for (const wy of [4, 10, 16, 22, 28]) {
    const sy = wy - camY
    if (sy >= 0 && sy < 18) {
      put(g, 0, sy, D)
      put(g, 1, sy, D)
      put(g, W - 2, sy, D)
      put(g, W - 1, sy, D)
    }
  }

  // Ceiling beam & kunai grappling anchor (`worldY = 0..1`) — scrolls off top as Clawd descends!
  const ceilY = 0 - camY
  if (ceilY >= 0 && ceilY < 18) {
    box(g, 0, ceilY, W, 1, D)
    box(g, 10, ceilY, 4, 1, G)
    put(g, 11, ceilY, L); put(g, 12, ceilY, WT)
  }
  const hookY = 1 - camY
  if (hookY >= 0 && hookY < 18) {
    put(g, 11, hookY, L); put(g, 12, hookY, L); put(g, 13, hookY, G)
  }

  // Table & Relic rising from the bottom as `camY` descends toward 16!
  drawRelicOnTable(g, camY, showRelic, sparkle)

  // Taut ninja grappling rope from `worldY = 1` (or top of screen if ceiling scrolled off) down to Clawd's feet!
  const topY = worldTop - camY
  const ropeStart = Math.max(0, 1 - camY)
  const ropeEnd = Math.min(17, topY + 1)
  if (ropeEnd >= ropeStart) {
    for (let y = ropeStart; y <= ropeEnd; y++) put(g, 12, y, y % 3 === 0 ? L : G)
  }

  // Upside-down Shinobi Clawd (`bx = 7`, centered on `x = 12`).
  drawFlippedNinja(g, { bx: 7, topY, sq, look, arms, scarf, heldRelic })

  // Snatch flash when grabbing the Relic off the table (`screenY = 10..12`).
  if (grabFlash) {
    put(g, 9, 10, WT); put(g, 14, 10, AU)
    put(g, 10, 12, AU); put(g, 13, 12, WT)
  }

  // Brief shimmer as Clawd pockets the Relic back at the ceiling (`camY = 0`).
  if (stashGlint) {
    put(g, 11, 5, AU); put(g, 12, 4, WT); put(g, 13, 5, Y)
  }
}
HELD.add('stealth')
HATLESS.add('searching.stealth')

Object.assign(ANIMS, {  'searching.stealth': {
    ms: 120,
    frames: [
      // 1-7: Starts already hanging on ceiling (`camY = 0`); sharp, decisive Left/Right/Down recon!
      { hide: true, props: [['stealth', { camY: 0, worldTop: 3, look: 'open', scarf: 0 }]] },
      { hide: true, props: [['stealth', { camY: 0, worldTop: 3, look: 'left', scarf: -1 }]] },
      { hide: true, props: [['stealth', { camY: 0, worldTop: 3, look: 'left', scarf: -1 }]] },
      { hide: true, props: [['stealth', { camY: 0, worldTop: 3, look: 'right', scarf: 1 }]] },
      { hide: true, props: [['stealth', { camY: 0, worldTop: 3, look: 'right', scarf: 1 }]] },
      { hide: true, props: [['stealth', { camY: 0, worldTop: 3, look: 'left', scarf: 0 }]] },
      { hide: true, props: [['stealth', { camY: 0, worldTop: 3, sq: 1, look: 'down', scarf: 0 }]] },
      // 8-13: Smooth vertical descent (`camY: 2 -> 16`) — ceiling hook vanishes, table & Relic rise up!
      { hide: true, props: [['stealth', { camY: 2, worldTop: 5, look: 'down', scarf: 1 }]] },
      { hide: true, props: [['stealth', { camY: 5, worldTop: 8, look: 'down', scarf: -1 }]] },
      { hide: true, props: [['stealth', { camY: 8, worldTop: 10, look: 'down', scarf: 1, sparkle: 1 }]] },
      { hide: true, props: [['stealth', { camY: 11, worldTop: 13, look: 'down', scarf: 0, sparkle: 2 }]] },
      { hide: true, props: [['stealth', { camY: 14, worldTop: 15, look: 'fierce', scarf: 1, sparkle: 1 }]] },
      { hide: true, props: [['stealth', { camY: 16, worldTop: 17, look: 'fierce', scarf: 0, sparkle: 2 }]] },
      // 14-16: Reaches down -> snatches Relic off table -> clutches it tight!
      { hide: true, props: [['stealth', { camY: 16, worldTop: 17, look: 'fierce', arms: 'reach', sparkle: 1 }]] },
      { hide: true, props: [['stealth', { camY: 16, worldTop: 17, look: 'happy', arms: 'grab', showRelic: false, heldRelic: 'grab', grabFlash: true }]] },
      { hide: true, props: [['stealth', { camY: 16, worldTop: 17, look: 'happy', arms: 'clutch', showRelic: false, heldRelic: true }]] },
      // 17-22: Retracts rope back up (`camY: 12 -> 0`) — empty table disappears, ceiling hook returns!
      { hide: true, props: [['stealth', { camY: 12, worldTop: 14, look: 'happy', arms: 'clutch', showRelic: false, heldRelic: true, scarf: 1 }]] },
      { hide: true, props: [['stealth', { camY: 8, worldTop: 10, look: 'happy', arms: 'clutch', showRelic: false, heldRelic: true, scarf: -1 }]] },
      { hide: true, props: [['stealth', { camY: 4, worldTop: 6, look: 'wink', arms: 'clutch', showRelic: false, heldRelic: true, scarf: 1 }]] },
      { hide: true, props: [['stealth', { camY: 1, worldTop: 4, look: 'wink', arms: 'clutch', showRelic: false, heldRelic: true, scarf: 0 }]] },
      { hide: true, props: [['stealth', { camY: 0, worldTop: 3, look: 'wink', arms: 'tuck', stashGlint: true, scarf: 1 }]] },
      { hide: true, props: [['stealth', { camY: 0, worldTop: 3, look: 'open', arms: 'tuck', scarf: 0 }]] },
    ],
  },
})

// 7) RUNNING.NARUTO — On-model boxy Shinobi Clawd (`10x8` 3/4 silhouette so he is
// unmistakably Clawd) sprinting across moonlit rooftops with both arms swept back
// from his shoulder in classic Naruto-run style, flying crimson scarf, compact
// walkA/walkB/tuck stride, rooftop-gap Shunshin leap, and swirling Konoha leaves.
const drawNarutoClawd = (
  g,
  { bx = 9, by = 7, sq = 0, legs = 'walkA', scarfPhase = 0, ghost = false, eyes = 'fierce' } = {},
) => {
  const bw = 10
  const bh = BODY_H - sq
  const y0 = by + sq
  const cD = ghost ? D : NJ_D
  const cM = ghost ? D : NJ
  const cL = ghost ? G : NJ_L
  const cR = ghost ? D : R
  const cDR = ghost ? D : DR
  const cB = ghost ? D : B

  // Far arm (trailing behind left edge of torso, swept back-up).
  put(g, bx - 1, y0 + 3, cD)
  put(g, bx - 2, y0 + 2, cD)
  put(g, bx - 3, y0 + 2, cB)

  // Flowing crimson scarf whipping high above arms (`y0 .. y0 + 2`).
  const w0 = [0, -1, 0, 1][scarfPhase % 4]
  const w1 = [-1, 0, 1, 0][scarfPhase % 4]
  put(g, bx - 1, y0 + 1 + w0, cR)
  put(g, bx - 2, y0 + 1 + w0, cR)
  put(g, bx - 3, y0 + w1, cDR)
  put(g, bx - 4, y0 + w1, cR)
  put(g, bx - 5, y0 + 1 + w0, cDR)

  // Four compact Clawd legs (`1x2` stubs at `[1, 3, 6, 8]`), alternating `walkA`/`walkB`/`tuck`.
  const legTop = y0 + bh
  for (const [i, off] of [1, 3, 6, 8].entries()) {
    const c = i < 2 ? cD : off >= 8 ? cL : cM
    let h = 2
    if (legs === 'tuck') h = 1
    else if (legs === 'walkA' && i % 2 === 0) h = 1
    else if (legs === 'walkB' && i % 2 === 1) h = 1
    for (let ly = 0; ly < h; ly++) {
      put(g, bx + off, legTop + ly, ly === 1 && !ghost ? D : c)
    }
  }

  // On-model boxy 3/4 Shinobi Clawd torso (`10 x bh`, zero distortion!).
  box(g, bx, y0, 2, bh, cD)
  box(g, bx + 2, y0, 6, bh, cM)
  box(g, bx + 8, y0, 2, bh, cL)

  // Steel hitai-ate headband plate (`L`/`WT`) on brow (`y0 + 1`).
  if (!ghost) {
    box(g, bx + 4, y0 + 1, 3, 1, L)
    put(g, bx + 5, y0 + 1, WT)
  }

  // Narrow orange eye slit (`bx + 3 .. bx + 8`) looking sharply forward (right).
  const ey = y0 + 2
  const slitH = sq > 0 ? 1 : 2
  box(g, bx + 3, ey, 6, slitH, cB)
  if (!ghost) {
    put(g, bx + 3, ey, S)
    if (slitH === 2) put(g, bx + 3, ey + 1, S)
    if (eyes === 'happy') {
      put(g, bx + 4, ey + 1, K); put(g, bx + 5, ey, K); put(g, bx + 7, ey + 1, K); put(g, bx + 8, ey, K)
    } else if (eyes === 'wink') {
      box(g, bx + 5, ey, 1, slitH, K)
      box(g, bx + 7, ey + (slitH === 2 ? 1 : 0), 2, 1, K)
    } else {
      // Shifted slightly right (`bx + 5` and `bx + 8`) for forward sprint focus.
      box(g, bx + 5, ey, 1, slitH, K)
      box(g, bx + 8, ey, 1, slitH, K)
    }
  }

  // Crimson collar/mask (`y0 + 4` or `y0 + 3` when squashed).
  const sy = y0 + (sq > 0 ? 3 : 4)
  box(g, bx, sy, 2, 1, cDR)
  box(g, bx + 2, sy, 8, 1, cR)

  // Dark shinobi belt sash (`D`) on lower tunic.
  const ty = y0 + bh - 2
  if (!ghost) {
    box(g, bx + 2, ty, 6, 1, D)
    put(g, bx + 8, ty, cD)
  }

  // Near Naruto arm originating visibly on the side-front shoulder `(bx + 4, sy + 1)`
  // and sweeping straight backward `(bx - 3, sy)` so it reads unmistakably as an arm!
  put(g, bx + 4, sy + 1, cL)
  put(g, bx + 3, sy + 1, cL)
  put(g, bx + 2, sy + 1, cL)
  put(g, bx + 1, sy, cL)
  put(g, bx, sy, cL)
  put(g, bx - 1, sy, cM)
  put(g, bx - 2, sy - 1, cB)
}

PROPS.naruto = (
  g,
  {
    bx = 9,
    scroll = 0,
    dy = 0,
    sq = 0,
    legs = 'walkA',
    scarfPhase = 0,
    afterimage = false,
    dust = 0,
    wind = 0,
    leaves = [],
    eyes = 'fierce',
    gapStart = 99,
    gapEnd = -1,
    isBare = false,
  } = {},
) => {
  if (!isBare) {
  // Clean crescent moon in upper-right night sky (`x = 20..22, y = 1..4`).
  put(g, 21, 1, AU); put(g, 22, 1, L)
  put(g, 20, 2, AU)
  put(g, 20, 3, AU)
  put(g, 21, 4, AU); put(g, 22, 4, L)

  // Fast-scrolling rooftop tile ridge (`y = 16..17`), with clean gap during roof jump!
  for (let x = 0; x < W; x++) {
    if (x >= gapStart && x <= gapEnd) continue
    const wx = x + scroll
    const ridge = wx % 4 === 0
    put(g, x, 16, ridge ? G : D)
    put(g, x, 17, wx % 4 === 2 ? NJ_D : D)
    if (x === gapStart - 1 || x === gapEnd + 1) put(g, x, 16, L)
  }
  }

  // Horizontal wind speed lines rushing past behind Clawd.
  if (wind === 1) {
    box(g, 0, 5, 3, 1, D); put(g, 2, 5, G)
    box(g, 1, 14, 4, 1, BL)
  } else if (wind === 2) {
    box(g, 1, 4, 3, 1, BL)
    box(g, 0, 12, 3, 1, L)
  } else if (wind === 3) {
    box(g, 0, 6, 4, 1, L); put(g, 3, 6, WT)
    box(g, 2, 14, 3, 1, D)
  }

  // Shunshin speed-echo blur trailing cleanly behind leaping Clawd (no overlap with arms/scarf).
  if (afterimage) {
    const ay = 6 + dy
    box(g, 1, ay + 1, 3, 1, NJ_D); put(g, 0, ay + 1, D)
    box(g, 2, ay + 4, 2, 1, DR)
    box(g, 1, ay + 6, 4, 1, NJ_D); put(g, 0, ay + 6, D)
  }

  // Main on-model Naruto-running Shinobi Clawd (`by = 6` -> feet touch `y = 15`, right atop roof `y = 16`).
  drawNarutoClawd(g, { bx, by: 6 + dy, sq, legs, scarfPhase, eyes })

  // Swirling Konoha green leaves kept clear of Clawd's face (high sky or near roof edge).
  for (const [lx, ly] of leaves) {
    if (lx >= 0 && lx < W && ly >= 0 && ly < 16) {
      put(g, lx, ly, GR)
      if (lx + 1 < W) put(g, lx + 1, ly, D)
    }
  }

  // Footstep / landing dust puffs strictly behind/beside feet on `y = 15`.
  if (dust === 1) {
    put(g, bx - 1, 15, L); put(g, bx - 2, 15, G); put(g, bx - 3, 14, D)
  } else if (dust === 2) {
    put(g, bx - 1, 15, WT); put(g, bx - 2, 15, L); put(g, bx - 3, 14, G)
    put(g, bx + 10, 15, WT); put(g, bx + 11, 15, L)
  }
}
HELD.add('naruto')
HATLESS.add('running.naruto')

Object.assign(ANIMS, {  'running.naruto': {
    ms: 95,
    frames: [
      // 1-6: Blazing rooftop sprint (bobbing `dy: 0/-1` + `walkA`/`walkB` + Konoha leaves).
      { hide: true, props: [['naruto', { bx: 9, scroll: 0, dy: 0, legs: 'walkA', scarfPhase: 0, wind: 1, leaves: [[19, 4]] }]] },
      { hide: true, props: [['naruto', { bx: 9, scroll: 3, dy: -1, legs: 'walkB', scarfPhase: 1, dust: 1, leaves: [[14, 5], [22, 14]] }]] },
      { hide: true, props: [['naruto', { bx: 9, scroll: 6, dy: 0, legs: 'walkA', scarfPhase: 2, wind: 2, leaves: [[8, 4], [17, 14]] }]] },
      { hide: true, props: [['naruto', { bx: 9, scroll: 9, dy: -1, legs: 'walkB', scarfPhase: 3, dust: 1, leaves: [[3, 5], [4, 15]] }]] },
      { hide: true, props: [['naruto', { bx: 9, scroll: 12, dy: 0, legs: 'walkA', scarfPhase: 0, wind: 3, leaves: [[19, 3]] }]] },
      { hide: true, props: [['naruto', { bx: 9, scroll: 15, dy: -1, legs: 'walkB', scarfPhase: 1, dust: 1, leaves: [[13, 4]] }]] },
      // 7-12: Roof edge -> crouch push-off -> forward Shunshin leap across rooftop gap!
      { hide: true, props: [['naruto', { bx: 9, scroll: 18, sq: 1, legs: 'walkB', scarfPhase: 2, gapStart: 19, gapEnd: 23, leaves: [[7, 5]] }]] },
      { hide: true, props: [['naruto', { bx: 10, scroll: 21, dy: -2, legs: 'tuck', scarfPhase: 3, wind: 2, gapStart: 14, gapEnd: 23, afterimage: true, leaves: [[2, 5]] }]] },
      { hide: true, props: [['naruto', { bx: 11, scroll: 24, dy: -4, legs: 'tuck', scarfPhase: 0, wind: 3, gapStart: 8, gapEnd: 18, afterimage: true, leaves: [[15, 13]] }]] },
      { hide: true, props: [['naruto', { bx: 11, scroll: 27, dy: -4, legs: 'tuck', scarfPhase: 1, wind: 1, gapStart: 3, gapEnd: 13, afterimage: true, leaves: [[10, 14]] }]] },
      { hide: true, props: [['naruto', { bx: 10, scroll: 30, dy: -2, legs: 'tuck', scarfPhase: 2, wind: 2, gapStart: 0, gapEnd: 8, eyes: 'happy', leaves: [[4, 14]] }]] },
      // 12-20: Touchdown squash dust -> instant re-sprint back to cruise `bx = 9`!
      { hide: true, props: [['naruto', { bx: 9, scroll: 33, sq: 1, legs: 'walkA', scarfPhase: 3, dust: 2, gapStart: 0, gapEnd: 3, eyes: 'fierce' }]] },
      { hide: true, props: [['naruto', { bx: 9, scroll: 36, dy: 0, legs: 'walkB', scarfPhase: 0, wind: 3, leaves: [[19, 5]] }]] },
      { hide: true, props: [['naruto', { bx: 9, scroll: 39, dy: -1, legs: 'walkA', scarfPhase: 1, dust: 1, leaves: [[14, 4]] }]] },
      { hide: true, props: [['naruto', { bx: 9, scroll: 42, dy: 0, legs: 'walkB', scarfPhase: 2, wind: 1, leaves: [[8, 4], [21, 14]] }]] },
      { hide: true, props: [['naruto', { bx: 9, scroll: 45, dy: -1, legs: 'walkA', scarfPhase: 3, dust: 1, leaves: [[3, 5], [16, 15]] }]] },
      { hide: true, props: [['naruto', { bx: 9, scroll: 48, dy: 0, legs: 'walkB', scarfPhase: 0, wind: 2, leaves: [[18, 4]] }]] },
      { hide: true, props: [['naruto', { bx: 9, scroll: 51, dy: -1, legs: 'walkA', scarfPhase: 1, dust: 1, eyes: 'wink', leaves: [[12, 5]] }]] },
      { hide: true, props: [['naruto', { bx: 9, scroll: 54, dy: 0, legs: 'walkB', scarfPhase: 2, wind: 1, leaves: [[6, 4]] }]] },
      { hide: true, props: [['naruto', { bx: 9, scroll: 57, dy: -1, legs: 'walkA', scarfPhase: 3, dust: 1, leaves: [[1, 5]] }]] },
    ],
  },
})

// READING.RECIPE — Ground-level camera looking straight down the center spine
// of a giant open gull-wing cookbook lying flat on the floor (`x = 1..15, y = 12..17`),
// Chef Clawd crouched right behind it reading & flipping pages, while the stove &
// pot sit far behind him in the upper-right background (`x = 16..23, y = 4..11`)!
PROPS.recipeCook = (
  g,
  {
    n = 0,
    bx = 3,
    by = 7,
    sq = 0,
    breathe = 0,
    eyes = 'downleft',
    turn = 0,
    lidLift = 0,
    lidTilt = false,
    foam = 0,
    spill = 0,
    steam = 0,
    pff = 0,
    alert = false,
    lowFlame = false,
    armR = 'read',
  } = {},
) => {
  const cy = by + sq + (breathe ? 1 : 0)

  // 1) BACKGROUND UPPER-RIGHT: distant stove counter (`x = 16..23, y = 10..11`) + pot (`y = 6..9`).
  box(g, 16, 10, 8, 1, G)
  box(g, 16, 11, 8, 1, D)
  put(g, 22, 11, R)
  if (lowFlame) {
    put(g, 19, 9, BL); put(g, 20, 9, BL)
  } else {
    for (let x = 18; x <= 21; x++) {
      put(g, x, 9, (x + n) % 2 === 0 ? BL : WT)
    }
  }

  // Distant copper-rimmed stockpot (`x = 17..22, y = 6..8`).
  box(g, 17, 6, 6, 3, D)
  box(g, 17, 6, 6, 1, OR)
  put(g, 18, 7, G); put(g, 18, 8, L)
  put(g, 16, 7, L); put(g, 23, 7, L)

  // Boil-over white froth & golden broth spilling down pot onto upper-right stove counter!
  if (foam >= 1) {
    put(g, 17, 5, WT); put(g, 19, 5, L); put(g, 21, 5, WT)
  }
  if (foam >= 2) {
    box(g, 17, 5, 6, 1, WT)
    put(g, 18, 4, WT); put(g, 21, 4, L)
  }
  if (foam >= 3) {
    put(g, 16, 6, WT); put(g, 23, 6, WT)
    put(g, 17, 4, L); put(g, 19, 4, WT); put(g, 22, 4, WT)
  }
  if (spill >= 1) {
    put(g, 16, 8, OR); put(g, 23, 8, Y)
  }
  if (spill >= 2) {
    put(g, 16, 9, Y); put(g, 23, 9, OR)
    put(g, 17, 9, OR); put(g, 22, 9, Y)
  }
  if (spill >= 3) {
    put(g, 16, 10, OR); put(g, 17, 10, Y); put(g, 22, 10, OR); put(g, 23, 10, Y)
  }

  // Distant silver pot lid (`y = 5` closed, bouncing/tilting up to `y = 2..4`).
  const ly = 5 - lidLift
  if (lidTilt) {
    box(g, 17, ly, 5, 1, L)
    put(g, 18, ly, WT)
    put(g, 22, ly - 1, L)
    put(g, 19, ly - 1, G)
  } else {
    box(g, 17, ly, 6, 1, L)
    put(g, 18, ly, WT); put(g, 20, ly, WT)
    put(g, 19, ly - 1, G); put(g, 20, ly - 1, G)
  }

  // Rising steam plumes in upper-right sky & sideways *PHÙ!* puffs on clamp.
  if (steam === 1) {
    put(g, 19, 2, L)
  } else if (steam === 2) {
    put(g, 18, 2, WT); put(g, 21, 1, L); put(g, 20, 0, WT)
  } else if (steam === 3) {
    put(g, 17, 2, WT); put(g, 21, 1, WT); put(g, 18, 0, L); put(g, 22, 0, L)
  }
  if (pff === 1) {
    put(g, 15, 5, WT); put(g, 14, 4, L); put(g, 23, 5, WT)
  } else if (pff === 2) {
    put(g, 14, 4, L); put(g, 13, 3, G); put(g, 23, 4, L)
  }

  // 2) MIDGROUND: Chef Clawd crouching behind the giant floor cookbook (or scrambling up-right).
  const legsMode = bx > 4 ? 'walkA' : 'none'
  draw34Clawd(g, { x: bx, y: by + (breathe ? 1 : 0), sq, eyes: 'closed', legs: legsMode })
  const ey = cy + 2
  const ex0 = bx + 4
  const ex1 = bx + 8
  box(g, ex0 - 1, ey, 3, 3, B)
  box(g, ex1 - 1, ey, 3, 3, B)
  if (eyes === 'downleft') {
    box(g, ex0 - 1, ey + 1, 1, 2, K)
    box(g, ex1 - 1, ey + 1, 1, 2, K)
  } else if (eyes === 'down') {
    box(g, ex0, ey + 1, 1, 2, K)
    box(g, ex1, ey + 1, 1, 2, K)
  } else if (eyes === 'downright') {
    box(g, ex0 + 1, ey + 1, 1, 2, K)
    box(g, ex1, ey + 1, 1, 2, K)
  } else if (eyes === 'upright') {
    box(g, ex0 + 1, ey - 1, 1, 2, K)
    box(g, ex1, ey - 1, 1, 2, K)
  } else if (eyes === 'wide') {
    box(g, ex0, ey, 1, 3, K)
    box(g, ex1 - 1, ey, 1, 3, K)
  } else if (eyes === 'wince') {
    put(g, ex0 - 1, ey, K); put(g, ex0, ey + 1, K); put(g, ex0 - 1, ey + 2, K)
    put(g, ex1, ey, K); put(g, ex1 - 1, ey + 1, K); put(g, ex1, ey + 2, K)
  } else if (eyes === 'closed') {
    box(g, ex0, ey + 1, 2, 1, K)
    box(g, ex1 - 1, ey + 1, 2, 1, K)
  }

  art(g, bx + 1, cy - 5, [
    '..wwww..',
    '.wwwwww.',
    'wllwwllw',
    'wwwwwwww',
    '.llllll.',
  ], { w: WT, l: L })

  if (alert) {
    box(g, bx + 11, 2, 1, 3, R)
    put(g, bx + 11, 6, Y)
  }

  // Right arm reaching up-right to slam the background pot lid shut!
  if (armR === 'reach') {
    box(g, bx + 10, cy - 1, 2, 2, MB)
    box(g, bx + 12, cy - 2, 2, 1, B)
  } else if (armR === 'press') {
    drawSlashLine(g, bx + 10, cy + 1, 18, ly - 1, MB, 0)
    box(g, 18, ly - 1, 2, 1, B)
  }

  // 3) FOREGROUND: Giant thick open cookbook lying flat on the floor (`x = 1..15, y = 12..17`),
  // ground-level camera looking straight down the center spine axis (`x = 8`)!
  art(g, 1, 12, [
    '..wwww...wwww..',
    '.wwgwww.wwwgww.',
    'wllwwlwswlwwoow',
    'rlllllsdslllllr',
    'rrrrrrdyyrrrrrr',
  ], { w: WT, l: L, r: R, d: DR, s: D, g: G, o: OR, y: Y })
  put(g, 8, 17, Y) // gold bookmark ribbon resting on floor out of spine!

  // Left & right claws resting casually on book edges while reading.
  if (bx <= 4) {
    box(g, 1, 12, 2, 1, B)
    box(g, 13, 12, 2, 1, MB)
  }

  // Dramatic curving page-turn sweeping straight over the center spine (`x = 8..9`, clear of eyes!).
  if (turn === 1) {
    box(g, 10, 11, 3, 1, WT); put(g, 12, 10, L)
  } else if (turn === 2) {
    box(g, 8, 9, 1, 4, WT); put(g, 9, 9, L); put(g, 9, 10, WT)
  } else if (turn === 3) {
    box(g, 4, 11, 3, 1, WT); put(g, 4, 10, L)
  } else if (turn === 4) {
    box(g, 2, 11, 2, 1, L)
  }
}
HELD.add('recipeCook')
HATLESS.add('reading.recipe')

// TOOLING.CHOP — Attempt 2 (3/4 angle): locked-in low anime master-chef stance,
// sharp shadowed brow & narrowed slit eyes with bright focus glint (no goofy bobbing),
// *SHING!* blade gleam -> blazing multi-blade blur launching slices into neat towers
// on the right -> stoic *KACHIN!* freeze as the final slice drops pat! on top.
const drawSharpAnimeEyes = (g, ex0, ex1, ey, mode = 'focus') => {
  if (mode === 'focus') {
    // Angled brow shadow (`S`) + razor-sharp narrowed anime slit eyes (`WT` + `K` pupil).
    put(g, ex0, ey, S); put(g, ex0 + 1, ey, K)
    put(g, ex0 - 1, ey + 1, WT); put(g, ex0, ey + 1, K)
    put(g, ex1 - 1, ey, K); put(g, ex1, ey, S)
    put(g, ex1 - 1, ey + 1, WT); put(g, ex1, ey + 1, K)
  } else if (mode === 'glint') {
    // Intense shadowed brow + glowing white/blue anime eye-gleam!
    box(g, ex0 - 1, ey, 3, 1, S)
    box(g, ex1 - 1, ey, 2, 1, S)
    put(g, ex0, ey + 1, K); put(g, ex0 + 1, ey + 1, BL)
    put(g, ex1, ey + 1, WT); put(g, ex1 - 1, ey + 1, K)
  } else if (mode === 'smirk') {
    // Cool stoic wink / narrowed calm glance.
    put(g, ex0, ey + 1, K); put(g, ex0 + 1, ey + 1, K)
    box(g, ex1 - 1, ey, 1, 2, K); put(g, ex1, ey, WT)
  }
}

PROPS.chop = (
  g,
  {
    sq = 0,
    eyes = 'right',
    animeEyes = '',
    knife = 'ready',
    glint = false,
    veg = 'both',
    vegLen = 4,
    blur = 0,
    arcs = [],
    stackA = 0,
    stackB = 0,
    stackShift = 0,
    sparkle = 0,
  } = {},
) => {
  const by = BY + sq

  // Wide wooden butcher block counter (`x = 11..23, y = 14..17`).
  box(g, 11, 14, 13, 1, OD)
  box(g, 11, 15, 13, 1, BR)
  box(g, 12, 16, 2, 2, D)
  box(g, 21, 16, 2, 2, D)
  box(g, 14, 16, 7, 1, G)

  // 3/4 Chef Clawd (`x = 0..9`) with pleated chef toque & low crimson collar.
  draw34Clawd(g, { x: 0, y: BY, sq, eyes: animeEyes ? 'none' : eyes, legs: 'stand' })
  if (animeEyes) {
    // Clear default eyes first with body tone before drawing sharp anime eyes.
    const ey = by + (sq > 0 ? 1 : 2)
    box(g, 3, ey, 6, 3, B)
    drawSharpAnimeEyes(g, 4, 8, ey, animeEyes)
  }
  art(g, 1, by - 5, [
    '..wwww..',
    '.wwwwww.',
    'wllwwllw',
    'wwwwwwww',
    '.llllll.',
  ], { w: WT, l: L })

  // Chopping zone (`x = 12..16, y = 12..13`) on left half of butcher block.
  if (veg === 'both' || veg === 'cuke') {
    const x0 = 12 + (4 - vegLen)
    if (vegLen > 0) {
      box(g, x0, 12, vegLen, 1, GR)
      box(g, x0, 13, vegLen, 1, L)
      put(g, 16, 12, D)
    }
    if (veg === 'both') {
      box(g, 17, 12, 3, 2, R)
      put(g, 18, 11, GR)
      put(g, 19, 13, DR)
    }
  } else if (veg === 'tomato' && vegLen > 0) {
    const x0 = 12 + (4 - vegLen)
    box(g, x0, 12, vegLen, 2, R)
    put(g, 15, 13, DR)
    if (vegLen >= 3) put(g, x0 + 1, 11, GR)
  }

  // Neat stacked slice towers on the right side of the board (`x = 18..23`).
  const drawStack = (sx, count, c1, c2) => {
    for (let i = 0; i < count; i++) {
      const sy = 13 - i
      if (sy < 0 || sx >= W) continue
      const col = i % 2 === 0 ? c1 : c2
      put(g, sx, sy, col)
      put(g, sx + 1, sy, col)
    }
  }
  drawStack(18 + stackShift, stackA, GR, WT)
  drawStack(21 + stackShift, stackB, R, PK)

  // Parabolic flying slices arcing cleanly from chop zone to the stacks!
  for (const [ax, ay, kind] of arcs) {
    const c1 = kind === 'c' ? GR : R
    const c2 = kind === 'c' ? WT : PK
    put(g, ax, ay, c1)
    put(g, ax + 1, ay, c2)
  }

  // Right arm & Santoku Chef Knife / Blazing Multi-Blade Anime Afterimage Blur!
  if (knife === 'ready') {
    box(g, 9, by + 4, 2, 2, B)
    put(g, 10, 11, D)
    box(g, 11, 9, 4, 2, L)
    box(g, 11, 10, 4, 1, WT)
  } else if (knife === 'high') {
    box(g, 9, by + 1, 2, 2, MB)
    put(g, 10, 8, D)
    drawSlashLine(g, 11, 8, 15, 4, L, 0)
    drawSlashLine(g, 12, 8, 16, 4, WT, 0)
    if (glint === 1) {
      put(g, 16, 3, WT)
      put(g, 15, 3, Y); put(g, 17, 3, Y)
      put(g, 16, 2, Y); put(g, 16, 4, Y)
    } else if (glint === 2) {
      put(g, 16, 3, WT)
      put(g, 14, 3, Y); put(g, 18, 3, Y)
      put(g, 16, 1, Y); put(g, 16, 5, Y)
      put(g, 15, 2, WT); put(g, 17, 2, WT); put(g, 15, 4, WT); put(g, 17, 4, WT)
    } else if (glint === 3) {
      put(g, 16, 3, WT); put(g, 15, 3, Y); put(g, 16, 2, Y)
    }
  } else if (knife === 'blur') {
    box(g, 9, by + (blur % 2 ? 2 : 4), 2, 2, MB)
    put(g, 10, blur % 2 ? 9 : 11, D)
    if (blur === 0) {
      drawSlashLine(g, 11, 9, 15, 3, BL, 0)
      drawSlashLine(g, 11, 10, 16, 7, L, WT)
      drawSlashLine(g, 12, 11, 16, 13, WT, 0)
    } else if (blur === 1) {
      drawSlashLine(g, 11, 10, 15, 5, WT, BL)
      drawSlashLine(g, 11, 11, 17, 11, L, WT)
      drawSlashLine(g, 12, 12, 16, 13, WT, 0)
    } else if (blur === 2) {
      drawSlashLine(g, 11, 8, 14, 2, L, 0)
      drawSlashLine(g, 11, 10, 16, 8, WT, BL)
      drawSlashLine(g, 12, 12, 17, 13, WT, 0)
    } else {
      drawSlashLine(g, 11, 9, 16, 4, BL, 0)
      drawSlashLine(g, 11, 11, 16, 9, WT, 0)
      drawSlashLine(g, 12, 12, 17, 12, L, WT)
    }
    put(g, 12 + (blur % 3), 13, WT)
    put(g, 15 - (blur % 2), 13, Y)
  } else if (knife === 'hero') {
    box(g, 9, by + 2, 2, 2, MB)
    put(g, 10, 9, D)
    drawSlashLine(g, 11, 9, 15, 5, L, 0)
    drawSlashLine(g, 12, 9, 16, 5, WT, 0)
    if (sparkle === 1) {
      put(g, 16, 4, WT); put(g, 15, 4, Y); put(g, 17, 4, Y); put(g, 16, 3, Y)
    } else if (sparkle === 2) {
      put(g, 19, 6, WT); put(g, 18, 6, Y); put(g, 20, 6, Y); put(g, 19, 5, Y)
      put(g, 22, 8, Y)
    }
  }
}
HELD.add('chop')
HATLESS.add('tooling.chop')

// TOOLING.CHOP-FRONT — Front-facing cinematic camera across the full butcher block:
// fresh colorful ingredients lined up on the LEFT -> *SHING!* blade held vertically
// across Chef Clawd's shadowed intense eyes -> continuous cross-slashes on the left
// sending slices flying continuously in arcs across the frame to stack neatly on the RIGHT!
PROPS.chopFront = (
  g,
  {
    sq = 0,
    face = 'calm',
    knife = 'ready',
    glint = false,
    slash = 0,
    leftItems = ['c', 'o', 't'],
    leftLen = 3,
    arcs = [],
    stacks = [0, 0, 0],
    shiftRight = 0,
    sparkle = 0,
  } = {},
) => {
  const bx = 6
  const by = 6 + sq
  const bh = 8 - sq

  // Front-facing Chef Clawd centered behind the cutting board (`bx = 6..17, y = 6..13`).
  box(g, bx, by, 12, bh, B)
  box(g, bx, by, 1, bh, S)
  box(g, bx + 11, by, 1, bh, S)

  // Tall pleated white chef hat (`y = 1..5` -> clears `by = 6` cleanly!).
  art(g, bx + 2, by - 5, [
    '..wwww..',
    '.wwwwww.',
    'wllwwllw',
    'wwwwwwww',
    '.llllll.',
  ], { w: WT, l: L })

  // Intense Anime Chef Expressions (straight-on camera, zero cross-eyed pixels!).
  const ey = by + 2
  if (face === 'calm') {
    // Calmly eyeing the ingredients on the left (`bx + 1` and `bx + 8`).
    box(g, bx + 1, ey, 1, 2, K)
    box(g, bx + 8, ey, 1, 2, K)
  } else if (face === 'shing') {
    // Hat-brim shadow across upper brow (`by..by+1`) + sharp eyes looking left + icy glint!
    box(g, bx + 1, by, 10, 1, S)
    box(g, bx + 1, by + 1, 10, 1, S)
    put(g, bx + 2, ey, K); put(g, bx + 3, ey, BL)
    put(g, bx + 2, ey + 1, BL); put(g, bx + 3, ey + 1, WT)
    put(g, bx + 8, ey, K); put(g, bx + 9, ey, S)
    put(g, bx + 8, ey + 1, K); put(g, bx + 9, ey + 1, WT)
  } else if (face === 'focus') {
    // Hat-brim shadow + angled V-brow + BOTH pupils (`K`) locked left on the cutting line!
    box(g, bx + 1, by, 10, 1, S)
    put(g, bx + 1, ey - 1, S); put(g, bx + 2, ey - 1, S); put(g, bx + 3, ey, K)
    put(g, bx + 8, ey, K); put(g, bx + 9, ey - 1, S); put(g, bx + 10, ey - 1, S)
    // Both eyes track left: `[K, WT]` on left AND `[K, WT]` on right -> razor-sharp focus!
    put(g, bx + 1, ey + 1, K); put(g, bx + 2, ey + 1, WT)
    put(g, bx + 8, ey + 1, K); put(g, bx + 9, ey + 1, WT)
  } else if (face === 'closed') {
    box(g, bx + 2, ey + 1, 2, 1, K)
    box(g, bx + 8, ey + 1, 2, 1, K)
  } else if (face === 'smirk') {
    box(g, bx + 2, ey + 1, 2, 1, K)
    box(g, bx + 9, ey, 1, 2, K); put(g, bx + 10, ey, WT)
  }

  // Full-width wooden butcher block counter in foreground (`x = 0..23, y = 14..17`).
  box(g, 0, 14, W, 1, OD)
  box(g, 0, 15, W, 1, BR)
  box(g, 0, 16, W, 2, D)
  box(g, 2, 16, 20, 1, G)

  // Uncut ingredients lined up on the LEFT side of the board (`x = 0..8, y = 12..13`).
  const drawLeftItem = (x, kind, len) => {
    if (len <= 0 || x >= 10) return
    if (kind === 'c') {
      box(g, x, 12, len, 1, GR)
      box(g, x, 13, len, 1, L)
    } else if (kind === 'o') {
      box(g, x, 12, len, 1, OR)
      box(g, x, 13, len, 1, Y)
    } else if (kind === 't') {
      box(g, x, 12, len, 2, R)
      if (len >= 2) put(g, x + 1, 11, GR)
    }
  }
  if (leftItems.includes('c')) drawLeftItem(5, 'c', leftItems[0] === 'c' ? leftLen : 3)
  if (leftItems.includes('o')) drawLeftItem(leftItems[0] === 'o' ? 5 : 2, 'o', leftItems[0] === 'o' ? leftLen : 2)
  if (leftItems.includes('t')) drawLeftItem(leftItems[0] === 't' ? 5 : 0, 't', leftItems[0] === 't' ? leftLen : 2)

  // Neat colorful slice towers building up on the RIGHT side of the board (`x = 16..23`)!
  const towerCols = [
    [16, stacks[0], GR, WT],
    [19, stacks[1], OR, Y],
    [22, stacks[2], R, PK],
  ]
  for (const [tx, count, c1, c2] of towerCols) {
    const sx = tx + shiftRight
    if (sx >= W) continue
    for (let i = 0; i < count; i++) {
      const sy = 13 - i
      if (sy < 0) continue
      const col = i % 2 === 0 ? c1 : c2
      put(g, sx, sy, col)
      put(g, sx + 1, sy, col)
    }
  }

  // Flying chopped slices arcing continuously from LEFT (`x = 6..9`) across center to RIGHT (`x = 16..22`)!
  for (const [ax, ay, kind] of arcs) {
    const [c1, c2] = kind === 'c' ? [GR, WT] : kind === 'o' ? [OR, Y] : [R, PK]
    put(g, ax, ay, c1)
    put(g, ax + 1, ay, c2)
  }

  // Knife poses & disciplined surgical chopping rhythm (clear of Clawd's body & face!).
  if (knife === 'ready') {
    // Both claws at sides; gleaming santoku knife resting cleanly on right empty board!
    box(g, 4, 10, 2, 2, B)
    box(g, 18, 10, 2, 2, B)
    put(g, 22, 12, D)
    box(g, 18, 12, 4, 1, L)
    box(g, 18, 13, 4, 1, WT)
  } else if (knife === 'shing') {
    // Blade raised diagonally against dark upper-left sky (`x = 3..7, y = 4..9`) -> *SHING!* pops!
    box(g, 18, 10, 2, 2, B)
    box(g, 6, 10, 2, 2, MB)
    put(g, 6, 9, D)
    drawSlashLine(g, 6, 8, 3, 4, L, 0)
    drawSlashLine(g, 5, 8, 2, 4, WT, 0)
    if (glint === 1) {
      put(g, 2, 3, WT); put(g, 1, 3, Y); put(g, 3, 3, Y)
      put(g, 2, 2, Y); put(g, 2, 4, Y)
    } else if (glint === 2) {
      put(g, 2, 3, WT)
      put(g, 0, 3, Y); put(g, 4, 3, Y)
      put(g, 2, 1, Y); put(g, 2, 5, Y)
      put(g, 1, 2, WT); put(g, 3, 2, WT); put(g, 1, 4, WT); put(g, 3, 4, WT)
    } else if (glint === 3) {
      put(g, 2, 3, WT); put(g, 3, 3, Y); put(g, 2, 2, Y)
    }
  } else if (knife === 'blitz') {
    // Surgical 2-beat piston chop pivoting cleanly from wrist (`x = 7, y = 11`) onto left board (`x = 2..6, y = 13`):
    // beat 0 = crisp board strike + upward fan trail; beat 1 = taut tilted rebound + downward trail!
    const beat = slash % 2
    box(g, 18, 10, 2, 2, B)
    box(g, 6, 10 + beat, 2, 2, MB)
    put(g, 6, 10 + beat, D)
    if (beat === 0) {
      // Snap down onto board (`x = 2..6, y = 12..13`) + disciplined parallel arc trail above.
      drawSlashLine(g, 6, 11, 2, 8, BL, 0)
      drawSlashLine(g, 6, 11, 2, 10, L, 0)
      box(g, 2, 12, 4, 1, L)
      box(g, 2, 13, 4, 1, WT)
      put(g, 1, 13, WT); put(g, 6, 13, Y)
    } else {
      // Crisp 35-deg wrist lift (`x = 2..6, y = 8..11`) + subtle ghost at board.
      drawSlashLine(g, 6, 11, 2, 8, L, 0)
      drawSlashLine(g, 5, 11, 2, 9, WT, 0)
      box(g, 2, 13, 4, 1, BL)
      put(g, 4, 12, WT)
    }
  } else if (knife === 'hero') {
    // Upright gleaming blade poised cleanly on LEFT (`x = 5, y = 4..10`), keeping stacks spotless!
    box(g, 18, 10, 2, 2, B)
    box(g, 5, 9, 2, 2, MB)
    put(g, 5, 9, D)
    drawSlashLine(g, 5, 8, 5, 4, WT, L)
    if (sparkle === 1) {
      put(g, 5, 3, WT); put(g, 4, 3, Y); put(g, 6, 3, Y); put(g, 5, 2, Y)
    } else if (sparkle === 2) {
      put(g, 19, 6, WT); put(g, 18, 6, Y); put(g, 20, 6, Y); put(g, 19, 5, Y)
      put(g, 22, 7, Y)
    }
  }
}
HELD.add('chopFront')
HATLESS.add('tooling.chop-front')

Object.assign(ANIMS, {  'reading.recipe': {
    ms: 165,
    frames: [
      // 0-7: Crouched behind giant ground-level gull-wing cookbook, scanning & turning a crisp page!
      { hide: true, props: [['recipeCook', { n: 0, eyes: 'downleft' }]] },
      { hide: true, props: [['recipeCook', { n: 1, eyes: 'downleft', steam: 1 }]] },
      { hide: true, props: [['recipeCook', { n: 2, eyes: 'down' }]] },
      { hide: true, props: [['recipeCook', { n: 3, breathe: 1, eyes: 'downright', steam: 1 }]] },
      { hide: true, props: [['recipeCook', { n: 4, eyes: 'downright', turn: 1 }]] },
      { hide: true, props: [['recipeCook', { n: 5, eyes: 'down', turn: 2 }]] },
      { hide: true, props: [['recipeCook', { n: 6, eyes: 'downleft', turn: 3 }]] },
      { hide: true, props: [['recipeCook', { n: 7, eyes: 'downleft', turn: 4 }]] },
      // 8-13: Absorbed reading & 2nd page turn while upper-right background pot boils over & spills broth!
      { hide: true, props: [['recipeCook', { n: 8, eyes: 'downleft', lidLift: 1, foam: 1, steam: 2 }]] },
      { hide: true, props: [['recipeCook', { n: 9, eyes: 'down', lidLift: 0, foam: 1, spill: 1, steam: 1 }]] },
      { hide: true, props: [['recipeCook', { n: 10, breathe: 1, eyes: 'downright', lidLift: 2, lidTilt: true, foam: 2, spill: 2, steam: 2, turn: 1 }]] },
      { hide: true, props: [['recipeCook', { n: 11, eyes: 'down', lidLift: 3, lidTilt: true, foam: 3, spill: 2, steam: 3, turn: 2 }]] },
      { hide: true, props: [['recipeCook', { n: 12, eyes: 'down', lidLift: 2, lidTilt: true, foam: 3, spill: 3, steam: 3, turn: 3 }]] },
      { hide: true, props: [['recipeCook', { n: 13, eyes: 'downleft', lidLift: 3, lidTilt: true, foam: 3, spill: 3, steam: 3, turn: 4 }]] },
      // 14-16: NOTICE (looks UP-RIGHT over shoulder) -> PAUSE ("!" freeze)!
      { hide: true, props: [['recipeCook', { n: 14, eyes: 'upright', lidLift: 2, lidTilt: true, foam: 3, spill: 3, steam: 3 }]] },
      { hide: true, props: [['recipeCook', { n: 15, eyes: 'wide', alert: true, lidLift: 3, lidTilt: true, foam: 3, spill: 3, steam: 3 }]] },
      { hide: true, props: [['recipeCook', { n: 16, eyes: 'wide', alert: true, lidLift: 2, lidTilt: true, foam: 3, spill: 3, steam: 2 }]] },
      // 17-21: Scrambles up-right behind book & SLAMS background lid shut (*PHÙ!*), turns heat low!
      { hide: true, props: [['recipeCook', { n: 17, bx: 7, by: 6, eyes: 'wince', armR: 'reach', lidLift: 2, lidTilt: true, foam: 2, spill: 2, steam: 2 }]] },
      { hide: true, props: [['recipeCook', { n: 18, bx: 8, by: 6, sq: 1, eyes: 'wince', armR: 'press', lidLift: 0, foam: 1, spill: 2, pff: 1, lowFlame: true }]] },
      { hide: true, props: [['recipeCook', { n: 19, bx: 8, by: 6, sq: 1, eyes: 'closed', armR: 'press', lidLift: 0, spill: 1, pff: 2, lowFlame: true }]] },
      { hide: true, props: [['recipeCook', { n: 20, bx: 8, by: 6, eyes: 'closed', armR: 'press', lidLift: 0, lowFlame: true }]] },
      { hide: true, props: [['recipeCook', { n: 21, bx: 8, by: 6, breathe: 1, eyes: 'closed', armR: 'press', lidLift: 0, lowFlame: true }]] },
      // 22-27: Drops smoothly back behind the giant floor cookbook & keeps reading!
      { hide: true, props: [['recipeCook', { n: 22, bx: 5, by: 7, eyes: 'upright', lidLift: 0, lowFlame: true }]] },
      { hide: true, props: [['recipeCook', { n: 23, bx: 3, by: 7, eyes: 'right', lidLift: 0, steam: 1 }]] },
      { hide: true, props: [['recipeCook', { n: 24, bx: 3, by: 7, eyes: 'downleft', lidLift: 0 }]] },
      { hide: true, props: [['recipeCook', { n: 25, bx: 3, by: 7, breathe: 1, eyes: 'down', lidLift: 0, steam: 1 }]] },
      { hide: true, props: [['recipeCook', { n: 26, bx: 3, by: 7, eyes: 'downright', lidLift: 0 }]] },
      { hide: true, props: [['recipeCook', { n: 27, bx: 3, by: 7, eyes: 'downleft', lidLift: 0 }]] },
    ],
  },
  'tooling.chop': {
    ms: 105,
    frames: [
      // 0-1: Calm focus sizing up the cucumber & tomato.
      { hide: true, props: [['chop', { eyes: 'right', knife: 'ready', veg: 'both', vegLen: 4 }]] },
      { hide: true, props: [['chop', { eyes: 'right', knife: 'ready', veg: 'both', vegLen: 4 }]] },
      // 2-5: Dramatic coiled *SHING!* hold (~420ms) with pulsing star flash & eye gleam!
      { hide: true, props: [['chop', { sq: 1, animeEyes: 'focus', knife: 'high', veg: 'both', vegLen: 4 }]] },
      { hide: true, props: [['chop', { sq: 1, animeEyes: 'glint', knife: 'high', glint: 1, veg: 'both', vegLen: 4 }]] },
      { hide: true, props: [['chop', { sq: 1, animeEyes: 'glint', knife: 'high', glint: 2, veg: 'both', vegLen: 4 }]] },
      { hide: true, props: [['chop', { sq: 1, animeEyes: 'glint', knife: 'high', glint: 3, veg: 'both', vegLen: 4 }]] },
      // 4-12: Rock-steady locked-in `sq: 1` stance while multi-blade blur sends slices arcing into towers!
      { hide: true, props: [['chop', { sq: 1, animeEyes: 'focus', knife: 'blur', blur: 0, veg: 'both', vegLen: 3, arcs: [[14, 9, 'c']] }]] },
      { hide: true, props: [['chop', { sq: 1, animeEyes: 'focus', knife: 'blur', blur: 1, veg: 'both', vegLen: 2, arcs: [[16, 6, 'c'], [14, 10, 'c']], stackA: 1 }]] },
      { hide: true, props: [['chop', { sq: 1, animeEyes: 'focus', knife: 'blur', blur: 2, veg: 'both', vegLen: 1, arcs: [[18, 7, 'c'], [16, 5, 'c'], [14, 9, 'c']], stackA: 2 }]] },
      { hide: true, props: [['chop', { sq: 1, animeEyes: 'focus', knife: 'blur', blur: 3, veg: 'tomato', vegLen: 4, arcs: [[18, 9, 'c'], [17, 6, 'c']], stackA: 3 }]] },
      { hide: true, props: [['chop', { sq: 1, animeEyes: 'focus', knife: 'blur', blur: 0, veg: 'tomato', vegLen: 3, arcs: [[18, 8, 'c'], [15, 9, 't']], stackA: 4 }]] },
      { hide: true, props: [['chop', { sq: 1, animeEyes: 'focus', knife: 'blur', blur: 1, veg: 'tomato', vegLen: 2, arcs: [[18, 5, 't'], [15, 10, 't']], stackA: 5 }]] },
      { hide: true, props: [['chop', { sq: 1, animeEyes: 'focus', knife: 'blur', blur: 2, veg: 'tomato', vegLen: 1, arcs: [[20, 6, 't'], [18, 4, 't'], [15, 9, 't']], stackA: 5, stackB: 1 }]] },
      { hide: true, props: [['chop', { sq: 1, animeEyes: 'focus', knife: 'blur', blur: 3, veg: 'none', vegLen: 0, arcs: [[21, 8, 't'], [19, 5, 't']], stackA: 5, stackB: 2 }]] },
      { hide: true, props: [['chop', { sq: 1, animeEyes: 'focus', knife: 'blur', blur: 1, veg: 'none', vegLen: 0, arcs: [[21, 7, 't'], [20, 4, 't']], stackA: 5, stackB: 3 }]] },
      // 13-17: Stoic *KACHIN!* freeze — calm closed -> cool glint/smirk as final slice lands *pat!* on top!
      { hide: true, props: [['chop', { eyes: 'closed', knife: 'hero', veg: 'none', arcs: [[21, 6, 't']], stackA: 5, stackB: 4, sparkle: 1 }]] },
      { hide: true, props: [['chop', { eyes: 'closed', knife: 'hero', veg: 'none', arcs: [[21, 7, 't']], stackA: 5, stackB: 4, sparkle: 1 }]] },
      { hide: true, props: [['chop', { animeEyes: 'smirk', knife: 'hero', veg: 'none', arcs: [[21, 8, 't']], stackA: 5, stackB: 4 }]] },
      { hide: true, props: [['chop', { animeEyes: 'smirk', knife: 'hero', veg: 'none', stackA: 5, stackB: 5, sparkle: 2 }]] },
      { hide: true, props: [['chop', { animeEyes: 'smirk', knife: 'hero', veg: 'none', stackA: 5, stackB: 5, sparkle: 2 }]] },
      // 18-22: Neat stacks glide smoothly off right -> fresh veggies drop in for seamless loop!
      { hide: true, props: [['chop', { eyes: 'right', knife: 'ready', veg: 'none', stackA: 5, stackB: 5, stackShift: 2 }]] },
      { hide: true, props: [['chop', { eyes: 'right', knife: 'ready', veg: 'none', stackA: 5, stackB: 5, stackShift: 4 }]] },
      { hide: true, props: [['chop', { eyes: 'open', knife: 'ready', veg: 'none', arcs: [[14, 11, 'c'], [17, 11, 't']] }]] },
      { hide: true, props: [['chop', { eyes: 'right', knife: 'ready', veg: 'both', vegLen: 4 }]] },
      { hide: true, props: [['chop', { eyes: 'right', knife: 'ready', veg: 'both', vegLen: 4 }]] },
    ],
  },
  'tooling.chop-front': {
    ms: 100,
    frames: [
      // 0-1: Front-facing Chef Clawd sizes up colorful veggies lined up on the LEFT.
      { hide: true, props: [['chopFront', { face: 'calm', knife: 'ready', leftItems: ['c', 'o', 't'], leftLen: 3 }]] },
      { hide: true, props: [['chopFront', { face: 'calm', knife: 'ready', leftItems: ['c', 'o', 't'], leftLen: 3 }]] },
      // 2-5: Dramatic coiled *SHING!* hold (~400ms) with pulsing star flash & glowing eye gleam!
      { hide: true, props: [['chopFront', { sq: 1, face: 'shing', knife: 'shing', leftItems: ['c', 'o', 't'], leftLen: 3 }]] },
      { hide: true, props: [['chopFront', { sq: 1, face: 'shing', knife: 'shing', glint: 1, leftItems: ['c', 'o', 't'], leftLen: 3 }]] },
      { hide: true, props: [['chopFront', { sq: 1, face: 'shing', knife: 'shing', glint: 2, leftItems: ['c', 'o', 't'], leftLen: 3 }]] },
      { hide: true, props: [['chopFront', { sq: 1, face: 'shing', knife: 'shing', glint: 3, leftItems: ['c', 'o', 't'], leftLen: 3 }]] },
      // 6-15: Surgical rhythmic slicing on LEFT while slices arc in a smooth continuous stream over his hat!
      { hide: true, props: [['chopFront', { sq: 1, face: 'focus', knife: 'blitz', slash: 0, leftItems: ['c', 'o', 't'], leftLen: 2, arcs: [[5, 7, 'c']] }]] },
      { hide: true, props: [['chopFront', { sq: 1, face: 'focus', knife: 'blitz', slash: 1, leftItems: ['c', 'o', 't'], leftLen: 1, arcs: [[6, 3, 'c'], [5, 7, 'c']] }]] },
      { hide: true, props: [['chopFront', { sq: 1, face: 'focus', knife: 'blitz', slash: 0, leftItems: ['o', 't'], leftLen: 3, arcs: [[11, 0, 'c'], [6, 3, 'c'], [5, 7, 'o']], stacks: [1, 0, 0] }]] },
      { hide: true, props: [['chopFront', { sq: 1, face: 'focus', knife: 'blitz', slash: 1, leftItems: ['o', 't'], leftLen: 2, arcs: [[16, 4, 'c'], [11, 0, 'c'], [6, 3, 'o']], stacks: [2, 0, 0] }]] },
      { hide: true, props: [['chopFront', { sq: 1, face: 'focus', knife: 'blitz', slash: 0, leftItems: ['o', 't'], leftLen: 1, arcs: [[16, 8, 'c'], [15, 2, 'o'], [11, 0, 'o']], stacks: [3, 0, 0] }]] },
      { hide: true, props: [['chopFront', { sq: 1, face: 'focus', knife: 'blitz', slash: 1, leftItems: ['t'], leftLen: 3, arcs: [[19, 7, 'o'], [15, 2, 'o'], [5, 7, 't']], stacks: [4, 1, 0] }]] },
      { hide: true, props: [['chopFront', { sq: 1, face: 'focus', knife: 'blitz', slash: 0, leftItems: ['t'], leftLen: 2, arcs: [[19, 8, 'o'], [11, 0, 't'], [6, 3, 't']], stacks: [4, 2, 0] }]] },
      { hide: true, props: [['chopFront', { sq: 1, face: 'focus', knife: 'blitz', slash: 1, leftItems: ['t'], leftLen: 1, arcs: [[19, 6, 'o'], [16, 3, 't'], [11, 0, 't']], stacks: [4, 3, 1] }]] },
      { hide: true, props: [['chopFront', { sq: 1, face: 'focus', knife: 'blitz', slash: 0, leftItems: [], leftLen: 0, arcs: [[22, 7, 't'], [17, 3, 't']], stacks: [4, 4, 2] }]] },
      { hide: true, props: [['chopFront', { sq: 1, face: 'focus', knife: 'blitz', slash: 1, leftItems: [], leftLen: 0, arcs: [[22, 8, 't'], [19, 5, 't']], stacks: [4, 4, 3] }]] },
      // 14-18: Stoic *KACHIN!* finisher — blade upright gleaming, final slice drops *pat!* onto 3rd stack!
      { hide: true, props: [['chopFront', { face: 'closed', knife: 'hero', leftItems: [], arcs: [[22, 7, 't']], stacks: [4, 4, 3], sparkle: 1 }]] },
      { hide: true, props: [['chopFront', { face: 'closed', knife: 'hero', leftItems: [], arcs: [[22, 9, 't']], stacks: [4, 4, 3], sparkle: 1 }]] },
      { hide: true, props: [['chopFront', { face: 'smirk', knife: 'hero', leftItems: [], stacks: [4, 4, 4], sparkle: 2 }]] },
      { hide: true, props: [['chopFront', { face: 'smirk', knife: 'hero', leftItems: [], stacks: [4, 4, 4], sparkle: 2 }]] },
      // 18-21: Stacks glide off right -> fresh ingredients drop onto left for seamless loop!
      { hide: true, props: [['chopFront', { face: 'calm', knife: 'ready', leftItems: [], stacks: [4, 4, 4], shiftRight: 3 }]] },
      { hide: true, props: [['chopFront', { face: 'calm', knife: 'ready', leftItems: [], stacks: [4, 4, 4], shiftRight: 6 }]] },
      { hide: true, props: [['chopFront', { face: 'calm', knife: 'ready', leftItems: [], arcs: [[2, 10, 'o'], [5, 10, 'c']] }]] },
      { hide: true, props: [['chopFront', { face: 'calm', knife: 'ready', leftItems: ['c', 'o', 't'], leftLen: 3 }]] },
    ],
  },
})


// RESPONDING.SERVE — "Order Up!" Smug Master Chef Clawd builds suspense at the
// pass, cracks the gleaming silver cloche open millimeter by millimeter as anime
// golden light leaks out, snaps it skyward in a radiant Chuuka Ichiban burst,
// and proudly showcases the steaming gourmet masterpiece!
PROPS.serve = (
  g,
  {
    sq = 0,
    breathe = 0,
    eyes = 'smug',
    clocheY = 9,
    clocheTilt = 0,
    arm = 'rest',
    towelWave = false,
    motion = false,
    crack = 0,
    radiance = 0,
    steam = 0,
    sparkle = 0,
  } = {},
) => {
  const bx = 1
  const by = BY + sq + (breathe ? 1 : 0)

  // Golden Chuuka Ichiban sunburst & anime light-leak rays BEHIND the platter & cloche!
  if (crack === 1) {
    put(g, 13, 11, AU); put(g, 22, 11, Y)
  } else if (crack === 2) {
    drawSlashLine(g, 15, 11, 13, 7, Y, 0)
    drawSlashLine(g, 21, 11, 23, 7, AU, 0)
  } else if (crack === 3) {
    drawSlashLine(g, 15, 11, 12, 5, WT, Y)
    drawSlashLine(g, 18, 9, 18, 4, Y, 0)
    drawSlashLine(g, 21, 11, 23, 5, AU, 0)
  } else if (crack === 4) {
    // Blinding rays blasting outward from behind the slightly-cracked silver dome!
    drawSlashLine(g, 15, 11, 11, 3, WT, Y)
    drawSlashLine(g, 18, 9, 16, 1, Y, AU)
    drawSlashLine(g, 20, 10, 23, 2, WT, Y)
    drawSlashLine(g, 14, 12, 11, 8, AU, 0)
    drawSlashLine(g, 22, 12, 23, 8, Y, 0)
  }

  if (radiance === 1) {
    // Explosive snap-open sunburst erupting across the upper right & over Clawd!
    drawSlashLine(g, 18, 11, 10, 0, WT, Y)
    drawSlashLine(g, 18, 11, 14, 0, AU, Y)
    drawSlashLine(g, 19, 11, 19, 0, WT, Y)
    drawSlashLine(g, 20, 11, 23, 1, Y, AU)
    drawSlashLine(g, 17, 12, 11, 6, Y, 0)
    drawSlashLine(g, 21, 12, 23, 6, AU, 0)
    put(g, 16, 8, WT); put(g, 21, 8, WT)
  } else if (radiance === 2) {
    // Alternating shimmering anime rays during proud showcase!
    drawSlashLine(g, 18, 11, 12, 1, AU, Y)
    drawSlashLine(g, 19, 11, 17, 0, WT, Y)
    drawSlashLine(g, 20, 11, 22, 0, Y, AU)
    drawSlashLine(g, 20, 12, 23, 5, AU, 0)
    drawSlashLine(g, 17, 12, 12, 7, Y, 0)
  } else if (radiance === 3) {
    // Warm lingering golden aura framing the masterpiece.
    drawSlashLine(g, 18, 11, 13, 3, Y, 0)
    drawSlashLine(g, 19, 11, 19, 2, AU, 0)
    drawSlashLine(g, 21, 11, 23, 4, Y, 0)
    put(g, 15, 4, AU); put(g, 22, 3, WT)
  }

  // White-tablecloth bistro pass counter (`x = 12..23, y = 14..17`).
  box(g, 12, 14, 12, 1, WT)
  box(g, 12, 15, 12, 3, BR)
  for (const fx of [12, 15, 18, 21]) put(g, fx, 15, L)
  box(g, 13, 16, 10, 2, D)

  // Large gleaming porcelain platter (`x = 13..22, y = 13`).
  box(g, 13, 13, 10, 1, WT)
  put(g, 13, 13, L); put(g, 22, 13, L)

  // Gourmet dish showcase (`clocheY < 9`) — hidden inside blinding crack light at first,
  // then fully revealed as a rich glazed centerpiece with ruby sauce & fresh herbs!
  if (clocheY <= 6) {
    box(g, 15, 12, 7, 1, OR)
    box(g, 16, 11, 5, 1, Y)
    box(g, 17, 10, 3, 1, OR)
    put(g, 17, 11, R); put(g, 18, 10, WT); put(g, 19, 12, R); put(g, 19, 11, WT)
    put(g, 14, 12, GR); put(g, 22, 12, GR)
    if (steam === 1) {
      put(g, 18, 8, WT); put(g, 19, 6, L)
    } else if (steam === 2) {
      put(g, 19, 8, WT); put(g, 18, 6, L); put(g, 19, 5, WT)
    } else if (steam === 3) {
      put(g, 17, 7, WT); put(g, 19, 6, L)
    }
  } else if (clocheY === 7) {
    // Glimpsed glowing edge of the dish bathed in blinding golden crack light.
    box(g, 14, 12, 8, 1, Y)
    box(g, 16, 11, 5, 1, WT)
    put(g, 17, 12, OR); put(g, 19, 12, OR)
  }

  // 3/4 Smug Master Chef Clawd (`x = 1..10`) with crisp chef toque & waiter towel!
  draw34Clawd(g, { x: bx, y: BY + (breathe ? 1 : 0), sq, eyes: 'closed', legs: 'stand' })

  // Warm golden rim-light reflection on Clawd facing the glowing dish!
  if (crack >= 3 || radiance >= 1) {
    put(g, bx + 9, by, Y)
    put(g, bx + 9, by + Math.max(4, BODY_H - sq - 1), Y)
    if (radiance === 1 || crack === 4) put(g, bx + 9, by + 1, WT)
  }

  const ey = by + (sq > 0 ? 1 : 2)
  const ex0 = bx + 4
  const ex1 = bx + 8
  box(g, ex0 - 1, ey, 3, 3, B)
  box(g, ex1 - 1, ey, 2, 3, B)
  if (eyes === 'smug') {
    // Half-lidded confident sideways glance toward the cloche!
    box(g, ex0, ey, 2, 1, K); put(g, ex0 + 1, ey + 1, K)
    box(g, ex1 - 1, ey, 2, 1, K); put(g, ex1, ey + 1, K)
  } else if (eyes === 'smugGlint') {
    // Half-lidded smirk with golden light gleaming in his eyes!
    box(g, ex0, ey, 2, 1, K); put(g, ex0 + 1, ey + 1, Y)
    box(g, ex1 - 1, ey, 2, 1, K); put(g, ex1, ey + 1, WT)
  } else if (eyes === 'wide') {
    box(g, ex0, ey, 1, 3, K)
    box(g, ex1, ey, 1, 3, K)
  } else if (eyes === 'closed') {
    box(g, ex0, ey + 1, 2, 1, K)
    box(g, ex1 - 1, ey + 1, 2, 1, K)
  } else if (eyes === 'happy') {
    put(g, ex0 - 1, ey + 1, K); put(g, ex0, ey, K); put(g, ex0 + 1, ey + 1, K)
    put(g, ex1 - 1, ey + 1, K); put(g, ex1, ey, K)
  } else if (eyes === 'wink') {
    box(g, ex0, ey, 1, 2, K)
    box(g, ex1 - 1, ey + 1, 2, 1, K)
  }

  // Tall pleated white chef hat.
  art(g, bx + 1, by - 5, [
    '..wwww..',
    '.wwwwww.',
    'wllwwllw',
    'wwwwwwww',
    '.llllll.',
  ], { w: WT, l: L })
  if (crack >= 3 || radiance >= 1) put(g, bx + 8, by - 2, AU)

  // Left arm & crisp white waiter towel (`towelWave` raises arm slightly in proud flourish).
  if (towelWave) {
    box(g, 0, by + 2, 1, 2, B)
    put(g, 0, by + 4, WT)
    put(g, 0, by + 5, L)
  } else {
    box(g, 0, by + 4, 1, 2, B)
    put(g, 0, by + 5, WT)
    put(g, 0, by + 6, L)
  }

  // Right arm — either resting, gripping/pressing the gold finial knob, or sweeping cloche high.
  const cx = 14 - clocheTilt
  const knobX = cx + 4
  const knobY = clocheY
  if (arm === 'grip' || arm === 'lift') {
    drawSlashLine(g, bx + 9, by + 3, knobX - 1, Math.max(1, knobY), MB, 0)
    put(g, knobX - 1, Math.max(1, knobY), B)
  } else {
    box(g, bx + 10, by + 4, 1, 2, MB)
  }

  // Sweep motion blur trail when snapping cloche skyward!
  if (motion) {
    drawSlashLine(g, 20, 9, 17, 5, L, 0)
    put(g, 19, 8, WT); put(g, 16, 5, WT)
  }

  // Gleaming silver cloche dome (`9x4`) with wide brass finial grip.
  art(g, cx, clocheY, [
    '...yyy...',
    '..lllll..',
    '.llwwlll.',
    'lllllllll',
  ], { y: Y, l: L, w: WT })

  // Blinding light ribbon strictly inside the cracked gap BELOW the silver rim!
  if (crack === 1) {
    box(g, 15, 12, 7, 1, Y)
  } else if (crack === 2) {
    box(g, 14, 12, 8, 1, Y)
    box(g, 16, 12, 4, 1, WT)
  } else if (crack === 3) {
    box(g, 14, 12, 8, 1, WT)
    put(g, 14, 12, Y); put(g, 21, 12, Y)
    put(g, 12, 11, Y); put(g, 23, 11, Y)
  } else if (crack === 4) {
    box(g, 14, 11, 8, 2, Y)
    box(g, 15, 11, 6, 2, WT)
    put(g, 13, 12, AU); put(g, 22, 12, AU)
  }

  if (sparkle === 1) {
    put(g, 22, 7, WT); put(g, 21, 7, Y); put(g, 23, 7, Y); put(g, 22, 6, Y); put(g, 22, 8, Y)
  } else if (sparkle === 2) {
    put(g, 15, 7, WT); put(g, 14, 7, Y); put(g, 16, 7, Y); put(g, 15, 6, Y); put(g, 15, 8, Y)
    put(g, 22, 9, Y)
  }
}
HELD.add('serve')
HATLESS.add('responding.serve')

Object.assign(ANIMS, {
  'responding.serve': {
    ms: 140,
    frames: [
      // 0-1: Confident smug chef beside the gleaming covered cloche.
      { hide: true, props: [['serve', { eyes: 'smug', clocheY: 9, arm: 'rest' }]] },
      { hide: true, props: [['serve', { eyes: 'smug', clocheY: 9, arm: 'rest' }]] },
      // 2-5: Build-up suspense — grips the gold knob, crouches with a knowing pause!
      { hide: true, props: [['serve', { eyes: 'smug', clocheY: 9, arm: 'grip' }]] },
      { hide: true, props: [['serve', { sq: 1, eyes: 'closed', clocheY: 9, arm: 'grip' }]] },
      { hide: true, props: [['serve', { sq: 1, eyes: 'closed', clocheY: 9, arm: 'grip' }]] },
      { hide: true, props: [['serve', { sq: 1, eyes: 'smug', clocheY: 9, arm: 'grip' }]] },
      // 6-8: Slow millimeter crack (`clocheY: 8`) -> golden anime light starts seeping out!
      { hide: true, props: [['serve', { sq: 1, eyes: 'smug', clocheY: 8, arm: 'lift', crack: 1 }]] },
      { hide: true, props: [['serve', { sq: 1, eyes: 'smugGlint', clocheY: 8, arm: 'lift', crack: 2 }]] },
      { hide: true, props: [['serve', { sq: 1, eyes: 'smugGlint', clocheY: 8, arm: 'lift', crack: 3 }]] },
      // 9-11: Slowly cracks a hair wider (`clocheY: 7, tilt: 1`) -> light surges dramatically!
      { hide: true, props: [['serve', { sq: 1, eyes: 'smugGlint', clocheY: 7, clocheTilt: 1, arm: 'lift', crack: 4 }]] },
      { hide: true, props: [['serve', { sq: 1, eyes: 'closed', clocheY: 7, clocheTilt: 1, arm: 'lift', crack: 4 }]] },
      // 11-13: SNAP OPEN! Sweeps cloche skyward -> explosive Chuuka Ichiban golden burst!
      { hide: true, props: [['serve', { eyes: 'wide', clocheY: 4, clocheTilt: 2, arm: 'lift', motion: true, radiance: 1, steam: 1 }]] },
      { hide: true, props: [['serve', { eyes: 'wide', clocheY: 1, clocheTilt: 3, arm: 'lift', towelWave: true, radiance: 1, steam: 2, sparkle: 1 }]] },
      { hide: true, props: [['serve', { eyes: 'closed', clocheY: 1, clocheTilt: 3, arm: 'lift', towelWave: true, radiance: 2, steam: 3, sparkle: 2 }]] },
      // 14-20: Proud chef showcase — holds cloche high, presents dish & takes a proud bow!
      { hide: true, props: [['serve', { eyes: 'happy', clocheY: 2, clocheTilt: 3, arm: 'lift', towelWave: true, radiance: 2, steam: 1, sparkle: 1 }]] },
      { hide: true, props: [['serve', { eyes: 'happy', clocheY: 2, clocheTilt: 3, arm: 'lift', towelWave: true, radiance: 2, steam: 2, sparkle: 2 }]] },
      { hide: true, props: [['serve', { breathe: 1, eyes: 'closed', clocheY: 2, clocheTilt: 3, arm: 'lift', towelWave: true, radiance: 3, steam: 3, sparkle: 1 }]] },
      { hide: true, props: [['serve', { breathe: 1, eyes: 'happy', clocheY: 2, clocheTilt: 3, arm: 'lift', towelWave: true, radiance: 3, steam: 1, sparkle: 2 }]] },
      { hide: true, props: [['serve', { eyes: 'smug', clocheY: 2, clocheTilt: 3, arm: 'lift', towelWave: true, radiance: 3, steam: 2, sparkle: 1 }]] },
      { hide: true, props: [['serve', { eyes: 'smug', clocheY: 2, clocheTilt: 3, arm: 'lift', radiance: 3, steam: 3 }]] },
      // 20-24: Smoothly lowers silver cloche back onto platter -> settled smug poise!
      { hide: true, props: [['serve', { eyes: 'smug', clocheY: 4, clocheTilt: 2, arm: 'lift', steam: 1 }]] },
      { hide: true, props: [['serve', { eyes: 'smug', clocheY: 6, clocheTilt: 1, arm: 'lift', steam: 2 }]] },
      { hide: true, props: [['serve', { eyes: 'smug', clocheY: 8, arm: 'lift' }]] },
      { hide: true, props: [['serve', { sq: 1, eyes: 'closed', clocheY: 9, arm: 'grip' }]] },
      { hide: true, props: [['serve', { eyes: 'smug', clocheY: 9, arm: 'rest' }]] },
      { hide: true, props: [['serve', { eyes: 'smug', clocheY: 9, arm: 'rest' }]] },
    ],
  },
})

// ERROR.SPILL — Authentic Clawd slapstick: walks forward balancing a brimming
// saucy dish, steps on a banana peel (`tuck` tumble like `idle.kickflip`),
// faceplants into `lie: 2` / `'x'` WASTED pose (like `idle.boxing`) as the
// sky-high plate slams upside-down onto his head, drenching him & the floor in
// thick glossy liquid sauce and food splatters!
PROPS.spill = (
  g,
  {
    dx = -4,
    dy = 0,
    sq = 0,
    lie,
    hat = 'head',
    plate = 'hand',
    foodSplash = 0,
    mess = 0,
    banana = 'floor',
    drip = 0,
    smoke = 0,
    steam = 0,
    alert = false,
    dust = false,
    towel = 'rest',
  } = {},
) => {
  const s = sq ?? lie ?? 0
  const bh = BODY_H - s
  const bx = BX + dx - s
  const bw = BODY_W + 2 * s
  const by = lie !== undefined ? GROUND - bh : BY + dy + s

  // 1) Banana peel hazard on floor ahead (`x = 15..17, y = 17`).
  if (banana === 'floor') {
    put(g, 15, 17, Y); put(g, 16, 16, AU); put(g, 17, 17, Y); put(g, 16, 17, Y)
  } else if (banana === 'kick') {
    put(g, 17, 15, Y); put(g, 18, 16, AU); put(g, 19, 15, Y)
  } else if (banana === 'far') {
    put(g, 21, 17, AU); put(g, 22, 17, Y)
  }

  // 2) Wide glossy liquid sauce puddle + messy chunks on the floor (`y = 16..17`).
  if (mess === 1) {
    box(g, 1, 17, 22, 1, R)
    box(g, 4, 17, 3, 1, OR); box(g, 18, 17, 3, 1, Y)
    put(g, 5, 17, WT); put(g, 12, 17, WT); put(g, 19, 17, WT)
    put(g, 3, 16, R); put(g, 4, 16, Y); put(g, 20, 16, OR); put(g, 21, 16, R); put(g, 22, 17, GR)
  } else if (mess === 2) {
    box(g, 10, 17, 13, 1, R)
    put(g, 14, 17, Y); put(g, 18, 17, WT); put(g, 20, 17, GR); put(g, 21, 16, OR)
  } else if (mess === 3) {
    box(g, 17, 17, 6, 1, R)
    put(g, 19, 17, WT); put(g, 21, 17, GR)
  }

  // 3) Crisp white waiter towel over left arm (or sweeping floor during recovery).
  if (towel === 'sweep1') {
    box(g, 6, 16, 5, 1, WT); box(g, 7, 17, 4, 1, L)
  } else if (towel === 'sweep2') {
    box(g, 13, 16, 5, 1, WT); box(g, 14, 17, 4, 1, L)
  } else if (lie === undefined && dy === 0) {
    const tx = bx - 2
    if (tx >= 0) {
      put(g, tx, by + 5, WT)
      put(g, tx, by + 6, L)
    }
  }

  // 4) Dust puff when he slams down into `lie: 2`!
  if (dust) {
    put(g, bx - 1, 15, WT); put(g, bx - 2, 16, L)
    put(g, bx + bw, 15, WT); put(g, bx + bw + 1, 16, L)
  }

  // 5) Pleated white chef hat (`head`, `pop`, `fly`, `dropLeft`, `floorLeft`, `flyBack`).
  if (hat === 'head' || hat === 'pop') {
    const hy = by - 5 - (hat === 'pop' ? 1 : 0)
    art(g, bx + 2, hy, [
      '..wwww..',
      '.wwwwww.',
      'wllwwllw',
      'wwwwwwww',
      '.llllll.',
    ], { w: WT, l: L })
  } else if (hat === 'fly') {
    art(g, 0, 4, [
      '.wwww.',
      'wllwwl',
      'wwwwww',
      '.llll.',
    ], { w: WT, l: L })
  } else if (hat === 'dropLeft') {
    art(g, 0, 9, [
      '.wwww.',
      'wllwwl',
      'wwwwww',
      '.llll.',
    ], { w: WT, l: L })
  } else if (hat === 'floorLeft') {
    art(g, 0, 14, [
      '.lll.',
      'wwwww',
      'wlwwl',
      '.www.',
    ], { w: WT, l: L })
  } else if (hat === 'flyBack') {
    art(g, bx + 2, 1, [
      '..wwww..',
      '.wwwwww.',
      'wllwwllw',
      'wwwwwwww',
    ], { w: WT, l: L })
  }

  // 6) Saucy dish & plate (`hand`, `launch`, `sky`, `dropMid`, `dropLow`, `headImpact`, `headBounce`, `headRest`).
  if (plate === 'hand') {
    // Deep saucy bowl/plate (`7x1`) brimming with glossy golden-red liquid gravy & noodles!
    const px = Math.min(17, bx + bw - 1)
    const py = by + 1
    box(g, px, py, 7, 1, WT)
    put(g, px, py, L); put(g, px + 6, py, L)
    box(g, px + 1, py - 1, 5, 1, R)
    put(g, px + 2, py - 1, WT); put(g, px + 4, py - 1, Y)
    box(g, px + 2, py - 2, 3, 1, Y)
    put(g, px + 3, py - 2, OR); put(g, px + 5, py - 1, GR)
    if (steam === 1) { put(g, px + 3, py - 4, WT); put(g, px + 4, py - 6, L) }
    else if (steam === 2) { put(g, px + 4, py - 4, WT); put(g, px + 3, py - 5, L) }
  } else if (plate === 'launch') {
    // Saucy stream trails off the spinning airborne plate!
    box(g, 13, 4, 7, 1, WT); put(g, 13, 4, L); put(g, 19, 4, L)
    box(g, 14, 2, 3, 1, R); put(g, 15, 1, Y); put(g, 16, 2, WT); put(g, 18, 2, OR); put(g, 17, 3, GR)
    put(g, 14, 5, R); put(g, 17, 6, Y)
  } else if (plate === 'sky') {
    // Flipped plate high overhead with heavy liquid ribbons & chunks dangling underneath!
    art(g, 9, 0, [
      '..lllll..',
      'lwwwwwwwl',
    ], { l: L, w: WT })
    box(g, 10, 2, 5, 1, R); put(g, 12, 2, WT); put(g, 14, 2, Y)
    put(g, 10, 3, Y); put(g, 11, 4, R); put(g, 13, 3, R); put(g, 13, 4, WT); put(g, 15, 3, GR)
  } else if (plate === 'dropMid') {
    put(g, 10, 2, L); put(g, 16, 2, L)
    art(g, 9, 5, [
      '..lllll..',
      'lwwwwwwwl',
    ], { l: L, w: WT })
    // Hanging liquid sheet splashing down just ahead of the plate!
    box(g, 10, 7, 6, 1, R); put(g, 12, 7, Y); put(g, 14, 7, WT)
    put(g, 10, 8, R); put(g, 11, 9, Y); put(g, 13, 8, OR); put(g, 13, 9, R); put(g, 15, 8, GR)
  } else if (plate === 'dropLow') {
    put(g, 10, 5, L); put(g, 16, 5, L)
    art(g, 9, 8, [
      '..lllll..',
      'lwwwwwwwl',
    ], { l: L, w: WT })
    // Leading wave of liquid hits his head right before the plate lands!
    box(g, 10, 10, 6, 2, R); put(g, 11, 10, Y); put(g, 13, 11, WT); put(g, 15, 10, OR)
    put(g, 10, 12, Y); put(g, 12, 12, R); put(g, 14, 12, GR)
  } else if (plate === 'headImpact' || plate === 'headBounce' || plate === 'headRest') {
    // Upside-down plate SMACKED onto Clawd's head, dripping thick glossy liquid down his forehead!
    const py = plate === 'headBounce' ? 10 : plate === 'headImpact' ? 12 : 11
    art(g, 9, py, [
      '..lllll..',
      'lwwwwwwwl',
      'lllllllll',
    ], { l: L, w: WT })
    // Crisp white overturned plate dome with food chunks on top & thick liquid oozing BELOW the rim!
    put(g, 11, py, Y); put(g, 13, py, R); put(g, 15, py, GR)
    put(g, 10, py + 1, R); put(g, 15, py + 1, OR)
    // Gooey liquid sauce curtains oozing straight down from the rim between his `X X` eyes (`x = 9..16`)!
    box(g, 9, py + 2, 8, 1, R)
    put(g, 10, py + 2, Y); put(g, 12, py + 2, WT); put(g, 15, py + 2, OR)
    put(g, 10, py + 3, R); put(g, 10, py + 4, Y)
    put(g, 12, py + 3, R); put(g, 12, py + 4, WT); put(g, 12, py + 5, R)
    put(g, 14, py + 3, OR); put(g, 14, py + 4, R)
    put(g, 16, py + 3, Y); put(g, 16, py + 4, GR)
    // Side splashes on left & right shoulders + glossy highlights on the floor!
    put(g, 5, 16, R); put(g, 6, 16, WT); put(g, 20, 16, R); put(g, 21, 15, Y)
  }

  // 7) Crown liquid SPLASH waves bursting outward when the plate slams his head!
  if (foodSplash === 1) {
    // Dramatic twin liquid arcs spraying out left and right like water/gravy!
    drawSlashLine(g, 9, 12, 4, 7, R, Y)
    drawSlashLine(g, 17, 12, 22, 7, R, OR)
    put(g, 5, 9, WT); put(g, 3, 9, Y); put(g, 6, 6, GR)
    put(g, 21, 9, WT); put(g, 23, 9, Y); put(g, 19, 6, OR)
    put(g, 11, 8, R); put(g, 13, 6, WT); put(g, 15, 7, Y)
  } else if (foodSplash === 2) {
    // Heavy liquid droplets raining down everywhere!
    put(g, 3, 10, R); put(g, 5, 8, WT); put(g, 7, 10, Y)
    put(g, 19, 10, R); put(g, 21, 8, WT); put(g, 22, 12, OR); put(g, 18, 12, GR)
    put(g, 4, 13, Y); put(g, 6, 13, R)
  }

  // 8) Slow gooey drip sliding off his chin & outer corners (`x = 13`, `x = 16`)!
  if (drip === 1) { put(g, 13, 16, WT); put(g, 16, 15, R) }
  else if (drip === 2) { put(g, 13, 17, Y); put(g, 16, 16, WT) }
  else if (drip === 3) { put(g, 12, 16, R); put(g, 14, 16, WT); put(g, 16, 17, OR) }

  // 9) Alert `!` and comic dizzy/steamy wisps rising off the messy head-plate!
  if (alert) glyph(g, '!', 21, 1, R)
  if (smoke === 1) { put(g, 13, 8, L); put(g, 14, 6, G) }
  else if (smoke === 2) { put(g, 14, 7, L); put(g, 13, 5, G) }
  else if (smoke === 3) { put(g, 13, 7, G); put(g, 14, 5, L) }
}
HELD.add('spill')
HATLESS.add('error.spill')

Object.assign(ANIMS, {
  'error.spill': {
    ms: 125,
    frames: [
      // 0-2: Authentic Clawd walks right balancing a brimming saucy plate (banana ahead!).
      { dx: -4, armR: 'mid', eyes: 'happy', props: [['spill', { dx: -4, steam: 1 }]] },
      { dx: -3, legs: 'walkA', armR: 'mid', eyes: 'happy', props: [['spill', { dx: -3, steam: 2 }]] },
      { dx: -2, legs: 'walkB', armR: 'mid', eyes: 'right', props: [['spill', { dx: -2, steam: 1 }]] },
      // 3-5: Steps on banana -> kicks legs up in `tuck` tumble (`idle.kickflip` style!) as saucy plate rockets up!
      { dx: -1, dy: -1, legs: 'kickR', armL: 'up', armR: 'up', eyes: 'wide', props: [['spill', { dx: -1, dy: -1, hat: 'pop', plate: 'launch', banana: 'kick', alert: true }]] },
      { dx: 0, dy: -4, legs: 'tuck', armL: 'up', armR: 'up', eyes: 'wide', props: [['spill', { dx: 0, dy: -4, hat: 'fly', plate: 'sky', banana: 'far', alert: true }]] },
      { dx: 1, dy: -2, legs: 'tuck', armL: 'mid', armR: 'mid', eyes: 'wince', props: [['spill', { dx: 1, dy: -2, hat: 'dropLeft', plate: 'sky', banana: 'far' }]] },
      // 6-7: *THUD!* Lands flat in classic `lie: 2` Clawd pose while upside-down saucy plate plunges down!
      { dx: 1, lie: 2, armL: 'none', armR: 'rest', eyes: 'wince', props: [['spill', { dx: 1, lie: 2, hat: 'floorLeft', plate: 'dropMid', banana: 'far', dust: true }]] },
      { dx: 1, lie: 2, armL: 'none', armR: 'rest', eyes: 'wince', props: [['spill', { dx: 1, lie: 2, hat: 'floorLeft', plate: 'dropLow', banana: 'far' }]] },
      // 8-9: *SPLAT!!* Plate slams onto his head (`lie: 3`), liquid sauce bursts out & drenches him!
      { dx: 1, lie: 3, armL: 'none', armR: 'mid', eyes: 'squished', props: [['spill', { dx: 1, lie: 3, hat: 'floorLeft', plate: 'headImpact', foodSplash: 1, mess: 1 }]] },
      { dx: 1, lie: 2, armL: 'none', armR: 'rest', eyes: 'x', props: [['spill', { dx: 1, lie: 2, hat: 'floorLeft', plate: 'headBounce', foodSplash: 2, mess: 1, smoke: 1 }]] },
      // 10-15: Classic `'x'` WASTED Clawd drenched in oozing liquid sauce & messy food!
      { dx: 1, lie: 2, armL: 'none', armR: 'rest', eyes: 'x', props: [['spill', { dx: 1, lie: 2, hat: 'floorLeft', plate: 'headRest', mess: 1, drip: 1, smoke: 2 }]] },
      { dx: 1, lie: 2, armL: 'none', armR: 'rest', eyes: 'x', props: [['spill', { dx: 1, lie: 2, hat: 'floorLeft', plate: 'headRest', mess: 1, drip: 2, smoke: 3 }]] },
      { dx: 1, lie: 2, armL: 'none', armR: 'rest', eyes: 'x', props: [['spill', { dx: 1, lie: 2, hat: 'floorLeft', plate: 'headRest', mess: 1, drip: 3, smoke: 1 }]] },
      { dx: 1, lie: 2, armL: 'none', armR: 'rest', eyes: 'squished', props: [['spill', { dx: 1, lie: 2, hat: 'floorLeft', plate: 'headRest', mess: 1, smoke: 2 }]] },
      { dx: 1, lie: 2, armL: 'none', armR: 'rest', eyes: 'x', props: [['spill', { dx: 1, lie: 2, hat: 'floorLeft', plate: 'headRest', mess: 1, drip: 1, smoke: 3 }]] },
      { dx: 1, lie: 2, armL: 'none', armR: 'rest', eyes: 'x', props: [['spill', { dx: 1, lie: 2, hat: 'floorLeft', plate: 'headRest', mess: 1, drip: 2, smoke: 1 }]] },
      // 16-21: Pushes up cleanly, sweeps liquid puddle clean with towel, catches chef hat -> back to start!
      { dx: 0, lie: 1, armL: 'rest', armR: 'mid', eyes: 'wince', props: [['spill', { dx: 0, lie: 1, hat: 'floorLeft', plate: 'hand', mess: 1 }]] },
      { dx: -1, legs: 'walkA', armL: 'down', armR: 'mid', eyes: 'fierce', props: [['spill', { dx: -1, hat: 'flyBack', towel: 'sweep1', plate: 'hand', mess: 2 }]] },
      { dx: -2, legs: 'walkB', armL: 'down', armR: 'mid', eyes: 'fierce', props: [['spill', { dx: -2, hat: 'pop', towel: 'sweep2', plate: 'hand', mess: 3 }]] },
      { dx: -3, legs: 'walkA', armR: 'mid', eyes: 'closed', props: [['spill', { dx: -3, plate: 'hand', steam: 1 }]] },
      { dx: -4, armR: 'mid', eyes: 'open', props: [['spill', { dx: -4, plate: 'hand', steam: 2 }]] },
      { dx: -4, armR: 'mid', eyes: 'happy', props: [['spill', { dx: -4, plate: 'hand', steam: 1 }]] },
    ],
  },
})

// RUNNING.WOK — Master Chef Clawd continuously tosses fried rice in a giant
// deep-bellied commercial wok over roaring, flickering wok-hei flames so
// billowing waves of separated rice grains roll endlessly through mid-air!
PROPS.wok = (
  g,
  {
    sq = 0,
    eyes = 'fierce',
    lit = 'fire',
    wok = 'pull',
    wave = 0,
    flame = 0,
    motion = false,
  } = {},
) => {
  const bx = 0
  const by = BY + sq

  // 1) Roaring commercial wok-hei flames licking high under the deep wok & blazing up the right side (`y = 5..14`),
  // kept tucked below the left handle grip so the chef's arm silhouette reads cleanly!
  box(g, 14, 14, 7, 1, BL)
  put(g, 16, 14, WT); put(g, 18, 14, WT)
  if (flame === 0) {
    box(g, 13, 13, 9, 1, OR); box(g, 15, 13, 5, 1, Y)
    drawSlashLine(g, 21, 13, 23, 6, R, OR)
    put(g, 12, 12, R); put(g, 13, 11, Y); put(g, 22, 8, Y); put(g, 23, 9, WT)
  } else if (flame === 1) {
    box(g, 12, 13, 11, 1, R); box(g, 14, 13, 7, 1, OR); box(g, 16, 13, 3, 1, WT)
    drawSlashLine(g, 21, 13, 23, 5, Y, R)
    drawSlashLine(g, 20, 12, 22, 7, OR, Y)
    put(g, 12, 12, OR); put(g, 13, 11, R); put(g, 22, 9, WT)
  } else if (flame === 2) {
    box(g, 12, 13, 11, 1, OR); box(g, 15, 13, 5, 1, Y); put(g, 17, 13, WT)
    drawSlashLine(g, 20, 13, 22, 5, OR, R)
    drawSlashLine(g, 22, 12, 23, 7, Y, R)
    put(g, 12, 11, Y); put(g, 13, 12, OR); put(g, 23, 5, WT)
  } else {
    box(g, 13, 13, 9, 1, R); box(g, 15, 13, 5, 1, OR); put(g, 17, 13, Y)
    drawSlashLine(g, 21, 13, 23, 6, R, Y)
    put(g, 12, 12, Y); put(g, 13, 11, OR); put(g, 22, 9, WT); put(g, 23, 5, OR)
  }

  // 2) Low steel commercial burner deck (`x = 11..23, y = 15..17`).
  box(g, 11, 15, 13, 1, G)
  box(g, 12, 16, 11, 2, D)
  put(g, 12, 14, L); put(g, 22, 14, L)
  put(g, 14, 16, R); put(g, 17, 16, Y); put(g, 20, 16, OR)

  // 3) Master Chef Clawd (`3/4` view, `x = 0..9`) rim-lit intensely by the roaring fire!
  draw34Clawd(g, { x: bx, y: BY, sq, lit, eyes, legs: 'stand' })
  art(g, bx + 1, by - 5, [
    '..wwww..',
    '.wwwwww.',
    'wllwwllw',
    'wwwwwwww',
    '.llllll.',
  ], { w: WT, l: L })
  put(g, bx + 8, by - 2, Y)
  if (lit === 'boom') put(g, bx + 8, by - 3, WT)

  // 4) Giant deep-bellied commercial wok (`12x5`!) & sturdy connected handle (`pull` -> `toss` -> `catch`).
  let wx = 11
  let wy = 9
  let handX = 10
  let handY = 11
  if (wok === 'toss') {
    wx = 12; wy = 7; handX = 11; handY = 9
  } else if (wok === 'catch') {
    wx = 12; wy = 8; handX = 11; handY = 10
  } else if (wok === 'drop') {
    wx = 11; wy = 10; handX = 10; handY = 11
  }

  drawSlashLine(g, bx + 9, by + 3, handX, handY, MB, 0)
  put(g, handX, handY, B)
  put(g, handX + 1, handY, BR)

  if (motion) {
    put(g, 22, 4, L); put(g, 23, 6, WT)
  }

  if (wok === 'toss') {
    art(g, wx, wy, [
      '.......lllll',
      '....lllggggl',
      '.lllgggggggd',
      'llggggggggd.',
      '..dddddddd..',
      '....dddd....',
    ], { l: L, g: G, d: D })
  } else {
    art(g, wx, wy, [
      'llllllllllll',
      'lggggggggggl',
      '.gggggggggg.',
      '..dddddddd..',
      '....dddd....',
    ], { l: L, g: G, d: D })
  }

  // 5) Cohesive cresting OCEAN WAVE of golden fried rice (`wave = 0..5`) — solid curling ribbon, not scattered dots!
  const RICE_MAP = { y: Y, r: R, o: OR, g: GR, w: WT }
  if (wave === 0) {
    // Loaded rice banks steeply up the right lip ready to surge.
    art(g, 13, 8, [
      '......yyyy',
      '..yyyyrygy',
    ], RICE_MAP)
  } else if (wave === 1) {
    // Wok snap launches a thick rising surge off the right rim!
    art(g, 14, 4, [
      '.......yy.',
      '......yry.',
      '.....yygy.',
      '...yyyoy..',
      '.yyyyyy...',
    ], RICE_MAP)
  } else if (wave === 2) {
    // Cresting Hokusai-style fried rice wave curling high & hooking left!
    art(g, 13, 1, [
      '...yyyyy..',
      '..yryyyoy.',
      '.yg....wyy',
      '........ry',
      '.......ygy',
      '......yyo.',
      '.....yyy..',
    ], RICE_MAP)
  } else if (wave === 3) {
    // Tip of the curling wave cascades cleanly down into the left side of the wok!
    art(g, 13, 2, [
      '..yyyy....',
      '.yryygy...',
      'yy....yy..',
      'oy.....r..',
      'yy........',
      'gy........',
      'yyy.......',
    ], RICE_MAP)
  } else if (wave === 4) {
    // Wave collapses into a rolling golden curl across the wide wok mouth!
    art(g, 14, 4, [
      '..yyyyy...',
      '.yryyyoy..',
      '.yy..ygy..',
      '.yyyyyy...',
    ], RICE_MAP)
  } else if (wave === 5) {
    // Sweeps swiftly across the wok belly back into the right ramp for the next toss!
    art(g, 12, 6, [
      '.....yyyy.',
      '...yyrygy.',
      '.yyyyyyyyy',
      '..yyyyyyo.',
    ], RICE_MAP)
  }
}
HELD.add('wok')
HATLESS.add('running.wok')

Object.assign(ANIMS, {
  'running.wok': {
    ms: 95,
    frames: [
      // Continuous non-stop 3-cycle wok-toss showcase over blazing flickering wok-hei flames!
      // Cycle 1 (0-5)
      { hide: true, props: [['wok', { sq: 1, eyes: 'fierce', lit: 'fire', wok: 'drop', wave: 0, flame: 0 }]] },
      { hide: true, props: [['wok', { eyes: 'wide', lit: 'boom', wok: 'toss', wave: 1, flame: 1, motion: true }]] },
      { hide: true, props: [['wok', { eyes: 'wide', lit: 'boom', wok: 'catch', wave: 2, flame: 2 }]] },
      { hide: true, props: [['wok', { sq: 1, eyes: 'fierce', lit: 'fire', wok: 'pull', wave: 3, flame: 3 }]] },
      { hide: true, props: [['wok', { eyes: 'fierce', lit: 'fire', wok: 'catch', wave: 4, flame: 1 }]] },
      { hide: true, props: [['wok', { sq: 1, eyes: 'fierce', lit: 'fire', wok: 'drop', wave: 5, flame: 2 }]] },
      // Cycle 2 (6-11)
      { hide: true, props: [['wok', { sq: 1, eyes: 'fierce', lit: 'boom', wok: 'drop', wave: 0, flame: 3 }]] },
      { hide: true, props: [['wok', { eyes: 'wide', lit: 'boom', wok: 'toss', wave: 1, flame: 2, motion: true }]] },
      { hide: true, props: [['wok', { eyes: 'happy', lit: 'boom', wok: 'catch', wave: 2, flame: 1 }]] },
      { hide: true, props: [['wok', { sq: 1, eyes: 'fierce', lit: 'fire', wok: 'pull', wave: 3, flame: 0 }]] },
      { hide: true, props: [['wok', { eyes: 'fierce', lit: 'fire', wok: 'catch', wave: 4, flame: 2 }]] },
      { hide: true, props: [['wok', { sq: 1, eyes: 'fierce', lit: 'fire', wok: 'drop', wave: 5, flame: 3 }]] },
      // Cycle 3 (12-17)
      { hide: true, props: [['wok', { sq: 1, eyes: 'fierce', lit: 'fire', wok: 'drop', wave: 0, flame: 1 }]] },
      { hide: true, props: [['wok', { eyes: 'wide', lit: 'boom', wok: 'toss', wave: 1, flame: 0, motion: true }]] },
      { hide: true, props: [['wok', { eyes: 'wide', lit: 'boom', wok: 'catch', wave: 2, flame: 3 }]] },
      { hide: true, props: [['wok', { sq: 1, eyes: 'happy', lit: 'fire', wok: 'pull', wave: 3, flame: 2 }]] },
      { hide: true, props: [['wok', { eyes: 'wink', lit: 'fire', wok: 'catch', wave: 4, flame: 0 }]] },
      { hide: true, props: [['wok', { sq: 1, eyes: 'fierce', lit: 'fire', wok: 'drop', wave: 5, flame: 1 }]] },
    ],
  },
})

// The garden uses these four shades alongside the existing palette.
const SOIL = PALETTE.push('#654632') - 1
const MOSS = PALETTE.push('#426844') - 1
const LIME = PALETTE.push('#A7C86E') - 1
const TEAL = PALETTE.push('#4E8F89') - 1

for (const [id, { label, ms, beats, draw, hatless }] of Object.entries(gardenLooks({
  art, box, put, glyph,
  ink: { b: BR, o: OR, d: OD, s: SOIL, g: GR, m: MOSS, l: LIME, y: Y, w: AU,
    t: TEAL, u: BL, n: NV, c: L, k: K, a: G, h: D, p: PK, r: PD },
  shade: S,
}))) {
  PROPS[id] = draw
  HELD.add(id)
  if (hatless) HATLESS.add(id)
  ANIMS[id] = {
    ms,
    frames: beats.flatMap(([ticks, step, pose]) => Array(ticks).fill({ ...pose, prop: [id, step] })),
  }
  VARIANTS[id.split('.')[0]].push([id, label])
}

// What he does when the snow games reach him: once, over whichever look he is in (pet-client.tsx). No mood has them, so they
// are not in VARIANTS.
const SPLATS = [['.ww.', 'wwww', 'wwww', '.ww.'], ['w..w', '.www', 'www.', '...w'], ['w...', '...w', '.w..', 'w..w']]
const BALL = ['.w.', 'www', '.w.']
const FROST = PALETTE.push('#BFCADD') - 1
// a snowball `r` pixels round, its lower right in the shade; nothing of it past the frame
const snowball = (g, cx, cy, r) => {
  for (let y = 0; y < GROUND; y++) for (let x = 0; x < W; x++) {
    const [dx, dy] = [(x + 0.5 - cx) / r, (y + 0.5 - cy) / r]
    if (dx * dx + dy * dy <= 1.02) put(g, x, y, dx * 0.55 + dy * 0.85 > 0.5 ? FROST : WT)
  }
}
PROPS.playBall = (g, [x, y, r]) => snowball(g, x, y, r)
// stars going round over his head
PROPS.playStars = (g, [n, y = 4]) => {
  for (let i = 0; i < 3; i++) {
    const a = ((n + i * 4) / 12) * Math.PI * 2
    const [x, up] = [Math.round(11.5 + Math.cos(a) * 8), Math.round(y + Math.sin(a) * 2)]
    put(g, x, up, Y)
    if (Math.sin(a) > 0) put(g, x - 1, up, Y), put(g, x + 1, up, Y), put(g, x, up - 1, Y), put(g, x, up + 1, Y)
  }
}
// steam out of both ears, and the mark of one who has had enough
PROPS.playSteam = (g, n) => {
  for (const way of [-1, 1]) for (let i = 0; i < 2; i++) {
    const far = (n + i * 2) % 4
    box(g, 11 + way * (8 + far) + (way > 0 ? 1 : 0), 7 - far, 2, 2, far > 1 ? L : WT)
  }
  if (n % 4 < 3) art(g, 10, 1, ['r.r', '...', 'r.r'], { r: R })
}
PROPS.playSweat = (g, n) => {
  put(g, 19, 7 + (n % 3), BL)
  put(g, 4, 6 + ((n + 1) % 3), BL)
}
// snow flying off him to both sides
PROPS.playBits = (g, n) => {
  for (const [x, y] of [[4, 3], [2, 7], [6, 1], [19, 3], [21, 7], [17, 1], [1, 12], [22, 12]]) {
    const way = x < 12 ? -1 : 1
    const [at, down, size] = [x + way * n, y + n * n, n > 1 ? 1 : 2]
    if (at >= 0 && at + size <= W && down + size <= GROUND) box(g, at, down, size, size, WT)
  }
}
// caught up in a ball that rolls on: his face, his hands and feet come round with it
PROPS.playSpin = (g, [n, cx]) => {
  const [cy, r] = [10, 8]
  snowball(g, cx, cy, r - 0.4)
  const a = (n / 8) * Math.PI * 2
  const [cos, sin] = [Math.cos(a), Math.sin(a)]
  const me = {}
  const face = ['bbbbbbbb', 'bkbbbbkb', 'bbkbbkbb', 'bkbbbbkb', 'bbbbbbbb']
  face.forEach((row, y) => [...row].forEach((c, x) => { me[`${x - 4},${y - 5}`] = c === 'k' ? K : B }))
  for (const x of [-4, -2, 1, 3]) for (const y of [6, 7, 8]) me[`${x},${y}`] = B
  for (const x of [-9, -8, 7, 8]) for (const y of [0, 1]) me[`${x},${y}`] = B
  for (let y = 0; y < GROUND; y++) for (let x = 0; x < W; x++) {
    const [dx, dy] = [x + 0.5 - cx, y + 0.5 - cy]
    const c = me[`${Math.floor(dx * cos + dy * sin)},${Math.floor(dy * cos - dx * sin)}`]
    if (c) put(g, x, y, c)
  }
}
for (const name of ['playBall', 'playStars', 'playSteam', 'playSweat', 'playBits', 'playSpin']) HELD.add(name)
const lists = list => list.flatMap(([n, poseAt]) => Array.from({ length: n }, (_, i) => poseAt(i)))
PROPS.play = (g, [rows, x, y]) => art(g, x, y, rows, { w: WT })
HELD.add('play')
const beats = list => list.flatMap(([n, pose, prop]) => Array(n).fill(prop ? { ...pose, prop: ['play', prop] } : pose))
Object.assign(ANIMS, {
  'play.hit': { ms: 120, frames: beats([
    [2, { dx: 1, eyes: 'wince', armL: 'up' }, [SPLATS[0], 5, 9]],
    [1, { dx: 2, eyes: 'wince', armL: 'up' }, [SPLATS[1], 4, 10]],
    [1, { dx: 1, eyes: 'closed' }, [SPLATS[2], 3, 12]],
    [1, { dx: -1, eyes: 'closed' }], [1, { dx: 1, eyes: 'closed' }], [2, { eyes: 'left' }],
  ]) },
  'play.throw': { ms: 120, frames: beats([
    [2, { squash: 1, armL: 'down', eyes: 'downleft' }, [BALL, 1, 14]],
    [2, { armL: 'up', eyes: 'left' }, [BALL, 3, 3]],
    [1, { dx: 1, armL: 'up', eyes: 'left' }, [BALL, 5, 3]],
    [2, { dx: -1, armL: 'mid', eyes: 'left' }],
    [3, { eyes: 'happy' }],
  ]) },
  'play.push': { ms: 120, frames: beats([
    ...Array(4).fill([[1, { dx: -1, armL: 'mid', armR: 'down', eyes: 'fierce', legs: 'walkA' }], [1, { dx: -2, armL: 'mid', armR: 'down', eyes: 'fierce', legs: 'walkB' }]]).flat(),
    [4, { armL: 'up', armR: 'up', eyes: 'happy' }],
  ]) },
  // one held over his head: any moment now
  'play.brace': { ms: 140, frames: lists([[6, i => ({ squash: 1, dx: i % 2, eyes: 'up', armL: 'up', armR: 'up', props: [['playSweat', i]] })]]) },
  // a ball right on the head: it stays there for a hat, and he sees stars
  'play.bonk': { ms: 110, frames: lists([
    [1, () => ({ eyes: 'up', props: [['playBall', [12, 4, 4]]] })],
    [2, () => ({ squash: 3, eyes: 'squeeze', armL: 'down', armR: 'down', props: [['playBall', [12, 8, 4]]] })],
    [1, () => ({ squash: 1, eyes: 'x', props: [['playBall', [12, 7, 4]]] })],
    [9, i => ({ dx: [0, 1, 1, 0, -1, -1][i % 6], eyes: 'x', armL: 'down', armR: 'down', props: [['play', [['..wwwwww..', '.wwwwwwww.', 'wwwwwwwwww', 'w.ww..ww.w'], 7 + [0, 1, 1, 0, -1, -1][i % 6], 5]], ['playStars', [i, 3]]] })],
    [4, i => ({ dx: i % 2 ? 1 : -1, eyes: 'closed', armL: 'mid', armR: 'mid', props: [['playBits', i]] })],
    [3, i => ({ eyes: 'fierce', armL: i % 2 ? 'up' : 'mid', props: [['playSteam', i]] })],
  ]) },
  // a really big one: flat as a pancake, then he springs back into shape
  'play.pancake': { ms: 110, frames: lists([
    [1, () => ({ squash: 2, eyes: 'wide', armL: 'up', armR: 'up', props: [['playBall', [12, 5, 7]]] })],
    [4, i => ({ lie: 6, eyes: 'squished', armL: 'none', armR: 'none', props: [['playBall', [12 + (i === 2 ? 1 : 0), 9, 7]]] })],
    [2, i => ({ lie: 6, eyes: 'squished', armL: 'none', armR: 'none', props: [['playBits', i + 1], ['play', [['..ww....w...ww', '.wwww..www.www'], 5, 14]]] })],
    [4, i => ({ lie: 6, eyes: i % 4 === 3 ? 'squished' : 'dot', armL: 'none', armR: 'none' })],
    [1, () => ({ squash: -2, dy: -3, legs: 'tuck', eyes: 'wide', armL: 'up', armR: 'up' })],
    [1, () => ({ squash: -2, dy: -4, legs: 'tuck', eyes: 'wide', armL: 'up', armR: 'up' })],
    [1, () => ({ squash: 3, eyes: 'squeeze' })],
    [8, i => ({ dx: [0, 1, 1, 0, -1, -1][i % 6], eyes: 'x', armL: 'down', armR: 'down', props: [['playStars', [i, 4]]] })],
    [4, i => ({ eyes: 'fierce', armL: i % 2 ? 'up' : 'mid', armR: i % 2 ? 'mid' : 'up', props: [['playSteam', i]] })],
  ]) },
  // rolled right over: round and round in it, against the end of the band, and out he falls
  'play.rolled': { ms: 100, frames: lists([
    [1, () => ({ dx: 2, eyes: 'wide', armL: 'up', armR: 'up', props: [['playBall', [2, 10, 8]]] })],
    [13, i => ({ hide: true, props: [['playSpin', [i, [9, 11, 13, 15, 15, 14, 12, 10, 9, 10, 12, 13, 12][i]]]] })],
    [2, i => ({ squash: 3, eyes: 'x', armL: 'down', armR: 'down', props: [['playBits', i + 1]] })],
    [9, i => ({ squash: 1, dx: [0, 1, 2, 1, 0, -1, -2, -1][i % 8], eyes: 'x', legs: i % 2 ? 'walkA' : 'walkB', armL: 'down', armR: 'up', props: [['playStars', [i, 4]]] })],
    [3, i => ({ dx: i % 2 ? 1 : -1, eyes: 'closed', props: [['playBits', i]] })],
  ]) },
  // one he can manage: off it goes
  'play.kick': { ms: 110, frames: lists([
    [2, () => ({ dx: 2, eyes: 'fierce', legs: 'kickR', armL: 'mid', armR: 'up' })],
    [3, () => ({ dx: -1, eyes: 'fierce', legs: 'kickL', armL: 'up', armR: 'down' })],
    [5, i => ({ dy: i % 2 ? -2 : 0, eyes: 'happy', armL: 'up', armR: 'up', legs: i % 2 ? 'tuck' : 'stand' })],
  ]) },
  // the plough has him against the end of the band. He goes red, and that was that for the plough (JAM in snow-truck.ts)
  'play.crash': { ms: 120, frames: lists([
    [1, () => ({ dx: 1, eyes: 'wide', armL: 'up', armR: 'up' })],
    [1, () => ({ squash: -1, dx: 3, eyes: 'squeeze', armL: 'mid' })],
    [7, i => ({ squash: -2, dx: 4 - (i % 2), eyes: 'squeeze', armL: 'mid', armR: 'none', legs: i % 2 ? 'walkA' : 'walkB', props: [['playSweat', i]] })],
    [6, i => ({ dx: 2 + (i % 2), color: i === 0 ? B : R, eyes: 'fierce', armL: 'down', armR: 'down', props: [['playSteam', i]] })],
    [2, () => ({ squash: 2, dx: 0, color: R, eyes: 'fierce', armL: 'down', armR: 'down' })],
    [4, i => ({ dx: -1, dy: i < 2 ? -2 : 0, color: R, eyes: 'fierce', armL: 'up', armR: 'up', legs: i < 2 ? 'tuck' : 'stand' })],
    [6, i => ({ eyes: i < 3 ? 'left' : 'happy', armL: i % 2 ? 'mid' : 'rest', armR: i % 2 ? 'rest' : 'mid' })],
  ]) },
  // out in the snow, and looking on from his corner
  'play.watch': { ms: 200, frames: beats([[9, { eyes: 'left' }], [1, { eyes: 'closed' }], [6, { eyes: 'left', breathe: true }], [5, {}], [1, { eyes: 'closed' }], [4, { breathe: true }]]) },
  'play.yay': { ms: 160, frames: [{ armL: 'up', armR: 'up', eyes: 'happy' }, { armL: 'mid', armR: 'mid', eyes: 'happy' }] },
  ...Object.fromEntries([['L', 'left'], ['R', 'right']].flatMap(([side, eyes]) => [
    [`play.walk${side}`, { ms: 150, frames: [{ eyes, legs: 'walkA' }, { eyes, legs: 'walkB' }] }],
    [`play.haul${side}`, { ms: 170, frames: [{ eyes, legs: 'walkA', armL: 'up', armR: 'up' }, { eyes, legs: 'walkB', armL: 'up', armR: 'up' }] }],
  ])),
})

// Each lineup has a separate roster. Classic rotation still uses VARIANTS.
export const HERO_VARIANTS = { avengers: {}, 'justice-league': {} }
const heroInk = {
  o: B, e: MB, k: K, d: D, n: NV, u: BL, a: G, m: L, w: WT,
  r: R, s: DR, g: GD, y: Y, l: BR, i: GR, p: PD, q: PK, h: AU,
}
for (const [key, value] of Object.entries({ b: '#294877', c: '#78CEDF', v: '#9E81CC', t: '#39435A', f: '#42735E', z: '#242934', j: '#2E3545' })) {
  heroInk[key] = PALETTE.push(value) - 1
}
for (const [theme, looks] of Object.entries(heroLooks({ art, box, put, glyph, clawd, ink: heroInk }))) {
  for (const [id, { ms, poses, draw }] of Object.entries(looks)) {
    HERO_VARIANTS[theme][id.split('.')[0]] = id
    PROPS[id] = draw
    // Each costume owns its headwear, face and silhouette.
    HATLESS.add(id)
    HELD.add(id)
    ANIMS[id] = { ms, frames: poses.map(step => ({ hide: true, prop: [id, step] })) }
  }
}

// Clawd upside down (`flip`): drawn as usual on a spare grid, then turned
// over top to bottom within the rows he fills, legs up, and laid on `g`.
const clawdFlipped = (g, o) => {
  const t = new Uint8Array(W * H)
  clawd(t, o)
  let top = H
  let bottom = -1
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (t[y * W + x]) { top = Math.min(top, y); bottom = Math.max(bottom, y) }
  for (let y = top; y <= bottom; y++) for (let x = 0; x < W; x++) {
    const c = t[y * W + x]
    if (c) g[(top + bottom - y) * W + x] = c
  }
}

// The katana over the snow, where the dark takes in the whole band (snow-dark.ts: LEAD, CUTTING). The same frames, the cuts
// three times over; then he stands with his hand on the sword a good while, so the band does not flash all the time
ANIMS['play.katana'] = (({ ms, frames: f }) => ({
  ms,
  frames: [
    ...f.slice(0, 6), ...f.slice(6, 11), ...f.slice(6, 11), ...f.slice(6, 11), ...f.slice(11),
    ...Array.from({ length: 100 }, (_, i) => ({ hide: true, props: [['katana', { bx: 1, sq: i % 16 > 11 ? 1 : 0, eyes: i % 27 === 20 ? 'closed' : 'open', pose: 'draw', ...(i % 40 > 34 ? { blade: 2, glint: i % 2 === 1, eyes: 'fierce' } : {}) }]] })),
  ],
}))(ANIMS['done.katana'])
// The bazooka there: the sky goes white and dark over the whole band (snow-show.ts: NUKE, set out at the tenth frame), so he is
// only lit by it here. He lies low in the dark till the wave has him, shakes himself, and has a good rest before the next one.
const lies = (lit, eyes = 'peekUp', bx = 1) => ({ hide: true, props: [['bazooka', { bx, splat: 'lift', lit, eyes, tube: 'none' }]] })
ANIMS['play.bazooka'] = (({ ms, frames: f }) => ({
  ms,
  frames: [
    ...f.slice(0, 10), lies(false), lies('boom'), lies('dim'), lies('dim'), lies('black'),
    ...Array.from({ length: 18 }, (_, i) => lies('charred', 'peekUp', 1 + (i % 4 === 1 ? 1 : 0))),
    ...f.slice(3, 10), ...f.slice(15),
    ...Array.from({ length: 92 }, (_, i) => ({ hide: true, props: [['bazooka', { bx: 8, sq: i % 14 > 10 ? 1 : 0, eyes: i % 31 === 20 ? 'wink' : 'open', tube: 'shoulder', warhead: i > 12 }]] })),
  ],
}))(ANIMS['running.bazooka'])
// his torch without the light, which is on the band
PROPS.torch = (g, n = 0) => {
  const y = 9 - (n % 2)
  box(g, 1, y - 1, 1, 3, WT)
  box(g, 2, y - 1, 1, 3, Y)
  box(g, 3, y, 3, 1, G)
}
HELD.add('torch')
ANIMS['play.flashlight'] = { ms: 200, frames: Array.from({ length: 12 }, (_, n) => ({ eyes: n > 8 ? 'upleft' : 'left', armL: 'mid', legs: n % 2 ? 'walkA' : 'walkB', props: [['torch', n % 4 > 1 ? 1 : 0]] })) }
ANIMS['play.matrix'] = (({ ms, frames }) => ({ ms, frames: frames.map(f => ({ ...f, props: f.props.filter(p => p[0] !== 'matrix') })) }))(ANIMS['typing.matrix'])
ANIMS['play.naruto'] = (({ ms, frames }) => ({ ms, frames: frames.map(f => ({ ...f, props: f.props.map(([name, o]) => [name, { ...o, dy: (o.dy ?? 0) + 2, isBare: true }]) })) }))(ANIMS['running.naruto'])
ANIMS['play.kickflip'] = (({ ms, frames }) => ({ ms, frames: frames.slice(0, 13).map(f => ({ ...f, props: f.props.filter(p => p[0] !== 'skateRoad') })) }))(ANIMS['idle.kickflip'])
// he stays powered up a good while: each time he does it the whole band is blown away
ANIMS['play.power'] = (({ ms, frames: f }) => ({ ms, frames: [...f.slice(0, 15), ...Array.from({ length: 80 }, (_, i) => f[15 + (i % 16)]), ...f.slice(31)] }))(ANIMS['thinking.power'])
// a board on an avalanche: the swell he rides is snow
const SN = PALETTE.indexOf('#CFDCEB')
PROPS.avalanche = (g, o) => {
  PROPS.waves(g, o)
  for (let x = 0; x < W; x++) for (let y = swellAt(x, o.n); y <= GROUND; y++) if (g[y * W + x] === BL) g[y * W + x] = (x * 3 + y * 5 + o.n * 2) % 11 === 0 ? WT : SN
}
HELD.add('avalanche')
ANIMS['play.surf'] = (({ ms, frames }) => ({ ms, frames: frames.map(f => ({ ...f, prop: ['avalanche', f.prop[1]] })) }))(ANIMS['browsing.surf'])
// The heist over the whole band (snow-show.ts draws the rope and what they fire, scenery.ts the lamp he hangs from): he alone, head down, his hands on
// the last row. In pairs, the scarf one way and the other: about, left, right, down, reach, snatch, off with it, a wink, caught;
// and the right way up at home, showing it off
const uprightNinja = (g, o, { rows = 99, top = BY, dx = 0 } = {}) => {
  const t = new Uint8Array(W * H)
  drawFlippedNinja(t, { bx: 7, topY: 0, ...o })
  for (let y = 0; y < Math.min(rows, GROUND - BY); y++) for (let x = 0; x < W; x++) { const c = t[(GROUND - 1 - BY - y) * W + x]; if (c) put(g, x + dx, top + y, c) }
}
PROPS.thief = (g, { isUp, n = 0, ...o }) => {
  if (!isUp) return drawFlippedNinja(g, { bx: 7, topY: 7, ...o })
  uprightNinja(g, { ...o, arms: 'none' })
  // held up high
  const y = 4
  box(g, 6, y + 4, 1, 5, NJ_D); box(g, 17, y + 4, 1, 5, NJ_L)
  put(g, 7, y + 3, B); put(g, 16, y + 3, B); box(g, 8, y + 3, 8, 1, AU)
  put(g, 11, y, Y); put(g, 12, y, Y); box(g, 10, y + 1, 4, 1, Y); put(g, 11, y + 1, WT); put(g, 12, y + 1, BL); box(g, 11, y + 2, 2, 1, Y)
  put(g, n ? 8 : 15, y, WT)
}
HELD.add('thief')
ANIMS['play.stealth'] = { ms: 120, frames: [
  { look: 'open' }, { look: 'left' }, { look: 'right' }, { look: 'down' }, { look: 'fierce', arms: 'reach', topY: 6 }, { look: 'happy', arms: 'grab', heldRelic: 'grab', topY: 6 },
  { look: 'happy', arms: 'clutch', heldRelic: true }, { look: 'wink', arms: 'clutch', heldRelic: true }, { look: 'left', arms: 'clutch', heldRelic: true }, { look: 'happy', isUp: true },
].flatMap(o => [-1, 1].map((scarf, n) => ({ hide: true, props: [['thief', { ...o, scarf, ...(o.isUp ? { n } : {}) }]] }))) }
// In his corner over the snow there is neither ceiling nor wall: there he lies in wait in a heap of snow, which now and
// then goes for a little walk. `up`: rows of him over it; `walk`: his feet under it
const [DRIFT, SHADE] = ['#E3E8F0', '#B3C0D6'].map(c => PALETTE.push(c) - 1)
PROPS.lurk = (g, { up = 0, look = 'open', scarf = 0, walk = 0, dx = 0 } = {}) => {
  const top = 9 - (walk ? 1 : 0)
  // no more of him than shows
  if (up > 0) uprightNinja(g, { look, scarf }, { rows: up, top: top - up, dx })
  if (walk) for (const x of walk === 1 ? [7, 10, 14] : [8, 12, 15]) put(g, x + dx, GROUND - 1, NJ_D)
  const end = GROUND - (walk ? 1 : 0)
  // three clumps of it, round at the top, snow on each
  for (const [x, y, w] of [[2, 3, 7], [6, 0, 11], [15, 2, 7]]) {
    box(g, x + 1 + dx, top + y, w - 2, 1, DRIFT)
    box(g, x + dx, top + y + 1, w, end - top - y - 1, DRIFT)
    box(g, x + 1 + dx, top + y, w - 3, 1, WT)
  }
  for (const [x, y, w] of [[8, 3, 2], [13, 2, 2], [4, 6, 2], [10, 5, 3], [17, 5, 2], [19, 7, 2], [6, 8, 3], [14, 7, 2]]) if (top + y < end) box(g, x + dx, top + y, w, 1, SHADE)
}
HELD.add('lurk')
ANIMS['play.lurk'] = { ms: 140, frames: [
  ...Array(6).fill({}), { up: 2 }, { up: 4, look: 'left' }, ...Array(4).fill({ up: 5, look: 'left' }), ...Array(4).fill({ up: 5, look: 'right' }), { up: 5, look: 'wink' }, { up: 5, look: 'wink' }, { up: 2 },
  {}, {}, ...[-1, -1, -2, -2, -3, -3, -2, -2, -1, -1].map((dx, i) => ({ walk: 1 + (i % 2), dx })), {}, {}, {}, { up: 3 }, ...Array(4).fill({ up: 5, look: 'fierce' }), { up: 2 },
].map((o, i) => ({ hide: true, props: [['lurk', { scarf: i % 2 ? 1 : -1, ...o }]] })) }
for (const name of ['play.katana', 'play.bazooka', 'play.naruto', 'play.power', 'play.stealth', 'play.lurk']) HATLESS.add(name)
HATLESS.add('play.rolled')
export const ANIMATIONS = Object.keys(ANIMS)

const cache = new Map()

// The frames of one animation as grids, and how long each frame shows.
// `name` may end in `+<hat>` (see HATS): the hat is drawn on his head in every frame.
export const framesOf = name => {
  const [base, hatName] = name.split('+')
  const hat = HATS[hatName] && !HATLESS.has(base) ? HATS[hatName] : null
  const key = (ANIMS[base] ? base : 'idle') + (hat ? `+${hatName}` : '')
  const hit = cache.get(key)
  if (hit) return hit
  const anim = ANIMS[ANIMS[base] ? base : 'idle']
  const frames = anim.frames.map(o => {
    const g = new Uint8Array(W * H)
    const props = o.props ?? (o.prop ? [o.prop] : [])
    for (const [prop, step] of props) if (!HELD.has(prop)) PROPS[prop](g, step)
    if (!o.hide) {
      if (o.flip) clawdFlipped(g, o)
      else clawd(g, o)
    }
    for (const [prop, step] of props) if (HELD.has(prop)) PROPS[prop](g, step)
    if (!o.hide && !o.flip && hat?.length) wearHat(g, o, hat)
    if (!o.hide && !o.flip && hat === HATS.tet) dressTet(g, o)
    return g
  })
  const out = { ms: anim.ms, frames }
  cache.set(key, out)
  return out
}

// Looks whose scenery scrolls by on a strip of ground: past the grid there is no ground, so there only he himself is kept.
const SCROLLING = new Set(['idle.kickflip', 'browsing.dino'])
// Looks that stand on something drawn under the ground line, and how many rows of it: they are drawn that much higher.
const LIFTS = { 'browsing.surf': 1, 'running.treadmill': 1, 'idle.peach': 2 }

const roomy = new Map()

// The frames of one animation with all it draws past the 24 x 18 ones: `left`, `right` and `top` say by how much each
// frame is larger, `w` x `h` how large it is.
export const roomyFramesOf = name => {
  const hit = roomy.get(name)
  if (hit) return hit
  const base = name.split('+')[0]
  const { ms, frames } = framesOf(name)
  const past = frames.map(g =>
    [...(spills.get(g) ?? [])]
      .filter(([, c]) => c && (!SCROLLING.has(base) || c === B || c === S))
      .map(([at, c]) => [...at.split(',').map(Number), c]))
  const all = past.flat()
  const left = Math.max(0, ...all.map(([x]) => -x))
  const right = Math.max(0, ...all.map(([x]) => x - W + 1))
  const top = Math.max(0, ...all.map(([, y]) => -y))
  const w = left + W + right
  const h = top + GROUND + (LIFTS[base] ?? 0)
  const out = {
    ms, left, right, top, w, h,
    frames: frames.map((g, i) => {
      const big = new Uint8Array(w * h)
      for (let y = 0; y < h - top; y++) big.set(g.subarray(y * W, (y + 1) * W), (y + top) * w + left)
      for (const [x, y, c] of past[i]) big[(y + top) * w + x + left] = c
      return big
    }),
  }
  roomy.set(name, out)
  return out
}
