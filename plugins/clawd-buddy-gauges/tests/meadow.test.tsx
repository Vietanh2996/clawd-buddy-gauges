import { expect, test } from 'claude-code/testing'

import { createMeadow, cueIn, drawMeadow, pointerDown, pointerUp, resize, setMood, show, step, type Meadow } from '../hooks/meadow-sim'
import type { Rect } from '../hooks/snow-sim'

const DT = 1 / 30
const isWhole = (r: Rect): boolean => Math.abs(r.x % 2) + Math.abs(r.y % 2) + (r.w % 2) + (r.h % 2) === 0 && (r.kids ?? []).every(isWhole)
const run = (s: Meadow, seconds: number, until: () => boolean = () => false) => {
  for (let i = 0; i < seconds * 30 && !until(); i++) {
    step(s, DT)
    if (i % 5) continue
    const all = rectsOf(s)
    if (!all.every(isWhole)) throw new Error('off the grid')
    if (new Set(all.map(r => r.key)).size !== all.length) throw new Error('a key twice')
    if (s.kids.some(k => k.x < 0 || k.x > s.w || !Number.isFinite(k.x + k.z))) throw new Error('out of the field')
  }
}
const rectsOf = (s: Meadow): Rect[] => drawMeadow(s, true)
const at = (_: Meadow, x: number, z: number): [number, number] => [x, z]
const pointerMove = (s: Meadow, x: number, z: number) => (s.hand = { x, z })

test('football: a goal each, up to three, saves on the way, and it ends', () => {
  const sum = [0, 0, 0]
  for (let i = 0; i < 8; i++) {
    const s = createMeadow(i % 2 ? 900 : 300, 128)
    show(s, 'ball')
    const m = s.match!
    run(s, 1)
    const drawn = rectsOf(s).filter(r => /^goal\d/.test(r.key)).map(r => r.x)
    expect(drawn.length).toBe(2)
    expect(Math.abs(drawn[0]! - drawn[1]!)).toBeGreaterThan(180)
    // each before its own
    expect(Math.sign(m.own[0] - m.own[1])).toBe(Math.sign(s.kids[0]!.x - s.kids[1]!.x))
    run(s, 80, () => m.isOver)
    expect([m.isOver, Math.max(...m.goals) <= 3]).toEqual([true, true])
    m.goals.forEach((n, k) => (sum[k]! += n))
    sum[2]! += m.saves
    run(s, 8, () => s.match === null)
    expect(s.match).toBeNull()
  }
  for (const n of sum) expect(n).toBeGreaterThan(0)
})

test('the person throws the ball: a goal counts for the one who plays that way, and into one of them it falls', () => {
  for (const i of [0, 1]) {
    const s = createMeadow(900, 128)
    show(s, 'ball')
    run(s, 0.3)
    const m = s.match!
    const face = Math.sign(m.own[1 - i]! - m.own[i]!)
    s.ball = { x: m.own[i]! + face * 14, z: 10, vx: -face * 500, vz: 60, angle: 0, isThrown: true }
    s.kids[i]!.x = m.own[i]! + face * 200
    run(s, 1, () => m.goals[1 - i] === 1)
    expect(m.goals[i]).toBe(0)
    expect([s.kids[1 - i]!.act, s.kids[i]!.act]).toEqual(['cheer', 'sulk'])
  }
  const t = createMeadow(900, 128)
  t.hasBall = true
  pointerDown(t, ...at(t, t.ball.x, 6))
  expect(t.held).toBe('ball')
  for (let i = 1; i < 6; i++) pointerMove(t, ...at(t, 450 + i * 16, 12)), step(t, DT)
  pointerUp(t)
  expect(t.ball.isThrown).toBe(true)
  t.kids[0]!.x = t.ball.x + 50
  run(t, 1, () => t.kids[0]!.act === 'fall')
  expect(t.kids[0]!.act).toBe('fall')
})

test('the kite goes up, and comes down or is carried off', () => {
  for (const hasGust of [false, true]) {
    const s = createMeadow(900, 128)
    show(s, 'kite')
    s.kite!.hasGust = hasGust
    run(s, 20, () => s.kite!.state === 'fly' && s.kite!.at > 2)
    expect(s.kite!.z).toBeGreaterThan(50)
    let high = 0
    run(s, 40, () => ((high = Math.max(high, s.kids[s.kite?.by ?? 0]!.z)), s.kite === null || s.kite.state === 'loose'))
    expect(high > 20).toBe(hasGust)
    expect(s.kite === null).toBe(!hasGust)
    run(s, 12, () => s.kite === null)
    expect(s.kite).toBeNull()
  }
})

test('the kite in the hand drags whoever holds it, and let go it is gone', () => {
  const s = createMeadow(900, 128)
  show(s, 'kite')
  run(s, 20, () => s.kite!.state === 'fly' && s.kite!.at > 2)
  const q = s.kite!
  const k = s.kids[q.by]!
  const x = k.x
  pointerDown(s, ...at(s, q.x, q.z))
  expect(s.held).toBe('kite')
  pointerMove(s, ...at(s, x + 260, 60))
  run(s, 3)
  expect(k.x - x).toBeGreaterThan(120)
  pointerUp(s)
  expect([q.state, k.act]).toEqual(['loose', 'sulk'])
})

test('flowers: dug, watered, and grown while Claude works; a click waters one, or picks it', () => {
  const s = createMeadow(900, 128)
  show(s, 'flowers')
  run(s, 90, () => s.beds === null)
  expect(s.flowers.length).toBe(3)
  expect(s.flowers.every(f => f.isWet && f.grow < 0.8)).toBe(true)
  setMood(s, 'work')
  run(s, 46)
  expect(s.flowers.every(f => f.grow === 1)).toBe(true)
  const { x } = s.flowers[0]!
  s.ball.x = x + 200
  pointerDown(s, ...at(s, x, 8))
  expect(s.flowers.length).toBe(2)
  s.flowers[0]!.grow = 0.3
  s.ball.x = s.flowers[0]!.x + 200
  pointerDown(s, ...at(s, s.flowers[0]!.x, 4))
  expect(Math.round(s.flowers[0]!.grow * 100)).toBe(50)
})

test('they never crowd the garden', () => {
  const s = createMeadow(900, 128)
  for (let i = 0; i < 8; i++) {
    show(s, 'flowers')
    while (s.beds?.length) s.flowers.push({ x: s.beds.pop()!, grow: 1, kind: 0, isWet: true })
  }
  expect(s.flowers.length).toBeLessThan(10)
})

test('they follow Claude, and a new width in the middle of a game does no harm', () => {
  const s = createMeadow(900, 128)
  show(s, 'ball')
  cueIn(s, 'done')
  step(s, DT)
  expect(s.kids.map(k => k.mime?.what)).toEqual(['hooray', 'hooray'])
  run(s, 3)
  cueIn(s, 'fail')
  step(s, DT)
  expect(s.kids.filter(k => k.mime?.what === 'slip').length).toBe(1)
  run(s, 3)
  cueIn(s, 'ask')
  // (whoever is on the ground gets up first)
  const isAsking = () => rectsOf(s).some(r => r.kids?.some(k => k.key === 's0'))
  run(s, 8, isAsking)
  expect(isAsking()).toBe(true)
  for (const what of ['ball', 'kite', 'flowers'] as const) {
    show(s, what)
    run(s, 2)
    resize(s, s.w === 900 ? 300 : 900, 128)
    run(s, 2)
  }
  const small = createMeadow(200, 48)
  for (const what of ['ball', 'kite', 'flowers'] as const) show(small, what), run(small, 6)
})
