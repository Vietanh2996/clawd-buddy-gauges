import { expect, mock, test } from 'claude-code/testing'

import { ARCHIVED, NARROW, TURNED, perchedOf, type Mood } from '../hooks/crew-pet'
import { HERO_VARIANTS, VARIANTS, framesOf, roomyFramesOf } from '../hooks/crew-sprites.js'
import { clearOf, snowOn, SNOW } from '../hooks/pet-snow'
import { count, MOST } from '../hooks/fit'
import { lookArt } from '../hooks/look-art'
import { playArt } from '../hooks/play-art'
import { ACTS } from '../hooks/snow-acts'
import { NO_BIT, bitOf, hatOf, placeOf, type Bit } from '../hooks/snow-bits'
import { CLEAR, bigAt, setBig, stanceOf, visitBig, type Stance } from '../hooks/snow-big'
import ClawdPet from '../hooks/pet-client'
import { show } from '../hooks/snow-extras'
import { takeOffence } from '../hooks/snow-feud'
import { createKids, stepKids, type Act } from '../hooks/snow-kids'
import { callTruck } from '../hooks/snow-truck'
import { createSim, makeBall, rectsOf, slump, step, type Rect, type Sim } from '../hooks/snow-sim'

const F = 1 / 30
const field = (stance: Stance | null) => {
  const s = createSim(640, 128, 48, 64)
  s.kids = createKids(s)
  s.kids[0]!.x = 460
  s.kids[1]!.x = 420
  s.visitAt = s.ploughAt = 1e9
  setBig(s, stance)
  return s
}
const run = (s: Sim, seconds: number, each: () => void = () => {}) => { for (let t = 0; t < seconds; t += F) { stepKids(s, F); step(s, F); each() } }

test('every mood is one of a few ways he can be, whichever look he is in', () => {
  for (const mood of Object.keys(VARIANTS)) expect(typeof stanceOf(mood as Mood)).toBe('string')
  expect([stanceOf('idle'), stanceOf('sleeping'), stanceOf('typing'), stanceOf('done'), stanceOf('error'), stanceOf('idle', true)]).toEqual(['free', 'asleep', 'busy', 'glad', 'sad', 'break'])
})

test('none of his looks hides the one that stands by him', () => {
  const looks = [...Object.values(VARIANTS as Record<string, [string, string][]>).flat().map(v => v[0]), ...Object.values(HERO_VARIANTS as Record<string, Record<string, string>>).flatMap(o => Object.values(o))]
  for (const look of new Set(looks)) {
    const { w, right } = perchedOf(look)
    expect((w - right) * (NARROW.has(look) ? 3 : 2.5) - 30 <= CLEAR - 14).toBe(true)
  }
})

test('they do what suits him: throw while he is free or asleep, and only sit by while he works', () => {
  const seen = (stance: Stance) => {
    const s = field(stance)
    const acts = new Set<Act>()
    const by = new Set<number>()
    show(s, 'buddy')
    run(s, 11, () => { for (const k of s.kids) acts.add(k.act); for (const q of s.shots) by.add(q.by) })
    return { acts, by }
  }
  const free = seen('free')
  // he throws one back, and it lands
  expect([free.by.has(0), free.by.has(-1), free.acts.has('fall')]).toEqual([true, true, true])
  const asleep = seen('asleep')
  expect([asleep.by.has(0), asleep.by.has(-1)]).toEqual([true, false])
  for (const stance of ['busy', 'glad', 'sad', 'break'] as const) {
    const { acts, by } = seen(stance)
    expect([acts.has('beside'), by.size]).toEqual([true, 0])
  }
})

test('when he begins to work they stop throwing', () => {
  const s = field('free')
  visitBig(s)
  run(s, 6, () => { if (s.kids[0]!.act === 'lob') setBig(s, 'busy') })
  expect(s.shots.length).toBe(0)
  expect(s.kids[0]!.act).toBe('beside')
})

