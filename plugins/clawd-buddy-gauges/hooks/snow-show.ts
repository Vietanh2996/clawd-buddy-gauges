// Looks of the big Clawd that change the whole band while they last: the sky goes white and then dark over his rocket, his torch
// is all the light there is, the world turns to code, he powers up, and there is a landing on the beach. Each is worked out from
// how long it has been on (snow-wide.ts keeps the time); nothing of it is kept but the trees that burn (scenery.ts).
import { bigAt, homeAt } from './snow-big'
import { beside, shade, wordsIn } from './snow-dark'
import { STOP, drawTrunk, lampAt, shakeTrees, stick, woods } from './scenery'
import { spriteOf, type Kid, type Pose } from './snow-kids'
import { NUKE } from './snow-wide'
import { depthAt, spray, type Area, type Rect, type Sim } from './snow-sim'

const WHITE = '#FFFFFF'
const CREAM = '#FFF1B8'
const GOLD = '#F2C14E'
const FLAME = '#F2A33A'
const RED = '#E0524A'
const DEEP = '#8E2A24'
const BLUE = '#6A9BCC'
const INK = '#141210'
const NIGHT = '#0D0F14'

const dice = (seed: number, i: number) => {
  const n = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453
  return n - Math.floor(n)
}
type Put = (x: number, z: number, w: number, h: number, color: string) => void
/** a brush for boxes in px, z up, that leaves the words of the chat alone */
const brush = (s: Sim, texts: Area[], key: string) => {
  const words = wordsIn(s, texts)
  const out: Rect[] = []
  const put: Put = (x, z, w, h, color) => {
    const [x0, x1] = [Math.max(0, Math.round(x)), Math.min(s.w, Math.round(x + w))]
    const [top, end] = [Math.max(0, s.h - Math.round(z + h)), Math.min(s.h, s.h - Math.round(z))]
    if (x1 <= x0 || end <= top) return
    for (const r of beside({ key: '', x: x0, y: top, w: x1 - x0, h: end - top, color }, words)) out.push({ ...r, key: `${key}${out.length}` })
  }
  return { out, put }
}
/** half a disk or a whole one, in steps of 4 px */
const disk = (put: Put, x: number, z: number, r: number, color: string, isHalf = false) => {
  for (let y = isHalf ? 0 : -Math.floor(r / 4) * 4; y < r; y += 4) {
    const half = Math.round(Math.sqrt(Math.max(0, r * r - (y + 2) ** 2)) / 2) * 2
    if (half > 0) put(x - half, z + y, half * 2, 4, color)
  }
}
const toOne = (all: Rect[], color: string): Rect[] => all.map(r => ({ ...r, ...(r.color ? { color } : {}), ...(r.kids ? { kids: toOne(r.kids, color) } : {}) }))

const AWAY: Kid['act'][] = ['sleep', 'rolled', 'ride']
/** the small ones as shapes */
const shapes = (s: Sim, pose: (k: Kid) => { pose: Pose; way?: number; dx?: number }, body: string, cloth: string, from = -1): Rect[] =>
  s.kids.filter(k => !AWAY.includes(k.act) && k.x > Math.max(0, from) && k.x < s.w).map(k => {
    const p = pose(k)
    return {
      key: `kid${k.id}`, x: Math.round((k.x + (p.dx ?? 0)) / 2) * 2, y: s.h - Math.round((depthAt(s, k.x) * 0.5 + k.z) / 2) * 2, w: 0, h: 0,
      kids: shade(spriteOf(p.pose, p.way ?? k.way, k.id), body, cloth).map((r, i) => ({ ...r, key: `s${i}` })),
    }
  })

// ---------------------------------------------------------------- the rocket: light, dark, and then the wave

export const waveAt = (s: Sim, t: number) => (t < NUKE.dark ? -30 : -30 + ((s.w + 60) * (t - NUKE.dark)) / NUKE.pass)

