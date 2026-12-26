import { expect, test } from 'claude-code/testing'

import { createKids, stepKids, type Kid } from '../hooks/snow-kids'
import { createSim, makeBall, pointerDown, pointerHover, pointerUp, rectsOf, sitOn, step, type Sim } from '../hooks/snow-sim'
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

let stopped = 0
for (const part of [1, 2, 3, 4]) test(`they stop it, or it runs them both flat (${part})`, () => {
  const rounds = 3
  for (let i = 0; i < rounds; i++) {
    const s = world()
    callTruck(s)
    const flat = new Set<number>()
    run(s, 60, () => (s.kids.forEach(k => k.act === 'flat' && flat.add(k.id)), !s.truck || s.truck.state === 'stuck'), false)
    if (s.truck) stopped += 1
    else expect(flat.size).toBe(2)
  }
})
test('of those twelve it is not always the same', () => {
  expect(stopped).toBeGreaterThan(0)
  expect(stopped).toBeLessThan(12)
})

test('stalled, it backs out, and they cheer', () => {
  const s = world()
  callTruck(s)
  s.truck!.need = 1
  run(s, 30, () => s.truck?.state === 'stuck')
  expect(s.kids.some(k => k.act === 'cheer')).toBe(true)
  run(s, 20, () => !s.truck)
  expect(s.truck).toBeNull()
  expect(s.kids.some(k => k.act === 'flat')).toBe(false)
})

test('unstopped it clears the snow, they are flat and then up again, and so is every ball and snowman', () => {
  const s = world()
  const base = makeBall(s, 450, 14, 900)
  const head = makeBall(s, 450, 45, 400)
  sitOn(s, head, base)
  makeBall(s, 600, 12, 500)
  const [a, b] = s.kids as [Kid, Kid]
  callTruck(s)
  s.truck!.need = 999
  run(s, 60, () => !s.truck)
  expect(s.truck).toBeNull()
  expect(s.depth.reduce((n, d) => n + d, 0) / s.w).toBeLessThan(6)
  expect(s.balls).toEqual([])
  run(s, 12, () => ([a, b].forEach(k => k.act === 'rest' && (k.wait = 99)), a.act === 'rest' && b.act === 'rest'))
  expect([a.act, b.act]).toEqual(['rest', 'rest'])
  // and it whitens again
  run(s, 45)
  expect(s.depth.reduce((n, d) => n + d, 0) / s.w).toBeGreaterThan(8)
})

test('the person can help: a ball thrown at it counts for two', () => {
  const s = world()
  s.kids = []
  callTruck(s)
  run(s, 4)
  const b = makeBall(s, s.truck!.x + s.truck!.way * 90, 20, 200)
  b.vx = -s.truck!.way * 700
  run(s, 1, () => !s.balls.includes(b))
  expect(s.truck!.hits).toBe(2)
})

test('it comes only now and then', () => {
  const s = world()
  let times = 0
  let was = false
  for (let i = 0; i < 150; i++) {
    run(s, 1, () => false, false)
    if (s.truck && !was) times += 1
    was = !!s.truck
  }
  expect(times).toBeLessThan(2)
  expect(s.ploughAt).toBeGreaterThan(85)
})

// it is well into the field, with nobody about
const driving = () => {
  const s = world()
  s.kids = []
  callTruck(s)
  run(s, 5)
  return { s, q: s.truck! }
}

test('pressed, it stands and honks, and then drives on', () => {
  const { s, q } = driving()
  pointerDown(s, q.x, s.h - 14)
  expect(s.held).toBeNull()
  run(s, 0.1)
  pointerUp(s)
  expect(q.honk).toBeGreaterThan(1)
  const { x } = q
  run(s, 1)
  expect(q.x).toBe(x)
  run(s, 1.5)
  expect((q.x - x) * q.way).toBeGreaterThan(20)
})

test('held where it is, it gets nowhere', () => {
  const { s, q } = driving()
  const { x } = q
  pointerDown(s, x, s.h - 14)
  run(s, 3)
  expect([q.state, q.x]).toEqual(['drive', x])
})

test('dropped from a little way up it comes down hard on whoever is there; set down softly it drives on', () => {
  const { s, q } = driving()
  s.kids = createKids(s)
  const [a, b] = s.kids as [Kid, Kid]
  a.x = q.x
  b.x = q.x > 450 ? 100 : 800
  a.wait = b.wait = 99
  Object.assign(q, { state: 'loose', z: 6, vz: -300 })
  run(s, 1, () => q.state !== 'loose')
  expect([a.act, q.hits, s.boom]).toEqual(['flat', 4, null])

  const t = driving()
  pointerDown(t.s, t.q.x, t.s.h - 14)
  run(t.s, 0.8, () => (pointerHover(t.s, 450, t.s.h - 34), false))
  pointerUp(t.s)
  run(t.s, 1)
  expect([t.q.state, t.q.hits, t.q.way]).toEqual(['drive', 0, t.q.way])
})

