// The big Clawd's few looks for out in the snow, packed small. The snow draws him there, but it must not load the whole of
// crew-sprites.js for that: it has 2 s to be up. So the hooks module, that has them, hands these over with the props, and
// only while he is away from his corner.
import { PALETTE, W, framesOf } from './crew-sprites.js'

export const ROWS = 18
export type PlayArt = {
  hat: string
  wide: number
  colors: Record<number, string>
  grids: number[][] // each a frame, row after row: colour, how many, colour, how many
  looks: Record<string, { ms: number; frames: number[] }> // frames: which of the grids
}

const LOOKS = ['watch', 'yay', 'walkL', 'walkR', 'haulL', 'haulR', 'hit', 'throw', 'push', 'bonk', 'pancake', 'rolled', 'kick']
let last: PlayArt | null = null
export const playArt = (hat: string): PlayArt => {
  if (last?.hat === hat) return last
  const art: PlayArt = { hat, wide: W, colors: {}, grids: [], looks: {} }
  const known = new Map<string, number>()
  for (const look of LOOKS) {
    const { ms, frames } = framesOf(`play.${look}${hat ? `+${hat}` : ''}`)
    art.looks[look] = {
      ms,
      frames: frames.map(grid => {
        const packed: number[] = []
        for (let i = 0; i < W * ROWS; ) {
          const code = grid[i]!
          let n = 1
          while (i + n < W * ROWS && grid[i + n] === code) n += 1
          packed.push(code, n)
          if (PALETTE[code]) art.colors[code] = PALETTE[code]!
          i += n
        }
        const name = packed.join()
        if (!known.has(name)) known.set(name, art.grids.push(packed) - 1)
        return known.get(name)!
      }),
    }
  }
  return (last = art)
}