test('a ball thrown at him breaks on him; one that lies there, or with him away, does not', () => {
  const after = (stance: Stance | null, vx: number) => {
    const s = field(stance)
    s.kids = []
    const b = makeBall(s, bigAt(s) - 60, 20, 500)
    b.vx = vx
    run(s, 0.4)
    return s.balls.length
  }
  expect([after('free', 500), after('free', 0), after(null, 500)]).toEqual([0, 1, 1])
})

test('a ball he can manage he kicks away while he plays along; a really big one takes him round with it, at work too', () => {
  const rolled = (stance: Stance, mass = 1300) => {
    const s = field(stance)
    s.kids = []
    makeBall(s, bigAt(s) - 60, 20, mass).vx = 330
    run(s, 0.4)
    return s
  }
  const free = rolled('free', 700)
  expect([free.balls.length, free.balls[0]!.vx < 0, free.big!.deed]).toEqual([1, true, 'kick'])
  const big = rolled('free', 2400)
  expect([big.balls.length, big.big!.deed, big.big!.back !== null]).toEqual([0, 'rolled', true])
  const busy = rolled('busy')
  expect([busy.balls.length, busy.big!.snow]).toEqual([0, 3])
  // he shakes it off after a while
  run(busy, 6.5)
  expect([busy.big!.snow, busy.big!.deed]).toEqual([0, 'shake'])
})

test('snow settles on him asleep, and he wakes and shakes it off', () => {
  const s = field('asleep')
  s.kids = []
  run(s, 27)
  expect(Math.floor(s.big!.snow)).toBe(1)
  setBig(s, 'busy')
  run(s, 3.5)
  expect([s.big!.snow, s.big!.deed]).toEqual([0, 'shake'])
})

test('with him there the plough comes from the left alone, has him against the end, and is thrown right across; they come to thank him', () => {
  for (const stance of ['free', 'asleep'] as const) {
    const s = field(stance)
    callTruck(s)
    const q = s.truck!
    expect([q.way, q.x < 0]).toEqual([1, true])
    q.x = 420
    q.need = 1000
    let far = 0
    let isStopped = false
    let isThrown = false
    let hasBlownUp = false
    let isThanked = false
    run(s, 24, () => {
      if (s.truck) far = Math.max(far, s.truck.x)
      if (s.truck?.state === 'jam') isStopped ||= s.big!.deed === 'crash'
      if (s.truck?.state === 'loose') isThrown ||= s.truck.z > 40 && s.truck.v < 0
      hasBlownUp ||= s.boom !== null && s.boom.x < bigAt(s) - 200
      isThanked ||= s.big!.visit === 'hug' && s.kids.some(k => k.act === 'beside')
    })
    expect([isStopped, isThrown, hasBlownUp, far + 38 < bigAt(s), s.truck, isThanked]).toEqual([true, true, true, true, null, true])
  }
  // near the left end they still see it coming
  const s = field('free')
  for (const k of s.kids) k.x = 40
  callTruck(s)
  expect(40 - s.truck!.x > 200).toBe(true)
})

test('snow lies on him in every look and hat, and changes nothing else of the drawing', () => {
  const looks = ['idle.yawn', 'sleeping', 'done.katana', 'error', 'idle.yawn+santa', 'play.hit', 'play.throw+tet', ...Object.values(HERO_VARIANTS.avengers) as string[]]
  for (const look of looks) {
    const { frames, w, h, left } = roomyFramesOf(look)
    const was = frames[0]!
    const now = snowOn(was, w, h, left, 3)
    expect(now.some(c => c === SNOW)).toBe(true)
    expect(now.every((c, i) => c === was[i] || (was[i] === 0 && c === SNOW))).toBe(true)
  }
})

