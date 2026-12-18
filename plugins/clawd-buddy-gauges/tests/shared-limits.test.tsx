import { expect, test } from 'claude-code/testing'

const NOW = 1_763_550_000_000
const mount = ($: any) => $.ui.mount({ plugin: 'clawd-buddy-gauges', surface: 'desktop', component: 'AbovePrompt', props: { bodyColumns: 120, maxRows: 20 } })
const meters = async (ui: any) => String((await ui.findAll({ type: 'Svg' })).map((s: any) => s.props?.alt ?? '').join(' '))

test('limits: another session reported a newer reading, so the band shows it over this session\'s old one', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  const resetsAt = new Date(NOW + 80 * 60_000).toISOString()
  on('session.usage', () => ({
    value: { context: { tokens: 10_000, percent: 5, window: 200_000 }, rateLimits: [{ kind: 'five_hour', percentUsed: 10, resetsAt }] },
  }) as never)
  const store: Record<string, unknown> = { limits: { at: NOW - 5_000, limits: [{ kind: 'five_hour', pct: 100, resetsAt }] } }
  on('store.get', (_$, e: any) => ({ value: store[e.key] }) as never)
  on('store.set', (_$, e: any) => {
    store[e.key] = e.value
    return { value: undefined } as never
  })
  on('config.set', (_$, e: any) => ({ value: e.value }) as never)
  await $.config.set({ key: 'autoCompact', value: true } as never) // re-reads the usage
  const ui = await mount($)
  expect(await ui.find({ type: 'Text', text: 'Out of usage' })).toBeDefined()
  await ui.unmount()
})

test('ctx: an auto-compact re-reads the context at once', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  let tokens = 150_000
  on('session.usage', () => ({
    value: {
      context: {
        tokens, percent: Math.round(tokens / 2_000), window: 200_000,
        breakdown: { totalTokens: tokens, percentage: Math.round(tokens / 2_000), rawMaxTokens: 200_000, categories: [], isAutoCompactEnabled: false },
      },
      rateLimits: [],
    },
  }) as never)
  on('store.get', () => ({ value: undefined }) as never)
  on('store.set', () => ({ value: undefined }) as never)
  on('config.set', (_$, e: any) => ({ value: e.value }) as never)
  on('classic.PostCompact', () => ({}) as never)
  await $.config.set({ key: 'autoCompact', value: true } as never)
  const ui = await mount($)
  expect(await meters(ui)).toContain('CTX 150k')
  tokens = 12_000
  await ($ as any).classic.PostCompact({ trigger: 'auto', compact_summary: '' })
  await ($ as any).ui.invalidate?.('ui.render')
  expect(await meters(ui)).toContain('CTX 12k')
  await ui.unmount()
})
