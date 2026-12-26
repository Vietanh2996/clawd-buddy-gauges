import { expect, test } from 'claude-code/testing'

import { GAMES, type Season } from '../hooks/season'
import { shake, trunkAt } from '../hooks/scenery'
import { createKids, stepKids } from '../hooks/snow-kids'
import { show } from '../hooks/snow-extras'
import { G, createSim, pointerDown, pointerUp, rectsOf, resizeSim, step, type Rect, type Sim } from '../hooks/snow-sim'

const DT = 1 / 30
const world = (season: Season) => {
  const s = createSim(900, 128, 48, 64, season)
  s.kids = createKids(s)
  for (const k of s.kids) k.wait = 999
  s.visitAt = 9999
  return s
}
const colors = (r: Rect): string[] => [...(r.color ? [r.color.toLowerCase()] : []), ...(r.kids ?? []).flatMap(colors)]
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

test('snow is for winter: elsewhere nothing rolls, stacks or drives through, whatever the hand does', () => {
  const tops = (['winter', 'spring', 'summer', 'autumn'] as const).map(season => {
    const s = world(season)
    for (let i = 0; i < 240; i++) {
      const x = 100 + ((i * 6) % 700)
      if (i % 60 === 0) pointerDown(s, x, s.h - 8)
      if (i % 60 === 30) pointerUp(s)
      s.hand = { x, z: 8 }
      stepKids(s, DT)
      step(s, DT)
    }
    if (season !== 'winter') expect([s.balls.length, s.truck, s.visitors.length]).toEqual([0, null, 0])
    const all = rectsOf(s)
    expect(all.some(r => /^f\d/.test(r.key))).toBe(season !== 'summer')
    if (season !== 'winter') expect(all.filter(r => /^[td]\d/.test(r.key)).flatMap(colors).includes('#e3e8f0')).toBe(false)
    return all.find(r => /^t\d/.test(r.key))!.color
  })
  expect(new Set(tops).size).toBe(4)
})

for (const season of ['spring', 'summer', 'autumn'] as const) test(`left alone they play what the season has, and nothing of the snow (${season})`, () => {
  const s = world(season)
  s.mood = 'work'
  for (const k of s.kids) k.wait = 2
  const seen = new Set<string>()
  s.ploughAt = Infinity // (the crab and the bees have tests of their own)
  run(s, 600, () => {
    const m = s.games
    if (m?.match) seen.add('ball')
    if (m?.kite) seen.add('kite')
    if (m?.beds) seen.add('flowers')
    if (m?.site) seen.add('castle')
    if (m?.pile) seen.add('leaves')
    if (m?.duel) seen.add('splash')
    if (m?.rain) seen.add('rain')
    if (s.balls.length || s.hills.length || s.walls.length || s.shots.length || s.truck) throw new Error('snow')
    return seen.size === new Set(GAMES[season]).size
  })
  expect([...seen].sort()).toEqual([...new Set<string>(GAMES[season])].sort())
})

for (const season of ['spring', 'summer', 'autumn'] as const) for (const what of new Set(GAMES[season])) test(`they leave for a game and are back after it, two of them, where it ended: ${what}, ${season}`, () => {
  const s = world(season)
  show(s, what)
  expect([s.kids.length, s.away?.length, s.games?.isActive]).toEqual([0, 2, true])
  expect(rectsOf(s).filter(r => /^kid\d/.test(r.key)).length).toBe(2)
  s.games!.waveAt = Infinity
  run(s, 110, () => s.away === null)
  expect([s.away, s.kids.length]).toEqual([null, 2])
  expect(s.kids.map(k => Math.round(k.x))).toEqual(s.games!.kids.map(k => Math.round(k.x)))
})

test('leaves: raked into a pile, jumped into, out of sight and out again', () => {
  const s = world('autumn')
  show(s, 'leaves')
  const m = s.games!
  run(s, 40, () => m.pile?.phase === 'jump')
  expect(m.groundAt(m.pile!.x)).toBeGreaterThan(30)
  let high = 0
  run(s, 20, () => ((high = Math.max(high, ...m.kids.map(k => k.z))), m.kids.some(k => k.act === 'buried')))
  expect(high).toBeGreaterThan(20)
  const k = m.kids.find(o => o.act === 'buried')!
  expect(rectsOf(s).find(r => r.key === `kid${k.id}`)!.kids!.every(r => r.y < 0)).toBe(true)
  run(s, 3, () => k.act === 'cheer')
  expect(k.act).toBe('cheer')
})

