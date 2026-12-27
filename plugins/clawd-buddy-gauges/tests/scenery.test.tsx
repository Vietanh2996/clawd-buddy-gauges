import { expect, test } from 'claude-code/testing'

import { STOP, burnTrees, fellTrees, lampAt, sliceTrees, trunkAt } from '../hooks/scenery'
import { createKids, stepKids } from '../hooks/snow-kids'
import { show } from '../hooks/snow-extras'
import { G, createSim, pointerDown, rectsOf, resizeSim, step, type Sim } from '../hooks/snow-sim'

const DT = 1 / 30
const world = () => {
  const s = createSim(900, 128, 48, 64)
  s.kids = createKids(s)
  for (const k of s.kids) k.wait = 999
  s.visitAt = 9999
  return s
}
const run = (s: Sim, seconds: number, until: () => boolean = () => false) => {
  for (let i = 0; i < seconds * 30 && !until(); i++) {
    stepKids(s, DT)
    step(s, DT)
    if (i % 15) continue
    const all = rectsOf(s)
    if (new Set(all.map(r => r.key)).size !== all.length) throw new Error('a key twice')
    if (!all.every(r => Number.isFinite(r.x + r.y))) throw new Error('nowhere')
  }
}

test('the bare tree: a press shakes it, words send it down, and it builds no mound under itself', () => {
  const s = world()
  run(s, 2)
  const x = trunkAt(s)!
  const tree = rectsOf(s).find(r => r.key === 'trunk')!
  expect(tree.kids!.every(r => r.x % G === 0 && r.y % G === 0 && r.y >= -60)).toBe(true)
  pointerDown(s, x, s.h - s.depth[x]! - 40)
  expect([s.trunk.shook > 0, s.balls.length, s.crumbs.length > 0]).toEqual([true, 0, true])
  // the chat has words there
  const line = { x: x - 30, z: 40, w: 60, h: 16 }
  for (let i = 0; i < 20; i++) rectsOf(s, [line]), step(s, DT)
  expect(rectsOf(s, [line]).some(r => r.key === 'trunk')).toBe(false)
  // left alone for long
  const w = world()
  for (let i = 0; i < 9000; i++) step(w, 0.05)
  const foot = trunkAt(w)!
  expect(w.depth[foot]!).toBeLessThan(w.want[foot]! + 8)
  expect(trunkAt(createSim(300, 128))).toBeNull()
})

test('the trees leave the band\'s right end to the big Clawd, who stands there', () => {
  for (const w of [400, 620, 900, 1500]) {
    const s = createSim(w, 128, 48, 64)
    for (const r of rectsOf(s).filter(o => /^(fir|trunk)/.test(o.key))) expect(Math.max(...r.kids!.map(k => r.x + k.x + k.w))).toBeLessThan(w - 84)
  }
})

test('firs stand along the band: all there from the first, each shakes, dissolves for words, and makes way for the Christmas tree', () => {
  const s = world()
  const firs = () => rectsOf(s).filter(r => /^fir\d/.test(r.key))
  const [first, trunk] = [firs(), rectsOf(s).find(r => r.key === 'trunk')!]
  expect(first.length).toBeGreaterThan(4)
  run(s, 2)
  // nothing grew
  expect(firs().map(r => r.kids!.length)).toEqual(first.map(r => r.kids!.length))
  expect(rectsOf(s).find(r => r.key === 'trunk')!.kids!.length).toBe(trunk.kids!.length)
  expect(firs().every(r => r.kids!.every(k => k.x % G === 0 && k.y % G === 0))).toBe(true)
  const f = s.trunk.firs[2]!
  s.crumbs = []
  pointerDown(s, f.x, s.h - s.depth[f.x]! - 28)
  expect([f.shook > 0, s.crumbs.length > 0]).toEqual([true, true])
  const line = { x: f.x - 20, z: 40, w: 40, h: 16 }
  for (let i = 0; i < 20; i++) rectsOf(s, [line]), step(s, DT)
  expect(rectsOf(s, [line]).some(r => r.key === 'fir2')).toBe(false)
  for (let i = 0; i < 40; i++) rectsOf(s), step(s, DT)
  expect(f.up).toBe(1)
  resizeSim(s, 400, 128)
  expect(firs().every(r => r.x > 0 && r.x < 400)).toBe(true)
})

