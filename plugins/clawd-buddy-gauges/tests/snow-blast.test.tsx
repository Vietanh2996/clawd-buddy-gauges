import { expect, test } from 'claude-code/testing'

import { explode } from '../hooks/snow-blast'
import { visit } from '../hooks/snow-extras'
import { createKids, stepKids, type Act, type Kid } from '../hooks/snow-kids'
import { createSim, makeBall, pointerDown, pointerHover, pointerUp, radius, rectsOf, riderOf, sitOn, step, type Rect, type Sim } from '../hooks/snow-sim'
import { callTruck } from '../hooks/snow-truck'

const DT = 1 / 30
const isWhole = (r: Rect): boolean => r.x % 2 === 0 && r.y % 2 === 0 && (r.kids ?? []).every(isWhole)
const run = (s: Sim, seconds: number, until: () => boolean = () => false) => {
  for (let i = 0; i < seconds * 30 && !until(); i++) {
    stepKids(s, DT)
    step(s, DT)
    const rects = rectsOf(s)
    if (new Set(rects.map(r => r.key)).size !== rects.length) throw new Error('two of one key')
    if (!rects.filter(r => /^(boom|driver|scrap|kid|penguin)/.test(r.key)).every(isWhole)) throw new Error('off the grid')
  }
}
const world = () => {
  const s = createSim(900, 128, 48, 64)
  s.kids = createKids(s)
  const [a, b] = s.kids as [Kid, Kid]
  a.wait = b.wait = 999
  a.x = 60
  b.x = 840
  return { s, a, b }
}
// the plough in the hand, high over the middle
const lifted = (x = 450) => {
  const w = world()
  callTruck(w.s)
  const q = w.s.truck!
  q.x = x
  pointerDown(w.s, x, w.s.h - 14)
  run(w.s, 0.8, () => (pointerHover(w.s, x, w.s.h - 104), false))
  return { ...w, q }
}
// a swing of the hand, and it lets go on the way
const fling = (s: Sim, dx: number, dy: number) => {
  const { x, y } = { x: s.truck!.x, y: s.h - s.truck!.z - 14 }
  for (let i = 1; i <= 5; i++) {
    pointerHover(s, x + dx * i, y + dy * i)
    run(s, DT)
  }
  pointerUp(s)
}
const spark = (s: Sim, x: number, z: number) => {
  explode(s, 450)
  s.boom!.sparks = [{ x, z, vx: 0, vz: -60 }]
}

test('just let go it does not blow up, however high it was', () => {
  const { s, q } = lifted()
  expect(q.z).toBeGreaterThan(80)
  pointerUp(s)
  run(s, 2, () => q.state !== 'loose')
  expect(s.boom).toBeNull()
  expect(s.truck).toBe(q)
  expect(q.hits).toBe(4)
})

for (const [name, dx, dy] of [['down', 0, 14], ['to the side', 16, 0], ['up', 0, -14]] as const) test(`flung ${name} it blows up as it lands`, () => {
  const { s } = lifted()
  fling(s, dx, dy)
  run(s, 2, () => s.boom !== null)
  expect(s.boom).not.toBeNull()
  expect(s.truck).toBeNull()
})

test('it blows up, the driver flies out, sticks in the snow, and runs off', () => {
  const { s } = lifted()
  fling(s, 0, 14)
  run(s, 2, () => s.boom !== null)
  expect(s.truck).toBeNull()
  expect(s.boom!.sparks.length).toBeGreaterThan(10)
  const seen = new Set<string>()
  run(s, 25, () => (s.boom?.driver && seen.add(s.boom.driver.state), !s.boom))
  expect([...seen]).toEqual(['up', 'stuck', 'off'])
  expect(s.boom).toBeNull()
  expect(s.ploughAt - s.time).toBeGreaterThan(200)
})