test('the person rakes leaves with the pointer, and a press sends the pile flying', () => {
  const s = world('autumn')
  s.kids.forEach((k, i) => (k.x = 700 + i * 60))
  for (let n = 0; n < 4; n++) for (let x = 200; x < 320; x += 6) (s.hand = { x, z: 6 }), step(s, DT)
  s.hand = null
  step(s, DT)
  const top = Math.max(...s.depth)
  expect(top).toBeGreaterThan(20)
  const x = s.depth.indexOf(top)
  pointerDown(s, x, s.h - top + 3)
  expect(s.depth[x]!).toBeLessThan(top)
  expect(s.games!.bits.length).toBeGreaterThan(10)
})

test('a castle goes up piece by piece, by them or by presses, and the wave takes it', () => {
  const s = world('summer')
  show(s, 'castle')
  const m = s.games!
  m.waveAt = Infinity
  run(s, 40, () => m.site === null)
  expect(m.castles.map(c => c.parts)).toEqual([8])
  show(s, 'wave')
  expect(m.wave === null).toBe(false)
  run(s, 6, () => m.wave === null)
  expect(m.castles[0]?.parts ?? 0).toBeLessThan(6)
  m.castles = []
  for (let i = 0; i < 8; i++) pointerDown(s, 500, s.h - m.groundAt(500) - 2)
  expect(m.castles.map(c => c.parts)).toEqual([8])
  // done, a press brings it down
  pointerDown(s, 500, s.h - m.groundAt(500) - 2)
  expect(m.castles.length).toBe(0)
})

test('half a castle the person began is finished by them; the sea wets who stands in it', () => {
  const s = world('summer')
  pointerDown(s, 450, s.h - 12)
  show(s, 'castle')
  const m = s.games!
  m.waveAt = Infinity
  expect(m.site!.id).toBe(m.castles[0]!.id)
  run(s, 12, () => m.castles[0]!.parts > 3)
  show(s, 'wave')
  run(s, 3, () => m.kids.some(k => k.act === 'fall'))
  expect(m.kids.some(k => k.act === 'fall')).toBe(true)
})

test('the person takes the football from the field, and ploughs nothing with it', () => {
  const s = world('summer')
  show(s, 'ball')
  run(s, 0.5)
  const o = s.games!.ball
  const y = s.h - s.games!.groundAt(o.x) - o.z - 6
  pointerDown(s, o.x, y)
  expect([s.games!.held, s.held]).toEqual(['ball', null])
  for (let i = 1; i < 8; i++) (s.hand = { x: o.x + 14, z: 40 }), step(s, DT), stepKids(s, DT)
  expect(s.ridge.mass).toBe(0)
  pointerUp(s)
  expect(s.games!.held).toBeNull()
})

test('a new width in the middle of a game brings them back', () => {
  const s = world('summer')
  show(s, 'kite')
  run(s, 3)
  resizeSim(s, 500, 128)
  expect([s.away, s.kids.length]).toEqual([null, 2])
  run(s, 3)
  expect(s.kids.every(k => k.x > 0 && k.x < 500)).toBe(true)
})

