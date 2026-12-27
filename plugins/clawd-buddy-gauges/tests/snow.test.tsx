import { expect, test } from 'claude-code/testing'

import { eventFor, snowFor } from '../hooks/calendar'
import { sendHome } from '../hooks/snow-extras'
import { createKids, isPlaying, stepKids } from '../hooks/snow-kids'
import { callTruck } from '../hooks/snow-truck'
import { G, MASS_MAX, TOP, createSim, hoverEnd, makeBall, pointerDown, pointerHover, pointerMove, pointerUp, radius, rectsOf, step, type Rect, type Sim } from '../hooks/snow-sim'

const W = 800
const H = 128
const F = 1 / 60
const fresh = () => createSim(W, H, 48, 64)
const run = (s: Sim, n: number) => { for (let i = 0; i < n; i++) step(s, F) }
// the pointer, at so many px a second, by how high over the ground it goes
const hover = (s: Sim, from: number, to: number, z = 6, speed = 300) => {
  const n = Math.max(1, Math.round(Math.abs(to - from) / (speed * F)))
  for (let k = 0; k <= n; k++) { pointerHover(s, from + ((to - from) * k) / n, H - z); step(s, F) }
}
const put = (s: Sim, x: number, r: number) => {
  const top = Math.max(20, ...s.balls.filter(b => Math.abs(b.x - x) < 40).map(b => b.z + radius(b)))
  s.balls.push({ id: s.nextId++, x, z: top + r, vx: 0, vz: 0, mass: 1.6 * Math.PI * r * r, angle: 0, isGrounded: false, on: null, lean: 0, sat: 0 })
  run(s, 90)
}
const stack = (...radii: number[]) => { const s = fresh(); for (const r of radii) put(s, 400, r); return s }
const mean = (s: Sim) => s.depth.reduce((a, n) => a + n, 0) / s.w

test('passing through ploughs the snow, and a ridge heavy enough curls into a ball', async () => {
  const s = fresh()
  s.depth.fill(5)
  const before = s.depth[210]!
  hover(s, 200, 216)
  expect(s.balls.length).toBe(0)
  expect(s.ridge.mass > 40).toBe(true)
  expect(s.depth[210]! < before - 2).toBe(true)
  hover(s, 216, 330)
  expect(s.balls.length).toBe(1)
  expect(s.pushed).toBe(s.balls[0]!.id)
  expect(s.balls[0]!.x > 330).toBe(true) // ahead of the hand
})

test('it curls into a ball however fast the hand goes, and never piles up into a column', async () => {
  for (const speed of [200, 800, 950, 1600, 2400]) {
    const s = fresh()
    let most = 0
    let isBall = false
    for (let x = 200; x < 520; x += speed * F) { pointerHover(s, x, H - 6); step(s, F); most = Math.max(most, s.ridge.mass); isBall ||= s.balls.length > 0 }
    expect(isBall).toBe(true)
    expect(most <= 420).toBe(true)
  }
  // nor with no room for one more ball
  const s = fresh()
  for (let i = 0; i < 9; i++) makeBall(s, 480 + i * 34, 12, 200)
  let most = 0
  for (let x = 60; x < 400; x += 5) { pointerHover(s, x, H - 6); step(s, F); most = Math.max(most, s.ridge.mass) }
  expect(s.balls.length).toBe(9)
  expect(most > 100 && most <= 420).toBe(true)
})

test('in a deep mound a ball begins as small as anywhere', async () => {
  for (const speed of [200, 1600]) {
    const s = fresh()
    s.depth.fill(30)
    for (let x = 200; x < 400 && !s.balls.length; x += speed * F) { pointerHover(s, x, H - 6); step(s, F) }
    expect(s.balls.length).toBe(1)
    expect(radius(s.balls[0]!) < 16).toBe(true)
  }
})

