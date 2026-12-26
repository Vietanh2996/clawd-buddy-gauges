import { expect, test } from 'claude-code/testing'

import { MOST, count, fitted } from '../hooks/fit'
import { show } from '../hooks/snow-extras'
import { createKids, stepKids } from '../hooks/snow-kids'
import { createSim, rectsOf, step, type Rect } from '../hooks/snow-sim'

const DT = 1 / 30
const world = (w: number) => {
  const s = createSim(w, 128, 48, 64)
  s.kids = createKids(s)
  return { s }
}

for (const w of [700, 1500]) for (const what of ['flock', 'santa', 'fort', 'fire', 'tree', 'truck'] as const) test(`no scene draws more than the app takes: ${what}, on a band ${w} wide`, () => {
  const { s } = world(w)
  s.isNight = true
  show(s, what)
  let most = 0
  let gone = 0
  for (let i = 0; i < 900; i++) {
    stepKids(s, DT)
    step(s, DT)
    if (i % 9) continue
    const all = rectsOf(s)
    most = Math.max(most, count(all))
    // the trees are not to come and go for it
    if (!all.some(r => /^(fir|trunk)/.test(r.key))) gone += 1
  }
  expect(gone).toBe(0)
  expect(most <= MOST).toBe(true)
})

test('over the limit the least goes first, and never all of it', () => {
  const box = (key: string, n = 0): Rect => ({ key, x: 0, y: 0, w: 2, h: 2, color: '#fff', kids: Array.from({ length: n }, (_, i) => ({ key: `${i}`, x: 0, y: 0, w: 2, h: 2 })) })
  const all = [...Array.from({ length: 50 }, (_, i) => box(`g${i}`)), box('kid0', 40), box('truck', 100)]
  expect(fitted(all, 200).length).toBe(52)
  expect(fitted(all, 150).map(r => r.key)).toEqual(['kid0', 'truck'])
  expect(fitted(all, 120).map(r => r.key)).toEqual(['truck'])
})

test('on a band of the usual width the snow keeps every step of its own', () => {
  const { s } = world(800)
  s.kids = []
  s.shown.fill(0)
  for (let i = 0; i < s.depth.length; i++) s.depth[i] = 8 + 2 * (Math.floor(i / 6) % 3)
  s.shown.length = 0
  expect(rectsOf(s).filter(r => /^t\d/.test(r.key)).length).toBeGreaterThan(125)
})
