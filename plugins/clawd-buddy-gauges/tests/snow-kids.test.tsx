import { expect, test } from 'claude-code/testing'

import { createKid, drawKid, stepKids, type Act, type Kid } from '../hooks/snow-kids'
import { createSim, makeBall, pointerDown, rectsOf, riderOf, step, type Sim } from '../hooks/snow-sim'

const DT = 1 / 30
const world = (w = 900) => {
  const s = createSim(w, 128, 48, 64)
  const k = createKid(s)
  s.kids = [k]
  k.wait = 0
  return { s, k }
}
const run = (s: Sim, k: Kid, seconds: number, until: () => boolean = () => false) => {
  const seen = new Set<Act>()
  for (let i = 0; i < seconds * 30; i++) {
    stepKids(s, DT)
    step(s, DT)
    rectsOf(s)
    seen.add(k.act)
    if (until()) break
  }
  return seen
}

for (const part of [1, 2, 3, 4, 5, 6, 7, 8]) test(`by itself it rolls two balls and stands one on the other (${part})`, () => {
  {
    const { s, k } = world()
    const seen = run(s, k, 90, () => k.act === 'cheer')
    expect([...seen]).toContain('carry')
    expect(k.act).toBe('cheer')
    const base = s.balls.find(b => riderOf(s, b))!
    expect(base).toBeDefined()
    expect(base.mass).toBeGreaterThan(riderOf(s, base)!.mass)
    expect(s.made).toBe(0)
    run(s, k, 3)
    expect(k.act).toBe('rest')
    expect(riderOf(s, base)).toBeDefined()
  }
})

for (const part of [1, 2, 3]) test(`it leaves the person's balls and snowmen alone (${part})`, () => {
  const { s, k } = world()
  const theirs = [150, 450, 700].map(x => makeBall(s, x, 14, 700))
  run(s, k, 1)
  const at = theirs.map(b => [b.x, b.mass])
  for (let n = 0; n < 2; n++) (k.wait = 0), run(s, k, 40)
  for (const [i, b] of theirs.entries()) {
    expect(s.balls.includes(b)).toBe(true)
    expect(Math.abs(b.x - at[i]![0]!)).toBeLessThan(6)
    expect(riderOf(s, b)).toBeUndefined()
  }
})

test('it keeps two snowmen at most', () => {
  const { s, k } = world(1200)
  for (let n = 0; n < 3; n++) {
    k.wait = 0
    run(s, k, 90, () => k.act === 'cheer')
    run(s, k, 3)
  }
  expect(s.balls.filter(b => riderOf(s, b)).length).toBeLessThan(3)
  expect(s.balls.length).toBeLessThan(6)
})

test('a ball thrown at it knocks it over, and it gets up', () => {
  const { s, k } = world()
  k.wait = 99
  const b = makeBall(s, k.x - 90, 24, 200)
  b.vx = 700
  b.vz = 60
  run(s, k, 1, () => k.act === 'fall')
  expect(k.act).toBe('fall')
  expect(s.balls.includes(b)).toBe(false)
  run(s, k, 3)
  expect(k.act).toBe('rest')
})

test('when the person takes its ball it sulks, and the ball is theirs', () => {
  const { s, k } = world()
  run(s, k, 40, () => k.act === 'push' && k.at > 1)
  const b = s.balls.find(o => o.id === k.base)!
  pointerDown(s, b.x, s.h - b.z)
  run(s, k, 0.2)
  expect(k.act).toBe('sulk')
  expect(k.mine).not.toContain(b.id)
  expect(s.worked).toBeNull()
})

test('each pose is drawn in whole art pixels, either way', () => {
  const { s, k } = world()
  run(s, k, 0.1)
  for (const act of ['rest', 'walk', 'scoop', 'push', 'lift', 'carry', 'place', 'cheer', 'fall', 'sulk', 'ready', 'pack', 'throw', 'hit', 'duck', 'help', 'pile', 'climb', 'slide', 'guard', 'hurl', 'flat', 'rolled', 'dizzy', 'muster', 'ram', 'toast', 'wall', 'trim', 'bring', 'open', 'plant'] as const)
    for (const way of [-1, 1]) {
      const { kids } = drawKid(s, { ...k, act, way, at: 1 })
      expect(kids!.length).toBeGreaterThan(8)
      for (const r of kids!) expect(Math.abs(r.x % 2) + Math.abs(r.y % 2) + (r.w % 2)).toBe(0)
    }
})