// Far off and huge: a good part of it is past the band's end and over its top. A stem, a cap of billows over it, and rings
const cloud = (put: Put, t: number, isLit: boolean) => {
  const up = Math.min(1, t / 1.1) ** 0.6
  const mid = 22
  const lip = 14 + 58 * up // where the cap begins
  const wide = 36 + 74 * up
  const [out, body, core] = isLit ? [DEEP, RED, FLAME] : ['#4A4644', '#5E5955', '#77716B']
  /** a billow, nothing of it lower than `low` */
  const at = (x: number, z: number, r: number, color: string, low = -99) => {
    for (let y = -Math.floor(r / 6) * 6; y < r; y += 6) {
      const half = Math.round(Math.sqrt(Math.max(0, r * r - (y + 3) ** 2)) / 4) * 4
      if (half > 0 && z + y < 140 && z + y >= low) put(x - half, z + y, half * 2, 6, color)
    }
  }
  // the stem: wide at its foot and where it goes into the cap, light running up it
  for (let z = 0; z < lip + 6; z += 6) {
    const half = 13 + 20 * Math.max(0, 1 - z / 26) ** 2 + 12 * Math.max(0, 1 - (lip - z) / 16) ** 2
    put(mid - half, z, half * 2, 6, out!)
    put(mid - half * 0.62, z, half * 1.24, 6, body!)
    if (isLit) put(mid - half * 0.3, z, half * 0.6, 6, (((Math.floor(z / 6 - t * 9) % 3) + 3) % 3) ? core! : CREAM)
  }
  // the cap, flat below: the lip rolls in under it, billows along the top
  at(mid + wide * 0.8, lip + 13, 16 + 6 * up, out!)
  at(mid + wide * 0.56, lip + 30, wide * 0.34, out!, lip)
  at(mid, lip + 16, wide * 0.8, out!, lip)
  at(mid + wide * 0.76, lip + 15, 10 + 4 * up, body!)
  at(mid + wide * 0.5, lip + 32, wide * 0.24, body!, lip + 6)
  at(mid - 4, lip + 20, wide * 0.62, body!, lip + 6)
  if (isLit) at(mid + 6, lip + 24, wide * 0.4, core!, lip + 12), at(mid + 4, lip + 28, wide * 0.22, CREAM, lip + 18)
  // a ring of vapour about the stem, and the fire along the ground
  if (up > 0.6) put(mid - 34, lip * 0.56, 68, 4, isLit ? '#F6C98A' : '#8D8781'), put(mid - 26, lip * 0.56 - 4, 52, 4, body!)
  for (const [half, high, color] of [[66, 8, out!], [54, 14, body!], ...(isLit ? [[40, 10, FLAME], [26, 6, CREAM]] : [])] as [number, number, string][]) put(mid - half * (0.6 + 0.4 * up), 0, half * 2 * (0.6 + 0.4 * up), high, color)
}
const bent = (x: number, z: number) => x - (z / 126) ** 2 * 60
/** columns of colour, bent as a ring is that comes along the ground */
export const wave = (put: Put, x: number) => {
  for (let z = 0; z < 126; z += 6) {
    let at = bent(x, z) + (Math.floor(z / 6 + x / 14) % 2) * 4
    for (const [wide, color] of [[8, WHITE], [12, CREAM], [14, FLAME], [12, RED], [8, DEEP]] as const) (at -= wide), put(at, z, wide + 1, 6, color)
  }
}

/** all white or all dark, with what stands there as shapes in it: this and nothing else */
const flash = (s: Sim, texts: Area[]): Rect[] => {
  const { out, put } = brush(s, texts, 'sky')
  put(0, 0, s.w, s.h, WHITE)
  return [...out, ...toOne(drawTrunk(s, texts), INK), ...shapes(s, k => ({ pose: 'stand', way: k.id ? -1 : 1 }), INK, INK)]
}
const nukeSky = (s: Sim, texts: Area[], t: number): Rect[] => {
  if (t < NUKE.white) return flash(s, texts)
  const { out, put } = brush(s, texts, 'sky')
  put(0, 0, s.w, s.h, INK)
  const behind = out.length
  cloud(put, t - NUKE.white, true)
  // nobody dares to move
  const kids = shapes(s, k => ({ pose: t < 1.1 ? 'stand' : 'sit', way: -1, dx: Math.floor(t * 16 + k.id) % 2 ? 2 : 0 }), '#7D7972', '#5F5B55')
  return [...out.slice(0, behind), ...toOne(drawTrunk(s, texts), '#3A322C'), ...out.slice(behind), ...kids]
}
const nukeOver = (s: Sim, texts: Area[], t: number): Rect[] => {
  const { out, put } = brush(s, texts, 'sky')
  if (t < NUKE.glow) {
    const r = 20 + 130 * (t / NUKE.glow)
    for (const [u, color] of [[1, RED], [0.8, FLAME], [0.6, GOLD], [0.4, WHITE]] as const) disk(put, 10, 0, r * u, color, true)
  } else if (t < NUKE.sweep) {
    // it overtakes the sky
    const far = 140 + (s.w + 60) * ((t - NUKE.glow) / (NUKE.sweep - NUKE.glow))
    for (let z = 0; z < s.h; z += 8) {
      let x = far - (z / s.h) ** 2 * 70
      for (const [wide, color] of [[14, RED], [14, FLAME], [12, GOLD]] as const) (x -= wide), put(x, z, wide + 1, 8, color)
      put(0, z, x, 8, WHITE)
    }
  } else if (t < NUKE.dark + NUKE.pass) {
    const x = waveAt(s, t)
    for (let z = 0; z < s.h; z += 12) put(bent(x + 4, z), z, s.w * 2, 12, INK)
    out.push(...toOne(drawTrunk(s, texts), '#3A322C').filter(r => r.x > x + 30))
    if (t < NUKE.dark + 0.16) cloud(put, t - NUKE.white, true)
    wave(put, x + 10)
    out.push(...shapes(s, () => ({ pose: 'sit', way: -1 }), '#7D7972', '#5F5B55', x + 16))
  }
  return out
}
/** what comes after it, on the lit band: the cloud goes grey and thins, ash comes down */
export const drawAsh = (put: Put, s: Sim, t: number, seed: number) => {
  const after = t - NUKE.dark
  if (after > 0.12 && after < 3) cloud(put, 1.6 + after, false)
  for (let i = 0; i < 34; i++) {
    const at = after - dice(seed, i) * 3.4 - 0.4
    if (at < 0 || at > 3) continue
    const x = dice(seed, i + 40) * s.w + 10 * Math.sin(at * 2 + i)
    const z = s.h - at * (34 + dice(seed, i + 80) * 16)
    if (z > depthAt(s, x)) put(x, z, i % 3 ? 2 : 4, 2, i % 4 ? '#8D8781' : after < 2.4 ? FLAME : '#5E5955')
  }
}

// ---------------------------------------------------------------- the torch