const BAND = { plugin: 'clawd-buddy-gauges', surface: 'desktop', component: 'BesidePrompt', requestId: 'beside', props: { maxColumns: 10, floatRows: 20, floatColumns: 122, isWorking: false, view: {} } } as any
test('a ball thrown at him reaches his drawing: acted out in his own looks, only shaken in a costume', async ($, on) => {
  on('clock.now', () => ({ value: Date.UTC(2026, 11, 28, 5) }))
  const kept: Record<string, unknown> = {}
  on('store.get', (_$: any, e: any) => ({ value: kept[e.key] }) as never)
  on('store.set', (_$: any, e: any) => { kept[e.key] = e.value; return { value: undefined } as never })
  on('session.start', () => ({ cwd: '/tmp' }) as never)
  on('command.register', () => ({ value: undefined }) as never)
  on('clock.every', () => ({ value: undefined }) as never)
  // or he sleeps, and does not play
  await ($.session as any).start({ cwd: '/tmp' })
  await $.command.run({ command: 'clawd-snow-on', args: '' } as never)
  const ui: any = await $.ui.mount(BAND)
  const petOf = async () => (await ui.find({ type: 'Client', key: 'pet' })).props.props
  const post = (data: any) => ui.post(data, { in: 'snow' })
  await post({ big: { snow: 2, deed: 'hit', deeds: 1, mode: 'look' } })
  expect(await petOf()).toMatchObject({ snow: 2, deeds: 1, play: { name: 'play.hit' } })
  // nothing else gets in that way
  await post({ big: { snow: 'x', deed: 'dance', deeds: 9, mode: 'look' } })
  expect(await petOf()).toMatchObject({ snow: 2, deeds: 1 })
  // and one still on its way
  await post({ big: { snow: 2, deed: 'hit', deeds: 1, mode: 'brace', since: 5, coming: { deed: 'bonk', at: 1234 } } })
  expect(await petOf()).toMatchObject({ deeds: 1, since: 5, next: { n: 2, at: 1234, play: { name: 'play.bonk' } } })
  await post({ big: { snow: 2, deed: 'hit', deeds: 1, mode: 'look', since: 5, coming: { deed: 'dance', at: 1234 } } })
  expect(await petOf()).toMatchObject({ next: null })
  await $.command.run({ command: 'clawd', args: 'theme avengers' } as never)
  expect(await petOf()).toMatchObject({ snow: 2, play: null })
  await ui.unmount()
})

test('without him all goes on as it did', () => {
  const s = field(null)
  show(s, 'buddy')
  run(s, 3)
  expect(s.kids.some(k => k.act === 'beside' || k.act === 'lob')).toBe(false)
})

test('snow the app could not draw is back by itself, after a wait', { timeoutMs: 20_000 }, async ($, on) => {
  const time = mock.clock(on, { now: Date.UTC(2026, 11, 28, 5) })
  const kept: Record<string, unknown> = {}
  on('store.get', (_$: any, e: any) => ({ value: kept[e.key] }) as never)
  on('store.set', (_$: any, e: any) => { kept[e.key] = e.value; return { value: undefined } as never })
  on('session.start', () => ({ cwd: '/tmp' }) as never)
  on('command.register', () => ({ value: undefined }) as never)
  await ($.session as any).start({ cwd: '/tmp' })
  await $.command.run({ command: 'clawd-snow-on', args: '' } as never)
  const ui: any = await $.ui.mount(BAND)
  const isThere = async () => !!(await ui.find({ type: 'Client', key: 'snow' }))
  expect(await isThere()).toBe(true)
  // no field is that wide: drawing it fails
  await ui.resize({ columns: 1e9, rows: 20, in: 'snow' })
  await ui.redraw()
  expect(await isThere()).toBe(false)
  await time.advance(5_000)
  expect(await isThere()).toBe(false)
  await time.advance(15_000)
  expect(await isThere()).toBe(true)
  await ui.unmount()
})

// the band's part in it: his own drawing gives way a moment after it is asked to
const about = (s: Sim, over = {}) => ({ isPlain: true, art: s.big?.mode === 'away' ? playArt('santa') : null, bit: null, ...over })
const roam = (s: Sim, stance: Stance, seconds: number, each: () => void = () => {}, over = {}) =>
  run(s, seconds, () => (setBig(s, stance, about(s, over)), each()))