test('the hand pushes a ball from behind, from either side, and never drags it back', async () => {
  const s = fresh()
  hover(s, 200, 400)
  const b = s.balls[0]!
  const at = b.x
  hover(s, 400, 300)
  run(s, 60)
  expect(b.x > at - 2).toBe(true)
  const lies = b.x
  hoverEnd(s); run(s, 5)
  hover(s, b.x + radius(b) + 30, b.x - 60)
  expect(b.x < lies - 40).toBe(true)
})

test('a ball grows as it rolls, by the way it goes and not by how fast', async () => {
  // the waves of the snow differ each time: over several
  const once = (speed: number) => { const s = fresh(); hover(s, 200, 400, 6, speed); return radius(s.balls[0]!) }
  const size = (speed: number) => Array.from({ length: 12 }, () => once(speed)).reduce((a, n) => a + n, 0) / 12
  const [slow, quick] = [size(150), size(600)]
  expect(slow > 10 && quick > 10).toBe(true)
  expect(Math.abs(slow - quick) < 4).toBe(true)
})

test('past the limit it sinks into a mound, below the words of the chat', async () => {
  const s = fresh()
  let big = 0
  for (let k = 0; k < 6 && !s.slumps.length; k++)
    for (let x = 40, i = 0; i < 260 && !s.slumps.length; i++) {
      const b = s.balls[0]
      const dir = k % 2 ? -1 : 1
      x = b ? b.x - dir * (radius(b) + 2) + dir * 5 : 40 + i * 5
      pointerHover(s, x, H - 6); step(s, F)
      big = Math.max(big, ...s.balls.map(o => o.mass))
      if (b && (dir > 0 ? b.x > W - 60 : b.x < 60)) { hoverEnd(s); run(s, 60); break }
    }
  expect(s.slumps.length > 0).toBe(true)
  expect(big < MASS_MAX * 1.1).toBe(true)
  hoverEnd(s)
  run(s, 40)
  expect(Math.max(...s.depth) > 24 && Math.max(...s.depth) <= TOP).toBe(true)
})

test('two make a snowman, three still stand, a fourth brings it down', async () => {
  const one = stack(18)
  expect([one.balls.length, one.made]).toEqual([1, 0])
  const two = stack(18, 14)
  expect([two.balls.length, two.made]).toEqual([2, 1])
  const three = stack(18, 14, 10)
  expect([three.balls.length, three.made]).toEqual([3, 1])
  expect(stack(18, 14, 10, 8).balls.length).toBe(0)
})

test('one much bigger than what is under it brings both down', async () => {
  expect(stack(8, 16).balls.length).toBe(0)
})

test('a ball is lifted by hand and set on another', async () => {
  const s = fresh()
  put(s, 400, 18)
  put(s, 250, 13)
  const b = s.balls[1]!
  pointerDown(s, b.x, H - b.z)
  expect(s.held).toBe(b.id)
  for (let k = 0; k <= 60; k++) { pointerMove(s, 250 + 2.5 * k, H - Math.min(62, 14 + k * 2)); step(s, F) }
  run(s, 30)
  pointerUp(s)
  run(s, 60)
  expect(b.on).toBe(s.balls[0]!.id)
  expect(s.made).toBe(1)
})

test('a thrown ball brings the whole snowman down', async () => {
  for (const radii of [[18, 14], [18, 14, 10]]) {
    const s = stack(...radii)
    const head = s.balls.at(-1)!
    put(s, 200, 9)
    const b = s.balls.at(-1)!
    pointerDown(s, b.x, H - b.z)
    // lifted, then thrown level at the head
    for (let k = 0; k <= 40; k++) { pointerMove(s, 200, H - (15 + (k * (head.z - 15)) / 40)); step(s, F) }
    for (let k = 0; k <= 12; k++) { pointerMove(s, 200 + k * 13, H - head.z); step(s, F) }
    pointerUp(s)
    run(s, 60)
    expect(s.balls.length).toBe(0)
  }
})

