import { expect, test } from 'claude-code/testing'

import { sectionsOf } from '../hooks/help'

const LIST = ['clawd', 'clawd-on', 'clawd-hat-santa', 'clawd-theme-classic', 'clawd-snow', 'clawd-snow-sky', 'clawd-remind', 'clawd-water-off', 'clawd-dance', 'clawdette', 'compact']
  .map(name => ({ name, description: `Clawd: does ${name}`, source: 'plugin' }))
const stand = (on: any) => {
  on('clock.now', () => ({ value: 0 }))
  on('store.get', () => ({ value: undefined }))
}
const PANE = {
  plugin: 'clawd-buddy-gauges', component: 'Pane', requestId: 'clawd-help', surface: 'desktop',
  props: { title: 'Clawd commands', isFocused: false, bodyColumns: 50, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

test('each command lands in its section, new ones too, and no other plugin\'s', () => {
  const got = Object.fromEntries(sectionsOf(LIST).map(s => [s.title, s.rows.map(r => r.name)]))
  expect(got).toEqual({
    'Show and hide': ['clawd', 'clawd-on'], Hats: ['clawd-hat-santa'], Themes: ['clawd-theme-classic'],
    Snow: ['clawd-snow', 'clawd-snow-sky'], Reminders: ['clawd-remind', 'clawd-water-off'], More: ['clawd-dance'],
  })
})

test('the panel runs a command, and writes one that takes minutes in the message box', async ($, on) => {
  const ran: string[] = []
  const filled: string[] = []
  const toasts: string[] = []
  let draft = ''
  on('command.list', () => ({ value: LIST }) as never)
  on('command.run', (_, e: any) => { ran.push(e.command); return { text: 'Done.' } })
  on('prompt.read', () => ({ value: { text: draft, cursor: 0 } }) as never)
  on('prompt.fill', (_, e: any) => { filled.push(e.text); return { isFilled: true } as never })
  on('ui.toast', (_, e: any) => { toasts.push(JSON.stringify(e)); return { value: undefined } as never })
  const ui = await $.ui.mount(PANE)
  expect(await ui.find({ type: 'Text', text: 'Snow' })).toBeDefined()
  await ui.press({ key: 'clawd-snow-sky' } as never)
  expect(ran).toEqual(['clawd-snow-sky'])
  await ui.press({ key: 'clawd-remind' } as never)
  expect(filled).toEqual(['/clawd-remind '])
  draft = 'half a message'
  await ui.press({ key: 'clawd-remind' } as never)
  expect(filled.length).toBe(1)
  expect(ran.length).toBe(1)
  await ui.unmount()
})

test('/clawd-help opens the panel, or prints the list where there is none', async ($, on) => {
  let isPlaced = true
  stand(on)
  on('command.list', () => ({ value: LIST }) as never)
  on('ui.open', () => ({ value: { isPlaced } }) as never)
  expect((await $.command.run({ command: 'clawd-help', args: '' } as never) as any).text).toContain('panel')
  isPlaced = false
  const { text } = await $.command.run({ command: 'clawd-help', args: '' } as never) as any
  expect(text).toContain('Snow\n  /clawd-snow  does clawd-snow')
})

test('the playground has a section of its own', async ($, on) => {
  stand(on)
  const list = ['clawd', 'clawd-play', 'clawd-play-truck', 'clawd-new'].map(name => ({ name, description: `Clawd: does ${name}` }))
  on('command.list', () => ({ value: list }) as never)
  on('ui.open', () => ({ value: { isPlaced: false } }) as never)
  const { text } = await $.command.run({ command: 'clawd-help', args: '' } as never) as any
  expect(text).toContain('Playground\n  /clawd-play  does clawd-play\n  /clawd-play-truck  does clawd-play-truck')
  expect(text).toContain('More\n  /clawd-new')
})
