import { expect, mock, test } from 'claude-code/testing'

const NOW = 1_763_550_000_000
const mount = ($: any) => $.ui.mount({ plugin: 'clawd-buddy-gauges', surface: 'desktop', component: 'AbovePrompt', props: { bodyColumns: 120, maxRows: 20 } })
const meters = async (ui: any) => String((await ui.findAll({ type: 'Svg' })).map((s: any) => s.props?.alt ?? '').join(' '))

test('limits: another session reported a newer reading, so the band shows it over this session\'s old one', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  const resetsAt = new Date(NOW + 80 * 60_000).toISOString()
  const week = new Date(NOW + 2 * 86_400_000).toISOString()
  on('session.usage', () => ({
    value: {
      context: { tokens: 10_000, percent: 5, window: 200_000 },
      rateLimits: [{ kind: 'five_hour', percentUsed: 10, resetsAt }, { kind: 'seven_day', percentUsed: 5, resetsAt: week }],
    },
  }) as never)
  const slot = Math.round(((NOW + 2 * 86_400_000) % (7 * 86_400_000)) / 600_000) % 1008
  const store: Record<string, unknown> = { [`limits:week:${slot}`]: { at: NOW - 5_000, limits: [{ kind: 'five_hour', pct: 100, resetsAt }] } }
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

// /compact's own events can read the context before the new window is in: the band keeps re-reading it after,
// from the breakdown, so the new figure shows within seconds and not only at the next response
test('ctx: a /compact read too early still shows the new window a few seconds later', async ($, on) => {
  const clock = mock.clock(on, { now: NOW })
  mock.store(on)
  let total = 150_000
  let tokens: number | undefined = 150_000
  on('session.usage', (_$, e: any) => ({
    value: {
      context: {
        tokens, percent: tokens === undefined ? undefined : Math.round(tokens / 2_000), window: 200_000,
        ...(e?.breakdown ? { breakdown: { totalTokens: total, percentage: Math.round(total / 2_000), rawMaxTokens: 200_000, categories: [], isAutoCompactEnabled: false } } : {}),
      },
      rateLimits: [],
    },
  }) as never)
  on('config.set', (_$, e: any) => ({ value: e.value }) as never)
  on('command.run', { command: 'compact' }, () => ({ text: 'Compacted' }) as never)
  on('process.run', () => ({ value: { code: 1, stdout: '', stderr: '' } }) as never)
  on('session.cwd', () => ({ value: '/tmp' }) as never)
  on('command.register', () => ({ value: undefined }) as never)
  on('session.start', () => ({ cwd: '/tmp' }) as never)
  await ($.session as unknown as { start: (a: unknown) => Promise<unknown> }).start({ cwd: '/tmp' })
  const ui = await mount($)
  expect(await meters(ui)).toContain('CTX 150k')
  // the command answered before the window was swapped: its own read still saw 150k
  await $.command.run({ command: 'compact', args: '' } as never)
  tokens = undefined
  total = 12_000
  await clock.advance(5_000)
  await ($ as any).ui.invalidate?.('ui.render')
  expect(await meters(ui)).toContain('CTX 12k')
  await ui.unmount()
})

// a store the hooks below read and write, seeded with what earlier versions and other sessions left
const storeOf = (on: any, seed: Record<string, unknown>) => {
  const store: Record<string, unknown> = { ...seed }
  on('store.get', (_$: any, e: any) => ({ value: store[e.key] }) as never)
  on('store.set', (_$: any, e: any) => {
    store[e.key] = e.value
    return { value: undefined } as never
  })
  on('store.keys', () => ({ value: Object.keys(store) }) as never)
  on('store.delete', (_$: any, e: any) => {
    delete store[e.key]
    return { value: undefined } as never
  })
  return store
}
const svgOf = async (ui: any) => {
  const svg: any = await ui.find({ type: 'Svg' })
  return String(svg?.props?.source ?? svg?.source ?? '')
}
const iso = (ms: number) => new Date(ms).toISOString()
const WEEK = 7 * 86_400_000
// a week slot as the mod keys it: where in the week the weekly window resets, to 10 minutes
const slotOf = (resetsAt: number) => Math.round((((resetsAt % WEEK) + WEEK) % WEEK) / 600_000) % (WEEK / 600_000)

test('accounts: told apart by their weekly reset; the band shows its own, the others sit in the tooltip and /clawd accounts', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  const weekA = NOW + 2 * 86_400_000 + 3_600_000 // this session's account
  const weekB = NOW + 2 * 86_400_000 // another's, an hour apart
  on('session.usage', () => ({
    value: {
      context: { tokens: 10_000, percent: 5, window: 200_000 },
      rateLimits: [{ kind: 'five_hour', percentUsed: 10 }, { kind: 'seven_day', percentUsed: 5, resetsAt: iso(weekA) }],
    },
  }) as never)
  const store = storeOf(on, {
    limits: { at: NOW - 1_000, limits: [] }, // what versions before stored: dropped at start
    'limits:f909069e': { at: NOW - 1_000, label: 'old@x.com', limits: [] },
    [`limits:week:${slotOf(weekA)}`]: { at: NOW - 5_000, limits: [{ kind: 'five_hour', pct: 100, resetsAt: iso(NOW + 80 * 60_000) }, { kind: 'seven_day', pct: 5, resetsAt: iso(weekA) }] },
    [`limits:week:${slotOf(weekB)}`]: {
      at: NOW - 3 * 3_600_000,
      limits: [{ kind: 'five_hour', pct: 100, resetsAt: iso(NOW - 60_000) }, { kind: 'seven_day', pct: 40, resetsAt: iso(weekB) }],
    },
    'account-names': { [slotOf(weekB)]: 'work' },
  })
  on('config.set', (_$, e: any) => ({ value: e.value }) as never)
  await $.config.set({ key: 'autoCompact', value: true } as never) // re-reads the usage
  expect(store.limits).toBeUndefined()
  expect(store['limits:f909069e']).toBeUndefined()
  const ui = await mount($)
  expect(await ui.find({ type: 'Text', text: 'Out of usage' })).toBeDefined()
  const svg = await svgOf(ui)
  expect(svg).toContain('work · 100% left (reset)')
  expect(svg).toContain('work · 60% left, resets in 2d 0h')
  await ui.unmount()

  const list: any = await $.command.run({ command: 'clawd', args: 'accounts' } as never)
  expect(list.text).toMatch(/1\. resets \w{3} \d\d:\d\d  ·  signed in here\n  5H  ░{12}    0% left · resets in 1h 20m/)
  expect(list.text).toContain('2. work  ·  read 3h 0m ago\n  5H  ████████████  100% left · reset passed\n  7D  ███████░░░░░   60% left · resets in 2d 0h')

  const named: any = await $.command.run({ command: 'clawd-accounts-name', args: '1 Personal Max' } as never)
  expect(named.text).toBe('Account 1 is Personal Max now.')
  expect((store['account-names'] as any)[slotOf(weekA)]).toBe('Personal Max')
  const again: any = await $.command.run({ command: 'clawd', args: 'accounts' } as never)
  expect(again.text).toContain('1. Personal Max  ·  signed in here')

  const forgot: any = await $.command.run({ command: 'clawd', args: 'accounts forget 2' } as never)
  expect(forgot.text).toContain('Forgot work')
  expect(store[`limits:week:${slotOf(weekB)}`]).toBeUndefined()
  expect((store['account-names'] as any)[slotOf(weekB)]).toBeUndefined()
})

