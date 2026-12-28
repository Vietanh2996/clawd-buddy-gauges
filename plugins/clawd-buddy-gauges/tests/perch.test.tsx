import { expect, test } from 'claude-code/testing'

import { NARROW } from '../hooks/crew-pet'
import { register } from '../hooks/register'
import { PALETTE, VARIANTS, W, framesOf, roomyFramesOf } from '../hooks/crew-sprites.js'

const NOW = Date.UTC(2026, 6, 10, 5)
const ABOVE = { plugin: 'clawd-buddy-gauges', surface: 'desktop', component: 'AbovePrompt', props: { bodyColumns: 120, maxRows: 20 } } as any
const beside = (props = {}) => ({
  plugin: 'clawd-buddy-gauges', surface: 'desktop', component: 'BesidePrompt', requestId: 'beside',
  props: { maxColumns: 10, floatRows: 20, floatColumns: 122, isWorking: false, view: {}, ...props },
}) as any
const setUp = (on: any) => {
  const kept: Record<string, any> = {}
  on('clock.now', () => ({ value: NOW }))
  on('store.get', (_$: any, e: any) => ({ value: kept[e.key] }))
  on('store.set', (_$: any, e: any) => { kept[e.key] = e.value; return { value: undefined } })
}
const hasPet = async ($: any, at: any) => {
  const ui = await $.ui.mount(at)
  const pet = await ui.find({ type: 'Client', key: 'pet' })
  await ui.unmount()
  return !!pet
}

test('perch: the pet stands on the band, not in it, and a click there changes its look', async ($, on) => {
  setUp(on)
  expect(await hasPet($, ABOVE)).toBe(true) // the app has not asked for the cell yet
  const ui: any = await $.ui.mount(beside())
  const before = (await ui.find({ type: 'Client', key: 'pet' })).props.props.anim
  expect(JSON.stringify(await ui.drawn())).toContain('"anchor":"above"')
  await ui.pointer({ in: 'pet', type: 'down', x: 2, y: 1, button: 'left' })
  await ui.unmount()
  const again: any = await $.ui.mount(beside())
  expect((await again.find({ type: 'Client', key: 'pet' })).props.props.anim).not.toBe(before)
  await again.unmount()
  expect(await hasPet($, ABOVE)).toBe(false)
})

test('perch: with no room over the band the pet is back in it', async ($, on) => {
  setUp(on)
  expect(await hasPet($, beside())).toBe(true)
  expect(await hasPet($, beside({ floatRows: 1 }))).toBe(false)
  expect(await hasPet($, ABOVE)).toBe(true)
})

test('perch: /clawd off takes it away, and it shares the edge with the snow', async ($, on) => {
  setUp(on)
  await $.command.run({ command: 'clawd-snow-on', args: '' } as never)
  const ui = await $.ui.mount(beside())
  expect(await ui.find({ type: 'Client', key: 'snow' })).toBeDefined()
  expect(await ui.find({ type: 'Client', key: 'pet' })).toBeDefined()
  // and the small Clawds in it keep clear of him, whatever he is at
  const { keep } = ((await ui.find({ type: 'Client', key: 'snow' })) as any).props.props
  for (const [anim] of (Object.values(VARIANTS) as [string, string][][]).flat()) {
    const { left } = roomyFramesOf(anim)
    expect(keep > 3 + (W + left) * 0.3125 * (NARROW.has(anim) ? 1.2 : 1)).toBe(true)
  }
  await ui.unmount()
  await $.command.run({ command: 'clawd', args: 'off' } as never)
  expect(await hasPet($, beside())).toBe(false)
})

