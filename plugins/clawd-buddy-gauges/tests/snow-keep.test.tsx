import { expect, test } from 'claude-code/testing'

import { createKids, setKeep, stepKids } from '../hooks/snow-kids'
import { show, type Show } from '../hooks/snow-extras'
import { createSim, fieldOf, makeBall, radius, rectsOf, resizeSim, step, type Sim } from '../hooks/snow-sim'

const DT = 1 / 30
const KEEP = 136
const world = (w = 900, keep = KEEP) => {
  const s = createSim(w, 128, 48, 64)
  setKeep(s, keep)
  s.kids = createKids(s)
  return s
}
const run = (s: Sim, seconds: number, each: () => boolean | void = () => false) => {
  for (let i = 0; i < seconds * 30; i++) {
    stepKids(s, DT)
    step(s, DT)
    if (each()) return
  }
}
const SCENES: (Show | null)[] = [null, 'truck', 'fire', 'penguin', 'flock', 'fort']

for (const w of [420, 900])
  for (const scene of SCENES)
    test(`the small ones and what they build stay out of the big one's place (${w}, ${scene ?? 'left alone'})`, () => {
      const s = world(w)
      const end = fieldOf(s)
      expect(end).toBe(w - KEEP)
      let far = 0
      if (scene) show(s, scene)
      run(s, 75, () => {
        // the plough and penguins carry balls and all with them; the small ones never go along
        for (const k of s.kids) {
          k.wait = Math.min(k.wait, 1)
          if (k.act !== 'rolled') far = Math.max(far, k.x)
        }
        for (const q of [...s.hills, ...s.walls, ...(s.fire ? [s.fire] : [])]) far = Math.max(far, q.x)
        for (const b of s.balls) if (b.on !== null || b.id === s.worked) far = Math.max(far, b.x)
      })
      rectsOf(s)
      expect(far > 0 && far <= end).toBe(true)
    })

test('rolled in there by a ball, one walks out again', () => {
  const s = world()
  const [a, b] = s.kids
  a!.x = 700
  b!.x = 100
  a!.wait = b!.wait = 99
  const ball = makeBall(s, 640, 16, 900)
  ball.vx = 420
  let far = 0
  run(s, 6, () => void (far = Math.max(far, a!.x)))
  expect(far > fieldOf(s)).toBe(true)
  run(s, 25, () => a!.act === 'rest' && a!.x < fieldOf(s))
  expect(a!.x <= fieldOf(s) - 16).toBe(true)
})

test('when the big one comes to stand there, one in his place leaves it, and a narrower window keeps his place clear', () => {
  const s = world(900, 0)
  const [a, b] = s.kids
  a!.x = 880
  a!.wait = b!.wait = 99
  setKeep(s, KEEP)
  run(s, 12)
  expect(a!.x <= fieldOf(s)).toBe(true)
  const lying = makeBall(s, 860, 16, 200)
  a!.x = 740
  resizeSim(s, 600, 128)
  expect(fieldOf(s)).toBe(600 - KEEP)
  expect(Math.max(...s.kids.map(k => k.x)) <= fieldOf(s)).toBe(true)
  expect(Math.abs(lying.x - 560) < 1e-6 && radius(lying) > 0).toBe(true)
  expect([s.depth.length, s.want.length, s.depth.every(Number.isFinite)]).toEqual([600, 600, true])
})
