import { expect, test } from 'claude-code/testing'

import { sectionsOf } from '../hooks/help'
import { CLAWD_SHORTCUTS } from '../hooks/register'
import { GAMES } from '../hooks/season'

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
    'Show and hide': ['clawd', 'clawd-on'], 'On the band': ['clawd-snow'], 'Winter (December, January)': ['clawd-snow-sky'],
    Hats: ['clawd-hat-santa'], Themes: ['clawd-theme-classic'], Reminders: ['clawd-remind', 'clawd-water-off'], More: ['clawd-dance'],
  })
})

test('the year is by season and holiday, what is on now first, and each scene is where it can be played', () => {
  const all = CLAWD_SHORTCUTS.map(c => ({ name: c.name, description: c.description }))
  const titles = (now?: any) => sectionsOf(all, now).map(s => s.title.replace(/ \(.*\)/, ''))
  expect(titles()).toEqual(['Show and hide', 'On the band', 'Winter', 'Christmas', 'New Year', 'Spring', 'Summer', 'Autumn', 'Hats', 'Themes', 'Reminders'])
  expect(titles({ season: 'winter', event: 'noel' }).slice(2, 6)).toEqual(['Christmas · now', 'Winter · now', 'New Year', 'Spring'])
  expect(titles({ season: 'summer', event: null }).slice(2, 5)).toEqual(['Summer · now', 'Autumn', 'Winter'])
  const sections = sectionsOf(all)
  // none is left out
  expect(new Set(sections.flatMap(s => s.rows.map(r => r.name))).size).toBe(all.length)
  for (const season of ['spring', 'summer', 'autumn'] as const) {
    const rows = sections.find(s => s.title.toLowerCase().startsWith(season))!.rows.map(r => r.name)
    expect(rows[0]).toBe(`clawd-scene-${season}`)
    for (const game of GAMES[season]) expect(rows).toContain(`clawd-play-${game}`)
  }
})

test('a press in the panel does what the command does, and writes one that takes minutes in the message box', async ($, on) => {
  const others: string[] = []
  const filled: string[] = []
  const toasts: string[] = []
  const saved: any[] = []
  let draft = ''
  stand(on)
  on('store.set', (_, e: any) => { saved.push(e); return { value: undefined } as never })
  on('command.list', () => ({ value: [...LIST, { name: 'clawd-play-off', description: 'Clawd: home', source: 'plugin' }] }) as never)
  // the engine skips a mod's own hooks on a command it runs itself, so none of ours may go this way
  on('command.run', (_, e: any) => { others.push(e.command); return { text: 'From another mod.' } })
  on('prompt.read', () => ({ value: { text: draft, cursor: 0 } }) as never)
  on('prompt.fill', (_, e: any) => { filled.push(e.text); return { isFilled: true } as never })
  on('ui.toast', (_, e: any) => { toasts.push(JSON.stringify(e)); return { value: undefined } as never })
  const ui = await $.ui.mount(PANE)
  // folded, but for how to fill an empty band
  expect(await ui.find({ key: 'clawd-hat-santa' } as never)).toBeUndefined()
  for (const id of ['Hats', 'More', 'Reminders']) await ui.press({ key: `fold ${id}` } as never)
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
  expect(text).toContain('On the band\n  /clawd-snow  does clawd-snow')
})

test('the text goes by what is on the band, and a scene of two seasons has two buttons', async ($, on) => {
  on('clock.now', () => ({ value: Date.UTC(2026, 11, 25, 5) }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }) as never)
  const list = CLAWD_SHORTCUTS.map(c => ({ name: c.name, description: c.description }))
  on('command.list', () => ({ value: [...list, { name: 'clawd-new', description: 'Clawd: new' }] }) as never)
  on('ui.open', () => ({ value: { isPlaced: false } }) as never)
  const say = async (command: string) => (await $.command.run({ command, args: '' } as never) as any).text
  await say('clawd-scene-auto')
  const text = await say('clawd-help')
  expect(text).toContain('Christmas (20 to 26 December) · now\n  /clawd-play-tree')
  expect(text).toContain('More\n  /clawd-new')
  await say('clawd-scene-summer')
  expect(await say('clawd-help')).toContain('Summer (May to August) · now\n  /clawd-scene-summer')
  const ui = await $.ui.mount(PANE)
  // summer alone is unfolded; it folds, and stays so
  expect(await ui.find({ key: 'clawd-play-castle' } as never)).toBeDefined()
  expect(await ui.find({ key: 'clawd-play-tree' } as never)).toBeUndefined()
  const summer = 'fold Summer (May to August)'
  await ui.press({ key: summer } as never)
  expect(await ui.find({ key: 'clawd-play-castle' } as never)).toBeUndefined()
  await ui.press({ key: summer } as never)
  await ui.press({ key: 'fold Autumn (September to November)' } as never)
  const keys = (await ui.findAll({ type: 'Button' }) as any[]).map(b => b.key ?? b.props?.key)
  expect(new Set(keys).size).toBe(keys.length)
  await ui.unmount()
})
