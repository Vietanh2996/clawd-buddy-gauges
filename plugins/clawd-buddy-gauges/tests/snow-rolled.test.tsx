import { expect, test } from 'claude-code/testing'

import { createKids, stepKids, type Kid } from '../hooks/snow-kids'
import { burst, createSim, makeBall, pointerHover, radius, rectsOf, step, type Sim } from '../hooks/snow-sim'

const DT = 1 / 30
const world = () => {
  const s = createSim(900, 128, 48, 64)
  s.kids = createKids(s)
  const [a, b] = s.kids as [Kid, Kid]
  a.x = 450
  b.x = 800
  a.wait = b.wait = 999
  return { s, a, b }
}
const run = (s: Sim, seconds: number, until: () => boolean = () => false) => {
  for (let i = 0; i < seconds * 30 && !until(); i++) {
    stepKids(s, DT)
    step(s, DT)
    rectsOf(s)
  }
}
const rolling = (s: Sim, x: number, vx: number, mass = 900) => {
  const b = makeBall(s, x, 16, mass)
  b.vx = vx
  return b
}

test('a rolling ball takes one in, carries it along, and lets it out when it stops', () => {
  for (const [x, vx] of [[380, 320], [520, -320], [350, 380]] as const) {
    const { s, a } = world()
    const ball = rolling(s, x, vx)
    run(s, 3, () => a.act === 'rolled')
    expect(a.act).toBe('rolled')
    expect(a.inside).toBe(ball.id)
    const keys = rectsOf(s).map(r => r.key)
    expect(keys.filter(k => k === 'kid0').length).toBe(1)
    expect(keys.indexOf('kid0')).toBeGreaterThan(keys.indexOf(`b${ball.id}`))
    run(s, 10, () => a.act !== 'rolled')
    expect(a.act).toBe('dizzy')
    expect(s.balls.includes(ball)).toBe(true)
    expect((a.x - 450) * Math.sign(vx)).toBeGreaterThan(10)
    run(s, 5, () => a.act === 'rest')
    expect(a.act).toBe('rest')
  }
})

test('pushed by the pointer it goes along, and a small or lying ball takes nobody', () => {
  const { s, a } = world()
  rolling(s, 380, 0, 500) // small enough not to outgrow itself on the way
  run(s, 1)
  for (let x = 340; x < 530; x += 4) {
    pointerHover(s, x, 118)
    run(s, 0.04)
  }
  expect(a.act).toBe('rolled')
  expect(a.x).toBeGreaterThan(480)

  const t = world()
  makeBall(t.s, 452, 16, 900)
  const small = rolling(t.s, 420, 100, 120)
  run(t.s, 2)
  expect(radius(small)).toBeLessThan(9)
  expect(t.a.act).toBe('rest')
})

test('both fit in one ball, and fall out when it breaks', () => {
  const { s, a, b } = world()
  b.x = 485
  const ball = rolling(s, 390, 320)
  run(s, 3, () => a.act === 'rolled' && b.act === 'rolled')
  expect([a.inside, b.inside]).toEqual([ball.id, ball.id])
  burst(s, ball)
  run(s, 0.1)
  expect([a.act, b.act]).toEqual(['dizzy', 'dizzy'])
})

test('over the end goes the ball, not the one in it', () => {
  const { s, a } = world()
  a.x = 820
  const ball = rolling(s, 760, 500)
  s.kids = [a]
  run(s, 8, () => !s.balls.includes(ball) && a.act === 'rest')
  expect(s.balls.includes(ball)).toBe(false)
  expect(a.act).toBe('rest')
  expect(a.x).toBeLessThan(900)
})