test('with nothing to do he leaves his corner and gives one of them a ride; work has him back in no time', () => {
  const s = field('free')
  setBig(s, 'free', about(s))
  visitBig(s)
  let far = bigAt(s)
  let isRidden = false
  roam(s, 'free', 9, () => ((far = Math.min(far, bigAt(s))), (isRidden ||= s.kids.some(k => k.act === 'ride' && k.z > 25))))
  expect([isRidden, far < s.w - 200, s.big!.mode]).toEqual([true, true, 'away'])
  roam(s, 'busy', 2.2)
  expect([s.big!.out, bigAt(s), s.big!.mode, s.kids.some(k => k.act === 'ride' || k.act === 'tail')]).toEqual([null, s.w - 54, 'look', false])
})

test('at work, asleep or in a costume he never leaves it, nor before his own drawing has given way', () => {
  for (const [stance, over] of [['busy', {}], ['asleep', {}], ['sad', {}], ['free', { isPlain: false }]] as const) {
    const s = field(stance)
    setBig(s, stance, about(s, over))
    visitBig(s)
    slump(s, [makeBall(s, bigAt(s) - 10, 25, 3000)])
    let hasLeft = false
    roam(s, stance, 12, () => (hasLeft ||= s.big!.out !== null), over)
    expect([stance, hasLeft]).toEqual([stance, false])
  }
  const s = field('free')
  setBig(s, 'free', about(s))
  visitBig(s)
  roam(s, 'free', 2.5, () => expect(bigAt(s)).toBe(s.w - 54), { art: null })
  // and it is not left waiting for ever
  roam(s, 'free', 1, () => {}, { art: null })
  expect(s.big!.out).toBe(null)
})

test('a mound that comes down on him buries him, and he digs himself out', () => {
  const s = field('free')
  setBig(s, 'free', about(s))
  slump(s, [makeBall(s, bigAt(s) - 10, 25, 3000)])
  let isBuried = false
  let deepest = 0
  roam(s, 'free', 7, () => {
    isBuried ||= s.big!.out?.what === 'buried'
    deepest = Math.max(deepest, s.depth[bigAt(s)]!)
  })
  expect([isBuried, deepest > 33, s.big!.out, s.depth[bigAt(s)]! < 20]).toEqual([true, true, null, true])
})

test('while a game with him is on he puts his look by', () => {
  const s = field('free')
  setBig(s, 'free', about(s))
  roam(s, 'free', 0.5)
  expect(s.big!.mode).toBe('look')
  callTruck(s)
  roam(s, 'free', 0.5)
  expect(s.big!.mode).toBe('watch')
  roam(s, 'busy', 0.5)
  expect(s.big!.mode).toBe('look')
})

test('they hide behind him from the plough, and run when he wakes under their blanket', () => {
  const s = field('free')
  callTruck(s)
  s.truck!.x = 250
  s.truck!.need = 1000
  let isHidden = false
  run(s, 6, () => (isHidden ||= s.kids.every(k => k.act === 'hide' && k.x > bigAt(s))))
  expect(isHidden).toBe(true)

  const z = field('asleep')
  visitBig(z)
  let isTucked = false
  run(z, 30, () => (isTucked ||= z.kids.every(k => k.act === 'doze')))
  expect([isTucked, z.big!.snow]).toEqual([true, 3])
  const y = field('asleep')
  visitBig(y)
  run(y, 14)
  setBig(y, 'free')
  let hasRun = false
  run(y, 1, () => (hasRun ||= y.kids.some(k => k.act === 'run')))
  expect(hasRun).toBe(true)
})

test('with him out there a drawing stays within what the app takes', () => {
  const s = field('free')
  setBig(s, 'free', about(s))
  let most = 0
  for (let i = 0; i < 4; i++) {
    visitBig(s)
    roam(s, 'free', 8, () => (most = Math.max(most, count(rectsOf(s)))))
  }
  expect(most <= MOST).toBe(true)
})