/** where the light comes out, which way, and how high its middle is `far` px from there */
const beamOf = (s: Sim, t: number) => {
  const way = s.big?.out && s.big.way > 0 ? 1 : -1
  const x = bigAt(s) + way * 30
  const z = 22 + (s.big?.z ?? 0)
  const slope = 0.05 + 0.11 * Math.sin(t * 0.8)
  return { way, x, z, mid: (far: number) => z + slope * far, half: (far: number) => 7 + far * 0.13 }
}
export const isLit = (s: Sim, t: number, x: number, z = 12) => {
  const b = beamOf(s, t)
  const far = (x - b.x) * b.way
  return far > 0 && Math.abs(z - b.mid(far)) < b.half(far)
}
const STRIP = 20
const night = (s: Sim, texts: Area[], t: number, share: number): Rect[] => {
  const { out, put } = brush(s, texts, 'night')
  const b = beamOf(s, t)
  // (it gets dark from the far end on)
  const till = s.w * share
  for (let x = 0; x < till; x += STRIP) {
    const w = Math.min(STRIP, till - x)
    const far = (x + STRIP / 2 - b.x) * b.way
    if (far <= 0) {
      const last = out.at(-1)
      if (last && last.x + last.w === x && last.h === s.h) last.w += w
      else put(x, 0, w, s.h, NIGHT)
      continue
    }
    const top = Math.min(s.h, Math.round((b.mid(far) + b.half(far)) / 2) * 2)
    const low = Math.max(0, Math.round((b.mid(far) - b.half(far)) / 2) * 2)
    put(x, top, w, s.h - top, NIGHT)
    put(x, 0, w, low, NIGHT)
    if (far < 420) put(x, top, w, 2, far < 160 ? CREAM : '#8C7F55'), put(x, low - 2, w, 2, far < 160 ? CREAM : '#8C7F55')
  }
  // dust in the light, and eyes where there is none
  for (let i = 0; i < 12; i++) {
    const far = ((dice(3, i) * 420 + t * 9) % 420) + 10
    put(b.x + b.way * far, b.mid(far) + (dice(5, i) - 0.5) * 1.6 * b.half(far), 2, 2, CREAM)
  }
  for (const k of s.kids) {
    if (AWAY.includes(k.act) || k.x > till || isLit(s, t, k.x) || (t * 0.7 + k.id * 0.4) % 1 < 0.06) continue
    const [x, z] = [Math.round(k.x / 2) * 2, Math.round((depthAt(s, k.x) + k.z) / 2) * 2 + 12]
    put(x - 4 + k.way * 2, z, 2, 2, WHITE)
    put(x + 2 + k.way * 2, z, 2, 2, WHITE)
  }
  return out
}

// ---------------------------------------------------------------- the code

const GREENS = ['#0B2413', '#14502A', '#1E7A3C', '#35B057', '#8DF0A4']
const toCode = (color: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)) as [number, number, number]
  return GREENS[Math.min(4, Math.floor(((r * 0.3 + g * 0.59 + b * 0.11) / 256) * 5.2))]!
}
const inCode = (all: Rect[]): Rect[] => all.map(r => ({ ...r, ...(r.color ? { color: toCode(r.color) } : {}), ...(r.kids ? { kids: inCode(r.kids) } : {}) }))
// signs of two strokes at most, in a cell of 6 by 8
const SIGNS = [[[0, 6, 6, 2], [2, 0, 2, 6]], [[0, 0, 2, 8], [4, 2, 2, 4]], [[0, 5, 6, 2], [0, 1, 6, 2]], [[2, 0, 2, 8]], [[0, 6, 6, 2], [4, 0, 2, 6]], [[0, 2, 2, 6], [0, 0, 6, 2]], [[0, 0, 2, 5], [4, 3, 2, 5]], [[1, 2, 4, 4]]] as const
const CELL = 20
const LONG = 7
/** The signs stand still and the light runs down over them. */
const rain = (put: Put, s: Sim, t: number) => {
  const rows = Math.ceil(s.h / 10)
  for (let c = 0; c * CELL < s.w; c++) {
    const pace = 7 + dice(11, c) * 9
    const round = rows + LONG + 4 + Math.floor(dice(12, c) * 10)
    const head = Math.floor((t * pace + dice(13, c) * round) % round)
    for (let j = 0; j < LONG; j++) {
      const row = head - j
      if (row < 0 || row >= rows) continue
      const sign = SIGNS[Math.floor(dice(c * 31 + row, j === 0 ? Math.floor(t * 12) : Math.floor(t * 0.8 + dice(c, row))) * SIGNS.length)]!
      const color = j === 0 ? '#E4FFE8' : j < 2 ? '#6FE587' : j < 4 ? '#2FA04E' : '#175C2D'
      for (const [x, z, w, h] of sign) put(c * CELL + 7 + x, s.h - (row + 1) * 10 + z, w, h, color)
    }
  }
}
const RAIN = 250 // boxes at most
const code = (s: Sim, texts: Area[], t: number, all: Rect[]): Rect[] => {
  const sheet = brush(s, texts, 'code')
  sheet.put(0, 0, s.w, s.h, '#06110A')
  const drops = brush(s, texts, 'drop')
  rain(drops.put, s, t)
  return [...sheet.out, ...drops.out.slice(0, RAIN), ...inCode(all.filter(r => !/^f\d/.test(r.key)))]
}

// ---------------------------------------------------------------- he powers up

