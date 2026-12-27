import { expect, test } from 'claude-code/testing'

import { inSnow, onTheMove, perchedOf, petScale } from '../hooks/crew-pet'
import { MOST, count } from '../hooks/fit'
import { lookArt, timesOf } from '../hooks/look-art'
import { playArt } from '../hooks/play-art'
import { STOP, isStopReady, lampAt, signOf, woods } from '../hooks/scenery'
import { homeAt, setBig, type Stance } from '../hooks/snow-big'
import { createKids, stepKids } from '../hooks/snow-kids'
import { MOVES } from '../hooks/snow-roam'
import { heistAt, isFiring, isLit, waveAt } from '../hooks/snow-show'
import { createSim, depthAt, makeBall, rectsOf, step, type Sim } from '../hooks/snow-sim'
import { LOOKS, NUKE, tickLook } from '../hooks/snow-wide'

const F = 1 / 30
const field = (wide = 640) => {
  const s = createSim(wide, 128, 48, 64)
  s.kids = createKids(s)
  s.kids[0]!.x = wide * 0.55
  s.kids[1]!.x = wide * 0.3
  for (const k of s.kids) k.wait = 1e9
  s.visitAt = s.ploughAt = s.eventAt = s.fireAt = 1e9
  return s
}
/** as register and the client do it: his art is handed over once he is away */
const play = (s: Sim, look: string, seconds: number, each: () => void = () => {}, stance: Stance = 'busy') => {
  let tick = 0
  for (let t = 0; t < seconds; t += F) {
    const isAway = s.big?.mode === 'away'
    setBig(s, stance, { isPlain: !look.includes('flash') || look.startsWith('play'), art: isAway ? playArt('') : null, now: isAway ? { ...lookArt(onTheMove(look), true), px: 2.5 * petScale(onTheMove(look)) } : null, bit: null, look: timesOf(look) })
    s.big!.joinAt = s.big!.next = 1e9
    if ((tick += F) >= 0.1) (tick -= 0.1), tickLook(s, 0.1, s.big!.mode !== 'look' && s.big!.out?.what !== 'look')
    stepKids(s, F)
    step(s, F)
    each()
  }
}
const covered = (s: Sim, key: string) => rectsOf(s).filter(r => r.key.startsWith(key)).reduce((n, r) => n + r.w * r.h, 0) / (s.w * s.h)

test('the rocket: white, then dark, nobody moves, and then the wave comes and burns every tree', () => {
  const s = field()
  const seen: string[] = []
  let most = 0
  let stood: number[] | null = null
  play(s, 'play.bazooka', 6, () => {
    const q = s.wide.strikes.find(o => o.kind === 'nuke')
    if (!q) return
    most = Math.max(most, count(rectsOf(s)))
    if (q.t > NUKE.sweep + F && q.t < NUKE.dark - F) {
      const sky = rectsOf(s).find(r => r.key === 'sky0')!
      if (seen.at(-1) !== sky.color) seen.push(sky.color!)
      stood ??= s.kids.map(k => k.x)
      expect([s.kids.map(k => k.x), woods(s).every(w => !w.o.burn)]).toEqual([stood, true])
    }
    // it burns as the wave is there, not before
    if (q.t > NUKE.dark && q.t < NUKE.dark + NUKE.pass) for (const w of woods(s)) if (w.x > waveAt(s, q.t) + 2) expect(w.o.burn).toBe(0)
  })
  expect([seen, most <= MOST, s.kids.length]).toEqual([['#FFFFFF', '#141210'], true, 2])
  expect(woods(s).every(w => w.o.burn > 0)).toBe(true)
  play(s, 'idle.yawn', 9)
  expect(woods(s).every(w => w.o.burn === 0 && w.o.up === 1)).toBe(true)
  // his own drawing is lit by it as it comes, and it is a good while to the next one
  const { ms, count: n } = timesOf('play.bazooka')
  expect([LOOKS['play.bazooka']!.on!.map(o => o[1]), (ms * n) / 1000 > 14]).toEqual([['rocket', 'nuke'], true])
})

test('the torch is all the light there is: dark but for the beam, and one caught in it has his hands up', () => {
  const s = field()
  let isDark = true
  let isSeen = false
  play(s, 'play.flashlight', 5, () => {
    const a = s.wide.always
    if (!a || a.t < 1) return
    const dark = covered(s, 'night')
    isDark &&= dark > 0.25 && dark < 0.95
    isSeen ||= s.kids.some(k => isLit(s, a.t, k.x))
  })
  expect([isDark, isSeen]).toEqual([true, true])
  play(s, 'idle.yawn', 1)
  expect(covered(s, 'night')).toBe(0)
})

