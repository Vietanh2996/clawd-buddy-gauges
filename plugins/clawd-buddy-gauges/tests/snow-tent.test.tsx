import { expect, test } from 'claude-code/testing'

import { explode } from '../hooks/snow-blast'
import { show } from '../hooks/snow-extras'
import { bigAt, setBig } from '../hooks/snow-big'
import { createKids, isPlaying, stepKids, type Kid } from '../hooks/snow-kids'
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

const nightfall = (w = 900) => {
  const all = world(w)
  const { s } = all
  s.visitAt = s.ploughAt = s.fireAt = 1e9
  setBig(s, 'free')
  setBig(s, 'asleep')
  return all
}

test('the big one asleep: they tuck him in, pitch a tent near him, and sleep in it till he is up', () => {
  const { s, a, b } = nightfall()
  a.x = 740
  b.x = 710
  let isTucked = false
  run(s, 90, () => ((isTucked ||= s.kids.some(k => k.act === 'pat')), both(s, 'sleep')()))
  expect([isTucked, a.act, b.act]).toEqual([true, 'sleep', 'sleep'])
  const t = s.tent!
  expect([t.up, s.fire, t.x < bigAt(s) - 80]).toEqual([1, null, true])
  // far longer than a nap, and next to nothing to draw meanwhile
  t.slept = 600
  run(s, 3)
  expect([s.tent === t, a.act, b.act, isPlaying(s)]).toEqual([true, 'sleep', 'sleep', false])
  setBig(s, 'busy')
  run(s, 2)
  expect([t.isPacked, a.act, b.act, isPlaying(s)]).toEqual([true, 'pitch', 'pitch', true])
  run(s, 4)
  expect([s.tent, a.act, b.act]).toEqual([null, 'rest', 'rest'])
})

test('he is up before they are in bed: down it comes, and nobody is left in there', () => {
  for (const act of ['pitch', 'walk'] as const) {
    const { s } = nightfall()
    s.big!.isTucked = true
    run(s, 60, () => !!s.tent && (act === 'pitch' ? s.tent.up > 0.3 : s.kids.every(k => k.then === 'sleep' && k.act === 'walk')))
    expect(s.tent).not.toBeNull()
    setBig(s, 'free')
    run(s, 12, () => s.tent === null)
    run(s, 0.1)
    expect([s.tent, s.kids.some(k => k.act === 'sleep' || k.act === 'pitch')]).toEqual([null, false])
  }
})

test('knocked down in the night, they put it up again', () => {
  const { s } = nightfall()
  s.big!.isTucked = true
  run(s, 60, both(s, 'sleep'))
  explode(s, s.tent!.x + 40)
  run(s, 1)
  expect(s.tent).toBeNull()
  run(s, 120, both(s, 'sleep'))
  expect(s.kids.map(k => k.act)).toEqual(['sleep', 'sleep'])
})

test('one alone goes to bed too, and with no room they stay up', () => {
  const { s, a } = nightfall()
  s.kids = [a]
  run(s, 120, () => a.act === 'sleep')
  expect(a.act).toBe('sleep')
  const { s: narrow } = nightfall(180)
  run(narrow, 60)
  expect(narrow.tent).toBeNull()
})
