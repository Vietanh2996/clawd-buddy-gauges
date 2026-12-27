// One look, packed small. A Client must be up within a second or two, and loading all of crew-sprites.js there took longer than
// that on a busy computer: the app then takes the band's drawings down. So the hooks module, that has every look, hands the
// Client the one it shows, with its props.
import { perchedOf } from './crew-pet'
import { PALETTE, W, framesOf } from './crew-sprites.js'

export type LookArt = {
  name: string // of the look, roomy or not
  ms: number
  w: number
  h: number
  left: number // where the usual frame begins, and how much is past its right
  right: number
  colors: Record<number, string>
  grids: number[][] // each a frame, row after row: colour, how many, colour, how many
  frames: number[] // which of the grids, one after another
}

/** its times alone, for the snow to keep in step with */
export const timesOf = (name: string) => {
  const { ms, frames } = framesOf(name)
  return { name, ms, count: frames.length }
}

const ROWS = 18 // the last rows only ever held the tile's shadow
const KEEP = 24
const packed = new Map<string, LookArt>()
export const lookArt = (name: string, isRoomy: boolean): LookArt => {
  const key = `${name}${isRoomy ? ' roomy' : ''}`
  const known = packed.get(key)
  if (known) return known
  const { ms, frames, w, h, left, right } = isRoomy ? perchedOf(name) : { ...framesOf(name), w: W, h: ROWS, left: 0, right: 0 }
  const art: LookArt = { name, ms, w, h, left, right, colors: {}, grids: [], frames: [] }
  const seen = new Map<string, number>()
  for (const grid of frames) {
    const runs: number[] = []
    for (let i = 0; i < w * h; ) {
      const code = grid[i]!
      let n = 1
      while (i + n < w * h && grid[i + n] === code) n += 1
      runs.push(code, n)
      if (PALETTE[code]) art.colors[code] = PALETTE[code]!
      i += n
    }
    const id = runs.join()
    if (!seen.has(id)) seen.set(id, art.grids.push(runs) - 1)
    art.frames.push(seen.get(id)!)
  }
  if (packed.size >= KEEP) packed.delete(packed.keys().next().value!)
  packed.set(key, art)
  return art
}
