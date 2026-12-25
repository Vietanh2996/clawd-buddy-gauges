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

test('a press in the panel does what the command does, and writes one that takes minutes in the message box', async ($, on) => {
  const others: string[] = []
  const filled: string[] = []
  const toasts: string[] = []
  const saved: any[] = []
  let draft = ''
  stand(on)
  on('store.set', (_, e: any) => { saved.push(e); return { value: undefined } as never })
  on('command.list', () => ({ value: [...LIST, { name: 'clawd-accounts', description: 'Clawd: accounts', source: 'plugin' }, { name: 'clawd-play-off', description: 'Clawd: home', source: 'plugin' }] }) as never)
  // the engine skips a mod's own hooks on a command it runs itself, so none of ours may go this way
  on('command.run', (_, e: any) => { others.push(e.command); return { text: 'From another mod.' } })
  on('prompt.read', () => ({ value: { text: draft, cursor: 0 } }) as never)
  on('prompt.fill', (_, e: any) => { filled.push(e.text); return { isFilled: true } as never })
  on('ui.toast', (_, e: any) => { toasts.push(JSON.stringify(e)); return { value: undefined } as never })
  const ui = await $.ui.mount(PANE)
  expect(await ui.find({ type: 'Text', text: 'Snow' })).toBeDefined()
  await ui.press({ key: 'clawd-play-off' } as never)
  expect(toasts.join()).toContain('The small Clawds went home.')
  expect(JSON.stringify(saved)).toContain('"isPlayOff":true')
  await ui.press({ key: 'clawd-hat-santa' } as never)
  expect(toasts.join()).toContain('Clawd wears the santa hat.')
  expect(others).toEqual([])
  // another mod's
  await ui.press({ key: 'clawd-dance' } as never)
  expect(others).toEqual(['clawd-dance'])
  await ui.press({ key: 'clawd-remind' } as never)
  expect(filled).toEqual(['/clawd-remind '])
  await ui.press({ key: 'clawd-accounts' } as never)
  expect(filled.pop()).toBe('/clawd-accounts ')
  draft = 'half a message'
  await ui.press({ key: 'clawd-remind' } as never)
  expect(filled.length).toBe(1)
  expect(others.length).toBe(1)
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