/** stones and snow come off the ground, clouds draw together, and it flashes in them */
export const drawGather = (put: Put, s: Sim, t: number, seed: number) => {
  const x0 = bigAt(s)
  const u = Math.min(1, t / 1.4)
  for (let i = 0; i * 46 < s.w; i++) {
    const deep = (12 + dice(seed, i) * 22) * u
    put(i * 46 - 12, s.h - deep, 60, deep, '#1B1D26')
    put(i * 46 + 2, s.h - deep - 6 * u, 30, 6 * u, '#262936')
  }
  for (let i = 0; i < 26; i++) {
    const x = dice(seed, i + 20) * s.w
    const up = Math.max(0, t - dice(seed, i + 50) * 0.7) * (16 + dice(seed, i + 80) * 40)
    if (up > 0) put(x + (Math.floor(t * 24 + i) % 2) * 2, depthAt(s, x) + up, i % 3 ? 4 : 6, i % 3 ? 4 : 6, i % 2 ? '#8A8F98' : WHITE)
  }
  arcs(put, s, x0, t, seed, 46, '#BFE3FF')
}
const arcs = (put: Put, s: Sim, x0: number, t: number, seed: number, wide: number, color: string) => {
  const n = Math.floor(t * 9)
  for (let i = 0; i < 3; i++) {
    let [x, z] = [x0 + (dice(seed + n, i) - 0.5) * 2 * wide, 10 + dice(seed + n, i + 5) * 60]
    for (let j = 0; j < 4; j++) {
      const [dx, dz] = [(dice(seed + n, i * 7 + j) - 0.5) * 22, (dice(seed + n, i * 9 + j + 3) - 0.6) * 18]
      put(Math.min(x, x + dx), z, Math.abs(dx) + 2, 2, color)
      put(x + dx, Math.min(z, z + dz), 2, Math.abs(dz) + 2, color)
      ;[x, z] = [x + dx, z + dz]
    }
  }
}
/** the aura is a flame as high as the band at first, and a ring of light goes out from him */
/** @param glow how much there is of the fire about him; what he sent off goes on without */
export const drawSuper = (put: Put, s: Sim, t: number, seed: number, glow: number) => {
  const x0 = bigAt(s)
  // steam off the ground, that was snow
  if (t > 0.3 && t < 2.6) for (let i = 0; i < 22; i++) {
    const since = t - 0.2 - (x0 - dice(seed, i + 100) * s.w) / 640
    if (since < 0 || since > 1.1) continue
    // (a wisp, winding up)
    const [x, z, color] = [dice(seed, i + 100) * s.w + 4 * Math.sin(since * 7 + i), 4 + since * 46, since < 0.5 ? '#E3E8F0' : since < 0.8 ? '#A9B4C6' : '#6F7A8E']
    put(x - 3, z, 6, 4, color)
    put(x - 1 + 3 * Math.sin(since * 9 + i), z + 4, 4, 6, color)
  }
  const high = (t < 1.2 ? 126 : 66 + 60 * Math.max(0, 1 - (t - 1.2) / 0.6)) * glow
  const wide = (t < 1.2 ? 62 : 46) * (0.6 + 0.4 * glow)
  if (glow > 0.05) for (const [u, color] of [[1, GOLD], [0.74, CREAM], [0.44, WHITE]] as const)
    for (let x = -wide * u; x < wide * u; x += 6) {
      const near = 1 - (Math.abs(x + 3) / (wide * u)) ** 2
      const tongue = 0.72 + 0.28 * Math.abs(Math.sin(t * 15 + x * 0.35 + u * 4))
      put(x0 + x, 0, 6, Math.max(4, high * u * near * tongue), color)
    }
  const far = (t - 0.1) * 640
  if (t > 0.1 && far < x0 + 60)
    for (let z = 0; z < 118; z += 6) {
      const x = x0 - far + (z / 118) ** 2 * 50
      put(x, z, 5, 6, WHITE)
      put(x + 5, z, 9, 6, CREAM)
      put(x + 14, z, 12, 6, GOLD)
    }
  // stones thrown off, then sparks going up by him
  for (let i = 0; i < 24; i++) {
    if (t < 1) {
      const x = x0 - (40 + dice(seed, i) * 60) - t * (260 + dice(seed, i + 30) * 420)
      put(x, 14 + dice(seed, i + 60) * 60 + t * 70 - t * t * 150, 4, 4, i % 2 ? '#8A8F98' : WHITE)
    } else if (glow > 0.5) {
      const up = (t * (0.6 + dice(seed, i) * 0.7) + dice(seed, i + 30)) % 1
      put(x0 + (dice(seed, i + 60) - 0.5) * 170, up * 110, 2, 4 + 6 * (1 - up), i % 3 ? GOLD : CREAM)
    }
  }
  if (glow > 0.5) arcs(put, s, x0, t, seed, 60, BLUE)
}

// ---------------------------------------------------------------- the heist

/** Seconds from when he is gone from his corner in smoke. It gets dark but for the street lamp at the bus stop (scenery.ts); there he
 * hangs head down from the arm of it, looks about, and lets himself down a rope for the treasure on its stand. The small ones are
 * the guards. They see him too late, and fire all they have at him while he climbs. None of it hits him, the last of it hits the
 * bulb; and when there is light again he is in his corner with it. */