test('the small ones have something to do along with every look of his, or it is known that they have not', () => {
  const looks = Object.values(VARIANTS as Record<string, [string, string][]>).flat().map(v => v[0]).filter(look => !ARCHIVED.has(look))
  expect(looks.filter(look => (bitOf(look) === null) !== NO_BIT.includes(look))).toEqual([])
  expect([bitOf('done.katana'), bitOf('running.wok+santa')]).toEqual(['ninja', 'toss'])
  // and hardly any two of his looks share it
  const n = new Map<string, number>()
  for (const look of [...looks, ...Object.values(HERO_VARIANTS as Record<string, Record<string, string>>).flatMap(o => Object.values(o))]) n.set(bitOf(look) ?? 'none', (n.get(bitOf(look) ?? 'none') ?? 0) + 1)
  n.delete('none')
  expect([n.size > 60, Math.max(...n.values()) <= 3]).toEqual([true, true])
})

const isWhole = (r: Rect): boolean => Math.abs(r.x % 2) + Math.abs(r.y % 2) + (r.w % 2) + (r.h % 2) === 0 && (r.kids ?? []).every(isWhole)
for (const bit of Object.keys(ACTS) as (keyof typeof ACTS)[]) test(`their game is there to see, on the grid, over the snow, and within what the app takes (${bit})`, () => {
  expect([(hatOf(bit) ?? ['', '', '']).length, placeOf(bit, true).off > placeOf(bit, false).off]).toEqual([3, true])
  const s = field('glad')
  const pictures = new Set<string>()
  let most = 0
  let n = 0
  run(s, 9, () => {
    setBig(s, 'glad', about(s, { bit }))
    if (!s.kids.every(k => k.act === 'beside')) return
    if (s.kids.some(k => k.z < 0)) throw new Error('under the snow')
    if (n++ % 4) return
    const all = rectsOf(s)
    const own = all.filter(r => r.key === 'stage' || r.key.startsWith('kid'))
    most = Math.max(most, count(all))
    if (!own.every(isWhole)) throw new Error('off the grid')
    pictures.add(JSON.stringify(own))
  })
  expect([pictures.size > 2, most > 0 && most <= MOST]).toEqual([true, true])
})

test('with him in it: what he throws leaves his hand and gets to them', () => {
  for (const bit of ['ball', 'relay', 'dine', 'toss', 'shield', 'harvest', 'notes'] as const) {
    const stage = ACTS[bit].stage as (t: number) => [number, number, number, number, string][]
    const at = Array.from({ length: 120 }, (_, i) => stage(i / 30).map(p => p[0])).flat()
    expect([bit, at.some(x => x > 38), at.some(x => x > 20 && x < 34), at.some(x => x < 20)]).toEqual([bit, true, true, true])
  }
})

test('for a look with another game they are back sooner than for the same one', () => {
  const wait = (then: Bit) => {
    const s = field('glad')
    for (const k of s.kids) k.wait = 1e9
    const at = (bit: Bit | null, seconds: number, until: () => boolean) => { for (let t = 0; t < seconds; t += F) { for (const k of s.kids) k.wait = 1e9; setBig(s, 'busy', about(s, { bit })); stepKids(s, F); step(s, F); if (until()) return t } return seconds }
    at('ball', 10, () => s.kids.every(k => k.act === 'beside'))
    s.big!.joinAt = s.time + 40
    at(null, 4, () => s.kids.every(k => k.act === 'rest'))
    return at(then, 60, () => s.big!.visit === 'join' && s.kids.some(k => k.act === 'beside'))
  }
  expect([wait('hoops') < 20, wait('ball') > 30]).toEqual([true, true])
})

test('they come running to join in with his look, change with it, and go when it is over', () => {
  const s = field('glad')
  for (const k of s.kids) k.wait = 1e9
  const has = (bit: ReturnType<typeof bitOf>, stance: Stance, seconds: number, each: () => void = () => {}) =>
    run(s, seconds, () => (setBig(s, stance, about(s, { bit })), each()))
  has('ninja', 'glad', 8)
  expect(s.kids.map(k => k.act)).toEqual(['beside', 'beside'])
  const drawn = () => JSON.stringify(rectsOf(s))
  expect([drawn().includes('"stage"'), drawn().includes('held0')]).toEqual([true, true])
  expect(s.big!.mode).toBe('look') // it is his look they are at: he keeps it
  has('hero', 'busy', 2)
  expect(s.kids.every(k => k.z > 5)).toBe(true)
  has(null, 'busy', 3)
  expect([s.kids.map(k => k.act), drawn().includes('"stage"')]).toEqual([['rest', 'rest'], false])
})

