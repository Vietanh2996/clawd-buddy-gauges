// Snow lying on the big Clawd. It is worked out from the outline of the frame itself, so it fits every look, hat and theme there
// is or will be, and none has to be drawn again.

export const SNOW = 255 // no colour of the palette
export const SNOW_COLOR = '#ffffff'
const FROM = 4 // the columns of the usual frame that he himself is in
const TO = 20

// Some looks flash up on a panel of one colour, as in a comic. Over the snow and the trees that is a slab, so there the panel
// is left out and what is drawn on it stands in the snow.
const PANEL = 0.5 // of the frame in one colour
export const clearOf = (grid: Uint8Array): Uint8Array => {
  const n = new Map<number, number>()
  for (const code of grid) if (code) n.set(code, (n.get(code) ?? 0) + 1)
  const [code, most] = [...n].sort((p, q) => q[1] - p[1])[0] ?? [0, 0]
  return most > 24 * 18 * PANEL ? grid.map(c => (c === code ? 0 : c)) : grid
}

// the largest thing in the frame that hangs together: him and what he wears, not a thought or a note beside him
const figureOf = (grid: Uint8Array, w: number, h: number) => {
  const mark = new Uint16Array(w * h)
  let best = 0
  let most = 0
  let id = 0
  for (let start = 0; start < w * h; start++) {
    if (!grid[start] || mark[start]) continue
    id += 1
    let n = 0
    const open = [start]
    mark[start] = id
    while (open.length) {
      const i = open.pop()!
      n += 1
      const x = i % w
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w])
        if (j >= 0 && j < w * h && grid[j] && !mark[j]) (mark[j] = id), open.push(j)
    }
    if (n > most) (most = n), (best = id)
  }
  return (i: number) => best > 0 && mark[i] === best
}

/** the frame with snow lying on him, `snow` deep; `left`: where the usual frame begins in this one */
export const snowOn = (grid: Uint8Array, w: number, h: number, left: number, snow: number): Uint8Array => {
  if (snow < 1) return grid
  const isHim = figureOf(grid, w, h)
  const top = Array.from({ length: w }, (_, x) => {
    if (x >= left + FROM && x < left + TO) for (let y = 0; y < h; y++) if (isHim(y * w + x)) return y
    return h
  })
  const out = grid.slice()
  for (let x = 0; x < w; x++) {
    const y = top[x]!
    if (y >= h) continue
    for (let k = 1; k <= snow && y - k >= 0; k++) {
      // each layer is narrower, and none balances on a point
      if (![x - k, x + k].every(i => (top[i] ?? h) <= y + 1)) break
      const i = (y - k) * w + x
      if (out[i]) break
      out[i] = SNOW
    }
  }
  return out
}