const HEIST = { poof: 0.3, night: 1, in: 1.2, down: 2.9, reach: 4.2, grab: 4.7, seen: 5.3, up: 5.7, out: 8.7, back: 10, end: 12.6 }
const EVERY = 0.24 // seconds from shot to shot of each of them
const SHOTS = Math.floor((HEIST.out - HEIST.up - 0.25) / EVERY)
const shotAt = (i: number, side: number) => HEIST.up + 0.15 + (i + side * 0.5) * EVERY
const FLIGHT = 0.2
const heistT = (s: Sim) => {
  const o = s.big?.out
  return o?.what === 'look' && o.isReady && s.big!.about.look?.name.startsWith('play.lurk') && lampAt(s) !== null ? o.at : null
}
type Heist = { t: number; x: number; z: number; frame: number; isGone: boolean }
const between = (t: number, from: number, to: number) => { const u = Math.min(1, Math.max(0, (t - from) / (to - from))); return u * u * (3 - 2 * u) }
const placeAt = (s: Sim, t: number): { x: number; z: number } => {
  if (t >= HEIST.out) return { x: homeAt(s), z: 0 }
  const loot = lampAt(s)! + STOP.loot
  const high = STOP.arm - 38
  const low = STOP.stand - 3
  const z = high + (low - high) * between(t, HEIST.down, HEIST.reach) + (high - low) * between(t, HEIST.up, HEIST.out)
  // his hand does not shake; with the bullets about he swings out of their way, more and more of it
  const u = Math.max(0, t - HEIST.up)
  return { x: loot + 2 * Math.sin(t * 3) * (1 - between(t, HEIST.down, HEIST.reach)) + 16 * Math.min(1, u) * Math.sin(u * 5.2), z }
}
export const heistAt = (s: Sim): Heist | null => {
  const t = heistT(s)
  if (t === null || t > HEIST.end) return null
  const frame = t < HEIST.in ? 0 : t < HEIST.down - 0.4 ? [1, 1, 2, 0][Math.floor((t - HEIST.in) / 0.4) % 4]! : t < HEIST.reach ? 3 : t < HEIST.grab ? 4 : t < HEIST.grab + 0.2 ? 5 : t < HEIST.seen ? 6 : t < HEIST.up ? 7 : t < HEIST.out ? 8 : 9
  return { t, ...placeAt(s, t), frame, isGone: t < HEIST.in || (t >= HEIST.out && t < HEIST.back) }
}
/** the small ones that are in on it, the left one first */
const guards = (s: Sim) => s.kids.filter(k => k.act === 'tail').sort((p, q) => p.x - q.x || p.id - q.id)
const isGuard = (s: Sim, k: Kid) => k.act === 'tail' && heistT(s) !== null
const CAP = ['....KKKKKK....', '...KKKyyKKK...', '...kkkkkkkkkk.']
export const heistHat = (s: Sim, k: Kid) => (isGuard(s, k) ? CAP : null)
/** to its post, one at each side of the light; false: there is no heist */
export const keepsWatch = (s: Sim, k: Kid, dt: number): boolean => {
  const t = heistT(s)
  if (t === null) return false
  const isLeft = guards(s)[0] === k && (guards(s).length > 1 || k.x < lampAt(s)! + STOP.loot)
  const off = lampAt(s)! + (isLeft ? 22 : STOP.bulb + 56) - k.x
  if (Math.abs(off) > 2) (k.way = Math.sign(off)), (k.x += k.way * Math.min(Math.abs(off), 150 * dt))
  // each looks the other way, till it is too late; and then about for him
  else if (t < HEIST.seen) k.way = isLeft ? -1 : 1
  else if (t < HEIST.out) k.way = Math.sign(placeAt(s, t).x - k.x) || 1
  else if (t < HEIST.back + 0.4) k.way = Math.floor(t * 3 + k.id) % 2 ? 1 : -1
  else k.way = 1
  return true
}
/** how one of them stands: on the look-out, startled, firing, at a loss */
export const isFiring = (s: Sim, k: Kid): Pose | null => {
  const t = heistT(s)
  if (t === null || k.act !== 'tail') return null
  if (t < HEIST.seen) return Math.min(Math.abs(k.x - lampAt(s)! - 22), Math.abs(k.x - lampAt(s)! - STOP.bulb - 56)) > 2 ? null : t % 2.4 < 0.2 ? 'blink' : 'stand'
  if (t < HEIST.up) return 'liftB'
  if (t < HEIST.out) return Math.floor((t - HEIST.up) / (EVERY / 2) + k.id) % 2 ? 'pushA' : 'pushB'
  return t < HEIST.back + 1 ? 'stand' : 'sulk'
}
export const stepHeist = (s: Sim, dt: number) => {
  const t = heistT(s)!
  const passed = (at: number) => t >= at && t - dt < at
  const q = s.trunk
  if (t < HEIST.out) q.glow = s.time + 0.2
  if (passed(HEIST.grab)) q.gone = 16
  const all = guards(s)
  if (!all.length) return
  // what goes by him has to go somewhere: into the pole, and through the panes of the shelter
  const [pane, pole] = [woods(s).findIndex(w => w.o === q.shelter), woods(s).findIndex(w => w.o === q.lamp)]
  for (let i = 0; i < SHOTS; i++) if (i % 3 === 1 && passed(shotAt(i, 0))) {
    if (i % 2) stick(s, pole, 'dot', 30 + ((i * 13) % 50), INK)
    else stick(s, pane, 'dot', 20 + ((i * 5) % 18), INK, ((i * 7) % 36) - 18)
    shakeTrees(s, lampAt(s)! - 1, lampAt(s)! + STOP.shelter + 1, true)
  }
  if (passed(HEIST.out)) (q.dark = 14), spray(s, 10, lampAt(s)! + STOP.bulb, STOP.arm - 6, 0, 30, 130)
}
const poof = (put: Put, x: number, z: number, t: number) => {
  if (t > -0.05 && t < 0.7) for (let i = 0; i < 7; i++) disk(put, x + (dice(5, i) - 0.5) * 44 * (0.6 + t), z + 12 + dice(6, i) * 26 + t * 14, (14 - t * 14) * (0.7 + 0.5 * dice(7, i)), i % 3 ? WHITE : '#D5DAE3')
}
const WHAT = ['.www.', 'w...w', '...w.', '..w..', '.....', '..w..']
/** where it leaves the gun, and the way it goes: at him, as good as */
const aimOf = (s: Sim, k: Kid, t: number) => {
  const p = placeAt(s, Math.min(t, HEIST.out - 0.01))
  const [x, z] = [k.x, depthAt(s, k.x) + 7]
  const [dx, dz] = [p.x - x, p.z + 18 - z]
  const long = Math.hypot(dx, dz) || 1
  return { x, z, dx: dx / long, dz: dz / long, long }
}
export const drawHeist = (put: Put, s: Sim) => {
  const h = heistAt(s)
  if (!h) return
  const { t } = h
  const home = homeAt(s)
  const lamp = lampAt(s)!
  if (!h.isGone && t < HEIST.out) {
    // the rope, from the arm to his feet
    const [top, feet, x] = [STOP.arm, h.z + 33, lamp + STOP.loot]
    for (let i = 0, n = Math.max(1, Math.ceil((top - feet) / 8)); i < n; i++) put(x + (h.x - x) * ((i + 0.5) / n) - 1, top - ((top - feet) * (i + 1)) / n, 3, (top - feet) / n + 1, i % 2 ? '#C8C3B9' : '#8F8B84')
  }
  if (t < HEIST.grab && Math.floor(t * 4) % 3 === 0 && t > HEIST.night) put(lamp + STOP.loot + 9, STOP.stand + 8, 2, 6, WHITE), put(lamp + STOP.loot + 7, STOP.stand + 10, 6, 2, WHITE)
  const all = guards(s)
  all.forEach((k, side) => {
    const ground = depthAt(s, k.x)
    // the gun: over the shoulder, then at him
    const isAiming = t > HEIST.up - 0.2 && t < HEIST.out + 0.5
    const a = aimOf(s, k, t)
    const [dx, dz] = isAiming ? [a.dx, a.dz] : [k.way * 0.8, t < HEIST.out ? 0.6 : -0.45]
    const kick = isAiming && t < HEIST.out && ((t - shotAt(0, side)) / EVERY) % 1 < 0.3 ? -3 : 0
    for (let i = 0; i < 5; i++) put(a.x + dx * (10 + i * 4 + kick) - 2, a.z + dz * (6 + i * 4 + kick) - 1, 5, i < 1 ? 5 : 3, i < 1 ? '#9A6B45' : '#A9B4C6')
    // caught! and where is he?
    if (t > HEIST.seen && t < HEIST.up + 0.4) put(k.x - 2, ground + 34, 4, 10, RED), put(k.x - 2, ground + 28, 4, 4, RED)
    if (t > HEIST.out + 0.6) WHAT.forEach((row, y) => [...row].forEach((c, x) => c === 'w' && put(k.x - 5 + x * 2, ground + 28 + (5 - y) * 2 + (Math.floor(t * 3) % 2) * 2, 2, 2, GOLD)))
    // (in the dark a few more, anywhere)
    for (let i = 0; i < SHOTS + 3; i++) {
      const since = t - shotAt(i, side) - (i < SHOTS ? 0 : 0.25)
      if (since < 0 || since > FLIGHT * 2) continue
      const b = aimOf(s, k, t - since)
      const wide = (i < SHOTS ? 0.16 + 0.2 * dice(3 + side, i) : 0.7) * (i % 2 ? 1 : -1)
      const [vx, vz] = [b.dx - b.dz * wide, b.dz + b.dx * wide]
      const [mx, mz] = [b.x + b.dx * 30, b.z + b.dz * 26]
      if (since < 0.07) put(mx - 5, mz - 1, 11, 4, FLAME), put(mx - 1, mz - 5, 4, 11, FLAME), put(mx - 2, mz - 2, 6, 6, CREAM)
      const far = (since / FLIGHT) * 110
      for (let n = 0; n < 4; n++) if (far > n * 5) put(mx + vx * (far - n * 5) - 1, mz + vz * (far - n * 5) - 1, 4, 3, n < 2 ? CREAM : GOLD)
    }
  })
  // the bulb, in splinters
  const since = t - HEIST.out
  if (all.length && since > 0 && since < 0.45) for (let i = 0; i < 10; i++) {
    const [x, z] = [(dice(8, i) - 0.5) * 190 * since, (dice(9, i) * 90 - 10) * since - 260 * since * since]
    put(lamp + STOP.bulb + x, STOP.arm - 6 + z, 3, 3, i % 2 ? CREAM : GOLD)
    if (since < 0.08) disk(put, lamp + STOP.bulb, STOP.arm - 6, 12, CREAM)
  }
  // off in a puff of smoke, and there again
  poof(put, home, depthAt(s, home), t)
  poof(put, lamp + STOP.loot, STOP.arm - 50, t - HEIST.in + 0.1)
  poof(put, home, depthAt(s, home), t - HEIST.back + 0.1)
}
/** the light under the lamp: how far it reaches to each side at a height */
const underLamp = (z: number) => (z > STOP.arm - 6 ? 0 : 20 + (STOP.arm - 6 - z) * 0.76)
/** the night over the band, but for the light under the lamp; it closes in on that, and goes again from his corner on */
const heistNight = (s: Sim, texts: Area[], t: number): Rect[] => {
  const { out, put } = brush(s, texts, 'night')
  const mid = lampAt(s)! + STOP.bulb - 6
  const isOut = t >= HEIST.out && s.trunk.dark > 0
  const more = s.w * (1 - between(t, HEIST.poof, HEIST.night))
  const till = s.w * (1 - between(t, HEIST.back - 0.1, HEIST.back + 0.5))
  if (till < 2) return out
  if (isOut) put(0, 0, till, s.h, NIGHT)
  else {
    put(0, STOP.arm - 6, Math.min(till, mid - more), s.h, NIGHT)
    put(mid + more, STOP.arm - 6, till - mid - more, s.h, NIGHT)
    for (let z = 0; z < STOP.arm - 6; z += 7) {
      const half = underLamp(z) + more
      put(0, z, Math.min(till, mid - half), 7, NIGHT)
      put(mid + half, z, till - mid - half, 7, NIGHT)
      if (more < 1 && till === s.w) put(mid - half, z, 2, 7, '#6B6140'), put(mid + half - 2, z, 2, 7, '#6B6140')
    }
  }
  // the whites of their eyes
  for (const k of s.kids) {
    if (AWAY.includes(k.act) || k.x > till || (!isOut && Math.abs(k.x - mid) < underLamp(12) + more) || (t * 0.7 + k.id * 0.4) % 1 < 0.06) continue
    const [x, z] = [Math.round(k.x / 2) * 2, Math.round((depthAt(s, k.x) + k.z) / 2) * 2 + 12]
    put(x - 4 + k.way * 2, z, 2, 2, WHITE)
    put(x + 2 + k.way * 2, z, 2, 2, WHITE)
  }
  return out
}