test('trees are rooted: snow heaped up or cleared away does not move them, and is drawn before them', () => {
  const s = world()
  const trees = () => rectsOf(s).filter(r => r.key === 'trunk' || /^fir\d/.test(r.key)).map(r => [r.key, r.x, r.y])
  const at = trees()
  for (const level of [0, 34]) {
    s.depth = s.depth.map(() => level)
    step(s, DT)
    expect(trees()).toEqual(at)
    const keys = rectsOf(s).map(r => r.key)
    expect(keys.indexOf('trunk')).toBeLessThan(keys.findIndex(k => /^[td]\d/.test(k)))
  }
})

test('the bus stop: there from the first, behind the snow, and it takes what the trees take', () => {
  for (const w of [420, 640, 900, 1500]) {
    const s = createSim(w, 128, 48, 64)
    const x = lampAt(s)!
    const keys = rectsOf(s).map(r => r.key)
    for (const key of ['shelter', 'stand', 'lamp']) expect([w, keys.indexOf(key) >= 0, keys.indexOf(key) < keys.findIndex(k => /^[td]\d/.test(k))]).toEqual([w, true, true])
    // no fir in it, and all of it clear of the big Clawd
    expect([x > 20, x + STOP.bulb + 20 < w - 92, s.trunk.firs.every(f => f.x < x - 20 || f.x > x + STOP.bulb + 20)]).toEqual([true, true, true])
  }
  expect(lampAt(createSim(400, 128))).toBeNull()
  const s = world()
  const stop = () => rectsOf(s).filter(r => /^(shelter|stand|lamp)$/.test(r.key))
  const was = JSON.stringify(stop())
  // snow deep or none is nothing to it
  for (const level of [0, 34]) (s.depth = s.depth.map(() => level)), step(s, DT), expect(JSON.stringify(stop())).toBe(was)
  for (const harm of [() => burnTrees(s, 0, s.w), () => fellTrees(s, 0, s.w), () => sliceTrees(s)]) {
    harm()
    run(s, 1)
    expect(JSON.stringify(stop()) === was).toBe(false)
    run(s, 10)
    expect(JSON.stringify(stop())).toBe(was)
  }
  // lit at night
  s.isNight = true
  expect(JSON.stringify(stop()) === was).toBe(false)
  s.isNight = false
  // words of the chat across the pole
  const line = { x: lampAt(s)! - 20, z: 60, w: 40, h: 16 }
  for (let i = 0; i < 20; i++) rectsOf(s, [line]), step(s, DT)
  expect(rectsOf(s, [line]).some(r => r.key === 'lamp')).toBe(false)
})

test('Santa crosses over and is gone; what he drops is unwrapped, by them or by a press', () => {
  const s = world()
  show(s, 'santa')
  let most = 0
  run(s, 30, () => ((most = Math.max(most, s.drops.length)), s.santa === null))
  expect(s.santa).toBeNull()
  expect(most).toBeGreaterThan(0)
  run(s, 60, () => s.drops.length === 0)
  expect(s.drops.length).toBe(0)
  show(s, 'santa')
  run(s, 10, () => s.drops.length > 0)
  const d = s.drops[0]!
  const n = s.drops.length
  pointerDown(s, d.x, s.h - d.z - 6)
  expect(s.drops.length).toBe(n - 1)
  // pressed, he lets one more go
  run(s, 1)
  const before = s.drops.length
  const q = s.santa!
  q.x = 450
  const top = rectsOf(s).find(r => r.key === 'santa')!.y
  pointerDown(s, q.x, top)
  expect(s.drops.length).toBe(before + 1)
  expect(top % G).toBe(0)
})