test('perch: a look on the narrow body is drawn larger, and each look has all the room it draws in', async ($, on) => {
  const looks = (Object.values(VARIANTS) as [string, string][][]).flat().map(([anim]) => anim)
  for (const anim of NARROW) expect(looks).toContain(anim)
  setUp(on)
  const seen = new Map<string, { px: number; width: number }>()
  // while Claude reads, clicks go through all the reading looks: one of them is narrow
  on('tool.call', { tool: 'Read' }, async () => {
    for (let i = 0; i < 8; i++) {
      const ui: any = await $.ui.mount(beside())
      const { props, width } = (await ui.find({ type: 'Client', key: 'pet' })).props
      seen.set(props.anim, { px: props.px, width })
      await ui.pointer({ in: 'pet', type: 'down', x: 2, y: 1, button: 'left' })
      await ui.unmount()
    }
    return { result: 'ok' } as never
  })
  await $.tool.call({ tool: 'Read', file_path: '/tmp/a.ts' } as never)
  expect([...seen.keys()]).toContain('reading.recipe')
  expect(seen.size > 2).toBe(true)
  for (const [anim, { px, width }] of seen) expect(Math.abs(width - roomyFramesOf(anim).w * px) < 1e-9).toBe(true)
  // in CSS px, whole on a Retina screen
  for (const [anim, { px }] of seen) expect(Math.round(px * 80) / 10).toBe(NARROW.has(anim) ? 3 : 2.5)
})

test('perch: what a look draws past its frame is kept, and the frame itself is unchanged in it', () => {
  const ink = (g: Uint8Array) => g.reduce((n, c) => n + (c ? 1 : 0), 0)
  // the sign he holds up, the row of small ones at his feet, and the tip of a hat
  expect(roomyFramesOf('waiting.sign').top).toBe(3)
  expect(roomyFramesOf('rallying.line').left).toBe(7)
  for (const anim of ['waiting.sign', 'rallying.line', 'idle', 'idle.kickflip', 'rallying+santa', 'running.treadmill']) {
    const { frames, left, right, top, w, h } = roomyFramesOf(anim)
    expect(w).toBe(left + W + right)
    framesOf(anim).frames.forEach((g, i) => {
      for (let y = 0; y < 18; y++) expect([...frames[i]!.subarray((y + top) * w + left, (y + top) * w + left + W)]).toEqual([...g.subarray(y * W, (y + 1) * W)])
      expect(frames[i]!.length).toBe(w * h)
      expect(ink(frames[i]!) >= ink(g.subarray(0, 18 * W))).toBe(true)
    })
  }
  // trees going by on the street end with the street: past it there is only his own arm
  const street = roomyFramesOf('idle.kickflip')
  const past = new Set(street.frames.flatMap(g => [...g].filter((c, i) => c && (i % street.w < street.left || i % street.w >= street.left + W))))
  expect([...past].every(c => PALETTE[c] === '#D97757' || PALETTE[c] === '#B4583A')).toBe(true)
  // none reaches past the band's end
  for (const [anim] of (Object.values(VARIANTS) as [string, string][][]).flat()) expect(roomyFramesOf(`${anim}+santa`).right * 0.3125 <= 4).toBe(true)
})

// a test cannot make the app report a fault, so the module's own hooks are called with a stand-in for $
test('snow: when its Client fails it is left out, the pet stays, and it is tried again later', async () => {
  const hooks: { event: string; at: any; run: any }[] = []
  register(((event: string, at: any, run: any) => { hooks.push(run ? { event, at, run } : { event, at: {}, run: at }) }) as any)
  const hook = (event: string, component?: string) => hooks.find(h => h.event === event && h.at.component === component)!.run
  let now = NOW
  const state = new Map<string, any>([['snow', { isOn: true, reset: 0 }]])
  const slot = (ref: any) => ref?.key ?? ref?.ref?.key
  const $ = {
    clock: { now: async () => now },
    state: {
      get: async (ref: any) => ({ value: state.get(slot(ref)) }),
      set: async (ref: any, value: any) => { state.set(slot(ref), value); return { isSet: true } },
    },
    ui: { resolve: () => ({ Box: 'Box', Client: 'Client', Text: 'Text' }) },
  } as any
  const has = async (key: string) => JSON.stringify(await hook('ui.render', 'BesidePrompt')($, beside(), () => null)).includes(`"${key}"`)
  expect(await has('snow')).toBe(true)
  await hook('ui.fault')($, { component: 'BesidePrompt', element: 'snow' }, () => undefined)
  expect(await has('snow')).toBe(false)
  expect(await has('pet')).toBe(true)
  now += 61_000
  expect(await has('snow')).toBe(true)
})