test('rolled into a smaller ball it takes it in', async () => {
  const s = fresh()
  put(s, 340, 8)
  hover(s, 200, 400)
  expect(s.balls.length).toBe(1)
  expect(s.balls[0]!.id).toBe(2)
})

test('a ball rolled into a snowman brings it down and goes on; nudged against it, or far too small, it does not', async () => {
  for (const radii of [[18, 14], [18, 14, 10]])
    for (const [from, to] of [[200, 480], [600, 320]] as const) {
      const s = stack(...radii)
      const man = s.balls.map(b => b.id)
      let isOn = false
      const n = Math.abs(to - from) / 5
      for (let k = 0; k <= n; k++) {
        pointerHover(s, from + ((to - from) * k) / n, H - 6)
        step(s, F)
        isOn ||= s.balls.length === 1 && !man.includes(s.balls[0]!.id)
      }
      expect(s.balls.some(b => man.includes(b.id))).toBe(false)
      expect(isOn).toBe(true)
    }
  for (const [x, r, vx] of [[366, 14, 60], [374, 5, 180]] as const) {
    const s = stack(18, 14)
    makeBall(s, x, r + 3, 1.6 * Math.PI * r * r).vx = vx
    run(s, 90)
    expect(s.balls.length).toBe(3)
    expect(s.balls[1]!.on).toBe(s.balls[0]!.id)
  }
})

test('pushed past either end a ball drops outside and is gone', async () => {
  for (const [from, to] of [[600, 900], [200, -100]] as const) {
    const s = fresh()
    let low = 0
    let out = false
    const n = 60
    for (let k = 0; k <= n; k++) { pointerHover(s, from + ((to - from) * k) / n, H - 6); step(s, F); for (const b of s.balls) { low = Math.min(low, b.z); out ||= b.x < 0 || b.x > W } }
    for (let k = 0; k < 120; k++) { step(s, F); for (const b of s.balls) { low = Math.min(low, b.z); out ||= b.x < 0 || b.x > W } }
    expect(out).toBe(true)
    expect(low < -40).toBe(true)
    expect(s.balls.length).toBe(0)
  }
})

test('falling snow whitens bare ground again, and stays a layer', async () => {
  const s = fresh()
  const start = mean(s)
  for (let i = 0; i < 6000; i++) step(s, 0.05)
  expect(mean(s) > start + 2).toBe(true)
  expect(mean(s) < 9).toBe(true)
  expect(Math.max(...s.depth) < 15).toBe(true) // a thin one
})
test('what is heaped up sinks back into the thin layer, and ploughed ground whitens again', async () => {
  const s = fresh()
  for (let i = 0; i < 2400; i++) step(s, 0.05)
  s.depth.fill(TOP, 500, 560)
  for (let i = 0; i < 6000; i++) step(s, 0.05)
  expect(Math.max(...s.depth) < 15).toBe(true)
  hover(s, 300, 420)
  hoverEnd(s)
  const bare = Math.min(...s.depth.slice(300, 400))
  for (let i = 0; i < 2400; i++) step(s, 0.05)
  expect(Math.min(...s.depth.slice(300, 400)) > bare + 1).toBe(true)
})

test('a pointer over the snow leaves it alone, and no flake is drawn on words', async () => {
  const s = fresh()
  hover(s, 200, 500, 60)
  expect([s.balls.length, s.ridge.mass]).toEqual([0, 0])
  const line = { x: 60, z: 50, w: 600, h: 20 }
  for (let i = 0; i < 600; i++) {
    step(s, 0.05)
    const hits = rectsOf(s, [line]).filter(r => r.x + r.w > line.x && r.x < line.x + line.w && H - r.y > line.z && H - r.y - r.h < line.z + line.h)
    expect(hits.length).toBe(0)
  }
})