test('no bit draws more than the app takes, or keeps the plough from sending them off', () => {
  for (const look of ['done.katana', 'done.trophy', 'responding.sax', 'tooling.build', 'idle.fishing']) {
    const s = field('glad')
    for (const k of s.kids) k.wait = 1e9
    let most = 0
    run(s, 9, () => (setBig(s, 'glad', about(s, { bit: bitOf(look) })), (most = Math.max(most, count(rectsOf(s))))))
    expect(most <= MOST).toBe(true)
    callTruck(s)
    run(s, 0.2, () => setBig(s, 'glad', about(s, { bit: bitOf(look) })))
    expect(s.kids.some(k => k.act === 'beside')).toBe(false)
  }
})

test('in the dark of the whole band his own drawing gives way, and only there', () => {
  const drawn = (frame: number, isDark: boolean) => {
    let boxes = 0
    let state: any
    const Box = (p: any) => (p?.backgroundColor && (boxes += 1), p)
    const surface: any = { elements: { Box }, get state() { return state }, setState: (v: any) => (state = v), every: () => () => {}, onPointer: () => {}, post: () => {}, isMotionReduced: false }
    const props = { anim: 'done.katana', art: lookArt('play.katana', true), px: 0.375, isRoomy: true, isInSnow: true, isDark }
    ClawdPet(props as any, surface)
    state = { ...state, frame }
    boxes = 0
    const tree: any = ClawdPet(props as any, surface)
    return JSON.stringify(tree).includes('backgroundColor') || boxes > 0
  }
  // the flash and the cuts; before them he draws his sword, and after them he puts it up
  expect([3, 4, 9, 20, 22].map(n => drawn(n, true))).toEqual([true, false, false, false, true])
  expect([3, 4, 9, 20, 22].map(n => drawn(n, false))).toEqual([true, true, true, true, true])
})

test('over the snow any other look has no panel of one colour behind it', () => {
  const { frames, w, h } = roomyFramesOf('done.katana')
  const share = (g: Uint8Array) => Math.max(...[...new Set(g)].filter(c => c).map(c => g.filter(o => o === c).length)) / (w * h)
  expect(Math.max(...frames.map(share)) > 0.6).toBe(true)
  expect(Math.max(...frames.map(g => share(clearOf(g)))) < 0.5).toBe(true)
  // others are left as they are
  const plain = roomyFramesOf('idle.yawn').frames[0]!
  expect(clearOf(plain)).toBe(plain)
})

test('a look packed for its Client is small, and whole', () => {
  for (const look of ['idle.claw-machine', 'done.katana', 'sleeping+santa'])
    for (const isRoomy of [true, false]) {
      const art = lookArt(look, isRoomy)
      const { frames, ms } = isRoomy ? perchedOf(look) : framesOf(look)
      expect([art.ms, art.frames.length, JSON.stringify(art).length < 25_000]).toEqual([ms, frames.length, true])
      // and nothing of it is lost
      frames.forEach((grid, i) => {
        const runs = art.grids[art.frames[i]!]!
        const all: number[] = []
        for (let k = 0; k < runs.length; k += 2) for (let n = 0; n < runs[k + 1]!; n++) all.push(runs[k]!)
        expect(all.join()).toBe([...grid].slice(0, art.w * art.h).join())
      })
    }
})