test('Santa crosses over and is gone; what he drops is unwrapped, by them or by a press', () => {
  const s = world('winter')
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

test('each season has its tree: a press shakes it, a coconut lands on whoever sits below, and words send it down', () => {
  const looks = (['winter', 'spring', 'summer', 'autumn'] as const).map(season => {
    const s = world(season)
    run(s, 2)
    const x = trunkAt(s)!
    const tree = rectsOf(s).find(r => r.key === 'trunk')!
    expect(tree.kids!.every(r => r.x % G === 0 && r.y % G === 0 && r.y >= -60)).toBe(true)
    pointerDown(s, x, s.h - s.depth[x]! - 40)
    expect([s.trunk.shook > 0, s.balls.length]).toEqual([true, 0])
    expect(s.crumbs.length + (s.games?.bits.length ?? 0) + (s.trunk.nut ? 1 : 0)).toBeGreaterThan(0)
    // the chat has words there
    for (let i = 0; i < 20; i++) rectsOf(s, [{ x: x - 30, z: 40, w: 60, h: 16 }]), step(s, DT)
    expect(rectsOf(s, [{ x: x - 30, z: 40, w: 60, h: 16 }]).some(r => r.key === 'trunk')).toBe(false)
    return colors(tree).sort().join()
  })
  expect(new Set(looks).size).toBe(4)
  // left alone for long, it builds no mound under itself
  const w = world('winter')
  for (let i = 0; i < 9000; i++) step(w, 0.05)
  const foot = trunkAt(w)!
  expect(w.depth[foot]!).toBeLessThan(w.want[foot]! + 8)
  const s = world('summer')
  run(s, 2)
  const k = s.kids[0]!
  k.x = trunkAt(s)! - 24
  shake(s)
  run(s, 1, () => k.act === 'fall')
  expect(k.act).toBe('fall')
  expect(trunkAt(createSim(300, 128))).toBeNull()
})

test('winter has firs along the band: all there from the first, each shakes, dissolves for words, and makes way for the Christmas tree', () => {
  const s = world('winter')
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
  expect(rectsOf(world('autumn')).some(r => /^fir\d/.test(r.key))).toBe(false)
})

test('water balloons: three hits and one is down, the other cheers', () => {
  const s = world('summer')
  show(s, 'splash')
  const m = s.games!
  m.waveAt = Infinity
  run(s, 46, () => m.duel === null)
  expect(m.kids.map(k => k.act).sort()).toEqual(['cheer', 'fall'])
})

test('the crab is seen off or has its way, takes castles, and is gone after', () => {
  let won = 0
  for (let i = 0; i < 12; i++) {
    const s = world('summer')
    show(s, 'crab')
    const m = s.games!
    m.waveAt = Infinity
    if (!i) m.castles.push({ id: 99, x: m.crab!.way > 0 ? 40 : 860, parts: 8, hitBy: 0 })
    // the last one has had them twice already, and hardly feels a thing
    if (i === 11) (m.crab!.caught = 2), (m.crab!.hp = 500)
    run(s, 70, () => m.crab === null || m.crab.state === 'dig' || m.crab.state === 'leave')
    if (!i) expect(m.castles[0]?.parts ?? 0).toBeLessThan(8)
    if (m.crab?.state === 'dig') won += 1
    run(s, 30, () => s.away === null)
    expect([m.crab, s.away, s.kids.length]).toEqual([null, null, 2])
    expect(s.kids.every(k => k.x > 0 && k.x < 900)).toBe(true)
  }
  expect(won).toBeGreaterThan(1)
  expect(won).toBeLessThan(12) // (the last is lost for certain)
})

test('the person has a bucket of balloons: at the crab, at them, at a castle; and may poke the crab', () => {
  const s = world('summer')
  show(s, 'crab')
  const m = s.games!
  run(s, 3)
  const up = (x: number, z: number) => s.h - m.groundAt(x) - z
  pointerDown(s, 60, up(60, 10))
  expect([m.held, s.balls.length, m.castles.length]).toEqual(['balloon', 0, 0])
  m.crab!.x = 300
  for (let i = 0; i < 8; i++) (s.hand = { x: 90 + i * 16, z: 44 }), stepKids(s, DT), step(s, DT)
  m.crab!.x = 300
  const hp = m.crab!.hp
  pointerUp(s)
  expect(m.shots.some(o => o.by === null)).toBe(true)
  run(s, 1, () => !m.shots.some(o => o.by === null))
  expect(m.crab!.hp).toBeLessThan(hp - 2)
  m.crab!.hurt = 0
  const now = m.crab!.hp
  pointerDown(s, m.crab!.x, up(m.crab!.x, 20))
  expect(m.crab!.hp).toBe(now - 1)
  m.crab!.x = 400
  m.kids[0]!.x = 200
  m.kids[1]!.x = 240
  m.castles = [{ id: 98, x: 700, parts: 8, hitBy: 0 }]
  m.shots = [{ id: 97, kind: 'balloon', x: 660, z: 20, vx: 300, vz: 40, by: null }]
  run(s, 0.3)
  expect(m.castles[0]!.parts).toBe(6)
})

test('a shower: one umbrella, then the puddles; the flowers shoot up, and a hand through a puddle soaks them', () => {
  const s = world('spring')
  const m0 = (show(s, 'flowers'), s.games!)
  run(s, 40, () => s.away === null)
  for (const f of m0.flowers) f.grow = 0.3
  show(s, 'rain')
  const m = s.games!
  run(s, 5)
  const line = { x: 200, z: 60, w: 400, h: 20 }
  const keys = rectsOf(s, [line]).map(r => r.key)
  expect([keys.includes('umbrella'), keys.some(k => /^rain/.test(k))]).toEqual([true, true])
  expect(m.kids.map(k => k.act)).toEqual(['shelter', 'shelter'])
  run(s, 20, () => m.kids.every(k => k.act === 'puddle' || k.act === 'flinch'))
  const p = m.rain!.puddles[1]!
  p.size = 1
  m.kids[0]!.x = p.x + 50
  m.kids[0]!.z = 0
  m.kids[0]!.mime = null
  m.kids[0]!.act = 'shelter'
  for (let i = 0; i < 10; i++) (s.hand = { x: p.x - 40 + i * 9, z: m.groundAt(p.x) + 4 }), stepKids(s, DT), step(s, DT)
  expect(m.kids[0]!.act).toBe('flinch')
  // no drop on the chat's words
  for (let i = 0; i < 60; i++) {
    const all = rectsOf(s, [line])
    for (const r of all.filter(o => /^rain/.test(o.key))) {
      const z = s.h - r.y
      if (r.x > line.x && r.x < line.x + line.w && z > line.z && z < line.z + line.h) throw new Error('on the words')
    }
    stepKids(s, DT)
    step(s, DT)
  }
  s.hand = null
  run(s, 30, () => s.away === null)
  expect(s.kids.length).toBe(2)
  expect(m.flowers.every(f => f.grow > 0.8)).toBe(true)
  run(s, 30, () => m.rain === null)
  expect(m.rain).toBeNull()
})

// sixteen times, in four parts
let beesWon = 0
for (const part of [1, 2, 3, 4]) test(`the queen bee is beaten or has four blooms, and all of them are gone after (${part})`, () => {
  for (let i = 0; i < 4; i++) {
    const s = world('spring')
    show(s, 'bees')
    const m = s.games!
    const q = m.queen!
    run(s, 65, () => q.state === 'fallen' || q.state === 'leave')
    if (q.won) expect(q.stole).toBeGreaterThan(3)
    else beesWon += 1
    run(s, 30, () => {
      // (or they would be off to plant flowers at once)
      if (!s.away) for (const k of s.kids) k.wait = 999
      return s.away === null && m.bees.length === 0
    })
    expect([m.queen, m.hive, m.bees.length, s.away, s.kids.length]).toEqual([null, null, 0, null, 2])
  }
  if (part === 4) expect(beesWon).toBeGreaterThan(2)
})

test('the person swats bees, pokes the queen, and throws the hive out', () => {
  const s = world('spring')
  show(s, 'bees')
  const m = s.games!
  run(s, 2)
  const up = (x: number, z: number) => s.h - m.groundAt(x) - z
  const q = m.queen!
  m.bees = [{ id: 900, x: 600, z: 30, at: 0, has: null }]
  pointerDown(s, 600, up(600, 34))
  expect(m.bees.length).toBe(0)
  q.x = 450
  q.hurt = 0
  const hp = q.hp
  pointerDown(s, 450, up(450, q.z + 10))
  expect(q.hp).toBe(hp - 1)
  q.x = 700
  m.bees = []
  pointerDown(s, m.hive!.x, up(m.hive!.x, m.hive!.z + 10))
  expect([m.held, m.bees.length]).toEqual(['hive', 1])
  for (let i = 0; i < 8; i++) (s.hand = { x: 120 - i * 14, z: 50 }), stepKids(s, DT), step(s, DT)
  pointerUp(s)
  const before = q.hp
  run(s, 2, () => m.hive === null)
  expect(m.hive).toBeNull()
  expect(q.hp).toBeLessThan(before - 10)
  // a new width in the middle of it
  resizeSim(s, 500, 128)
  expect([m.queen, m.bees.length, s.away]).toEqual([null, 0, null])
})

test('trees are rooted: snow heaped up or cleared away does not move them, and is drawn before them', () => {
  for (const season of ['winter', 'autumn'] as const) {
    const s = world(season)
    const trees = () => rectsOf(s).filter(r => r.key === 'trunk' || /^fir\d/.test(r.key)).map(r => [r.key, r.x, r.y])
    const at = trees()
    for (const level of [0, 34]) {
      s.depth = s.depth.map(() => level)
      step(s, DT)
      expect(trees()).toEqual(at)
      const keys = rectsOf(s).map(r => r.key)
      expect(keys.indexOf('trunk')).toBeLessThan(keys.findIndex(k => /^[td]\d/.test(k)))
    }
  }
})

test('no campfire in summer, asked for or at night; the other seasons have it', () => {
  for (const season of ['winter', 'spring', 'summer', 'autumn'] as const) {
    const s = world(season)
    s.isNight = true
    show(s, 'fire')
    expect(s.fire !== null).toBe(season !== 'summer')
  }
})