test('everything drawn sits on the grid of Clawd\'s art pixel', async () => {
  const s = stack(18, 14, 10)
  hover(s, 100, 260)
  const offGrid = (r: Rect): boolean => [r.x, r.y, r.w, r.h].some(n => Math.abs(n % G) > 1e-9) || (r.kids ?? []).some(offGrid)
  expect(rectsOf(s).filter(offGrid).length).toBe(0)
})

test('a frame changes little, and every key is its own', async () => {
  const flat = (list: Rect[]) => new Map(list.flatMap(r => [r, ...(r.kids ?? []).map(k => ({ ...k, key: r.key + '/' + k.key }))]).map(r => [r.key, JSON.stringify({ ...r, kids: 0 })]))
  const s = stack(18, 14, 10)
  let last = flat(rectsOf(s))
  let changed = 0
  let most = 0
  for (let k = 0; k < 120; k++) {
    pointerHover(s, 100 + k * 3, H - 6)
    step(s, F)
    const list = rectsOf(s)
    expect(new Set(list.map(r => r.key)).size).toBe(list.length)
    const now = flat(list)
    for (const [key, v] of now) if (last.get(key) !== v) changed += 1
    most = Math.max(most, now.size)
    last = now
  }
  expect(changed / 120 < 70).toBe(true)
  expect(most < 600).toBe(true)
})

const SUMMER = Date.UTC(2026, 6, 10, 5)
const CHRISTMAS = Date.UTC(2026, 11, 24, 5)
const stand = (on: any, now: number) => {
  const kept: Record<string, any> = {}
  on('clock.now', () => ({ value: now }))
  on('store.get', (_$: any, e: any) => ({ value: kept[e.key] }))
  on('store.set', (_$: any, e: any) => { kept[e.key] = e.value; return { value: undefined } })
  return kept
}

const BAND = {
  plugin: 'clawd-buddy-gauges', component: 'BesidePrompt', requestId: 'beside',
  props: { maxColumns: 10, floatRows: 20, floatColumns: 122, isWorking: false, view: {} },
} as const

test('the snow floats over the message box width and takes a drag', async ($, on) => {
  stand(on, SUMMER)
  const off = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await off.find({ type: 'Client', key: 'snow' })).toBeUndefined()
  await off.unmount()
  await $.command.run({ command: 'clawd-snow-on', args: '' } as never)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const box = JSON.stringify(await ui.drawn())
  expect(box.includes('"anchor":"above"')).toBe(true)
  expect(box.includes('"width":110')).toBe(true)
  expect(box.includes('backgroundColor')).toBe(false)
  await ui.resize({ columns: 110, rows: 12, in: 'snow' })
  await ui.advance(500)
  const before = (await ui.findAll({ type: 'Box', in: 'snow' })).length
  expect(before > 30).toBe(true)
  await ui.pointer({ type: 'down', x: 20, y: 6, button: 'left', in: 'snow' })
  await ui.advance(100)
  await ui.pointer({ type: 'move', x: 40, y: 6, button: 'left', in: 'snow' })
  await ui.advance(800)
  await ui.pointer({ type: 'up', x: 40, y: 6, button: 'left', in: 'snow' })
  await ui.advance(500)
  expect((await ui.findAll({ type: 'Box', in: 'snow' })).length > 30).toBe(true)
  await ui.unmount()
})