test('on the edge he aims at the band, not off its end, and what is written still reads', () => {
  const rows = (g: Uint8Array, w: number, from: number, to: number) => Array.from({ length: to - from }, (_, y) => [...g.subarray((from + y) * w, (from + y + 1) * w)])
  for (const look of TURNED) {
    const [was, now] = [roomyFramesOf(look), perchedOf(look)]
    expect([look, now.w, now.left, now.right]).toEqual([look, was.w, was.right, was.left])
  }
  const [was, now] = [roomyFramesOf('running.gatling'), perchedOf('running.gatling')]
  expect(rows(now.frames[0]!, now.w, 0, now.h)).toEqual(rows(was.frames[0]!, was.w, 0, was.h).map(row => row.reverse()))
  const [bout, turned] = [roomyFramesOf('idle.boxing'), perchedOf('idle.boxing')]
  // (it is one column farther in: what he draws past his frame has changed sides)
  expect(rows(turned.frames[21]!, turned.w, 2, 9).map(row => row.slice(1))).toEqual(rows(bout.frames[21]!, bout.w, 2, 9).map(row => row.slice(0, -1)))
  // every question mark: its hook opens to the left
  for (const look of ['waiting.captain-america', 'waiting.wonder-woman']) {
    const marks = ({ frames, w }: { frames: Uint8Array[]; w: number }) => frames.map(g => {
      const has = (y: number, x: number) => (g[y * w + x] ? '#' : '.')
      for (let y = 0; y < 9; y++) for (let x = 0; x + 3 <= w; x++) if ([0, 1, 2].map(d => [0, 1, 2].map(k => has(y + d, x + k)).join('')).join() === '###,..#,.##') return true
      return false
    })
    expect(marks(roomyFramesOf(look)).some(Boolean)).toBe(true)
    expect(marks(perchedOf(look))).toEqual(marks(roomyFramesOf(look)))
  }
  expect(perchedOf('idle.yawn')).toBe(roomyFramesOf('idle.yawn'))
})

test('what is thrown at him he sees coming, and it is known to the moment when it is there', () => {
  for (const stance of ['free', 'busy'] as const)
    for (const [x, z, vx, vz, mass] of [[370, 60, 500, 150, 120], [220, 50, 800, 300, 200], [480, 60, 600, 100, 400], [320, 90, 600, 100, 1700]] as const) {
      const s = field(stance)
      setBig(s, stance, about(s))
      s.kids = []
      Object.assign(makeBall(s, x, z, mass), { vx, vz })
      run(s, 2 * F)
      const from = s.time
      const told = s.big!.coming
      expect([s.big!.deeds, told !== null, ['brace', 'watch'].includes(s.big!.mode)]).toEqual([0, true, true])
      // (which it is can turn on a hair, and is known for sure a little later)
      let last = told!.deed
      while (!s.big!.deeds && s.time < from + 2) (last = s.big!.coming?.deed ?? last), run(s, F / 2)
      expect([s.big!.deed, Math.abs(s.big!.deedAt - told!.at) < 0.08]).toEqual([last, true])
    }
  // one that falls short is none
  const s = field('free')
  s.kids = []
  Object.assign(makeBall(s, 200, 60, 200), { vx: 300, vz: 100 })
  run(s, 1.5, () => expect(s.big!.coming ?? null).toBe(null))
})

test('his drawing plays it as it lands, not when the word of it is there; one that went by him it stops', () => {
  let state: any
  const timers: [number, () => void][] = []
  const Box = (p: any) => p
  const surface: any = { elements: { Box }, get state() { return state }, setState: (v: any) => (state = v), every: (ms: number, fn: () => void) => (timers.push([ms, fn]), () => {}), onPointer: () => {}, post: () => {}, isMotionReduced: false }
  const hit = lookArt('play.hit', true)
  const draw = (more: object) => ClawdPet({ anim: 'idle', art: lookArt('idle', true), px: 0.3, isRoomy: true, deeds: 4, play: null, ...more } as any, surface)
  const soon = () => timers.filter(([ms]) => ms < 50).forEach(([, fn]) => fn())
  const now = Date.now()
  draw({ next: { n: 5, at: now + 60_000, play: hit } })
  soon()
  expect(state.play).toBe(null)
  // its time has come
  draw({ next: { n: 5, at: now - 5, play: hit } })
  soon()
  expect(state.play.art.name).toBe('play.hit')
  state = { ...state, play: { ...state.play, at: 300 } }
  // the word that it did: he is at it, and does not begin again
  draw({ deeds: 5, since: now, play: hit, next: null })
  soon()
  expect([state.play.at, state.deeds]).toEqual([300, 5])
  // another, that never got to him
  draw({ deeds: 5, play: hit, next: { n: 6, at: now - 5, play: hit } })
  soon()
  expect(state.ahead.n).toBe(6)
  draw({ deeds: 5, play: hit, next: null })
  expect([state.play, state.ahead]).toEqual([null, null])
  // one there was no telling: it is taken up where it must be by now
  draw({ deeds: 6, since: Date.now() - 250, play: hit, next: null })
  expect([state.play.at >= 200, state.play.at <= 400]).toEqual([true, true])
})

