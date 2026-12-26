// What is in the presents: a toy, a sweet, a sock, a lump of coal.
// It hops out of the box to whom it is for, who holds it up.
import { boxesOf } from './snow-event'
import { turn, type Kid } from './snow-kids'
import { G, depthAt, type Rect, type Sim } from './snow-sim'

export type LootKind = 'bear' | 'car' | 'candy' | 'sock' | 'coal'
export type Loot = { id: number; kind: LootKind; x: number; z: number; from: { x: number; z: number }; to: number | null; at: number }

const PLAIN: LootKind[] = ['bear', 'bear', 'car', 'car', 'candy', 'candy', 'sock', 'coal']
const HOP = 0.6 // seconds
const SHOWN = 2.4
export const rollLoot = (): LootKind => PLAIN[Math.floor(Math.random() * PLAIN.length)]!

const FREE = ['rest', 'cheer', 'open', 'unwrap', 'bring', 'sulk']
const nearest = (s: Sim, x: number) => s.kids.filter(k => FREE.includes(k.act)).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]

export const unbox = (s: Sim, x: number, z: number, k = nearest(s, x), kind = rollLoot()) => {
  s.loot.push({ id: s.nextId++, kind, x, z, from: { x, z }, to: k?.id ?? null, at: 0 })
}

const receive = (s: Sim, k: Kid, kind: LootKind) => {
  k.got = { kind, at: 0 }
  turn(k, 'cheer')
}

export const stepLoot = (s: Sim, dt: number) => {
  for (const o of [...s.loot]) {
    o.at += dt
    const k = s.kids.find(c => c.id === o.to)
    if (k) {
      const u = Math.min(1, o.at / HOP)
      o.x = o.from.x + (k.x - o.from.x) * u
      o.z = o.from.z + (depthAt(s, k.x) + 26 - o.from.z) * u + 26 * Math.sin(Math.PI * u)
      if (u < 1) continue
      if (FREE.includes(k.act) && !k.got) {
        s.loot = s.loot.filter(c => c !== o)
        receive(s, k, o.kind)
        continue
      }
      o.at = 0
    }
    // nobody there to catch it: it lies about till someone has time for it
    if (o.to !== null) (o.to = null), (o.at = 0)
    o.z = Math.max(depthAt(s, o.x), o.z - 120 * dt)
    const one = o.at > 1 ? nearest(s, o.x) : undefined
    if (one && !one.got) (o.to = one.id), (o.from = { x: o.x, z: o.z }), (o.at = 0)
    else if (o.at > 20) s.loot = s.loot.filter(c => c !== o)
  }
  for (const k of s.kids) {
    if (!k.got) continue
    k.got.at += dt
    if (k.got.at < SHOWN && FREE.includes(k.act)) continue
    if (k.got.kind === 'coal' && (k.act === 'cheer' || k.act === 'rest')) turn(k, 'sulk')
    k.got = null
  }
}

// ---------------------------------------------------------------- how it looks: art pixels, from the middle of its foot

type Part = readonly [number, number, number, number, string]
const DARK = '#1C1B1A'
const LOOKS: Record<LootKind, Part[]> = {
  bear: [[-3, -4, 6, 4, '#A9774F'], [-1, -3, 2, 2, '#D9B48A'], [-2, -8, 4, 4, '#A9774F'], [-3, -9, 2, 2, '#7A5A45'], [1, -9, 2, 2, '#7A5A45'], [-1, -7, 1, 1, DARK], [1, -7, 1, 1, DARK], [-1, -5, 2, 1, '#D9B48A']],
  car: [[-5, -4, 10, 3, '#E0524A'], [-3, -6, 6, 2, '#E0524A'], [-2, -6, 2, 2, '#BFD6E4'], [1, -6, 1, 2, '#BFD6E4'], [-4, -2, 2, 2, DARK], [2, -2, 2, 2, DARK], [4, -4, 1, 1, '#FFF1A8']],
  candy: [[1, -7, 2, 2, '#FFFFFF'], [1, -5, 2, 2, '#E0524A'], [1, -3, 2, 2, '#FFFFFF'], [1, -1, 2, 1, '#E0524A'], [-1, -9, 3, 2, '#E0524A'], [-3, -8, 2, 2, '#FFFFFF'], [-3, -6, 2, 1, '#E0524A']],
  sock: [[-2, -8, 4, 2, '#FFFFFF'], [-2, -6, 4, 4, '#6FAE5A'], [-2, -5, 4, 1, '#F5C26B'], [-2, -2, 7, 2, '#6FAE5A'], [3, -2, 2, 2, '#FFFFFF']],
  coal: [[-3, -3, 7, 3, '#5F6470'], [-2, -5, 4, 2, '#767C8A'], [-1, -4, 1, 1, '#C8CDD8'], [2, -2, 1, 1, '#C8CDD8']],
}
const place = (parts: readonly Part[], dx: number, dy: number, way = 1) => boxesOf(parts.map(([x, y, w, h, c]) => [dx + (way > 0 ? x : -x - w), y + dy, w, h, c] as const))

export const drawLoot = (s: Sim): Rect[] => s.loot.map(o => ({ key: `loot${o.id}`, x: Math.round(o.x / G) * G, y: Math.round((s.h - o.z) / G) * G + G, w: 0, h: 0, kids: place(LOOKS[o.kind], 0, 0) }))

/** what one has, held up */
export const drawGot = (k: Kid): Rect[] => (k.got ? place(LOOKS[k.got.kind], 0, -13, k.way).map((r, i) => ({ ...r, key: `got${i}` })) : [])
