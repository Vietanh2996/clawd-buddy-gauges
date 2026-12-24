import { expect, test } from 'claude-code/testing'

import { show, startParty, visit, type Party } from '../hooks/snow-extras'
import { createKids, stepKids, type Act, type Kid } from '../hooks/snow-kids'
import { createSim, makeBall, rectsOf, step, type Sim } from '../hooks/snow-sim'
import { callTruck } from '../hooks/snow-truck'

const DT = 1 / 30
const run = (s: Sim, seconds: number, until: () => boolean = () => false) => {
  for (let i = 0; i < seconds * 30 && !until(); i++) {
    stepKids(s, DT)
    step(s, DT)
    const rects = rectsOf(s)
    const keys = rects.map(r => r.key)
    // every pixel of them on the grid
    const isOff = rects.some(r => r.key.startsWith('penguin') && r.kids?.some(p => (r.x + p.x) % 2 !== 0 || (r.y + p.y) % 2 !== 0))
    if (isOff) throw new Error('a penguin is off the grid')
    expect(new Set(keys).size).toBe(keys.length)
  }
}
// a family of five standing in a row in the middle, and the two of them free
const family = (way = 1) => {
  const s = createSim(900, 128, 48, 64)
  s.kids = createKids(s)
  const [a, b] = s.kids as [Kid, Kid]
  a.wait = b.wait = 99
  a.x = 450 - way * 200
  b.x = 450 - way * 240
  visit(s, 5)
  s.visitors.forEach((v, i) => Object.assign(v, { x: 470 - way * i * 19, way, state: 'look', at: 1, isSlow: true }))
  return { s, a, b }
}

test('the whole family walks in, one after the other, the little ones last, and is met', () => {
  const s = createSim(900, 128, 48, 64)
  s.kids = createKids(s)
  show(s, 'flock')
  expect(s.visitors.map(v => v.isChick)).toEqual([false, false, false, false, true, true])
  const { way } = s.visitors[0]!
  run(s, 60, () => s.party !== null)
  expect(s.party).not.toBeNull()
  const at = s.visitors.map(v => v.x * way)
  expect([...at].sort((p, q) => q - p)).toEqual(at)
  run(s, 90, () => !s.visitors.length)
  expect([s.visitors.length, s.party]).toEqual([0, null])
})

for (const way of [1, -1]) test(`they march off behind the family (${way})`, () => {
  const { s, a, b } = family(way)
  startParty(s, 'march')
  expect([a.act, b.act]).toEqual(['march', 'march'])
  run(s, 12, () => s.party!.isOff)
  run(s, 2)
  const last = Math.min(...s.visitors.map(v => v.x * way))
  expect([a, b].every(k => k.x * way < last)).toBe(true)
  run(s, 40, () => !s.visitors.length)
  expect(s.visitors).toEqual([])
  expect([a.act, b.act]).toEqual(['rest', 'rest'])
})

for (const way of [1, -1]) test(`one slides into them like ninepins (${way})`, () => {
  const { s, a, b } = family(way)
  startParty(s, 'bowl')
  const fell = new Set<number>()
  run(s, 20, () => (s.visitors.forEach(v => v.state === 'down' && fell.add(v.id)), a.act === 'cheer'))
  expect(fell.size).toBe(5)
  expect([a.act, b.act]).toEqual(['cheer', 'cheer'])
  run(s, 20, () => !s.visitors.length)
  expect(s.visitors).toEqual([])
})

for (const way of [1, -1]) test(`one throws at them, and they go after both (${way})`, () => {
  const { s, a, b } = family(way)
  startParty(s, 'chase')
  const seen = new Set<Act>()
  run(s, 30, () => (seen.add(a.act), seen.add(b.act), !s.visitors.length))
  expect(s.visitors).toEqual([])
  expect([seen.has('tease'), seen.has('flee'), seen.has('dizzy')]).toEqual([true, true, true])
})

for (const kind of ['march', 'bowl', 'chase'] as Party['kind'][]) test(`a ball takes several of them along, and the plough shoves them, whatever they were at (${kind})`, () => {
  {
    const { s } = family()
    const ball = makeBall(s, 560, 20, 1100)
    ball.vx = -420
    let most = 0
    run(s, 3, () => ((most = Math.max(most, s.visitors.filter(v => v.inside === ball.id).length)), false))
    expect(most).toBeGreaterThan(1)

    const t = family()
    startParty(t.s, kind)
    run(t.s, 1)
    callTruck(t.s)
    t.s.truck!.need = 999
    let shoved = 0
    run(t.s, 45, () => ((shoved = Math.max(shoved, t.s.visitors.filter(v => v.state === 'shoved').length)), !t.s.truck && !t.s.visitors.length))
    expect(shoved).toBeGreaterThan(0)
    expect([t.s.visitors.length, t.s.party]).toEqual([0, null])
    expect(t.s.kids.some(k => ['march', 'bowl', 'tease', 'flee'].includes(k.act))).toBe(false)
  }
})