test('what lands on his head: a small one stays there for a hat, a big one has him flat, and he sees it coming', () => {
  const dropped = (mass: number, stance: Stance = 'free') => {
    const s = field(stance)
    s.kids = []
    makeBall(s, bigAt(s) + 6, 100, mass).vz = -40
    run(s, 0.5)
    return s.big!
  }
  expect([dropped(120).deed, dropped(400).deed, dropped(1300).deed, dropped(1300, 'busy').deed]).toEqual(['hit', 'bonk', 'pancake', 'pancake'])
  // he pays it back at work's end only
  expect([dropped(1300).back !== null, dropped(1300, 'busy').back]).toEqual([true, null])
  const s = field('free')
  setBig(s, 'free', about(s))
  const b = makeBall(s, bigAt(s), 90, 500)
  s.held = b.id
  run(s, F)
  expect(s.big!.mode).toBe('brace')
})

test('every other time he drives the plough off himself', () => {
  const s = field('free')
  setBig(s, 'free', about(s))
  s.big!.ploughs = 1
  callTruck(s)
  s.truck!.x = 500
  s.truck!.need = 1000
  let isDriven = false
  let far = 1e9
  let hasBlownUp = false
  roam(s, 'free', 16, () => {
    if (s.truck?.state === 'taken') (isDriven ||= s.big!.z > 25), (far = Math.min(far, bigAt(s)))
    hasBlownUp ||= s.boom !== null
  })
  expect([isDriven, far < s.w - 250, hasBlownUp, s.truck, s.big!.out]).toEqual([true, true, false, null, null])
})

test('they pay him back, each time another way, and it is over with the plough or a hand on their ball', () => {
  for (const [plan, deed] of [['dump', 'pancake'], ['roll', 'rolled'], ['volley', 'hit']] as const) {
    const s = field('busy')
    for (const k of s.kids) k.wait = 1e9
    setBig(s, 'busy', about(s))
    expect(takeOffence(s, plan)).toBe(true)
    const steps = new Set<string>()
    const deeds = new Set<string>()
    let most = 0
    roam(s, 'busy', 24, () => {
      if (s.big!.feud) steps.add(s.big!.feud.step)
      if (s.big!.deeds) deeds.add(s.big!.deed)
      most = Math.max(most, count(rectsOf(s)))
    })
    expect([plan, [...steps], deeds.has(deed), s.big!.feud, s.carried, s.worked, most <= MOST]).toEqual([plan, ['hurt', 'huff', 'plot', 'act', 'gloat'], true, null, null, null, true])
    expect(s.kids.every(k => k.z === 0)).toBe(true)
  }
  for (const end of ['plough', 'hand'] as const) {
    const s = field('busy')
    for (const k of s.kids) k.wait = 1e9
    takeOffence(s, 'dump')
    for (let t = 0; t < 15 && !(s.big!.feud?.step === 'act' && s.carried); t += F) run(s, F)
    expect([s.big!.feud?.step, s.carried !== null]).toEqual(['act', true])
    if (end === 'plough') callTruck(s)
    else s.held = s.carried
    run(s, 0.1)
    expect([s.big!.feud, s.carried]).toEqual([null, null])
  }
})

test('nothing he goes through is drawn past his frame, so none of it is cut off', () => {
  for (const deed of ['bonk', 'pancake', 'rolled', 'kick', 'crash', 'brace', 'katana']) {
    const { h, frames } = perchedOf(`play.${deed}`)
    expect([deed, h, frames.length > 3]).toEqual([deed, 18, true])
  }
})