test('trees give way to words, not to the panels the app paints over a backdrop', async ($, on) => {
  stand(on, CHRISTMAS)
  await $.command.run({ command: 'clawd-snow-on', args: '' } as never)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.resize({ columns: 122, rows: 12, in: 'snow' })
  await ui.resize({ columns: 122, rows: 12, in: 'trees' })
  const green = async () => (await ui.findAll({ type: 'Box', in: 'trees' })).filter(b => (b as any).props?.backgroundColor === '#264a3c').length
  const under = async (list: { x: number; y: number; columns: number; rows: number }[]) => {
    await ui.setBeneath(list.map(b => ({ ...b, kind: 'conversation' as const })), { in: 'trees' })
    // (it goes by the real clock: a tree takes a third of a second to go, two thirds to come back)
    for (let i = 0; i < 6; i++) {
      const t = Date.now()
      while (Date.now() - t < 80);
      await ui.advance(40)
    }
    return green()
  }
  const all = await under([])
  expect(all).toBeGreaterThan(8)
  // (and the field in front leaves them to it)
  expect((await ui.findAll({ type: 'Box', in: 'snow' })).filter(b => (b as any).props?.backgroundColor === '#264a3c').length).toBe(0)
  // a strip from end to end, and panels one under the other
  expect(await under([{ x: 0, y: 5, columns: 122, rows: 1.5 }])).toBe(all)
  expect(await under([3, 4.5, 6].map(y => ({ x: 8, y, columns: 100, rows: 1.2 })))).toBe(all)
  // two lines of words
  expect(await under([{ x: 8, y: 4, columns: 101.3, rows: 1.2 }, { x: 8, y: 5.5, columns: 97.8, rows: 1.2 }])).toBeLessThan(all / 2)
  await ui.unmount()
})

test('the sky draws flakes alone, with nothing painted behind them', async $ => {
  const ui = await $.ui.mount({
    plugin: 'clawd-buddy-gauges', component: 'Backdrop', requestId: 'backdrop', surface: 'desktop',
    props: { scene: 'snowfall', plugin: 'clawd-buddy-gauges', glass: { blur: 0, opacity: 0 } },
  } as never)
  const tree = JSON.stringify(await ui.drawn())
  expect(tree.includes('<svg')).toBe(true)
  expect(tree.includes('<rect')).toBe(false)
  await ui.unmount()
})

test('calendar: snow in December and January, unless told', () => {
  const on = (choice: string | undefined, month: number) => snowFor(choice, { month })
  expect([12, 1, 2, 7, 11].map(m => on(undefined, m))).toEqual([true, true, false, false, false])
  expect([on('auto', 12), on('on', 7), on('off', 12)]).toEqual([true, true, false])
  expect([[12, 24], [12, 27], [12, 31], [1, 1], [1, 2]].map(([month, day]) => eventFor({ year: month === 1 ? 2027 : 2026, month: month!, day: day! }))).toEqual(['noel', null, 'newyear', 'newyear', null])
})

test('/clawd snow and /clawd-snow: auto, on, off, and never a toggle of Clawd', async ($, on) => {
  const kept = stand(on, CHRISTMAS)
  const say = async (command: string, args = '') => ((await $.command.run({ command, args } as never)) as any)?.text
  const isShown = async () => {
    const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
    const drawn = !!(await ui.find({ type: 'Client', key: 'snow' }))
    await ui.unmount()
    return drawn
  }
  expect(await say('clawd-snow')).toBe('Snow follows the calendar.')
  expect(await isShown()).toBe(true)
  expect(await say('clawd', 'snow off')).toBe('The snow melted.')
  expect(await isShown()).toBe(false)
  expect(await say('clawd-snow-on')).toBe('Let it snow.')
  expect(await say('clawd-snow', 'reset')).toBe('Fresh snow.')
  expect(await isShown()).toBe(true)
  expect(kept.settings.isHidden).toBe(false)
  // hidden, Clawd takes the snow along
  await say('clawd-off')
  expect(await isShown()).toBe(false)
  await say('clawd-on')
  expect(await isShown()).toBe(true)
  expect(await say('clawd-snow', 'sideways')).toContain('auto (by the calendar)')
})

const propsOf = async ($: any) => {
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const props = ((await ui.find({ type: 'Client', key: 'snow' })) as any)?.props?.props
  await ui.unmount()
  return props
}

