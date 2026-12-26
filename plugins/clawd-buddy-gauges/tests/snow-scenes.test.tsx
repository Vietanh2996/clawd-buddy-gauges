import { expect, test } from 'claude-code/testing'

import { createKid, createKids, isPlaying, stepKids, type Act, type Kid } from '../hooks/snow-kids'
import { createSim, makeBall, rectsOf, riderOf, step, type Sim } from '../hooks/snow-sim'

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

for (const part of [1, 2, 3]) test(`the two of them throw at each other till one falls, and the person's snowman stands through it (${part})`, () => {
  for (let i = 0; i < 2; i++) {
    const s = createSim(900, 128, 48, 64)
    s.kids = createKids(s)
    const [a, b] = s.kids as [Kid, Kid]
    a.wait = b.wait = 0
    s.scene = 2
    const man = makeBall(s, 450, 16, 1200)
    let most = 0
    run(s, a, 90, () => ((most = Math.max(most, s.shots.length)), a.act === 'fall' || b.act === 'fall'))
    expect([a.act, b.act].sort()).toEqual(['cheer', 'fall'])
    expect(most).toBeGreaterThan(0)
    expect(s.balls).toEqual([man])
    run(s, a, 4)
    expect([a.act, b.act]).toEqual(['rest', 'rest'])
    expect(s.scene).toBe(3)
    // where they had walls, those take a little longer to sink away
    a.wait = b.wait = 999
    run(s, a, 10, () => !isPlaying(s))
    expect(isPlaying(s)).toBe(false)
  }
})

test('one knocked over by the person ends the fight for both', () => {
  const s = createSim(900, 128, 48, 64)
  s.kids = createKids(s)
  const [a, b] = s.kids as [Kid, Kid]
  a.wait = b.wait = 0
  s.scene = 2
  run(s, a, 60, () => a.act === 'pack')
  s.walls = [] // one would stop the ball
  const ball = makeBall(s, a.x - 60, 24, 200)
  ball.vx = 800
  run(s, a, 1, () => a.act === 'fall')
  expect(a.act).toBe('fall')
  run(s, a, 2)
  expect(b.act).toBe('rest')
})

const both = (scene: number) => {
  const s = createSim(900, 128, 48, 64)
  s.kids = createKids(s)
  for (const k of s.kids) k.wait = 0
  s.scene = scene
  return s
}
const highOf = (s: Sim) => Math.max(0, ...s.balls.filter(b => b.on === null).map(b => (riderOf(s, b) ? (riderOf(s, riderOf(s, b)!) ? 3 : 2) : 1)))

for (const part of [1, 2, 3, 4]) test(`together they roll one bigger than either does alone, and it stands three high (${part})`, () => {
  {
    const s = both(1)
    const [a, b] = s.kids as [Kid, Kid]
    let isShared = false
    run(s, a, 120, () => ((isShared ||= [a, b].some(k => k.act === 'push') && [a, b].some(k => k.act === 'help') && Math.abs(a.x - b.x) < 24), a.act === 'cheer' || b.act === 'cheer'))
    expect(isShared).toBe(true)
    expect(highOf(s)).toBe(3)
    expect(s.balls.find(o => o.on === null)!.mass).toBeGreaterThan(1300)
    expect([a.act, b.act]).toEqual(['cheer', 'cheer'])
  }
})

test('one alone makes them two high and three high', () => {
  const seen = new Set<number>()
  for (let i = 0; i < 14 && seen.size < 2; i++) {
    const { s, k } = world()
    // not drawn, as the others are: it may take many goes to see both
    for (let n = 0; n < 2700 && k.act !== 'cheer'; n++) {
      stepKids(s, DT)
      step(s, DT)
    }
    seen.add(highOf(s))
  }
  expect([...seen].sort()).toEqual([2, 3])
})

test('they pile up a hill, slide down it, and it sinks away after', () => {
  const s = both(0)
  const [a, b] = s.kids as [Kid, Kid]
  run(s, a, 40, () => a.act === 'slide')
  expect(a.act).toBe('slide')
  const { x } = s.hills[0]!
  const top = s.depth[Math.round(x)]!
  expect(top).toBeGreaterThan(30)
  expect(top).toBeLessThanOrEqual(42)
  const from = a.x
  let far = 0
  run(s, a, 6, () => ((far = Math.max(far, Math.abs(a.x - from))), a.act !== 'slide'))
  expect(far).toBeGreaterThan(50)
  for (const k of [a, b]) k.trips = 1
  // each stays put once it is done
  run(s, a, 40, () => ([a, b].forEach(k => k.act === 'rest' && (k.wait = 99)), a.act === 'rest' && b.act === 'rest'))
  a.wait = b.wait = 99
  run(s, a, 50)
  expect(s.hills.length).toBe(0)
  expect(s.depth[Math.round(x)]!).toBeLessThan(s.want[Math.round(x)]! + 3)
})

test('a hill stays while they slide on it, though what is heaped up elsewhere sinks', () => {
  const s = both(0)
  const [a] = s.kids as [Kid, Kid]
  run(s, a, 40, () => a.act === 'slide')
  const { x } = s.hills[0]!
  const top = s.depth[Math.round(x)]!
  for (const k of s.kids) k.act = 'climb', k.at = -999
  run(s, a, 30)
  expect(s.depth[Math.round(x)]!).toBeGreaterThan(top - 6)
})
