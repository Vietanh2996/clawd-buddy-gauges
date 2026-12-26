import { expect, test } from 'claude-code/testing'

import { show, visit } from '../hooks/snow-extras'
import { createKids, stepKids, type Kid } from '../hooks/snow-kids'
import { createSim, makeBall, rectsOf, step, type Rect, type Sim } from '../hooks/snow-sim'
import { callTruck } from '../hooks/snow-truck'

const DT = 1 / 30
const world = () => {
  const s = createSim(900, 128, 48, 64)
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
    for (const r of rectsOf(s)) if (/^(fire|penguin|wall)/.test(r.key)) expect(isWhole(r)).toBe(true)
  }
}

test('at night they sit down at a fire of themselves, by day they do not', () => {
  for (const isNight of [true, false]) {
    const { s, a, b } = world()
    s.isNight = isNight
    s.fireAt = -1
    a.wait = b.wait = 0
    run(s, 25, () => a.act === 'toast' && b.act === 'toast')
    expect(s.fire !== null).toBe(isNight)
  }
})

test('the fire: both beside it with a stick, it melts its place, and it is gone after', () => {
  const { s, a, b } = world()
  show(s, 'fire')
  run(s, 30, () => a.act === 'toast' && b.act === 'toast')
  const x = s.fire!.x
  expect([Math.round(Math.abs(a.x - x) / 4), Math.round(Math.abs(b.x - x) / 4)]).toEqual([9, 9])
  // at any time in it: between two marshmallows they hold none
  let hasStick = false
  run(s, 6, () => ((hasStick ||= rectsOf(s).some(r => r.kids?.some(k => k.key === 'stick1'))), false))
  expect(hasStick).toBe(true)
  expect(s.depth[x]!).toBeLessThan(6)
  s.fire!.at = 40 // and on to the last of it
  run(s, 80, () => a.act === 'rest' && b.act === 'rest')
  a.wait = b.wait = 999
  run(s, 7)
  expect(s.fire).toBeNull()
})

test('a penguin comes by, they say hello, and it slides off; a ball or the plough sends it off sooner', () => {
  const { s, a, b } = world()
  s.visitAt = 0
  run(s, 60, () => s.visitors[0]?.state === 'look')
  expect(s.visitors[0]?.state).toBe('look')
  run(s, 0.5)
  expect(a.mime?.what).toBe('hello')
  run(s, 70, () => !s.visitors.length)
  expect(s.visitors).toEqual([])
  expect(s.visitAt - s.time).toBeGreaterThan(300)
})

// one standing about, with nobody near, and none of the talk about whether it sees the plough
const alone = (isSlow = true) => {
  const w = world()
  w.a.x = 60
  w.b.x = 840
  visit(w.s, 1)
  const v = w.s.visitors[0]!
  Object.assign(v, { x: 450, state: 'look', at: -99, isSlow })
  return { ...w, v }
}

test('a ball rolled over the penguin takes it along, one thrown at it tips it over, and then it is off', () => {
  for (const way of [1, -1]) {
    const { s, v } = alone()
    const b = makeBall(s, 450 - way * 70, 16, 800)
    b.vx = way * 420
    run(s, 2, () => v.state === 'rolled')
    expect([v.state, v.inside]).toEqual(['rolled', b.id])
    expect(rectsOf(s).find(r => r.key === 'penguin0')!.kids!.length).toBeGreaterThan(5)
    run(s, 14, () => v.state === 'down')
    expect(v.state).toBe('down')
    run(s, 3, () => v.state === 'slide')
    expect(v.state).toBe('slide')
    run(s, 12, () => !s.visitors.length)
    expect(s.visitors).toEqual([])

    const t = alone()
    const c = makeBall(t.s, 450 - way * 90, 30, 200)
    c.vx = way * 700
    run(t.s, 1, () => t.v.state === 'down')
    expect([t.v.state, t.v.way]).toEqual(['down', way])
    expect(t.s.balls).not.toContain(c)
  }
})

test('the plough shoves the penguin along, unless it saw it coming', () => {
  for (const isSlow of [true, false]) {
    const { s, v } = alone(isSlow)
    s.kids = []
    callTruck(s)
    const seen = new Set<string>()
    run(s, 40, () => (seen.add(v.state), !s.visitors.length))
    expect(s.visitors).toEqual([])
    expect(seen.has('shoved')).toBe(isSlow)
  }
})

