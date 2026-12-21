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

test('accounts: the band shows its own account\'s reading, and the other accounts sit in the tooltip and /clawd accounts', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('session.usage', () => ({ value: { context: { tokens: 10_000, percent: 5, window: 200_000 }, rateLimits: [{ kind: 'five_hour', percentUsed: 10 }] } }) as never)
  on('session.identity', () => ({ value: { kind: 'claude.ai', accountId: 'acc-a', email: 'a@x.com', isVerified: true } }) as never)
  const store = storeOf(on, {
    limits: { at: NOW - 1_000, limits: [{ kind: 'five_hour', pct: 0 }] }, // the old shared key: another account's, maybe
    'limits:acc-a': { at: NOW - 5_000, label: 'a@x.com', limits: [{ kind: 'five_hour', pct: 100, resetsAt: new Date(NOW + 80 * 60_000).toISOString() }] },
    'limits:acc-b': {
      at: NOW - 3 * 3_600_000, label: 'b@x.com',
      limits: [
        { kind: 'five_hour', pct: 100, resetsAt: new Date(NOW - 60_000).toISOString() },
        { kind: 'seven_day', pct: 40, resetsAt: new Date(NOW + 2 * 86_400_000).toISOString() },
      ],
    },
  })
  on('config.set', (_$, e: any) => ({ value: e.value }) as never)
  await $.config.set({ key: 'autoCompact', value: true } as never)
  const ui = await mount($)
  expect(await ui.find({ type: 'Text', text: 'Out of usage' })).toBeDefined()
  const svg = await svgOf(ui)
  expect(svg).toContain('b@x.com · 100% left (reset)')
  expect(svg).toContain('b@x.com · 60% left, resets in 2d 0h')
  expect(svg).not.toContain('a@x.com ·')
  await ui.unmount()

  const list: any = await $.command.run({ command: 'clawd', args: 'accounts' } as never)
  expect(list.text).toContain('1. a@x.com  ·  signed in here\n  5H  ░░░░░░░░░░░░    0% left · resets in 1h 20m\n  7D  ············     —')
  expect(list.text).toContain('2. b@x.com  ·  read 3h 0m ago\n  5H  ████████████  100% left · reset passed\n  7D  ███████░░░░░   60% left · resets in 2d 0h')
  const forgot: any = await $.command.run({ command: 'clawd-accounts', args: 'forget 2' } as never)
  expect(forgot.text).toContain('Forgot b@x.com')
  expect(store['limits:acc-b']).toBeUndefined()
})

test('accounts: where privacy refuses the identity, the login record names the account', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('session.usage', () => ({ value: { context: { tokens: 10_000, percent: 5, window: 200_000 }, rateLimits: [{ kind: 'five_hour', percentUsed: 10 }] } }) as never)
  on('session.identity', () => ({ value: { deny: 'privacy' } }) as never)
  on('env.get', (_$, e: any) => ({ value: e.name === 'HOME' ? '/home/t' : undefined }) as never)
  on('fs.stat', () => ({ value: { kind: 'file', size: 10, mtimeMs: 1, isLink: false } }) as never)
  on('fs.read', (_$, e: any) => ({ value: e.path === '/home/t/.claude.json' ? JSON.stringify({ oauthAccount: { accountUuid: 'acc-c', emailAddress: 'c@x.com' } }) : '' }) as never)
  storeOf(on, { 'limits:acc-c': { at: NOW - 5_000, label: 'c@x.com', limits: [{ kind: 'five_hour', pct: 100 }] } })
  on('config.set', (_$, e: any) => ({ value: e.value }) as never)
  await $.config.set({ key: 'autoCompact', value: true } as never)
  const ui = await mount($)
  expect(await ui.find({ type: 'Text', text: 'Out of usage' })).toBeDefined()
  await ui.unmount()
})

test('accounts: the desktop signed in to another account than the login record names: the context email wins', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('session.usage', () => ({ value: { context: { tokens: 10_000, percent: 5, window: 200_000 }, rateLimits: [{ kind: 'five_hour', percentUsed: 10 }] } }) as never)
  on('session.identity', () => ({ value: { deny: 'privacy' } }) as never)
  on('env.get', (_$, e: any) => ({ value: e.name === 'HOME' ? '/home/t' : undefined }) as never)
  on('fs.stat', () => ({ value: { kind: 'file', size: 10, mtimeMs: 1, isLink: false } }) as never)
  on('fs.read', () => ({ value: JSON.stringify({ oauthAccount: { accountUuid: 'acc-a', emailAddress: 'a@x.com' } }) }) as never)
  storeOf(on, {
    'limits:acc-a': { at: NOW - 5_000, label: 'a@x.com', limits: [{ kind: 'five_hour', pct: 0 }] },
    'limits:email:b@x.com': { at: NOW - 5_000, label: 'b@x.com', limits: [{ kind: 'five_hour', pct: 100 }] },
  })
  on('config.set', (_$, e: any) => ({ value: e.value }) as never)
  on('prompt.context', (_$, e: any) => ({ blocks: e.blocks }) as never)
  await ($ as any).prompt.context({ blocks: [{ name: 'userEmail', text: "The user's email address is B@x.com. Use it only to identify the user." }] })
  await $.config.set({ key: 'autoCompact', value: true } as never)
  const ui = await mount($)
  expect(await ui.find({ type: 'Text', text: 'Out of usage' })).toBeDefined()
  const list: any = await $.command.run({ command: 'clawd', args: 'accounts' } as never)
  expect(list.text).toContain('b@x.com  ·  signed in here')
  await ui.unmount()
})
