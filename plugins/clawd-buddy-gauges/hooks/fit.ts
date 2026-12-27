// The app takes a drawing down for good when one frame of it comes to more than 100,000 characters. A box is about 140:
// some seven hundred of them.
import type { Rect } from './snow-sim'

/** boxes in one frame, with room to spare below that limit */
export const MOST = 600

export const count = (all: Rect[]): number => all.reduce((n, r) => n + 1 + (r.kids ? count(r.kids) : 0), 0)

const meets = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
/** the same picture in fewer boxes: rows of one width and colour are one box, unless something between them would show */
export const merged = (all: Rect[]): Rect[] => {
  const out: Rect[] = []
  for (const r of all) {
    const i = out.findLastIndex(o => o.x === r.x && o.w === r.w && o.color === r.color && o.y + o.h === r.y)
    if (i < 0 || out.slice(i + 1).some(o => meets(o, r))) out.push({ ...r })
    else out[i]!.h += r.h
  }
  return out
}

// what is missed least goes first
const SPARE = [/^g\d/, /^p\d*[13579]$/, /^p\d/, /^f\d*[13579]$/, /^spark/, /^f\d/, /^fir[135]/, /^fir/, /^trunk/, /^shelter/, /^stand/, /^lamp/]
export const fitted = (all: Rect[], most = MOST): Rect[] => {
  let n = count(all)
  let out = all
  for (const spare of SPARE) {
    if (n <= most) return out
    out = out.filter(r => !spare.test(r.key))
    n = count(out)
  }
  // never yet seen: rather a thing missing than nothing at all
  while (n > most && out.length) {
    n -= count(out.slice(0, 1))
    out = out.slice(1)
  }
  return out
}
