import { expect, test } from 'claude-code/testing'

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
  await ui.unmount()
  await $.command.run({ command: 'clawd', args: 'off' } as never)
  expect(await hasPet($, beside())).toBe(false)
})