// ---------------------------------------------------------------- the landing

const ROUND = 15 // seconds from one boat to the next
const MEN = 6
const SKIN: Record<string, string> = { g: '#5E8C4A', G: '#41603A', o: '#D97757', k: '#1C1B1A', d: '#3D3D3A', w: '#7A5A45', s: '#8A8F98', S: '#C9D6E6' }
const RUN = [['..gggg..', '.gggggg.', '.ookoko.', 'oooodddd', '.oooooo.', '..o..o..'], ['..gggg..', '.gggggg.', '.ookoko.', 'oooodddd', '.oooooo.', '.o....o.']]
const CRAWL = [['.....ggg...', '..oookokddd', 'oooooooo...'], ['.....ggg...', '.ooookokddd', 'o.ooooooo..']]
const TOSSED = ['o......o', '.oooooo.', '.okokoo.', '.gggggg.', '..gggg..']
const STEEL = ['s.....s', '.ss.ss.', '..sSs..', '.ss.ss.', 's.....s']
const sprite = (put: Put, rows: string[], x: number, z: number, px = 3) =>
  rows.forEach((row, y) => {
    for (let i = 0; i < row.length; ) {
      let n = 1
      while (row[i + n] === row[i]) n += 1
      const color = SKIN[row[i]!]
      if (color) put(x + (i - row.length / 2) * px, z + (rows.length - 1 - y) * px, n * px, px, color)
      i += n
    }
  })