test('accounts: a reading of another account moves the band to that account', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  const weekA = NOW + 86_400_000
  const weekB = NOW + 3 * 86_400_000
  let week = weekA
  on('session.usage', () => ({
    value: {
      context: { tokens: 10_000, percent: 5, window: 200_000 },
      rateLimits: [{ kind: 'five_hour', percentUsed: 10 }, { kind: 'seven_day', percentUsed: 5, resetsAt: iso(week) }],
    },
  }) as never)
  storeOf(on, {
    [`limits:week:${slotOf(weekA)}`]: { at: NOW - 5_000, limits: [{ kind: 'five_hour', pct: 0 }, { kind: 'seven_day', pct: 5, resetsAt: iso(weekA) }] },
    [`limits:week:${slotOf(weekB)}`]: { at: NOW - 5_000, limits: [{ kind: 'five_hour', pct: 100 }, { kind: 'seven_day', pct: 5, resetsAt: iso(weekB) }] },
  })
  on('config.set', (_$, e: any) => ({ value: e.value }) as never)
  await $.config.set({ key: 'autoCompact', value: true } as never)
  const before = await mount($)
  expect(await before.find({ type: 'Text', text: 'Out of usage' })).toBeUndefined()
  await before.unmount()
  week = weekB // signed in to the other account
  await $.config.set({ key: 'autoCompact', value: true } as never)
  const after = await mount($)
  expect(await after.find({ type: 'Text', text: 'Out of usage' })).toBeDefined()
  await after.unmount()
})
