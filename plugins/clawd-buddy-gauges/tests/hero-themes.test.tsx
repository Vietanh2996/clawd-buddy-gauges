import { expect, test } from 'claude-code/testing'
import { petAnim, petSvg, shufflePet, type Mood } from '../hooks/crew-pet'
import { ANIMATIONS, HERO_VARIANTS, H, PALETTE, VARIANTS, W, framesOf } from '../hooks/crew-sprites.js'

test('hero themes: each costume plays in its intended mood and fits the band', () => {
  let now = 1_000_000
  for (const theme of ['avengers', 'justice-league'] as const) {
    const roster = Object.entries(HERO_VARIANTS[theme])
    expect(roster).toHaveLength(theme === 'avengers' ? 10 : 6)
    for (const [mood, id] of roster) {
      if (!id) throw new Error(`Missing costume for ${theme} ${mood}`)
      now += 10_000
      expect(ANIMATIONS).toContain(id)
      expect(petAnim(mood as Mood, now, 'day', theme).anim).toBe(id)
      const { frames } = framesOf(id)
      expect(frames.every(grid => grid.length === W * H &&
        grid.every(pixel => pixel < PALETTE.length) && !grid.subarray(W * 18).some(Boolean))).toBe(true)
      expect(new Set(frames.map(frame => frame.join(','))).size).toBeGreaterThan(2)
      expect(framesOf(`${id}+santa`)).toBe(framesOf(id))
    }
  }
})

test('hero themes: switching applies immediately and clicking still changes the look', () => {
  const now = 2_000_000
  expect(petAnim('running', now, 'day', 'avengers').anim).toBe('running.iron-man')
  expect(petAnim('running', now, 'day', 'justice-league').anim).toBe('running.flash')
  const alternate = shufflePet(now + 1, 'justice-league')
  expect(alternate).not.toBe('running.flash')
  expect(petAnim('running', now + 1, 'day', 'justice-league').anim).toBe(alternate)
  expect((VARIANTS.running ?? []).map(([id]) => id)).toContain(petAnim('running', now + 2).anim)
  expect((VARIANTS.typing ?? []).map(([id]) => id)).toContain(petAnim('typing', now + 3, 'day', 'avengers').anim)
})

test('hero themes: slash commands persist the selection and render on desktop and VS Code', async ($, on) => {
  on('clock.now', () => ({ value: 1_000 }))
  const store: Record<string, unknown> = {}
  on('store.get', (_$, e) => ({ value: store[e.key] }) as never)
  on('store.set', (_$, e) => {
    store[e.key] = e.value
    return { value: undefined } as never
  })
  const run = (command: string, args: string) => $.command.run({ command, args } as never)
  const mount = (surface: 'desktop' | 'vscode') => $.ui.mount({
    plugin: 'clawd-buddy-gauges', surface, component: 'AbovePrompt',
    props: { bodyColumns: 120, maxRows: 20 } as never,
  })

  expect((await run('clawd', 'theme avengers'))?.text).toBe('Clawd wears the Avengers looks.')
  expect(Object.values(store)).toContainEqual({ isHidden: false, theme: 'avengers' })
  const desktop = await mount('desktop')
  const client = await desktop.find({ type: 'Client', key: 'pet' }) as unknown as { props: { props: { anim: string } } }
  expect(client.props.props.anim.split('+')[0]).toBe('idle.iron-man-coffee')
  await desktop.unmount()

  expect((await run('clawd-theme-justice-league', ''))?.text).toBe('Clawd wears the Justice League looks.')
  expect((await run('clawd', 'theme unknown'))?.text).toBe('Themes: classic, avengers, or justice-league.')
  expect(Object.values(store)).toContainEqual({ isHidden: false, theme: 'justice-league' })
  const vscode = await mount('vscode')
  const svg = (await vscode.findAll({ type: 'Svg' })).find(node => String(node.props.alt).startsWith('Clawd:'))
  expect(svg?.props.source).toBe(petSvg('idle.superman-cape'))
  await vscode.unmount()

  expect((await run('clawd', 'theme classic'))?.text).toBe('Clawd wears the Classic looks.')
})