/** one of them, `t` s after he jumped off the ramp: a run, down on his belly, and on */
const manAt = (i: number, t: number, end: number) => {
  const goal = end - 16 - i * 30
  const [run, lie] = [1.15 + 0.2 * (i % 3), 0.65]
  const n = Math.floor(t / (run + lie))
  const rest = t - n * (run + lie)
  const x = 52 + (n * run + Math.min(run, rest)) * 78
  return { x: Math.min(x, goal), isDown: x >= goal || rest > run }
}
export const drawBeach = (put: Put, s: Sim, t: number, end: number, share: number) => {
  const now = t % ROUND
  // ships far out, smoke over the beach
  for (const [x, w] of [[70, 44], [170, 34]] as const) put(x, 46, w, 5, '#4A5268'), put(x + 8, 51, w - 18, 5, '#4A5268'), put(x + 16, 56, 4, 9, '#4A5268')
  for (let i = 0; i < 8; i++) {
    const u = (t * 0.16 + i / 8) % 1
    const x = (i % 2 ? 0.34 : 0.63) * end + u * 40
    put(x - 5 - u * 9, 16 + u * 104, 10 + u * 18, 9, u < 0.4 ? '#3B3937' : '#55524F')
  }
  // the sea
  for (let x = 0; x < 64 * share; x += 8) {
    const z = 10 + 3 * Math.sin(t * 2.2 + x * 0.12) - x * 0.07
    put(x, 0, 8, z, x % 16 ? '#3D6FA0' : '#4A7FB5')
    put(x, z, 8, 2, Math.floor(t * 3 + x / 8) % 3 ? '#BFD8EE' : WHITE)
  }
  // the boat: in, the ramp down, and off again
  const at = now < 2.2 ? -70 + 92 * (now / 2.2) : now < 7 ? 22 : 22 - (now - 7) * 40
  if (at > -70) {
    const z = 8 + 2 * Math.sin(t * 2.4)
    put(at - 32, z, 58, 18, '#6B7480')
    put(at - 32, z + 18, 18, 10, '#59616C')
    put(at - 32, z + 16, 58, 2, '#8E97A3')
    put(at - 6, z + 6, 12, 6, WHITE)
    if (now < 2.3) put(at + 26, z, 4, 26, '#59616C')
    else put(at + 26, 6, 24, 4, '#59616C')
  }
  for (const [i, u] of [0.24, 0.42, 0.6, 0.78].entries()) {
    const x = u * end
    sprite(put, STEEL, x, depthAt(s, x) - 1 + (i % 2))
  }
  for (let i = 0; i < MEN; i++) {
    const since = now - 2.6 - i * 0.5
    if (since < 0 || now > ROUND - 0.6) continue
    const m = manAt(i, since, end)
    const z = depthAt(s, m.x)
    // one that lands close by one sends him head over heels; he gets up and goes on
    const hit = since - 1.7 - i * 0.35
    if (i % 3 === 1 && hit > 0 && hit < 0.7) sprite(put, TOSSED, m.x, z + 70 * hit - 100 * hit * hit)
    else if (m.isDown) sprite(put, CRAWL[Math.floor(t * 4 + i) % 2]!, m.x, z)
    else sprite(put, RUN[Math.floor(t * 9 + i) % 2]!, m.x, z)
    // the first one has the flag
    if (i === 0) put(m.x - 10, z + 8, 2, 32, '#7A5A45'), put(m.x - 32, z + 28 + (Math.floor(t * 6) % 2) * 2, 22, 12, BLUE), put(m.x - 32, z + 32 + (Math.floor(t * 6) % 2) * 2, 22, 4, WHITE)
  }
  // where shells come down
  for (let i = 0; i < 3; i++) {
    const n = Math.floor(t / 0.9 + i / 3)
    const u = (t / 0.9 + i / 3) % 1
    if (u > 0.62) continue
    const x = 80 + dice(n, i) * (end - 130)
    const high = 46 * Math.sin((u / 0.62) * Math.PI)
    const z = depthAt(s, x) - 2
    if (u < 0.16) disk(put, x, z, 22, FLAME, true), disk(put, x, z, 13, CREAM, true)
    // earth and snow thrown up and out
    for (let j = 0; j < 11; j++) {
      const v = (j / 10) * 2 - 1
      const s1 = u / 0.62
      const up = 4 * (46 + 22 * dice(n + i, j)) * (1 - Math.abs(v) * 0.5) * s1 * (1 - s1)
      const size = 8 - 5 * s1
      put(x + v * 46 * s1 - size / 2, z + up, size, size + 3, j % 3 ? (j % 2 ? '#8A7A60' : '#6B5E4A') : WHITE)
    }
    if (u < 0.4) put(x - 5, z, 10, high * 0.5, '#8A7A60'), put(x - 9, z, 18, high * 0.25, '#6B5E4A')
  }
  // his sandbags
  for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - (r > 1 ? 1 : 0); i++) put(end - 14 + i * 12 + (r % 2) * 6, depthAt(s, end) - 2 + r * 5, 11, 5, (i + r) % 2 ? '#B8A98C' : '#A08F70')
}