test('thrown over the end it is gone', () => {
  for (const to of [-60, 960]) {
    const { s, q } = driving()
    pointerDown(s, q.x, s.h - 14)
    run(s, 1.5, () => (pointerHover(s, to, s.h - 70), false))
    pointerUp(s)
    run(s, 4, () => !s.truck)
    expect([s.truck, s.grab]).toEqual([null, null])
  }
})

// a ball of radius `r`, `off` px ahead of its middle
const ballBy = (s: Sim, q: { x: number; way: number }, off: number, z: number, r: number) => makeBall(s, q.x + q.way * off, z, 1.6 * Math.PI * r * r)

test('from the front the blade just clears it away, whatever its size', () => {
  for (const r of [9, 14]) {
    const { s, q } = driving()
    const load = (q.load = 100)
    const b = ballBy(s, q, 110, r + 6, r)
    b.vx = -q.way * 320
    run(s, 2, () => !s.balls.includes(b))
    expect(s.balls).not.toContain(b)
    expect([q.hits, q.state]).toEqual([0, 'drive'])
    expect(q.load).toBeGreaterThan(load)
  }
})

test('from behind it is pushed on, the harder the bigger the ball', () => {
  const far = [9, 17].map(r => {
    const { s, q } = driving()
    const b = ballBy(s, q, -110, r + 6, r)
    b.vx = q.way * 420
    run(s, 2, () => !s.balls.includes(b))
    expect(s.balls).not.toContain(b)
    expect(q.hits).toBe(r > 10 ? 4 : 2)
    const { x } = q
    run(s, 1)
    return (q.x - x) * q.way
  })
  expect(far[0]!).toBeGreaterThan(70)
  expect(far[1]!).toBeGreaterThan(far[0]! + 15)
})

test('dropped on it a big one buries the cab: it stands till that is off, then drives on; a small one only counts', () => {
  for (const off of [-20, 0, 12]) {
    const { s, q } = driving()
    const b = ballBy(s, q, off, 90, 17)
    run(s, 1, () => !s.balls.includes(b))
    expect(s.balls).not.toContain(b)
    expect(q.hits).toBe(4)
    expect(q.buried).toBeGreaterThan(1)
    const { x } = q
    run(s, 1)
    expect(q.x).toBe(x)
    run(s, 5)
    expect(q.buried).toBe(0)
    expect((q.x - x) * q.way).toBeGreaterThan(30)

    const t = driving()
    const c = ballBy(t.s, t.q, off, 60, 7)
    run(t.s, 1, () => !t.s.balls.includes(c))
    expect([t.q.hits, t.q.buried ?? 0]).toEqual([2, 0])
  }
})

test('set down on it by hand, or rolled into its back in the hand, it is the same', () => {
  const { s, q } = driving()
  const b = ballBy(s, q, 0, 100, 17)
  s.held = b.id
  run(s, 2, () => ((s.hand = { x: q.x, z: Math.max(10, (s.hand?.z ?? 100) - 5) }), !s.balls.includes(b)))
  expect([s.held, q.hits]).toEqual([null, 4])
  expect(q.buried).toBeGreaterThan(1)

  const t = driving()
  const c = ballBy(t.s, t.q, -140, 18, 17)
  t.s.held = c.id
  run(t.s, 2, () => ((t.s.hand = { x: (t.s.hand?.x ?? c.x) + t.q.way * 8, z: 18 }), !t.s.balls.includes(c)))
  expect([t.s.held, t.q.hits]).toEqual([null, 4])
  expect(t.q.shove).toBeGreaterThan(100)
})

for (const [name, dir] of [['the front', 1], ['behind', -1]] as const) test(`a giant one from ${name} takes the whole plough along, over the end`, () => {
  for (const isHeld of [false, true]) {
    const s = world()
    const [a, b] = s.kids as [Kid, Kid]
    callTruck(s)
    const q = s.truck!
    q.x = 450
    a.x = 450 + q.way * 330
    b.x = 450 + q.way * 370
    s.depth.fill(4) // in deep snow it may grow past its limit on the way, and slump
    const c = ballBy(s, q, dir * 120, 24, 21)
    c.vx = -dir * q.way * 330
    if (isHeld) s.held = c.id
    run(s, 3, () => (isHeld && (s.hand = s.held === null ? null : { x: (s.hand?.x ?? c.x) - dir * q.way * 9, z: 21 }), q.state === 'rolled'))
    expect([q.state, s.held, s.balls.includes(c)]).toEqual(['rolled', null, false])
    const { x } = q
    run(s, 1)
    // on the way the ball went
    expect((q.x - x) * -dir * q.way).toBeGreaterThan(30)
    run(s, 12, () => !s.truck)
    expect(s.truck).toBeNull()
    expect([s.grudge, s.boom]).toEqual([false, null])
  }
})