test('out of season /clawd-play brings snow that stays, and them with it', async ($, on) => {
  const kept = stand(on, SUMMER)
  const say = async (command: string) => ((await $.command.run({ command, args: '' } as never)) as any)?.text
  expect(await propsOf($)).toBeUndefined()
  expect(await say('clawd-play')).toBe('The small Clawds are out.')
  expect(kept.settings.snow).toBe('on')
  expect(await propsOf($)).toMatchObject({ isPlay: true })
  await say('clawd-snow-auto')
  expect(await propsOf($)).toBeUndefined()
})

test('small Clawds are out in it unless sent home, and a scene can be asked for', async ($, on) => {
  const kept = stand(on, CHRISTMAS)
  const say = async (command: string, args = '') => ((await $.command.run({ command, args } as never)) as any)?.text
  expect(await say('clawd-play-truck')).toContain('/clawd-snow-on first')
  await say('clawd-snow-on')
  expect((await propsOf($)).isPlay).toBe(true)
  expect(await say('clawd-play-truck')).toBe('The snowplough is on its way.')
  expect(await propsOf($)).toMatchObject({ show: 'truck', shown: 1 })
  expect(await say('clawd', 'play off')).toBe('The small Clawds went home.')
  expect((await propsOf($)).isPlay).toBe(false)
  expect(await say('clawd-play-fort')).toContain('/clawd-play-on first')
  expect(await say('clawd-play')).toBe('The small Clawds are out.')
  expect(await say('clawd-play', 'chess')).toContain('Play: on, off')
  expect(kept.settings.isHidden).toBe(false)
})

test('what Claude is at reaches them, and a tool\'s result is left as it was', async ($, on) => {
  stand(on, CHRISTMAS)
  let isError = false
  on('turn.start', (_: any, e: any) => ({ turnId: e.turnId }) as never)
  on('turn.complete', (_: any, e: any) => ({ text: e.answer }) as never)
  on('tool.call', () => ({ result: 'out', isError }) as never)
  await $.command.run({ command: 'clawd-snow-on', args: '' } as never)
  const seen = async () => { const p = await propsOf($); return [p.mood, p.cue, p.beat] }
  await $.turn.start({ turnId: 't' } as never)
  expect(await seen()).toEqual(['work', 'none', 0])
  isError = true
  expect(await $.tool.call({ tool: 'Bash', command: 'ls' } as never)).toEqual({ result: 'out', isError: true })
  expect(await seen()).toEqual(['work', 'fail', 1])
  await $.turn.complete({ turnId: 't', answer: 'Push it?', durationMs: 9000, reason: 'end_turn', isAborted: false } as never)
  expect(await seen()).toEqual(['ask', 'ask', 2])
})

test('sent home they leave the snow and what the person made', () => {
  const s = fresh()
  s.kids = createKids(s)
  put(s, 400, 15)
  callTruck(s)
  for (let i = 0; i < 90; i++) { stepKids(s, 1 / 30); step(s, 1 / 30) }
  sendHome(s)
  expect([s.kids.length, s.truck, s.worked, s.balls.length]).toEqual([0, null, null, 1])
  expect(isPlaying(s)).toBe(false)
  expect(rectsOf(s).some(r => /^(kid|truck)/.test(r.key))).toBe(false)
})

test('/clawd-play alone, with nothing on the band, brings the snow and the small Clawds back', async ($, on) => {
  const kept = stand(on, CHRISTMAS)
  const say = async (command: string) => ((await $.command.run({ command, args: '' } as never)) as any)?.text
  await say('clawd-snow-off')
  await say('clawd-play-off')
  expect(await propsOf($)).toBeUndefined()
  expect(await say('clawd-play')).toBe('The small Clawds are out.')
  expect(await propsOf($)).toMatchObject({ isPlay: true })
  expect([kept.settings.snow, kept.settings.isPlayOff]).toEqual(['auto', false])
  // and from there it is a switch
  expect(await say('clawd-play')).toBe('The small Clawds went home.')
  expect(await propsOf($)).toMatchObject({ isPlay: false })
  await say('clawd-snow-off')
  expect(await say('clawd-play-on')).toBe('The small Clawds are out.')
})
