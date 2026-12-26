import { expect, test } from 'claude-code/testing'

import { explode } from '../hooks/snow-blast'
import { show } from '../hooks/snow-extras'
import { createKids, stepKids, type Kid } from '../hooks/snow-kids'
import { createSim, makeBall, rectsOf, step, type Rect, type Sim } from '../hooks/snow-sim'
import { callTruck } from '../hooks/snow-truck'

const DT = 1 / 30
const world = (w = 900) => {
  const s = createSim(w, 128, 48, 64)
  s.kids = createKids(s)
  const [a, b] = s.kids as [Kid, Kid]
  a.wait = b.wait = 999
  return { s, a, b }
}
const isWhole = (r: Rect): boolean => Math.abs(r.x % 2) + Math.abs(r.y % 2) + (r.w % 2) === 0 && (r.kids ?? []).every(isWhole)
const run = (s: Sim, seconds: number, until: () => boolean = () => false) => {
  for (let i = 0; i < seconds * 30 && !until(); i++) {
    stepKids(s, DT)
    step(s, DT)
    if (i % 5 === 0) for (const r of rectsOf(s)) if (r.key === 'tent' && !isWhole(r)) throw new Error('off the grid')
  }
}
const both = (s: Sim, act: string) => () => s.kids.every(k => k.act === act)

test('they put the tent up, sit at the fire, sleep in it, and pack it up', () => {
  const { s, a, b } = world()
  show(s, 'fire')
  const t = s.tent!
  expect(Math.abs(t.x - s.fire!.x)).toBe(80)
  run(s, 40, both(s, 'pitch'))
  expect(t.up).toBeLessThan(1)
  run(s, 20, both(s, 'toast'))
  expect(t.up).toBe(1)
  // one on each side of the fire
  expect((a.x - s.fire!.x) * (b.x - s.fire!.x)).toBeLessThan(0)
  s.fire!.at = 40 // on to the last of the marshmallows
  run(s, 20, both(s, 'sleep'))
  expect(rectsOf(s).some(r => r.key.startsWith('kid'))).toBe(false)
  t.slept = 12 // and of the night
  run(s, 25, () => s.tent === null)
  run(s, 1)
  expect(s.tent).toBeNull()
  expect([a.act, b.act]).toEqual(['rest', 'rest'])
})

test('no room for a tent: the fire alone', () => {
  const { s } = world(250)
  show(s, 'fire')
  expect([s.fire !== null, s.tent]).toEqual([true, null])
})

for (const what of ['roll', 'throw', 'plough', 'bang'] as const) test(`asleep in it, it comes down and they are out (${what})`, () => {
  const { s } = world()
  show(s, 'fire')
  run(s, 60, both(s, 'toast'))
  s.fire!.at = 41 // the last of the marshmallows
  run(s, 20, both(s, 'sleep'))
  const { x } = s.tent!
  if (what === 'plough') callTruck(s), (s.truck!.need = 999)
  else if (what === 'bang') explode(s, x + 40)
  else {
    const b = makeBall(s, x - 130, what === 'roll' ? 16 : 24, 700)
    b.vx = what === 'roll' ? 300 : 700
  }
  let isOut = true
  run(s, 40, () => ((isOut &&= s.tent !== null || !s.kids.some(k => k.act === 'sleep' || k.act === 'pitch')), s.tent === null))
  expect(s.tent).toBeNull()
  expect(isOut).toBe(true)
})