for (const x of [450, 40, 860]) test(`whoever is under it runs, and is out of the way as it lands (${x})`, () => {
  const { s, a, q } = lifted(x)
  a.x = x + 6
  run(s, 0.1)
  expect(a.act).toBe('dodge')
  run(s, 1.2)
  expect(Math.abs(a.x - q.x)).toBeGreaterThan(60)
  fling(s, 0, 14)
  run(s, 2, () => s.boom !== null)
  expect(s.boom).not.toBeNull()
  expect(['fall', 'flat']).not.toContain(a.act)
})

test('the penguins get out from under it too', () => {
  const { s } = lifted()
  visit(s, 4)
  s.visitors.forEach((v, i) => Object.assign(v, { x: 430 + i * 14, state: 'look', at: 1 }))
  run(s, 1.5)
  expect(s.visitors.every(v => Math.abs(v.x - 450) > 50)).toBe(true)
})

test('a spark sets one alight: it runs about, rolls in the snow, and sulks', () => {
  const { s, a } = world()
  a.x = 200
  spark(s, 200, 30)
  const seen: Act[] = []
  run(s, 6, () => (seen.at(-1) !== a.act && seen.push(a.act), a.act === 'sulk'))
  expect(seen.slice(-3)).toEqual(['burn', 'tumble', 'sulk'])
  expect(a.x).toBeGreaterThan(15)
})

test('and a penguin, big or small, which is off after', () => {
  const { s } = world()
  visit(s, 4)
  s.visitors.forEach((v, i) => Object.assign(v, { x: 200 + i * 40, state: 'look', at: 1 }))
  explode(s, 700)
  s.boom!.sparks = s.visitors.map(v => ({ x: v.x, z: 24, vx: 0, vz: -60 }))
  run(s, 0.3)
  expect(s.visitors.map(v => v.state)).toEqual(['burn', 'burn', 'burn', 'burn'])
  run(s, 2)
  expect(s.visitors.every(v => v.state === 'tumble')).toBe(true)
  run(s, 25, () => !s.visitors.length)
  expect(s.visitors).toEqual([])
})

test('sparks melt a ball, a snowman, a wall, and the ground', () => {
  const { s } = world()
  const small = makeBall(s, 200, 20, 500)
  const base = makeBall(s, 640, 30, 1300)
  run(s, 1)
  const head = makeBall(s, 640, base.z + 30, 500)
  sitOn(s, head, base)
  s.walls = [{ x: 300, by: 7, left: 6 }]
  explode(s, 450)
  s.boom!.sparks = [
    { x: small.x, z: 26, vx: 0, vz: -60 },
    { x: base.x - 8, z: base.z, vx: 0, vz: -10 },
    { x: base.x + 8, z: base.z, vx: 0, vz: -10 },
    { x: base.x + 2, z: base.z, vx: 0, vz: -10 },
    { x: 300, z: 20, vx: 0, vz: -60 },
    { x: 100, z: 25, vx: 0, vz: -60 },
  ]
  s.depth.fill(8, 80, 120)
  const ground = s.depth[100]!
  run(s, 0.3)
  expect(s.depth[100]!).toBeLessThan(ground - 2)
  expect(s.walls.every(q => q.left <= 3)).toBe(true)
  run(s, 3)
  expect(s.balls).not.toContain(small)
  expect(s.balls).not.toContain(base)
  expect(riderOf(s, base)).toBeUndefined()

  // one spark does not do for a big one
  const big = makeBall(s, 700, 34, 2400)
  run(s, 1)
  const r = radius(big)
  spark(s, 700, big.z)
  run(s, 2)
  expect(s.balls).toContain(big)
  expect(radius(big)).toBeLessThan(r - 3)
})

test('left alone after a bang, they go on with their games', () => {
  const { s, a, b } = world()
  a.x = 420
  b.x = 520
  a.wait = b.wait = 1
  explode(s, 450)
  expect(a.act).toBe('fall')
  const seen = new Set<Act>()
  for (let i = 0; i < 60 * 30; i++) stepKids(s, DT), step(s, DT), seen.add(a.act), seen.add(b.act)
  expect(s.boom).toBeNull()
  expect(['walk', 'pile', 'push', 'throw', 'march'].some(x => seen.has(x as Act))).toBe(true)
})
