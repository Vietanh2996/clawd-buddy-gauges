// What lies on the band the year round, and what there is to do in it. Only winter has snow to roll and stack: spring is
// grass to grow things in, summer sand for castles, autumn leaves to rake up and jump into.
import type { Rect } from './snow-sim'

export type Season = 'winter' | 'spring' | 'summer' | 'autumn'
export type Game = 'ball' | 'kite' | 'flowers' | 'castle' | 'leaves' | 'splash' | 'crab' | 'rain' | 'bees'
/** in the order they come round; the crab and the queen bee come when they like */
export const GAMES: Record<Season, Game[]> = { winter: [], spring: ['flowers', 'rain'], summer: ['castle', 'splash', 'ball', 'castle', 'splash', 'kite'], autumn: ['leaves', 'leaves', 'ball'] }
/** how deep it lies at first, and what it goes back to */
export const DEPTHS: Record<Season, [number, number]> = { winter: [12, 20], spring: [6, 6], summer: [10, 10], autumn: [8, 9] }

// light, body, shade, deep: the snow's four tones, and what stands for them; then a fleck, and what is in the air
type Skin = { tones: [string, string, string, string]; fleck: string; air: string }
const SKINS: Record<Exclude<Season, 'winter'>, Skin> = {
  spring: { tones: ['#8cc26a', '#6fae5a', '#4f7f40', '#3d6432'], fleck: '#f2b8cb', air: '#f2b8cb' },
  summer: { tones: ['#f7e6b5', '#e8cb8a', '#cba765', '#a98548'], fleck: '#fff6e0', air: '#e8cb8a' },
  autumn: { tones: ['#c9682f', '#a34a22', '#7d3518', '#5c2611'], fleck: '#e8b33a', air: '#c9682f' },
}
const SNOW = ['#ffffff', '#e3e8f0', '#b3c0d6', '#8fa0bf']
const LEAVES = ['#e8b33a', '#c9682f', '#d98a3d', '#7d3518', '#b8382e']
// a tent with no snow on it
const CANVAS: Record<string, string> = { '#f7f9fc': '#ebdcb8', '#ffffff': '#ebdcb8', '#e3e8f0': '#ddca9e', '#b3c0d6': '#cbb98f' }
// a cap for the woolly hat: its rim
const RIMS = ['#a93a34', '#38507d']

const paint = (r: Rect, to: (color: string, key: string) => string): Rect => ({ ...r, ...(r.color ? { color: to(r.color.toLowerCase(), r.key) } : {}), ...(r.kids ? { kids: r.kids.map(k => paint(k, to)) } : {}) })

/** the drawing as the season has it */
export const dress = (rects: Rect[], season: Season): Rect[] => {
  if (season === 'winter') return rects
  const { tones, fleck, air } = SKINS[season]
  const out: Rect[] = []
  for (const r of rects) {
    // nothing falls from a summer sky
    if (season === 'summer' && /^f\d/.test(r.key)) continue
    if (/^g\d/.test(r.key)) out.push({ ...r, color: fleck })
    else if (/^[fp]\d/.test(r.key)) out.push({ ...r, color: air })
    else if (/^([tdlr]\d+|foot)$/.test(r.key)) {
      out.push(paint(r, c => tones[SNOW.indexOf(c)] ?? c))
      // a pile of leaves is of many colours, each always in the same place
      if (season === 'autumn' && r.key[0] === 'd' && r.h >= 10) {
        const foot = r.y + r.h
        for (let up = 1; up * 6 < r.h - 2; up++)
          for (let n = Math.ceil((r.x - ((up * 4) % 10)) / 10); n * 10 + ((up * 4) % 10) < r.x + r.w; n++) {
            const x = n * 10 + ((up * 4) % 10)
            out.push({ key: `leaf${x}/${up}`, x, y: foot - up * 6, w: (n + up) % 3 && x + 4 <= r.x + r.w ? 4 : 2, h: 2, color: LEAVES[(n * 3 + up * 5) % LEAVES.length]! })
          }
      }
    }
    else if (r.key === 'tent') out.push(paint(r, c => CANVAS[c] ?? c))
    else if (/^kid\d/.test(r.key)) out.push(paint(r, (c, key) => (c !== '#ffffff' || /^s/.test(key) ? c : RIMS[Number(r.key[3])]!)))
    else out.push(r)
  }
  return out
}