test('in the code all is green, and nothing falls that is not a sign', () => {
  const s = field()
  play(s, 'play.matrix', 1.5)
  const all = rectsOf(s)
  const colors = new Set(all.flatMap(r => [r, ...(r.kids ?? [])]).flatMap(r => r.color ?? []))
  for (const c of colors) {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) as [number, number, number]
    expect([c, g > r && g >= b]).toEqual([c, true])
  }
  expect([all.some(r => r.key.startsWith('drop')), all.some(r => /^f\d/.test(r.key)), count(all) <= MOST]).toEqual([true, false, true])
  // and his own frame has no rain of its own
  const [was, now] = ['typing.matrix', 'play.matrix'].map(a => perchedOf(a).frames[0]!.filter(Boolean).length)
  expect(now! < was!).toBe(true)
})

test('each does something of its own to the trees, and they are whole again after it', () => {
  const does: [string, number, (o: ReturnType<typeof woods>[number]['o']) => boolean][] = [
    ['play.power', 3.6, o => o.fell > 0],
    ['error.flamethrower', 2.5, o => o.burn > 0],
    ['tooling.thor', 1.6, o => o.burn > 0],
    ['compacting.hulk', 4, o => o.fell > 0],
    ['error.fart', 2.6, o => Math.abs(o.lean) > 3],
    ['error.hawkeye', 2, o => o.stuck.some(q => q.kind === 'arrow')],
    ['running.naruto', 1.9, o => o.stuck.some(q => q.kind === 'star')],
    ['error.spill', 2.6, o => o.stuck.some(q => q.kind === 'dot')],
    ['waiting.captain-america', 1.5, o => o.cut > 0],
  ]
  for (const [look, seconds, is] of does) {
    const s = field()
    play(s, look, seconds)
    expect([look, woods(s).some(w => is(w.o))]).toEqual([look, true])
    play(s, 'idle.yawn', 12)
    expect([look, woods(s).map(w => signOf({ ...w.o, up: 1 }).slice(2).map(v => Math.abs(v)))]).toEqual([look, woods(s).map(() => [0, 0, 0, 0, 0, 0])])
  }
})

test('shaken over and over they do not stand in hills of snow', () => {
  const s = field()
  play(s, 'running.naruto', 14)
  for (const w of woods(s)) expect(depthAt(s, w.x) < 24).toBe(true)
})

test('he goes over the band in the looks that get somewhere, and is home at once when there is something else', () => {
  for (const look of Object.keys(MOVES).filter(l => !MOVES[l]!.isHeist)) {
    const s = field()
    let far = homeAt(s)
    let most = 0
    play(s, look, 5, () => {
      far = Math.min(far, s.big!.x)
      if (s.big!.out?.isReady) expect(rectsOf(s).some(r => r.key === 'big')).toBe(true)
      most = Math.max(most, count(rectsOf(s)))
    })
    expect([look, far < homeAt(s) - 100, most <= MOST]).toEqual([look, true, true])
    play(s, 'reading.book', 2.2)
    expect([look, s.big!.out, s.big!.x]).toEqual([look, null, homeAt(s)])
  }
})

test('powered up he blows all of it away: snow, balls, trees and them', () => {
  const s = field()
  const ball = makeBall(s, 300, 14, 900)
  ball.isGrounded = true
  const from = s.kids.map(k => k.x)
  let least = 1e9
  let far = 0
  play(s, 'play.power', 4.4, () => {
    const q = s.wide.strikes.find(o => o.kind === 'super')
    if (!q || q.t < 1.1) return
    least = Math.min(least, s.depth.reduce((n, d) => n + d, 0) / s.w)
    far = Math.max(far, ...s.kids.map((k, i) => from[i]! - k.x))
  })
  expect([least < 2.5, far > 80, woods(s).every(w => w.o.fell > 0), s.balls.some(b => b.id === ball.id && Math.abs(b.x - 300) < 40)]).toEqual([true, true, true, false])
  // and it snows again over it
  play(s, 'idle.yawn', 30)
  expect(s.depth.reduce((n, d) => n + d, 0) / s.w > 3).toBe(true)
})

