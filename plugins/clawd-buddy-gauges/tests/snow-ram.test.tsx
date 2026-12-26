import { expect, test } from 'claude-code/testing'

import { createKids, stepKids } from '../hooks/snow-kids'
import { byId, createSim, makeBall, pointerDown, pointerHover, rectsOf, sitOn, step, type Sim } from '../hooks/snow-sim'
import { callTruck } from '../hooks/snow-truck'

const DT = 1 / 30
const world = () => {
  const s = createSim(900, 128, 48, 64)
  s.kids = createKids(s)
  return s
}
const run = (s: Sim, seconds: number, until: () => boolean = () => false, isDrawn = true) => {
  for (let i = 0; i < seconds * 30 && !until(); i++) {
    stepKids(s, DT)
    step(s, DT)
    if (isDrawn) rectsOf(s)
  }
}

for (const [name, x] of [['left', 200], ['right', 700]] as const) test(`run flat once, they roll the next one up and off (${name})`, () => {
  const s = world()
  for (const k of s.kids) k.x = x + k.id * 40
  const man = makeBall(s, 450, 14, 900)
  const head = makeBall(s, 450, 45, 400)
  sitOn(s, head, man)
  callTruck(s)
  s.truck!.need = 999
  run(s, 60, () => !s.truck)
  expect(s.grudge).toBe(true)
  expect(s.ploughAt - s.time).toBeLessThan(151)
  expect(s.balls).toEqual([])
  run(s, 12)

  callTruck(s)
  expect(s.kids.map(k => k.act)).toEqual(['muster', 'muster'])
  const flat = new Set<number>()
  run(s, 40, () => (s.kids.forEach(k => k.act === 'flat' && flat.add(k.id)), s.truck?.state === 'rolled'))
  expect(s.truck?.state).toBe('rolled')
  expect(flat.size).toBe(0)
  expect(s.kids.map(k => k.act)).toEqual(['cheer', 'cheer'])
  run(s, 20, () => !s.truck)
  expect(s.truck).toBeNull()
  expect(s.balls).toEqual([])
  expect([s.grudge, s.ram, s.worked]).toEqual([false, null, null])

  // even now: the next one they throw at
  run(s, 12)
  callTruck(s)
  expect(s.kids.map(k => k.act)).toEqual(['guard', 'guard'])
})

test('the person may take that ball: then they throw after all', () => {
  const s = world()
  s.grudge = true
  callTruck(s)
  run(s, 20, () => s.kids.every(k => k.act === 'ram'))
  const ball = byId(s, s.ram)!
  expect(ball).toBeDefined()
  pointerDown(s, ball.x, s.h - ball.z)
  run(s, 0.3)
  expect(s.balls).toContain(ball)
  expect(s.kids.some(k => k.act === 'ram')).toBe(false)
  run(s, 60, () => !s.truck)
  expect(s.truck).toBeNull()
})

test('a snowman of theirs flattened on the way does not make them drop it', () => {
  for (const off of [60, 130, 200]) {
    const s = world()
    s.grudge = true
    callTruck(s)
    // between the plough and them
    const x = s.w / 2 - s.truck!.way * off
    const man = makeBall(s, x, 14, 900)
    const head = makeBall(s, x, 45, 400)
    sitOn(s, head, man)
    for (const k of s.kids) {
      k.mine = [man.id, head.id]
      k.men = [man.id]
    }
    run(s, 60, () => !s.truck || s.truck.state === 'rolled', false)
    expect(s.truck?.state).toBe('rolled')
    expect(s.balls).not.toContain(man)
  }
})

test('a pointer passing over that ball does not take it', () => {
  const s = world()
  s.grudge = true
  callTruck(s)
  run(s, 20, () => s.kids.every(k => k.act === 'ram'))
  const ball = byId(s, s.ram)!
  for (let x = ball.x - 60; x < ball.x + 60; x += 6) {
    pointerHover(s, x, s.h - 8)
    run(s, 0.03)
  }
  s.hand = null
  expect(s.pushed).not.toBe(ball.id)
  run(s, 60, () => !s.truck || s.truck.state === 'rolled')
  expect(s.truck?.state).toBe('rolled')
})
