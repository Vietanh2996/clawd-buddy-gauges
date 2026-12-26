// Which of the shapes the app reports beneath the drawing are lines of words. It lists painted boxes as well, and over a
// backdrop it paints its panels: taken for words, those would send every tree away.
import type { Beneath } from 'claude-code'

/** @param from the field's left edge, @param to its right one, in cells */
export const wordsOf = (beneath: readonly Beneath[], from: number, to: number): Beneath[] => {
  // taller shapes are boxes, reported over blank room too
  const low = beneath.filter(b => b.kind === 'conversation' && b.rows <= 2)
  const isSame = (a: Beneath, b: Beneath) => Math.abs(a.x - b.x) < 0.02 && Math.abs(a.columns - b.columns) < 0.02
  return low.filter(b => {
    // from one end to the other: a strip of paint
    if (b.x <= from + 0.1 && b.x + b.columns >= to - 0.1) return false
    // lines of words end raggedly; wide ones that begin and end alike are panels
    return b.columns < (to - from) / 2 || !low.some(o => o !== b && isSame(o, b))
  })
}