// ---------------------------------------------------------------- all together

/** boxes these want for themselves: the snow is drawn in fewer */
export const spareFor = (s: Sim) => {
  const kind = s.wide.always?.kind
  return kind === 'code' ? RAIN + 10 : kind === 'torch' || heistT(s) !== null ? 170 : s.wide.strikes.some(q => q.kind === 'nuke' && q.t < NUKE.dark + NUKE.pass) ? 260 : 0
}
export const isInCode = (s: Sim) => s.wide.always?.kind === 'code' && s.wide.always.left === null
/** nobody moves: from the white to where the wave sets out */
export const isBlinded = (s: Sim) => s.wide.strikes.some(q => q.kind === 'nuke' && q.t >= NUKE.sweep && q.t < NUKE.dark)
/** instead of all else, or null */
export const drawInstead = (s: Sim, texts: Area[]): Rect[] | null => {
  const nuke = s.wide.strikes.findLast(q => q.kind === 'nuke')
  if (nuke && nuke.t >= NUKE.sweep && nuke.t < NUKE.dark) return nukeSky(s, texts, nuke.t)
  if (s.wide.strikes.some(q => q.kind === 'super' && q.isHard && q.t < 0.1)) return flash(s, texts)
  return null
}
/** over what there is */
export const drawOver = (s: Sim, texts: Area[], all: Rect[]): Rect[] => {
  const a = s.wide.always
  if (isInCode(s)) return code(s, texts, a!.t, all)
  // (he is in front of the dark, with the light in his hand)
  if (a?.kind === 'torch') return [...all.filter(r => r.key !== 'big'), ...night(s, texts, a.t, a.left === null ? Math.min(1, a.t / 0.5) : Math.max(0, a.left / 0.5)), ...all.filter(r => r.key === 'big')]
  const heist = heistAt(s)
  if (heist) {
    // the lamp itself is seen as long as it burns; what flies, and he, are in front of the dark
    const isFront = (r: Rect) => r.key === 'big' || r.key === 'wide'
    const lamp = drawTrunk(s, texts).filter(r => r.key === 'lamp').map(r => ({ ...r, key: 'lamplit' }))
    const isDark = heist.t > HEIST.night && heist.t < HEIST.back
    return [...all.filter(r => !isFront(r)), ...heistNight(s, texts, heist.t), ...(isDark ? (heist.t < HEIST.out ? lamp : toOne(lamp, '#2C313C')) : []), ...all.filter(isFront)]
  }
  const nuke = s.wide.strikes.findLast(q => q.kind === 'nuke')
  return nuke && nuke.t < NUKE.dark + NUKE.pass ? [...all, ...nukeOver(s, texts, nuke.t)] : all
}