test('the fire about him goes out with the look, and what he sent off goes on', () => {
  const lit = (s: Sim) => s.wide.strikes.find(q => q.kind === 'super')?.glow ?? 0
  const s = field()
  play(s, 'play.power', 5)
  expect(lit(s)).toBe(1)
  play(s, 'reading.book', 0.4)
  expect(lit(s)).toBe(0)
  play(s, 'reading.book', 0.2)
  expect(s.wide.strikes.some(q => q.kind === 'super')).toBe(false)
  // changed as it bursts out: the wave still goes to the end
  const o = field()
  for (let i = 0; i < 100 && !o.wide.strikes.some(q => q.kind === 'super'); i++) play(o, 'play.power', 0.1)
  play(o, 'reading.book', 1)
  expect([lit(o), o.wide.strikes.some(q => q.kind === 'super'), woods(o).every(w => w.o.fell > 0)]).toEqual([0, true, true])
  // and nothing gathers about one who reads
  const p = field()
  play(p, 'play.power', 0.8)
  expect(p.wide.strikes.some(q => q.kind === 'gather')).toBe(true)
  play(p, 'reading.book', 0.1)
  expect(p.wide.strikes.length).toBe(0)
})

test('the heist: down a rope from the street lamp, seen, fired at from both sides, the bulb shot out, and he is home with it', () => {
  const s = field()
  const lamp = lampAt(s)!
  const highs: number[] = []
  const frames = new Set<number>()
  const poses = new Set<string>()
  const fell = new Set<string>()
  let isDark = false
  let isHit = false
  let home = 0
  // the lamp is there before there is any heist, the treasure under it
  expect(rectsOf(s).map(r => r.key)).toEqual(expect.arrayContaining(['shelter', 'stand', 'lamp']))
  play(s, 'play.lurk', 15, () => {
    const h = heistAt(s)
    if (!h) return
    const all = rectsOf(s)
    expect(count(all) <= MOST).toBe(true)
    expect(new Set(all.map(r => r.key)).size).toBe(all.length)
    if (h.isGone) return void (isDark ||= s.trunk.dark > 0 && covered(s, 'night') > 0.95)
    frames.add(h.frame)
    if (h.frame === 9) return void (home = h.x)
    // on his rope all the while, whatever they fire
    highs.push(h.z)
    expect(Math.abs(h.x - lamp - STOP.loot) < 20).toBe(true)
    isHit ||= s.trunk.lamp.stuck.length > 0 && s.trunk.shelter.stuck.length > 0
    for (const k of s.kids) poses.add(isFiring(s, k) ?? ''), fell.add(k.act)
  })
  expect([Math.max(...highs) > 60, Math.min(...highs) < 16, frames.size, isDark, isHit, home]).toEqual([true, true, 10, true, true, homeAt(s)])
  expect([['stand', 'liftB', 'pushA', 'pushB'].every(p => poses.has(p)), [...fell]]).toEqual([true, ['tail']])
  // he has it, and it is a while till there is another, and a bulb
  expect([s.trunk.gone > 0, isStopReady(s), s.kids.some(k => k.act === 'tail')]).toEqual([true, false, false])
  // what he does in his corner there is outdoors too
  expect([inSnow('searching.stealth'), onTheMove(inSnow('searching.stealth'))]).toEqual(['play.lurk', 'play.stealth'])
  play(s, 'reading.book', 14)
  expect([s.big!.out, heistAt(s), isStopReady(s)]).toEqual([null, null, true])
})

test('no heist where there is no lamp for it: too narrow, or burnt down', () => {
  const narrow = field(400)
  expect(lampAt(narrow)).toBeNull()
  const s = field()
  s.trunk.lamp.burn = 8
  for (const o of [narrow, s]) {
    play(o, 'play.lurk', 5)
    expect([heistAt(o), o.big!.out]).toEqual([null, null])
  }
})

test('he looks where he goes', () => {
  const s = field()
  const art = { ...lookArt('play.naruto', true), px: 3 }
  const half = art.w / 2
  expect(half).toBe(12)
  const sides = new Map<number, string>()
  play(s, 'running.naruto', 7, () => {
    const o = s.big!.out
    const big = rectsOf(s).find(r => r.key === 'big')
    if (o?.what === 'look' && o.isMoving && big) sides.set(s.big!.way, JSON.stringify(big.kids!.map(r => [r.x, r.w])))
  })
  expect([...sides.keys()].sort()).toEqual([-1, 1])
  expect(sides.get(1) !== sides.get(-1)).toBe(true)
})
