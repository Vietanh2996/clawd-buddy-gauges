import { expect, test } from 'claude-code/testing'

import { poke } from '../hooks/snow-event'
import { show } from '../hooks/snow-extras'
import { createKids, stepKids, type Kid } from '../hooks/snow-kids'
import { rollLoot, unbox, type LootKind } from '../hooks/snow-loot'
import { createSim, makeBall, rectsOf, step, type Rect, type Sim } from '../hooks/snow-sim'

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
    if (i % 5 === 0) for (const r of rectsOf(s)) if (/^(tree|gift|rocket|spark|loot|kid|shot)/.test(r.key) && !isWhole(r)) throw new Error(`off the grid: ${r.key}`)
  }
}

test('they trim a tree; thrown at it loses baubles, a big ball fells it', () => {
  const { s, a, b } = world()
  show(s, 'tree')
  const t = s.tree!
  run(s, 45, () => a.act === 'cheer')
  expect([t.hung >= 9, a.act, b.act]).toEqual([true, 'cheer', 'cheer'])
  for (const k of s.kids) (k.act = 'rest'), (k.wait = 999), (k.x = t.x > 450 ? 60 : 840)
  s.depth.fill(4) // in deep snow a ball grows, or breaks, on its way there
  makeBall(s, t.x - 60, 30, 400).vx = 600
  run(s, 1)
  expect(t.hung).toBeLessThan(9)
  expect(s.tree).toBe(t)
  makeBall(s, t.x - 90, 17, 1200).vx = 320
  run(s, 3, () => s.tree === null)
  expect(s.tree).toBeNull()
})

test('a present is brought, opened, and is gone; the person can open it too', () => {
  for (const isPrank of [true, false]) {
    const { s, a, b } = world()
    show(s, 'gift')
    s.gift!.isPrank = isPrank
    const to = [a, b][1 - s.gift!.by]!
    run(s, 40, () => s.gift?.isSet === true)
    expect(to.act).toBe('open')
    if (isPrank) run(s, 4, () => s.gift === null)
    else expect(poke(s, s.gift!.x, s.depth[s.gift!.x]! + 6)).toBe(true)
    expect(s.gift).toBeNull()
    expect(to.act).toBe(isPrank ? 'fall' : 'cheer')
  }
})

test('rockets go up and burst; one knocked over goes along the snow into whoever is there', () => {
  const { s, a, b } = world()
  show(s, 'fireworks')
  let [high, most] = [0, 0]
  run(s, 40, () => ((high = Math.max(high, ...s.rockets.map(r => r.z))), (most = Math.max(most, s.sparks.length)), most > 0 && !s.rockets.length))
  expect(high).toBeGreaterThan(65)
  expect(most).toBeGreaterThan(20)
  run(s, 3)
  expect([s.rockets.length, s.sparks.length]).toEqual([0, 0])
  s.balls = []
  a.act = 'rest'
  a.wait = 999
  a.x = 540
  b.x = 100 // not in its way
  s.rockets = [{ x: 400, z: 0, vx: 0, vz: 0, fuse: 99, color: 0, isUp: false, top: 80 }]
  s.depth.fill(4)
  makeBall(s, 340, 18, 300).vx = 380
  run(s, 2, () => a.act === 'fall')
  expect(a.act).toBe('fall')
})

test('on their days they come to it by themselves, on others never; the hat is for Christmas', () => {
  for (const event of ['noel', 'newyear', null] as const) {
    const { s, a, b } = world()
    s.event = event
    s.eventAt = -1
    s.scene = 3
    s.ploughAt = 999
    a.wait = b.wait = 0.1
    let was = false
    run(s, 12, () => (was ||= s.tree !== null || s.kids.some(k => k.act === 'plant' || k.then === 'plant')))
    expect(was).toBe(event !== null)
    const under = makeBall(s, 450, 14, 900)
    const head = makeBall(s, 450, 40, 400)
    head.on = under.id
    const drawn = JSON.stringify(rectsOf(s).find(r => r.key === `b${head.id}`))
    expect(drawn.includes('#E0524A')).toBe(event === 'noel')
  }
})

test('there is something in every present: it hops to whom it is for, is held up, and coal goes down badly', () => {
  for (const kind of ['bear', 'car', 'candy', 'sock', 'coal'] as LootKind[]) {
    const { s, a } = world()
    unbox(s, a.x + 40, 20, a, kind)
    expect(rectsOf(s).some(r => /^loot/.test(r.key))).toBe(true)
    run(s, 2, () => a.got !== null)
    expect([a.got?.kind, a.act, s.loot.length]).toEqual([kind, 'cheer', 0])
    expect(rectsOf(s).find(r => r.key === 'kid0')!.kids!.some(r => /^got/.test(r.key))).toBe(true)
    run(s, 3, () => a.got === null)
    expect([a.got, a.act === 'sulk']).toEqual([null, kind === 'coal'])
  }
  // both ways of coming by one
  const { s } = world()
  show(s, 'gift')
  s.gift!.isPrank = false
  run(s, 45, () => s.kids.some(k => k.got))
  expect(s.kids.some(k => k.got)).toBe(true)
  // each of them turns up
  expect(new Set(Array.from({ length: 500 }, rollLoot)).size).toBe(5)
})