test('a snowball of theirs can go astray, into the penguin or the fire', () => {
  const { s, v } = alone()
  s.shots.push({ x: 435, z: s.depth[450]! + 12, vx: 300, vz: 0, by: 0 })
  run(s, 0.5, () => v.state === 'down')
  expect([v.state, s.shots.length]).toEqual(['down', 0])
  const t = world()
  t.a.x = 60
  t.b.x = 840
  t.s.fire = { x: 450, at: 5, cold: 0 }
  t.s.shots.push({ x: 435, z: t.s.depth[450]! + 10, vx: 300, vz: 0, by: 0 })
  run(t.s, 0.5, () => !t.s.shots.length)
  expect(t.s.fire!.isWet).toBe(true)
})

test('a ball puts the fire out, rolled or thrown, and they sulk; the plough takes it away', () => {
  for (const [r, vx] of [[14, 400], [6, 700], [14, -400], [6, -700]] as const) {
    const { s, a, b } = world()
    show(s, 'fire')
    run(s, 30, () => a.act === 'toast' && b.act === 'toast')
    run(s, 2)
    const f = s.fire!
    // from between them, so it is the fire that it meets
    const ball = makeBall(s, f.x - Math.sign(vx) * (r + 10), r + 8, 1.6 * Math.PI * r * r)
    ball.vx = vx
    run(s, 0.6, () => !!f.isWet)
    expect(f.isWet).toBe(true)
    expect(ball.mass < 1.6 * Math.PI * r * r || !s.balls.includes(ball)).toBe(true)
    expect([a, b].every(k => k.act === 'sulk' || k.act === 'rolled')).toBe(true)
    run(s, 8, () => !s.fire)
    expect(s.fire).toBeNull()
  }
  const { s, a, b } = world()
  show(s, 'fire')
  run(s, 30, () => a.act === 'toast' && b.act === 'toast')
  callTruck(s)
  s.truck!.need = 999
  s.fire!.cold = -99
  run(s, 30, () => !s.fire)
  expect(s.fire).toBeNull()
})

test('in a fort the wall takes the first of it, one is out at last, and the walls sink away', () => {
  for (let i = 0; i < 3; i++) {
    const { s, a, b } = world()
    show(s, 'fort')
    run(s, 40, () => s.walls.length === 2 && s.walls.every(q => q.left === 6))
    expect(s.walls.map(q => q.left)).toEqual([6, 6])
    let first = 9
    run(s, 120, () => ((a.hits || b.hits) && first === 9 && (first = Math.min(...s.walls.map(q => q.left), 5.9)), a.act === 'fall' || b.act === 'fall'))
    expect([a.act, b.act].sort()).toEqual(['cheer', 'fall'])
    expect(first).toBeLessThan(6)
    a.wait = b.wait = 999
    run(s, 12, () => ([a, b].forEach(k => (k.wait = 999)), false))
    expect(s.walls.length).toBe(0)
  }
})

test('a ball rolled into a wall brings it down, and the plough does', () => {
  const { s, a, b } = world()
  show(s, 'fort')
  run(s, 40, () => s.walls.length === 2 && s.walls.every(q => q.left === 6))
  const left = [...s.walls].sort((p, q) => p.x - q.x)[0]!
  makeBall(s, left.x + 60, 16, 700).vx = -400
  run(s, 1, () => !s.walls.includes(left))
  expect(s.walls).not.toContain(left)
  callTruck(s)
  run(s, 30, () => !s.walls.length)
  expect(s.walls.length).toBe(0)
})

test('a ball thrown at a wall takes half of it, however fast', () => {
  for (const vx of [300, 1200]) {
    const { s } = world()
    show(s, 'fort')
    run(s, 40, () => s.walls.length === 2 && s.walls.every(q => q.left === 6))
    const right = [...s.walls].sort((p, q) => q.x - p.x)[0]!
    const c = makeBall(s, right.x - 30, s.depth[Math.round(right.x)]! + 16, 150)
    c.vx = vx
    run(s, 0.3, () => !s.balls.includes(c))
    expect(s.balls).not.toContain(c)
    expect(s.walls).toContain(right)
    expect(right.left).toBeLessThan(4)
  }
})
