import { atom, read, update } from 'claude-code'
import type { Elements, EngineInterface, Register } from 'claude-code'

import type { Base, BaseKind, BranchMenu, HelpFolds, PetSnow, PetTheme, Reaction, ReactionKind, Settings, Snow, SnowCue, SnowScene, ToolsToday } from '../types'
import { HAT_NAMES, SNOW_CHOICES, eventFor, hatFor, holidayHat, isNight, snowFor } from './calendar'
import { HERO_LOOKS, PET_ASPECT, dayPartOf, inSnow, onTheMove, moodForTool, petAnim, petRoom, petScale, petSvg, setSeason, shufflePet, type Mood } from './crew-pet'
import { burnOf, k, limitBar, metersSvg, span, type Info, type Sample } from './meters'
import { SKY } from './snow-sky'
import { endOf } from './snow-mood'
import { lookArt, timesOf } from './look-art'
import { playArt } from './play-art'
import { bitOf } from './snow-bits'
import { isPlayful, stanceOf, type Stance } from './snow-big'
import { asText, isWritten, sectionsOf, takesMinutes } from './help'

// ---------------------------------------------------------------- state

const base = atom({ plugin: 'clawd-buddy-gauges', key: 'base' } as const, {
  kind: 'idle',
  since: 0,
  line: '',
  detail: '',
} as Base)
const reaction = atom({ plugin: 'clawd-buddy-gauges', key: 'reaction' } as const, null as Reaction | null)
const settings = atom({ plugin: 'clawd-buddy-gauges', key: 'settings' } as const, {
  isHidden: false,
} as Settings)
// bumped when what the band shows changes: the band redraws on this, not on every tick
const deskTick = atom({ plugin: 'clawd-buddy-gauges', key: 'deskTick' } as const, 0)
const toolsToday = atom({ plugin: 'clawd-buddy-gauges', key: 'toolsToday' } as const, {
  date: '',
  count: 0,
} as ToolsToday)
// the branch list under the band, open while it holds the branches; null: closed
const branchMenu = atom({ plugin: 'clawd-buddy-gauges', key: 'branchMenu' } as const, null as BranchMenu | null)
const snow = atom({ plugin: 'clawd-buddy-gauges', key: 'snow' } as const, { isOn: false, reset: 0 } as Snow)
const helpFolds = atom({ plugin: 'clawd-buddy-gauges', key: 'helpFolds' } as const, {} as HelpFolds)
const snowCue = atom({ plugin: 'clawd-buddy-gauges', key: 'snowCue' } as const, { mood: 'idle', cue: 'none', beat: 0 } as SnowCue)
const petSnow = atom({ plugin: 'clawd-buddy-gauges', key: 'petSnow' } as const, { snow: 0, deed: 'shake', deeds: 0, mode: 'look' } as PetSnow)

type Dollar = EngineInterface

// The Compact button's press. One function for the session's life: the band redraws whenever its text changes,
// and a fresh closure each time made the desktop rebuild the button (hover flicker, presses lost between frames).
// refreshed at every render, so it works after a hot reload too (no session.start runs then)
// what the last press came to, shown on the status line for a while: the press is felt even when nothing else shows
let compactNote: { text: string; at: number } | null = null
const noteCompact = (text: string) => {
  compactNote = { text: text.replace(/^clawd-buddy-gauges: /, ''), at: Date.now() }
}
// The press itself is taken at `ui.press` (below), which holds a live $ whatever the band redrew since; the
// Button's own onPress is the fallback that never runs while that hook takes it.
const pressCompact = () => noteCompact('compact: press not handled')
const pressBranch = () => undefined
const pressClear = () => noteCompact('clear: press not handled')
const CLEAR_ICON = '⌫'

// Git branches, two levels: the ⎇ button by Compact opens a row of the git repos in the session's folder (itself
// and those under it, 4 levels down), each with the branch it is on; a repo opens a row of its local branches (latest
// first, the current one marked), and a branch switches that repo to it, unless its tracked files have changes,
// which would ride along or block the switch. With one repo alone the first row is skipped.
const BRANCH_ICON = '⎇'
const BRANCH_MAX = 12
const REPO_MAX = 20
const PRUNE = ['node_modules', '.venv', 'venv', 'dist', 'build', 'Pods', '.next', 'Library', '_archive', 'Archived']
let repos: string[] = [] // relative to the session's folder, '.' the folder itself, which comes first
const git = ($: Dollar, dir: string, ...args: string[]) => $.process.run(['git', '-C', dir, ...args], { timeoutMs: 10_000 })
async function findRepos($: Dollar) {
  try {
    const prune = PRUNE.flatMap((n, k) => (k ? ['-o', '-name', n] : ['-name', n]))
    const r = await $.process.run(['find', '.', '-maxdepth', '4', '(', ...prune, ')', '-prune', '-o', '-name', '.git', '-print', '-prune'], { timeoutMs: 5_000 })
    const found = r.stdout.split('\n').filter(Boolean).map(x => x.replace(/\/?\.git$/, '').replace(/^\.\//, '') || '.')
    // a session in a repo's subfolder has no .git of its own, yet is in that repo
    if (!found.includes('.') && (await git($, '.', 'rev-parse', '--is-inside-work-tree')).stdout.trim() === 'true') found.push('.')
    repos = [...new Set(found)].sort((a, b) => (a === '.' ? -1 : b === '.' ? 1 : a.localeCompare(b))).slice(0, REPO_MAX)
  } catch {
    // keep the last list
  }
}
const repoName = async ($: Dollar, dir: string) =>
  dir === '.' ? ((await $.session.cwd().catch(() => '.')).split('/').filter(Boolean).pop() ?? '.') : dir
async function folderMenu($: Dollar): Promise<BranchMenu> {
  const items = await Promise.all(repos.map(async dir => {
    const on = (await git($, dir, 'branch', '--show-current').catch(() => null))?.stdout.trim() || 'detached'
    return { key: `repo:${dir}`, label: `${await repoName($, dir)} · ${on}`, isCurrent: false }
  }))
  return { dir: null, current: '', items }
}
async function branchList($: Dollar, dir: string, hasBack: boolean): Promise<BranchMenu | null> {
  const r = await git($, dir, 'branch', '--sort=-committerdate', '--format=%(refname:short)')
  if (r.exitCode !== 0) return null
  const current = (await git($, dir, 'branch', '--show-current')).stdout.trim()
  const list = r.stdout.split('\n').map(x => x.trim()).filter(Boolean).slice(0, BRANCH_MAX)
  if (current && !list.includes(current)) list.unshift(current)
  const back = hasBack ? [{ key: 'branch-back', label: `← ${await repoName($, dir)}`, isCurrent: false }] : []
  return { dir, current, items: [...back, ...list.map(b => ({ key: `branch:${b}`, label: b, isCurrent: b === current }))] }
}
// switching with unsaved edits: they are stashed under the branch they belong to and come back when that branch does
const STASH_TAG = 'clawd-branch:'
const plural = (n: number) => `${n} file${n === 1 ? '' : 's'}`
async function branchStash($: Dollar, dir: string, branch: string): Promise<string | null> {
  const r = await git($, dir, 'stash', 'list', '--format=%gd%x09%gs')
  // newest first; the subject reads "On <branch>: clawd-branch:<branch>"
  const hit = r.stdout.split('\n').find(l => l.endsWith(`: ${STASH_TAG}${branch}`))
  return hit ? hit.split('\t')[0]! : null
}
async function stashFiles($: Dollar, dir: string, ref: string) {
  return (await git($, dir, 'stash', 'show', '--name-only', ref)).stdout.split('\n').filter(Boolean).length
}
// stash what is unsaved on `from`, switch, and bring back what `to` had stashed; the toast says what moved
async function switchKeeping($: Dollar, dir: string, from: string, to: string, dirty: number): Promise<{ ok: boolean; text: string }> {
  const fail = (text: string) => ({ ok: false, text })
  if (dirty && !from) return fail(`${plural(dirty)} uncommitted on a detached HEAD: commit or stash before switching to ${to}`)
  const notes: string[] = []
  if (dirty) {
    const s = await git($, dir, 'stash', 'push', '-m', `${STASH_TAG}${from}`)
    if (s.exitCode !== 0) return fail(`could not stash ${from}'s edits: ${(s.stderr.trim().split('\n').pop() ?? '').slice(0, 100)}`)
    notes.push(`stashed ${plural(dirty)} of ${from}`)
  }
  const r = await git($, dir, 'switch', to)
  if (r.exitCode !== 0) {
    const why = (r.stderr.trim().split('\n').pop() ?? '').slice(0, 100)
    if (dirty) {
      const mine = await branchStash($, dir, from)
      if (mine && (await git($, dir, 'stash', 'pop', mine)).exitCode === 0) return fail(`git switch ${to} failed, ${from}'s edits put back: ${why}`)
      return fail(`git switch ${to} failed, ${from}'s edits are in git stash: ${why}`)
    }
    return fail(`git switch ${to} failed: ${why}`)
  }
  const back = await branchStash($, dir, to)
  if (back) {
    const n = await stashFiles($, dir, back)
    // apply, then drop only when it went in clean, so a clash never loses the stash
    const a = await git($, dir, 'stash', 'apply', back)
    if (a.exitCode === 0) {
      await git($, dir, 'stash', 'drop', back)
      notes.push(`brought back ${plural(n)} of ${to}`)
    } else {
      notes.push(`${to}'s ${plural(n)} stay in git stash (${back}): they clash with the files here`)
    }
  }
  return { ok: true, text: `${await repoName($, dir)} is on ${to} now${notes.length ? ` · ${notes.join(' · ')}` : ''}` }
}
// the meters' label grey, shared by the status line's detail so the two rows read as one (light and dark alike)
const LABEL = '#8a8984'

// ---------------------------------------------------------------- meters (from clawd-bar)

const PET_H = 36
const PET_W = Math.round(PET_H * PET_ASPECT)
const PET_PX = PET_H / 18 / 8 // one art pixel in columns, as the pet's Client counts
const PET_COLUMNS = PET_PX * 24
const PET_ROWS = PET_H / 16
const PERCH_H = 45 // on the band's edge, with no row to fit in, the pet is drawn a quarter larger
const PERCH_PX = PERCH_H / 18 / 8
// each look has the room it draws in and no more, as the snow under it takes no drag; Clawd himself stays where he is
const perchOf = (anim: string) => {
  const px = PERCH_PX * petScale(anim)
  const { w, h, right } = petRoom(anim)
  return { px, width: w * px, height: (h * px) / 2, right: PERCH_RIGHT - right * px }
}
const METER_H = 28 // room above the CTX number for the +12k that floats up
let info: Info = { ctx: null, limits: [], burn: null, working: false, waiting: false, nudge: null, turnAt: 0, endAt: null, lastMs: null, flash: null }
let samples: Sample[] = [] // the 5-hour window's readings, for its pace
let windowSeen = ''
let ctxShown: number | null = null // the context's tokens the last float-up was measured from
let runTokens = 0 // what the running turn has burned so far, summed per model call
let metersKey = ''
let metersMarkup = ''
let isReplying = false // the main loop's model is streaming its reply text (crew's 'responding')
let afterCompact = false // from a compaction until the next model response: usage().context.tokens is stale
// the compaction's own events may read the context before the new window is in (or with $ already spent), so the
// band keeps re-reading the /context breakdown for a while after it, light, from the 1 s tick
let compactPollUntil = 0
let compactReadAt = 0
const COMPACT_POLL_MS = 90_000
const COMPACT_READ_MS = 3_000
const markCompact = (now: number) => {
  afterCompact = true
  compactPollUntil = now + COMPACT_POLL_MS
}
let lastTokens: number | null = null // what the last turn burned: every request's input, cache and output
let cacheAt: number | null = null // when the main loop's last answered request was sent: its cache lifetime counts from here
let cacheTtlMs = 300_000 // that cache's lifetime: 1h or 5m as the last write said, kept when a request only read

// A desktop Client the app could not keep (its frame did not load in 10 s as the network dropped, or its code
// failed): the app unmounts it and it stays gone till a reload. Meanwhile the band draws it the VS Code way (the pet
// as an Svg, the cache as its expiry alone; the snow is just not there) and tries the Client again after a wait that
// doubles with each fault. One frame holds them all, so a computer too busy to draw for 2 s costs all of them at once
const CLIENT_RETRY_MS = 60_000
const CLIENT_RETRY_MAX_MS = 600_000
const SNOW_RETRY_MS = 15_000 // nothing stands in for the snow, so it is back sooner
const CLIENT_FAULT_FORGET_MS = 30 * 60_000 // a fault this long after the last one starts the waits over
const clientDown: Record<string, { at: number; tries: number }> = {}
function isClientDown(key: string, now: number) {
  const d = clientDown[key]
  return !!d && now - d.at < Math.min((key === 'snow' ? SNOW_RETRY_MS : CLIENT_RETRY_MS) * 2 ** (d.tries - 1), CLIENT_RETRY_MAX_MS)
}
function noteClientDown(key: string, now: number) {
  const d = clientDown[key]
  if (d && now - d.at < 1_000) return // the snow is two Clients, that fail together
  clientDown[key] = { at: now, tries: d && now - d.at < CLIENT_FAULT_FORGET_MS ? d.tries + 1 : 1 }
}

// The desktop's pet stands on the band's top edge, at its right, as the app's own Clawd does on the new-chat page: it
// floats from the cell beside the prompt. The band keeps it wherever that cell cannot: no room, an app that never asks
// for the cell, a Client that failed (a float holds no Svg), and while Claude asks the person something, as the app
// takes the cell away then
const PERCH_ROWS = 4
const PERCH_COLUMNS = 40
const PERCH_RIGHT = 4 // columns in from the message box's right edge
let hasPerch = false // the cell was asked for and has the room
const isPerched = (kind: BaseKind, now: number) => hasPerch && kind !== 'needs' && !isClientDown('pet', now)

// The limits, per account and shared between this machine's sessions. A session reads them only off its own API
// responses, so what another session spent showed here only once this one sent a request. Each fresh reading goes in
// the store under its account with when it came; every band shows the newest of its account, its own or another
// session's, and reads the store again every 10 s. The other accounts' last readings sit in the 5H and 7D tooltips
// and in /clawd accounts, to pick which account to sign in to when this one runs out.
// An account is told by its weekly window alone: each one resets at its own fixed time of the week, and the reading
// carries it. Nothing is asked or guessed (no email, no login record); /clawd accounts name gives it a name
const LIMITS_KEY = 'limits' // what versions before this one shared, every account in one: dropped at start
const ACCOUNT_PREFIX = 'limits:week:'
const NAMES_KEY = 'account-names' // week slot -> the name /clawd accounts name gave it
const LIMITS_READ_MS = 10_000
const OTHERS_READ_MS = 30_000
const WEEK_MS = 7 * 86_400_000
const SLOT_MS = 10 * 60_000
type LimitsMark = { at: number; limits: Info['limits'] }
type AccountRow = LimitsMark & { key: string; slot: number; label: string }
let accountKey: string | null = null // the account of this session's newest reading; null: none yet
let ownLimitsAt = 0 // when a response of this session last reported the limits; 0: none yet (a resumed session's are old)
let limitsAt = -1 // when the reading shown came
let limitsReadAt = 0
let othersReadAt = 0

// where the weekly window resets within the week, to 10 minutes: the account's mark. Undefined with no weekly window
export const weekSlot = (limits: Info['limits']) => {
  const at = Date.parse(limits.find(l => l.kind === 'seven_day')?.resetsAt ?? '')
  if (!Number.isFinite(at)) return undefined
  return Math.round((((at % WEEK_MS) + WEEK_MS) % WEEK_MS) / SLOT_MS) % (WEEK_MS / SLOT_MS)
}
const keyOf = (limits: Info['limits']) => {
  const slot = weekSlot(limits)
  return slot === undefined ? null : `${ACCOUNT_PREFIX}${slot}`
}
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
// an account with no name yet: when its week resets, in local time ("resets Sat 16:00")
const resetLabel = (limits: Info['limits']) => {
  const d = new Date(limits.find(l => l.kind === 'seven_day')?.resetsAt ?? '')
  return `resets ${DAYS[d.getDay()]} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// this session's reading came from another account than the last: what was shown was that one's
function useAccount(key: string) {
  if (key === accountKey) return
  accountKey = key
  limitsAt = -1
  limitsReadAt = 0
  othersReadAt = 0
  samples = []
  windowSeen = ''
  for (const kind of Object.keys(limitShown)) delete limitShown[kind]
  info = { ...info, limits: [], burn: null }
}

const readShared = async ($: Dollar) =>
  accountKey ? ((await $.store.get(accountKey).catch(() => undefined)) as LimitsMark | undefined) : undefined

// every account's last reading, this session's first, then by name
async function readAccounts($: Dollar): Promise<AccountRow[]> {
  const keys = (await $.store.keys().catch(() => [] as string[])).filter(key => key.startsWith(ACCOUNT_PREFIX))
  const names = ((await $.store.get(NAMES_KEY).catch(() => undefined)) ?? {}) as Record<string, string>
  const rows = await Promise.all(keys.map(async key => ({ key, mark: (await $.store.get(key).catch(() => undefined)) as LimitsMark | undefined })))
  return rows
    .flatMap(({ key, mark }) => {
      if (!mark?.limits) return []
      const slot = Number(key.slice(ACCOUNT_PREFIX.length))
      return [{ ...mark, key, slot, label: names[slot] ?? resetLabel(mark.limits) }]
    })
    .sort((a, b) => Number(b.key === accountKey) - Number(a.key === accountKey) || a.label.localeCompare(b.label))
}

// what versions before this one stored: the shared key, and keys told apart by email or login record
let isOldDropped = false
async function dropOldLimits($: Dollar) {
  if (isOldDropped) return
  isOldDropped = true
  const keys = await $.store.keys().catch(() => [] as string[])
  for (const key of keys)
    if (key === LIMITS_KEY || (key.startsWith(`${LIMITS_KEY}:`) && !key.startsWith(ACCOUNT_PREFIX))) await $.store.delete(key).catch(() => undefined)
}

// /clawd accounts: each account's last reading, as it stands now
function accountsText(all: AccountRow[], now: number) {
  const head = accountKey ? '' : 'This session has no reading yet: it joins the list after its first reply.\n\n'
  if (!all.length) return `${head}No account has a reading yet: one shows after the first reply on a subscription.`
  const blocks = all.map((a, n) => {
    const age = now - a.at
    const note = a.key === accountKey ? 'signed in here' : age >= 60_000 ? `read ${span(age).replace(/ \d+s$/, '')} ago` : ''
    return [
      `${n + 1}. ${a.label}${note ? `  ·  ${note}` : ''}`,
      limitBar('5H', a.limits.find(l => l.kind === 'five_hour'), now),
      limitBar('7D', a.limits.find(l => l.kind === 'seven_day'), now),
    ].join('\n')
  })
  return `${head}Usage limits by account, from each one's last reply\n\n${blocks.join('\n\n')}\n\n` +
    'Name one: /clawd accounts name <number> <name>  ·  drop one: /clawd accounts forget <number>'
}

async function syncOthers($: Dollar, now: number) {
  if (now - othersReadAt < OTHERS_READ_MS) return
  await dropOldLimits($)
  othersReadAt = now
  const all = await readAccounts($)
  info = { ...info, others: all.filter(a => a.key !== accountKey).map(({ label, at, limits }) => ({ label, at, limits })) }
}

function showLimits(limits: Info['limits'], at: number, now: number) {
  limitsAt = at
  info = { ...info, limits }
  const five = limits.find(l => l.kind === 'five_hour')
  if (five) {
    const last = samples[samples.length - 1]
    if ((five.resetsAt ?? '') !== windowSeen || (last && five.pct < last.pct - 1)) samples = []
    windowSeen = five.resetsAt ?? ''
    if (!last || last.pct !== five.pct) samples.push({ t: now, pct: five.pct })
    samples = samples.filter(x => now - x.t <= 3_600_000)
  }
  info = { ...info, burn: five ? burnOf(samples, now, five.pct, five.resetsAt) : null }
  noteLimits(now)
}

// from onTick: another session's newer reading
async function syncLimits($: Dollar, now: number) {
  await syncOthers($, now)
  if (now - limitsReadAt < LIMITS_READ_MS) return
  limitsReadAt = now
  const shared = await readShared($)
  if (shared && shared.at > limitsAt && shared.limits.length) showLimits(shared.limits, shared.at, now)
}

// the context's reading. Right after a compaction usage().context.tokens is absent (or the old window's) until the
// next response, so then the breakdown is asked for every time: the only figure of the new window
async function readUsage($: Dollar, breakdown: boolean) {
  let u = await $.session.usage(breakdown || afterCompact ? { breakdown: 'summary' } : undefined)
  if (u.context.tokens === undefined && !u.context.breakdown) {
    // no response in this window yet: a fresh session, or a compaction whose events this plugin did not get
    if (info.ctx?.tokens && !afterCompact) markCompact(await $.clock.now())
    afterCompact = true
    u = await $.session.usage({ breakdown: 'summary' })
  }
  info = { ...info, ctx: ctxOf(u) }
  return u
}

// from onTick, for a while after a compaction: the context alone, without the limits, repos or other accounts
async function pollCompact($: Dollar, now: number) {
  if (!afterCompact || info.working || now >= compactPollUntil || now - compactReadAt < COMPACT_READ_MS) return
  compactReadAt = now
  try {
    await readUsage($, true)
    noteCtx(now)
  } catch {
    // keep the last reading
  }
}

function ctxOf(u: Awaited<ReturnType<Dollar['session']['usage']>>): NonNullable<Info['ctx']> {
  const b = u.context.breakdown
  return {
    // after a compaction the last response's figure is the old window's: trust the breakdown, or what the
    // compaction reported, until the next response
    pct: Math.round((afterCompact ? b?.percentage ?? info.ctx?.pct : u.context.percent ?? b?.percentage) ?? 0),
    tokens: (afterCompact ? b?.totalTokens ?? info.ctx?.tokens : u.context.tokens ?? b?.totalTokens) ?? 0,
    window: u.context.window,
    cats: b ? b.categories.filter(c => c.kind === 'used').map(c => ({ name: c.name, tokens: c.tokens })) : info.ctx?.cats ?? [],
    max: b?.rawMaxTokens ?? info.ctx?.max ?? u.context.window,
    ...(b ? (b.isAutoCompactEnabled && b.autoCompactThreshold ? { compactAt: b.autoCompactThreshold } : {}) : info.ctx?.compactAt ? { compactAt: info.ctx.compactAt } : {}),
  }
}

// isFresh: right after a response of this session, whose limits are the newest there are
async function refresh($: Dollar, breakdown = false, isFresh = false) {
  try {
    const u = await readUsage($, breakdown)
    const own = u.rateLimits.map(r => ({ kind: r.kind, pct: r.percentUsed, ...(r.resetsAt ? { resetsAt: r.resetsAt } : {}) }))
    const now = await $.clock.now()
    const ownKey = keyOf(own)
    if (ownKey) useAccount(ownKey)
    if (isFresh && own.length) {
      ownLimitsAt = now
      if (ownKey) await $.store.set(ownKey, { at: now, limits: own } satisfies LimitsMark).catch(() => undefined)
    }
    await syncOthers($, now)
    const shared = isFresh ? undefined : await readShared($)
    if (shared && shared.at > ownLimitsAt && shared.limits.length) showLimits(shared.limits, shared.at, now)
    else showLimits(own, ownLimitsAt, now)
  } catch {
    // keep the last reading
  }
  await findRepos($)
}

// floats what a limit spent since its last float-up over its % (as what is left drops 1 point or more); a rise (the
// window reset) only moves the mark
const limitShown: Record<string, number> = {}
function noteLimits(now: number) {
  for (const l of info.limits) {
    const left = Math.round(100 - Math.min(l.pct, 100))
    const was = limitShown[l.kind]
    limitShown[l.kind] = left
    if (was === undefined || left >= was) continue
    info = { ...info, limitFlash: { ...info.limitFlash, [l.kind]: { text: `−${was - left}%`, at: now } } }
  }
}

// floats the context's change since the last float-up over the CTX number, once it moved 1k or more
function noteCtx(now: number) {
  if (!info.ctx) return
  if (ctxShown === null) {
    ctxShown = info.ctx.tokens
    return
  }
  const d = info.ctx.tokens - ctxShown
  if (Math.abs(d) < 1000) return
  ctxShown = info.ctx.tokens
  info = { ...info, flash: { text: `${d > 0 ? '+' : '−'}${k(Math.abs(d))}`, at: now } }
}

function setWaiting(waiting: boolean) {
  if (info.waiting !== waiting) info = { ...info, waiting }
}

// rebuilt only when what it shows changes; the float-up animates inside the SVG
function metersFor(now: number) {
  const key = JSON.stringify([
    info.ctx, info.limits.map(l => [l.kind, Math.round(l.pct)]), Math.round(info.burn?.projected ?? 0), info.flash?.at,
    info.limitFlash?.five_hour?.at, info.limitFlash?.seven_day?.at,
    info.others?.map(o => [o.label, o.at]),
    Math.floor(now / 60_000), // the 5H countdown and the pace lines move with the clock
  ])
  if (key !== metersKey) {
    metersKey = key
    metersMarkup = metersSvg(METER_H, now, info)
  }
  return metersMarkup
}

function metersText() {
  const pct = (kind: string) => {
    const l = info.limits.find(x => x.kind === kind)
    return l ? `${Math.round(100 - Math.min(l.pct, 100))}%` : '—' // what is left
  }
  return [`CTX ${info.ctx ? k(info.ctx.tokens) : '—'}`, `5H ${pct('five_hour')}`, `7D ${pct('seven_day')}`].join('  ')
}

// the prompt cache's countdown while idle: from the last request's send time to the end of its lifetime
// (the desktop hands cacheEnd() to cache-client.tsx, which counts by itself; VS Code shows only the expiry)
function cacheEnd() {
  return info.working || cacheAt === null ? null : cacheAt + cacheTtlMs
}

// the cache mark lives in module variables, which a reload of the mod (a reinstall, the app reconnecting after the
// Mac slept) empties: it is kept in the store too, per session, and read back on the first tick or draw after a load
const CACHE_KEY = 'cache'
const CACHE_SESSIONS = 20
type CacheMark = { at: number | null; ttl: number }
let isCacheLoaded = false

async function loadCache($: Dollar) {
  if (isCacheLoaded) return
  isCacheLoaded = true
  try {
    const all = (await $.store.get(CACHE_KEY)) as Record<string, CacheMark> | undefined
    const mark = all?.[await $.session.id()]
    if (mark && cacheAt === null) {
      cacheAt = mark.at
      cacheTtlMs = mark.ttl
    }
  } catch {
    // no store: the mark lasts as long as the module, as before
  }
}

async function saveCache($: Dollar) {
  try {
    const id = await $.session.id()
    const all = { ...((await $.store.get(CACHE_KEY)) as Record<string, CacheMark> | undefined) }
    delete all[id]
    all[id] = { at: cacheAt, ttl: cacheTtlMs }
    await $.store.set(CACHE_KEY, Object.fromEntries(Object.entries(all).slice(-CACHE_SESSIONS)))
  } catch {
    // a failed save costs the countdown after a reload, never the turn
  }
}

const isCacheExpired = (now: number) => {
  const end = cacheEnd()
  return end !== null && now >= end
}

// the status line's tail: the running turn's clock, or nothing (the done line carries time and tokens)
function turnClock(now: number) {
  if (!info.working) return ''
  return runTokens ? `${span(now - info.turnAt)} · ${k(runTokens)} tok` : span(now - info.turnAt)
}

const SETTINGS_KEY = 'settings'

async function setBase($: Dollar, kind: BaseKind, line = '', detail = '') {
  const since = await $.clock.now()
  await update($, base, () => ({ kind, since, line, detail }))
}

async function react($: Dollar, kind: ReactionKind, line: string, ms: number) {
  const until = (await $.clock.now()) + ms
  await update($, reaction, () => ({ kind, line, until }))
}

async function saveSettings($: Dollar, patch: Partial<Settings>) {
  await update($, settings, s => ({ ...s, ...patch }))
  await $.store.set(SETTINGS_KEY, await read($, settings))
}

async function syncSettings($: Dollar) {
  const saved = (await $.store.get(SETTINGS_KEY).catch(() => undefined)) as Partial<Settings> | undefined
  if (!saved) return
  const now = await read($, settings)
  if (Object.entries(saved).some(([k, v]) => JSON.stringify(now[k as keyof Settings]) !== JSON.stringify(v)))
    await update($, settings, s => ({ ...s, ...saved }))
}

// ---------------------------------------------------------------- reminders

// two reminders, each on its own clock: stand up (every 60 minutes unless set) and drink water (every 45). 0 turns
// one off. Each due time sits in $.store, shared by every session: one reminder, and a click in any session clears it
// for all. Read again every 30 s. When both are due, standing up comes first.
type Nudge = 'stand' | 'water'
const NUDGE_ORDER: Nudge[] = ['stand', 'water']
const NUDGES = {
  stand: { command: 'remind', name: 'Stand-up', main: 'Stand up!', since: 'at the desk', color: '#f0a030', anim: 'idle.stretch', thanks: 'Nice stretch!' },
  water: { command: 'water', name: 'Water', main: 'Drink water!', since: 'since the last sip', color: '#5bc0de', anim: 'idle.drink', thanks: 'Glug glug!' },
} as const
const NUDGE_STALE_MS = 3 * 3_600_000 // due this long ago and never answered (the computer slept): start over
const nudgeNext: Record<Nudge, number> = { stand: 0, water: 0 }
let nudgeReadAt = 0

const everyMinOf = (s: Settings, n: Nudge) => (n === 'stand' ? (s.remindMin ?? 60) : (s.waterMin ?? 45))

async function syncNudges($: Dollar, now: number, isForced = false) {
  if (!isForced && now - nudgeReadAt < 30_000) return
  nudgeReadAt = now
  const s = await read($, settings)
  for (const n of NUDGE_ORDER) {
    const every = everyMinOf(s, n) * 60_000
    if (!every) {
      nudgeNext[n] = 0
      continue
    }
    // the store unreachable: the reminder keeps this session's own count
    const saved = (await $.store.get(n).catch(() => undefined)) as { next?: number } | undefined
    let next = saved?.next ?? nudgeNext[n]
    if (!next || now - next > NUDGE_STALE_MS || next - now > every) {
      next = now + every
      await $.store.set(n, { next }).catch(() => undefined)
    }
    nudgeNext[n] = next
  }
}

// the reminder answered (or restarted): due again a full interval from now
async function restartNudge($: Dollar, n: Nudge, now: number) {
  const every = everyMinOf(await read($, settings), n) * 60_000
  nudgeNext[n] = every ? now + every : 0
  await $.store.set(n, { next: nudgeNext[n] }).catch(() => undefined)
}

const dueNudge = (now: number) => NUDGE_ORDER.find(n => nudgeNext[n] > 0 && now >= nudgeNext[n]) ?? null
const minutesLabel = (min: number) => (min % 60 ? `${min}m` : `${min / 60}h`)

// ---------------------------------------------------------------- time

type Local = { year: number; month: number; day: number; hour: number; minute: number }

function localTime(now: number): Local {
  const d = new Date(now - new Date(now).getTimezoneOffset() * 60_000)
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  }
}

const pad = (n: number) => String(n).padStart(2, '0')
const dateKey = (l: Local) => `${l.year}-${pad(l.month)}-${pad(l.day)}`
const clock = (l: Local) => `${pad(l.hour)}:${pad(l.minute)}`

// ---------------------------------------------------------------- words

const VERBS = [
  'Noodling…',
  'Clauding…',
  'Pondering…',
  'Percolating…',
  'Cogitating…',
  'Brewing…',
  'Scheming…',
  'Ruminating…',
  'Simmering…',
  'Conjuring…',
  'Moseying…',
  'Finagling…',
  'Schlepping…',
  'Tinkering…',
  'Mulling…',
  'Spelunking…',
  'Hatching…',
  'Wrangling…',
]


let lastPick = ''
function pick(list: string[]) {
  let s = list[Math.floor(Math.random() * list.length)] ?? ''
  if (s === lastPick && list.length > 1) s = list[(list.indexOf(s) + 1) % list.length] ?? s
  lastPick = s
  return s
}

// ---------------------------------------------------------------- tools

function basename(path: unknown) {
  return typeof path === 'string' ? (path.split(/[\\/]/).pop() ?? path) : ''
}

function cut(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1) + '…' : s
}

function lineFor(tool: string, input: Record<string, unknown>) {
  switch (tool) {
    case 'Read':
      return `reading ${basename(input.file_path)}`
    case 'Edit':
    case 'Write':
    case 'NotebookEdit':
      return `editing ${basename(input.file_path ?? input.notebook_path)}`
    case 'Bash':
    case 'PowerShell':
      return `$ ${cut(String(input.command ?? '').split('\n')[0] ?? '', 48)}`
    case 'Grep':
      return `grep ${cut(String(input.pattern ?? ''), 40)}`
    case 'Glob':
      return `glob ${cut(String(input.pattern ?? ''), 40)}`
    case 'WebFetch':
      return cut(String(input.url ?? 'fetching'), 48)
    case 'WebSearch':
      return `searching “${cut(String(input.query ?? ''), 40)}”`
    case 'Agent':
    case 'Task':
      return cut(String(input.description ?? 'calling in a friend'), 48)
    default:
      return tool.startsWith('mcp__') ? tool.split('__').slice(1).join(' · ') : tool
  }
}

const TEST_CMD =
  /\b(flutter test|dart test|npm (run )?test|pnpm (run )?test|yarn test|bun test|npx (jest|vitest)|jest|vitest|pytest|go test|cargo test|gradlew?( \S+)* test|mvn test|dotnet test|rspec|phpunit|deno test)\b/

// installing a test runner is not running the tests
const INSTALL_CMD =
  /\b(npm|pnpm|yarn|bun) (i|install|add)\b|\bpip install\b|\bcargo add\b|\b(dart|flutter) pub add\b/

function testSummary(out: string): { isFail: boolean; summary: string } | null {
  const failed = /(\d+)\s+(tests?\s+)?(failed|failing|failures?)/i.exec(out)
  const passed = /(\d+)\s+(tests?\s+)?(passed|passing)/i.exec(out)
  const flutterFail = /Some tests failed/i.test(out)
  const flutterPass = /All tests passed/i.test(out)
  const failCount = failed ? Number(failed[1]) : 0
  const parts: string[] = []
  if (passed) parts.push(`${passed[1]} passed`)
  if (failCount > 0) parts.push(`${failCount} failed`)
  if (failCount > 0 || flutterFail) return { isFail: true, summary: parts.join(', ') || 'some tests failed' }
  if (passed || flutterPass) return { isFail: false, summary: parts.join(', ') || 'all green' }
  return null
}

function duration(ms: number) {
  const s = Math.round(ms / 1000)
  return s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`
}

// ---------------------------------------------------------------- scene

const ORANGE = '#d97757'
const GREEN = '#5cb85c'
const BLUE = '#4a9fe8'
const AMBER = '#f0a030'
const RED = '#e05252'

type Scene = {
  mood: Mood // the crew Clawd to show
  anim?: string // a set animation instead of one of the mood's
  main: string
  sub: string
  color?: string
  isMainDim?: boolean
}

type DueNudge = { main: string; sub: string; color: string; anim: string }

// a usage limit used up: which one, and how long until it resets (NaN when unknown)
type Broke = { name: string; left: number }
const LIMIT_NAMES: Record<string, string> = { five_hour: '5-hour', seven_day: 'weekly' }
function brokeAt(now: number): Broke | null {
  const out = info.limits.filter(l => l.pct >= 100)
  if (!out.length) return null
  // the one that frees him last is the one that matters
  const left = (l: { resetsAt?: string }) => (l.resetsAt ? Date.parse(l.resetsAt) - now : NaN)
  const worst = out.reduce((a, c) => (left(c) > left(a) ? c : a))
  return { name: LIMIT_NAMES[worst.kind] ?? worst.kind.replace(/_/g, ' '), left: left(worst) }
}
const hoursMin = (ms: number) => {
  const m = Math.max(1, Math.round(ms / 60_000))
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`
}

function compose(b: Base, r: Reaction | null, l: Local, now: number, tools: number, nudge: DueNudge | null = null, broke: Broke | null = null): Scene {
  const scene: Scene = { mood: 'idle', main: '', sub: '' }
  const age = now - b.since

  // timeouts, worked out from the clock instead of stored
  let kind: BaseKind | 'sleep' = b.kind
  let idleSince = b.since
  const expire = (ms: number) => {
    if (age > ms) {
      kind = 'idle'
      idleSince = b.since + ms
    }
  }
  if (kind === 'done') expire(300_000)
  else if (kind === 'thinking' || kind === 'working' || kind === 'compacting') expire(1_200_000)
  else if (kind === 'needs') expire(3_600_000)
  // late at night Clawd dozes off after 3 minutes, not 10
  if (kind === 'idle' && now - idleSince > (isNight(l.hour) ? 180_000 : 600_000)) kind = 'sleep'

  switch (kind) {
    case 'thinking':
      scene.mood = isReplying ? 'responding' : 'thinking'
      scene.main = b.line || 'Clauding…'
      scene.sub = 'thinking'
      scene.color = ORANGE
      break
    case 'working':
      scene.mood = moodForTool(b.detail)
      scene.main = b.line
      scene.sub = b.detail.replace(/^mcp__/, 'mcp ')
      break
    case 'needs': {
      const isImpatient = age > 20_000
      scene.mood = 'waiting'
      // red and amber by turns, a second each (onTick runs once a second)
      scene.color = Math.floor(now / 1000) % 2 ? AMBER : RED
      scene.main = b.detail === 'question' ? 'Question!' : b.detail === 'plan' ? 'Plan ready' : 'Needs you!'
      scene.sub = isImpatient ? `${b.line} · waiting ${duration(age)}` : b.line
      break
    }
    case 'done':
      scene.mood = 'done'
      scene.main = 'Done!'
      scene.sub = b.line
      scene.color = GREEN
      break
    case 'compacting':
      scene.mood = 'compacting'
      scene.main = 'Compacting'
      scene.sub = 'squeezing context'
      scene.color = BLUE
      break
    case 'idle':
      scene.mood = 'idle'
      scene.main = clock(l)
      scene.sub = `${tools} tools today`
      scene.isMainDim = true
      break
    case 'sleep':
      scene.mood = 'sleeping'
      scene.main = clock(l)
      scene.sub = 'zzz…'
      scene.isMainDim = true
      break
  }

  // a reminder due: its words in its colour, and Clawd acts it out when it is not busy (a question waiting comes first)
  if (nudge && kind !== 'needs') {
    scene.main = nudge.main
    scene.sub = nudge.sub
    scene.color = nudge.color
    scene.isMainDim = false
    if (kind === 'idle' || kind === 'sleep' || kind === 'done') {
      scene.mood = 'idle'
      scene.anim = nudge.anim
    }
  }

  // out of usage: no Claude till it resets, so the band says when (a question waiting comes first); Clawd idles on
  // in his usual looks until one is drawn for it
  if (broke && (kind === 'idle' || kind === 'sleep' || kind === 'done')) {
    scene.mood = 'idle'
    scene.anim = undefined
    scene.main = 'Out of usage'
    scene.sub = `${broke.name} limit resets ${Number.isFinite(broke.left) ? `in ${hoursMin(broke.left)}` : 'soon'}`
    scene.color = RED
    scene.isMainDim = false
  }

  // reactions sit on top for a few seconds
  if (r !== null && now < r.until) {
    scene.isMainDim = false
    switch (r.kind) {
      case 'oops':
        scene.mood = 'error'
        scene.main = 'Oops'
        scene.sub = r.line
        scene.color = RED
        break
      case 'testsFail':
        scene.mood = 'error'
        scene.main = 'Tests failed'
        scene.sub = r.line
        scene.color = RED
        break
      case 'testsPass':
        scene.mood = 'done'
        scene.main = 'Tests pass!'
        scene.sub = r.line
        scene.color = GREEN
        break
    }
  }

  return scene
}

// ---------------------------------------------------------------- hooks

const TOOLS_KEY = 'tools-today'

// what the band shows now: shared by the render and by onTick, which works out whether the desktop changed
async function viewAt($: Dollar) {
  const now = await $.clock.now()
  const b = await read($, base)
  const r = await read($, reaction)
  const l = localTime(now)
  const counted = await read($, toolsToday)
  const tools = counted.date === dateKey(l) ? counted.count : 0
  const s = await read($, settings)
  const due = dueNudge(now)
  const nudge = due && { ...NUDGES[due], sub: `${minutesLabel(everyMinOf(s, due))} ${NUDGES[due].since} · click Clawd when done` }
  const scene = compose(b, r, l, now, tools, nudge, brokeAt(now))
  const hat = hatFor(s.hat, l)
  setSeason(hat === 'tet' || holidayHat(l.year, l.month, l.day) === 'tet' ? 'tet' : null)
  const shown = petAnim(scene.mood, now, dayPartOf(l.hour), parseTheme(s.theme))
  const anim = (scene.anim ?? shown.anim) + (hat ? `+${hat}` : '')
  const pet = { anim, since: scene.anim ? 0 : shown.since }
  const note = compactNote && Date.now() - compactNote.at < 15_000 ? compactNote.text : ''
  const clockNow = [turnClock(now), note].filter(Boolean).join(' · ')
  const sub = clockNow ? (scene.sub ? `${scene.sub} · ${clockNow}` : clockNow) : scene.sub
  return { now, scene, pet, sub }
}

// ---------------------------------------------------------------- snow

const SNOW_ROWS = 8 // the room it has over the band
let isSkyUp = false
// puts up the snow, or takes it away, by the settings and the calendar; the band's hiding takes it along
async function syncSnow($: Dollar) {
  const s = await read($, settings)
  const l = localTime(await $.clock.now())
  const isOn = !s.isHidden && snowFor(s.snow, l)
  const event = eventFor(l)
  const was = await read($, snow)
  if (was.isOn !== isOn || (was.event ?? null) !== event) await update($, snow, x => ({ ...x, isOn, event }))
  const isSky = isOn && s.isSnowSky === true
  if (isSky === isSkyUp) return
  isSkyUp = isSky
  // a thin, unblurred veil: the flakes show through the app's panels and words stay readable
  if (isSky) await $.theme.set({ backdrop: { scene: 'snowfall', glass: { blur: 0, opacity: 0.3 } } })
  else await $.theme.clear()
}

// the small Clawds in the snow take note of what Claude is at. A game must never get in a turn's way: what fails is dropped
// what of the snow games shows on the big Clawd. In his own looks he acts it out, in a hero's costume or at work he is only shaken
const DEEDS: PetSnow['deed'][] = ['hit', 'throw', 'push', 'shake', 'bonk', 'pancake', 'rolled', 'kick', 'crash']
const MODES: PetSnow['mode'][] = ['look', 'watch', 'brace', 'away', 'dark']
// these he cannot just go on working through
const HEAVY: PetSnow['deed'][] = ['bonk', 'pancake', 'rolled', 'crash']
const isPlain = (anim: string) => !HERO_LOOKS.has(anim.split('+')[0]!)
async function playOf($: Dollar, anim: string, stance: Stance | null, isSnowHere = true) {
  const { snow: deep, deed, deeds, mode, since, coming } = await read($, petSnow)
  const isOn = isSnowHere && (await read($, snow)).isOn
  const hat = anim.split('+')[1]
  const worn = hat ? `+${hat}` : ''
  // (a snowball he feels at work too, but sleeps through)
  const actOf = (what: PetSnow['deed']) =>
    stance !== null && (isPlayful(stance) || HEAVY.includes(what) || (what === 'hit' && stance !== 'asleep')) && what !== 'shake' && isPlain(anim) ? lookArt(`play.${what}${worn}`, true) : null
  const next = isOn && coming ? { n: deeds + 1, at: coming.at, play: actOf(coming.deed) } : null
  return { snow: isOn ? deep : 0, deeds, since: since ?? 0, next, play: actOf(deed), playPx: PERCH_PX, hold: isOn && isPlain(anim) && (mode === 'brace' || (mode === 'watch' && stance === 'free')) ? lookArt(`play.${mode}${worn}`, true) : null, isAway: isOn && mode === 'away', isInSnow: isOn, isDark: isOn && mode === 'dark' }
}

async function tellSnow($: Dollar, mood: SnowCue['mood'] | null, cue: SnowCue['cue']) {
  try {
    await update($, snowCue, c => ({ mood: mood ?? c.mood, cue, beat: cue === 'none' ? c.beat : c.beat + 1 }))
  } catch {}
}

// what the desktop drew last; a module variable, so a reload draws once afresh
let deskSig = ''
let wasSnowDown = false

async function onTick($: Dollar) {
  await syncSnow($).catch(() => undefined)
  // its wait is over: draw it again, with the pet away too
  const isSnowDown = isClientDown('snow', await $.clock.now())
  if (isSnowDown !== wasSnowDown) {
    wasSnowDown = isSnowDown
    await update($, deskTick, n => (n + 1) % 100_000)
  }
  const s = await read($, settings)
  if (s.isHidden) return
  await loadCache($)
  await syncNudges($, await $.clock.now())
  await syncLimits($, await $.clock.now())
  await pollCompact($, await $.clock.now())
  // the desktop's pet animates itself in its Client: redraw only when the text, colours, pet or meters change
  const v = await viewAt($)
  metersFor(v.now)
  const sig = JSON.stringify([v.scene.main, v.scene.sub, v.sub, v.scene.color, v.scene.isMainDim, v.pet.anim, metersKey, info.working, info.waiting, repos.length > 0, cacheEnd(), isCacheExpired(v.now), isClientDown('pet', v.now), isClientDown('cache', v.now), isPerched((await read($, base)).kind, v.now)])
  if (sig !== deskSig) {
    deskSig = sig
    await update($, deskTick, n => (n + 1) % 100_000)
  }
}

// what /clawd takes, each with the line the typeahead shows beside it
const HAT_LINES: Record<string, string> = {
  tet: 'red áo dài for Tết', santa: 'Santa hat', party: 'party hat', pumpkin: 'pumpkin for Halloween',
  nightcap: 'nightcap', auto: 'hats by the calendar', none: 'no hat',
}
const SNOW_LINES: Record<string, string> = {
  auto: 'snow by the calendar', on: 'snow on the band', off: 'no snow', reset: 'fresh snow', sky: 'flakes over the whole window too, or not',
}
// the small Clawds that play in it
const PLAY_LINES: Record<string, string> = {
  on: 'small Clawds play in the snow', off: 'no small Clawds in the snow',
  truck: 'the snowplough comes, now', fire: 'marshmallows at a fire, now',
  penguin: 'a penguin comes by, now', flock: 'a family of penguins comes by, now', fort: 'a snowball fight from behind walls, now',
  buddy: 'they go and see the big Clawd, now', prank: 'they play a trick on the big Clawd, now',
  tree: 'they trim a Christmas tree, now', gift: 'one brings the other a present, now', fireworks: 'they let off fireworks, now', santa: 'Santa flies over, now',
}
const SCENE_SAYS: Record<SnowScene, string> = {
  truck: 'The snowplough is on its way.', fire: 'They light a fire, if there is room for one.', penguin: 'Someone is coming.', flock: 'The whole family is coming.', fort: 'To the walls!', buddy: 'Off to see the big Clawd.', prank: 'They are up to something.',
  tree: 'They fetch the baubles, if there is room for a tree.', gift: 'Somebody has a present.', fireworks: 'Stand back!', santa: 'Ho ho ho!',
}
const isScene = (word: string): word is SnowScene => word in SCENE_SAYS
const HELP_PANE = 'clawd-help'
const THEME_LABELS = { classic: 'Classic', avengers: 'Avengers', 'justice-league': 'Justice League' } satisfies Record<PetTheme, string>
const parseTheme = (value: unknown): PetTheme | undefined =>
  value === 'classic' || value === 'avengers' || value === 'justice-league' ? value : undefined
const CLAWD_FORMS: [string, string][] = [
  ['on', 'show Clawd'], ['off', 'hide Clawd'],
  ...Object.entries(HAT_LINES).map(([hat, line]): [string, string] => [`hat ${hat}`, line]),
  ...Object.entries(THEME_LABELS).map(([theme, label]): [string, string] => [`theme ${theme}`, `wear the ${label} looks`]),
  ...Object.entries(SNOW_LINES).map(([word, line]): [string, string] => [`snow ${word}`, line]),
  ...Object.entries(PLAY_LINES).map(([word, line]): [string, string] => [`play ${word}`, line]),
  ['help', 'every command, by section'],
  ['remind 60', 'stand-up reminder every 60 min'], ['remind off', 'no stand-up reminder'],
  ['water 45', 'water reminder every 45 min'], ['water off', 'no water reminder'],
  ['accounts', 'usage limits of every account used here'],
  ['accounts name', 'name an account: <number> <name>'],
]
// each form of /clawd as a command of its own, so the slash menu lists them all: /clawd-hat-tet runs /clawd hat tet
export const CLAWD_SHORTCUTS: { name: string; args: string; description: string; argumentHint?: string }[] = [
  ...CLAWD_FORMS.filter(([form]) => !/^(remind|water) \d/.test(form))
    .map(([form, line]) => ({ name: `clawd-${form.replace(/ /g, '-')}`, args: form, description: `Clawd: ${line}` })),
  { name: 'clawd-remind', args: 'remind', description: 'Clawd: stand-up reminder every <minutes>; alone, you stood up', argumentHint: '<minutes>' },
  { name: 'clawd-water', args: 'water', description: 'Clawd: water reminder every <minutes>; alone, you drank', argumentHint: '<minutes>' },
  { name: 'clawd-snow', args: 'snow', description: 'Clawd: snow on the band, by the calendar unless told', argumentHint: 'auto|on|off|reset|sky' },
  { name: 'clawd-play', args: 'play', description: 'Clawd: small Clawds playing in the snow, or not', argumentHint: 'on|off|truck|fire|penguin|flock|fort|buddy|prank|tree|gift|fireworks|santa' },
]
export const clawdSuggestions = (before: string, token: string, start: number) => {
  // typing the command itself: offer each full form
  if (start === 0 && token.startsWith('/') && token.length > 1 && '/clawd'.startsWith(token))
    return CLAWD_FORMS.map(([form, line]) => ({ text: `/clawd ${form}`, description: line }))
  if (!before.startsWith('/clawd ')) return []
  const words = before.slice(7).split(/\s+/)
  const typed = words.slice(0, -1).join(' ')
  const pool = CLAWD_FORMS.map(([form, line]) => ({ parts: form.split(' '), line }))
    .filter(f => f.parts.length > words.length - 1 && f.parts.slice(0, words.length - 1).join(' ') === typed)
    .filter(f => f.parts[words.length - 1]!.startsWith(token.toLowerCase()))
  const seen = new Set<string>()
  return pool.flatMap(f => {
    const word = f.parts[words.length - 1]!
    if (seen.has(word)) return []
    seen.add(word)
    const isLast = f.parts.length === words.length
    return [isLast ? { text: word, description: f.line } : { text: word, label: `${word} …` }]
  })
}

// the help panel's buttons call this too: the engine skips a mod's own hooks on a command the mod runs itself
// for the help: what is on the band now
const nowOn = (x: { isOn: boolean; event?: 'noel' | 'newyear' | null }) => ({ isSnow: x.isOn, event: x.event ?? null })

async function runClawd($: Dollar, command: string, given = ''): Promise<{ text: string; isTextDisplayOnly?: true } | null> {
  const short = CLAWD_SHORTCUTS.find(c => c.name === command)
  if (command !== 'clawd' && !short) return null
  const args = short ? `${short.args} ${given}` : given
  await syncSettings($) // start from what the latest /clawd in any session left
  const [word = '', arg = ''] = args.trim().toLowerCase().split(/\s+/)
  const now = await $.clock.now()
  const n = NUDGE_ORDER.find(x => NUDGES[x].command === word)
  if (n) {
    const key = n === 'stand' ? 'remindMin' : 'waterMin'
    const what = n === 'stand' ? 'stand up' : 'drink water'
    if (arg === 'off' || arg === '0') {
      await saveSettings($, { [key]: 0 })
      await syncNudges($, now, true)
      return { text: `${NUDGES[n].name} reminder off.` }
    }
    const min = Number(arg)
    if (arg && !(Number.isInteger(min) && min >= 5 && min <= 600)) return { text: `Usage: /clawd ${word} <minutes, 5-600> | off` }
    if (arg) await saveSettings($, { [key]: min })
    else if (!everyMinOf(await read($, settings), n)) await saveSettings($, { [key]: n === 'stand' ? 60 : 45 })
    await restartNudge($, n, now)
    return { text: `Clawd will remind you to ${what} every ${minutesLabel(everyMinOf(await read($, settings), n))}, next one counted from now.` }
  }
  if (word === 'hat') {
    const choice = arg || 'auto'
    if (choice !== 'auto' && choice !== 'none' && !(HAT_NAMES as string[]).includes(choice))
      return { text: `Hats: ${HAT_NAMES.join(', ')}, or auto (by the calendar) or none.` }
    await saveSettings($, { hat: choice })
    return { text: choice === 'auto' ? 'Hats follow the calendar again.' : choice === 'none' ? 'No hat.' : `Clawd wears the ${choice} hat.` }
  }
  if (word === 'accounts') {
    const all = await readAccounts($)
    const [, , pick = '', ...rest] = args.trim().split(/\s+/)
    const row = all[Number(pick) - 1]
    if (arg === 'forget' || arg === 'name') {
      if (!row) return { text: `Usage: /clawd accounts ${arg} <number, as /clawd accounts lists it>${arg === 'name' ? ' <name>' : ''}` }
      const names = ((await $.store.get(NAMES_KEY).catch(() => undefined)) ?? {}) as Record<string, string>
      const { [row.slot]: was, ...kept } = names
      const name = rest.join(' ').trim()
      if (arg === 'name' && name) kept[row.slot] = name
      await $.store.set(NAMES_KEY, kept).catch(() => undefined)
      if (arg === 'forget') await $.store.delete(row.key).catch(() => undefined)
      othersReadAt = 0
      await syncOthers($, now)
      if (arg === 'forget') return { text: `Forgot ${row.label}. It comes back once it replies here again, under its weekly reset time.` }
      return { text: name ? `Account ${pick} is ${name} now.` : `Account ${pick} has no name now${was ? ` (was ${was})` : ''}.` }
    }
    return { text: accountsText(all, now) }
  }
  if (word === 'snow') {
    const choice = arg || 'auto'
    if (choice === 'reset') {
      await update($, snow, x => ({ ...x, reset: x.reset + 1 }))
      return { text: 'Fresh snow.' }
    }
    if (choice === 'sky') {
      const isSnowSky = !(await read($, settings)).isSnowSky
      await saveSettings($, { isSnowSky })
      await syncSnow($).catch(() => undefined)
      return { text: isSnowSky ? 'Flakes fall over the whole window while it snows.' : 'The sky cleared.' }
    }
    if (!SNOW_CHOICES.includes(choice)) return { text: 'Snow: auto (by the calendar), on, off, reset, or sky.' }
    await saveSettings($, { snow: choice })
    await syncSnow($).catch(() => undefined)
    return { text: choice === 'auto' ? 'Snow follows the calendar.' : choice === 'on' ? 'Let it snow.' : 'The snow melted.' }
  }
  if (word === 'play') {
    if (isScene(arg)) {
      if (!(await read($, snow)).isOn) return { text: 'There is no snow to play in: /clawd-snow-on first.' }
      if ((await read($, settings)).isPlayOff) return { text: 'The small Clawds are at home: /clawd-play-on first.' }
      await update($, snow, x => ({ ...x, show: arg, shown: (x.shown ?? 0) + 1 }))
      return { text: SCENE_SAYS[arg] }
    }
    if (arg && arg !== 'on' && arg !== 'off') return { text: 'Play: on, off, truck, fire, penguin, flock, fort, buddy, prank, tree, gift, fireworks, or santa.' }
    const was = await read($, settings)
    const l = localTime(now)
    // alone it is a switch, by what is to be seen: without snow it can only mean they should come
    const isPlayOff = arg ? arg === 'off' : (await read($, snow)).isOn && !was.isPlayOff
    await saveSettings($, { isPlayOff, ...(isPlayOff || snowFor(was.snow, l) ? {} : { snow: snowFor('auto', l) ? 'auto' : 'on' }) })
    await syncSnow($).catch(() => undefined)
    const isSnow = (await read($, snow)).isOn
    return { text: isPlayOff ? 'The small Clawds went home.' : isSnow ? 'The small Clawds are out.' : 'The small Clawds come out when Clawd does: /clawd-on.' }
  }
  if (word === 'help') {
    const { isPlaced } = await $.ui.open({ id: HELP_PANE, title: 'Clawd commands' })
    // nowhere to draw a panel: the same list as text
    return { text: isPlaced ? 'Clawd commands are in the panel.' : asText(sectionsOf(await $.command.list(), nowOn(await read($, snow)))), isTextDisplayOnly: true }
  }
  if (word === 'theme') {
    const theme = parseTheme(arg)
    if (!theme) return { text: 'Themes: classic, avengers, or justice-league.' }
    await saveSettings($, { theme })
    return { text: `Clawd wears the ${THEME_LABELS[theme]} looks.` }
  }
  const hidden = word === 'on' ? false : word === 'off' ? true : !(await read($, settings)).isHidden
  await saveSettings($, { isHidden: hidden })
  await syncSnow($).catch(() => undefined)
  return { text: hidden ? 'Clawd went to nap.' : 'Clawd is back.' }
}

export const register: Register = on => {
  let isTurnRunning = false
  let turnStartedAt = 0
  let turnTools = 0
  let toolsInFlight = 0

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'clawd',
      description: 'Clawd: show or hide (on|off), remind <minutes>|off, water <minutes>|off, hat <name>|auto|none, snow auto|on|off, play on|off, accounts, help',
      argumentHint: 'on|off · hat <name> · snow auto|on|off · play on|off · remind <min> · water <min> · accounts · help',
    })
    for (const { name, description, argumentHint } of CLAWD_SHORTCUTS)
      await $.command.register(argumentHint ? { name, description, argumentHint } : { name, description })
    const saved = (await $.store.get(SETTINGS_KEY)) as Partial<Settings> | undefined
    if (saved) await update($, settings, s => ({ ...s, ...saved }))
    const tools = (await $.store.get(TOOLS_KEY)) as ToolsToday | undefined
    if (tools) await update($, toolsToday, () => tools)
    await setBase($, 'idle')
    $.clock.every(1000, () => void onTick($))
    await refresh($, true)
    // limits move while idle too (another session spends them); during a turn turn.start's ticker reads them
    $.clock.every(60_000, () => void (info.working ? undefined : refresh($)))

    return next(e)
  })

  // the typeahead for /clawd: while typing the command, every full form of it; after it, the words that can come next
  on('prompt.autocomplete', async ($, e, next) => {
    const rows = clawdSuggestions(e.text.slice(0, e.cursor), e.token, e.start)
    if (!rows.length) return next(e)
    return { suggestions: [...(await next(e)).suggestions, ...rows] }
  })

  on('command.run', async ($, e, next) => (await runClawd($, e.command, e.args)) ?? next(e))

  let ticker: { cancel: () => void } | null = null
  on('turn.start', async ($, e, next) => {
    if (e.agentId) return next(e)
    await tellSnow($, 'work', 'none')
    info = { ...info, working: true, turnAt: await $.clock.now() }
    ctxShown = info.ctx?.tokens ?? null
    runTokens = 0
    ticker?.cancel()
    ticker = $.clock.every(5000, async () => {
      await refresh($)
      noteCtx(await $.clock.now())
    })
    return next(e)
  })

  // each model call of the main turn: add what it burned, and re-read the context so its growth floats up live
  on('turn.step', async function* ($, e, next) {
    const sentAt = e.agentId ? 0 : await $.clock.now()
    const stream = next(e)
    for await (const chunk of stream) {
      if (!e.agentId) isReplying = chunk.kind === 'text' ? true : chunk.kind === 'thinking' || chunk.kind === 'tool' ? false : isReplying
      yield chunk
    }
    const r = await stream.result
    if (!e.agentId) isReplying = false
    if (!e.agentId && r.usage) {
      afterCompact = false
      // the cache writes by lifetime: newer engines report them, older type packs do not name them yet
      const u = r.usage as typeof r.usage & { ephemeral_1h_input_tokens?: number; ephemeral_5m_input_tokens?: number }
      const ttl = cacheTtlMs
      if (u.ephemeral_1h_input_tokens) cacheTtlMs = 3_600_000
      else if (u.ephemeral_5m_input_tokens) cacheTtlMs = 300_000
      if (u.cache_creation_input_tokens || u.cache_read_input_tokens) cacheAt = sentAt
      if (cacheAt === sentAt || cacheTtlMs !== ttl) await saveCache($)
      runTokens += u.input_tokens + u.cache_creation_input_tokens + u.cache_read_input_tokens + u.output_tokens
      await refresh($, false, true)
      noteCtx(await $.clock.now())
    }
    return r
  })

  // the auto-compact row changed in /config: rescale CTX and move its tick now, not at the next turn's end
  on('config.set', async ($, e, next) => {
    const result = await next(e)
    if (/compact/i.test(e.key) && !info.working) await refresh($, true)
    return result
  })

  // /autocompact 250K writes the window without going through /config, so catch the command itself
  on('command.run', { command: 'autocompact' }, async ($, e, next) => {
    const result = await next(e)
    if (!info.working) await refresh($, true)
    return result
  })

  on('session.measure', async ($, e, next) => {
    await refresh($, e.changed.includes('context') && !info.working)
    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    setWaiting(false)
    // /clawd in another open session wrote the shared store; this session takes it up when you next chat here
    await syncSettings($)
    if (e.text.trim().startsWith('/')) return next(e)
    isTurnRunning = true
    turnStartedAt = await $.clock.now()
    turnTools = 0
    await setBase($, 'thinking', pick(VERBS))

    return next(e)
  })

  // only when a real permission dialog shows up, so bypass / auto modes stay quiet
  on('classic.PermissionRequest', async ($, e, next) => {
    if (e.permission_mode !== 'bypassPermissions') {
      setWaiting(true)
      await setBase($, 'needs', `${e.tool_name.replace(/^mcp__/, '')} wants to run`, 'permission')
    }
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const input = e as unknown as Record<string, unknown>
    if (!e.agentId) turnTools++

    if (e.tool === 'AskUserQuestion') await setBase($, 'needs', 'Claude has a question', 'question')
    else if (e.tool === 'ExitPlanMode') await setBase($, 'needs', 'plan is ready for review', 'plan')
    else await setBase($, 'working', lineFor(e.tool, input), e.tool)
    if (e.tool === 'AskUserQuestion' || e.tool === 'ExitPlanMode') setWaiting(true)

    toolsInFlight++
    const ran = await next(e).finally(() => {
      toolsInFlight = Math.max(0, toolsInFlight - 1)
      setWaiting(false)
    })

    if (!e.agentId && ran.deny === undefined && ran.isError) await tellSnow($, null, 'fail')

    const now = await $.clock.now()
    const today = dateKey(localTime(now))
    await update($, toolsToday, t =>
      t.date === today ? { date: today, count: t.count + 1 } : { date: today, count: 1 },
    )
    void $.store.set(TOOLS_KEY, await read($, toolsToday))

    const command = String(input.command ?? '')
    const isTest =
      (e.tool === 'Bash' || e.tool === 'PowerShell') && TEST_CMD.test(command) && !INSTALL_CMD.test(command)
    if (ran.deny !== undefined) {
      await react($, 'oops', `${e.tool} not allowed`, 2_200)
    } else if (isTest) {
      const out = JSON.stringify(ran.result ?? '')
      const verdict = testSummary(out) ?? { isFail: ran.isError === true, summary: cut(command, 40) }
      await react($, verdict.isFail || ran.isError ? 'testsFail' : 'testsPass', verdict.summary, 3_500)
    } else if (ran.isError) {
      await react($, 'oops', `${e.tool.replace(/^mcp__/, '')} failed`, 2_200)
    }

    // with parallel tools, stay on working until the last one is back
    if (isTurnRunning && toolsInFlight === 0) await setBase($, 'thinking', pick(VERBS))
    return ran
  })

  on('session.compact', async ($, e, next) => {
    if (e.agentId) return next(e)
    await setBase($, 'compacting')
    const result = await next(e)
    if (result.messages) {
      markCompact(await $.clock.now())
      cacheAt = null // the compacted prompt starts a new cache
      await saveCache($)
      if (info.ctx && result.tokensAfter !== undefined) {
        const max = info.ctx.max || info.ctx.window
        info = { ...info, ctx: { ...info.ctx, tokens: result.tokensAfter, pct: Math.round((result.tokensAfter / max) * 100), cats: [] } }
      }
    }
    await refresh($, true)
    noteCtx(await $.clock.now())
    if (isTurnRunning) await setBase($, 'thinking', pick(VERBS))
    else await setBase($, 'idle')
    return result
  })

  on('turn.complete', async ($, e, next) => {
    // a subagent finishing is not the main turn finishing
    if (e.agentId) return next(e)
    const end = endOf(e)
    await tellSnow($, end.mood, end.cue)
    isTurnRunning = false
    toolsInFlight = 0
    ticker?.cancel()
    ticker = null
    const ended = await $.clock.now()
    info = { ...info, working: false, waiting: false, endAt: ended, lastMs: e.durationMs > 0 ? e.durationMs : ended - info.turnAt }
    const u = e.usage
    lastTokens = u ? u.input_tokens + u.cache_creation_input_tokens + u.cache_read_input_tokens + u.output_tokens : null
    await refresh($, true)
    noteCtx(ended)
    if (e.isAborted || e.reason === 'aborted') {
      await setBase($, 'idle')
      return next(e)
    }
    if (e.reason === 'error' || e.reason === 'refusal') {
      await setBase($, 'idle')
      await react($, 'oops', e.reason === 'error' ? 'the turn ended with an error' : 'claude refused that one', 2_200)
      return next(e)
    }
    const ms = e.durationMs > 0 ? e.durationMs : (await $.clock.now()) - turnStartedAt
    const burned = lastTokens ? ` · ${k(lastTokens)} tok` : ''
    await setBase($, 'done', `${duration(ms)} · ${turnTools} tool${turnTools === 1 ? '' : 's'}${burned}`)
    return next(e)
  })

  // the session.compact hook above is skipped in practice (the builtin cc-plugin-sec-default sends that event past
  // user-tier plugins), so /compact typed or pressed plays the animation from here, and an auto-compact from the
  // classic PreCompact / PostCompact events below
  on('classic.PreCompact', async ($, e, next) => {
    markCompact(await $.clock.now())
    if (e.trigger === 'auto') await setBase($, 'compacting')
    return next(e)
  })

  // either trigger: the window is new, so CTX is re-read now, not at the next response
  on('classic.PostCompact', async ($, e, next) => {
    markCompact(await $.clock.now())
    cacheAt = null // the compacted prompt starts a new cache
    await saveCache($)
    await refresh($, true)
    noteCtx(await $.clock.now())
    if (e.trigger === 'auto') {
      if (isTurnRunning) await setBase($, 'thinking', pick(VERBS))
      else await setBase($, 'idle')
    }
    return next(e)
  })

  on('command.run', { command: 'compact' }, async ($, e, next) => {
    await setBase($, 'compacting')
    markCompact(await $.clock.now())
    const result = await next(e) // a next in flight does not count against the hook's time
    markCompact(await $.clock.now())
    cacheAt = null // the compacted prompt starts a new cache
    await saveCache($)
    await refresh($, true)
    noteCtx(await $.clock.now())
    if (isTurnRunning) await setBase($, 'thinking', pick(VERBS))
    else await setBase($, 'idle')
    return result
  })

  // Compact: runs the /compact command, not awaited, so the hook returns at once (a compaction runs longer
  // than the 30 s a hook may hold $ for, which is how $.session.compact() from a press failed)
  on('ui.press', { plugin: 'clawd-buddy-gauges', element: 'compact' }, async ($, e) => {
    noteCompact('compacting…')
    void $.command
      .run({ command: 'compact' })
      .catch((err: unknown) => noteCompact(`compact failed: ${err instanceof Error ? err.message : String(err)}`))
    return { element: e.element }
  })

  // ⌫: runs /clear, as Compact runs /compact
  on('ui.press', { plugin: 'clawd-buddy-gauges', element: 'clear' }, async ($, e) => {
    void $.command
      .run({ command: 'clear' })
      .catch((err: unknown) => noteCompact(`clear failed: ${err instanceof Error ? err.message : String(err)}`))
    return { element: e.element }
  })

  // typed or pressed: the context is empty and nothing of it is cached, so the band says so at once
  on('command.run', { command: 'clear' }, async ($, e, next) => {
    const result = await next(e)
    markCompact(await $.clock.now())
    cacheAt = null
    await saveCache($)
    await refresh($, true)
    return result
  })

  // ⎇ opens or closes the rows; a repo in the first opens its branches, a branch switches that repo to it
  on('ui.press', { plugin: 'clawd-buddy-gauges' }, async ($, e, next) => {
    const el = e.element
    if (el !== 'branch' && el !== 'branch-back' && !el.startsWith('repo:') && !el.startsWith('branch:')) return next(e)
    const open = await read($, branchMenu)
    const show = async (menu: BranchMenu | null | undefined) => {
      if (menu === undefined) $.ui.toast('clawd-buddy-gauges: could not list the branches')
      await update($, branchMenu, () => menu ?? null)
      return { element: el }
    }
    try {
      if (el === 'branch') {
        if (open) return show(null)
        await findRepos($)
        if (!repos.length) {
          $.ui.toast('No git repo in this folder')
          return show(null)
        }
        return show(repos.length === 1 ? (await branchList($, repos[0]!, false)) ?? undefined : await folderMenu($))
      }
      if (el === 'branch-back') return show(await folderMenu($))
      if (el.startsWith('repo:')) return show((await branchList($, el.slice('repo:'.length), true)) ?? undefined)
      const name = el.slice('branch:'.length)
      if (!open?.dir || name === open.current) return show(null)
      const dir = open.dir
      const dirty = (await git($, dir, 'status', '--porcelain', '--untracked-files=no')).stdout.split('\n').filter(Boolean).length
      const done = await switchKeeping($, dir, open.current, name, dirty)
      $.ui.toast(done.text)
      if (!done.ok) return { element: el }
      return show(null)
    } catch (err) {
      $.ui.toast(`clawd-buddy-gauges: ${err instanceof Error ? err.message : String(err)}`)
      return { element: el }
    }
  })

  // a click on the pet (pet-client.tsx posts it): the next animation of the same mood, in turn, handed straight back as the next props
  on('ui.message', async ($, e, next) => {
    if (e.element === 'snow') {
      const { snowman, big } = (e.data ?? {}) as { snowman?: unknown; big?: Partial<PetSnow> }
      if (snowman) $.ui.toast('⛄ Snowman built!')
      if (big && typeof big.snow === 'number' && typeof big.deeds === 'number' && DEEDS.includes(big.deed!) && MODES.includes(big.mode!)) {
        const { coming } = big
        const to: PetSnow = {
          snow: Math.min(3, Math.max(0, Math.floor(big.snow) || 0)), deed: big.deed!, deeds: big.deeds, mode: big.mode!, since: typeof big.since === 'number' ? big.since : 0,
          coming: coming && typeof coming.at === 'number' && DEEDS.includes(coming.deed) ? { deed: coming.deed, at: coming.at } : null,
        }
        const from = await read($, petSnow)
        if (from.snow !== to.snow || from.deeds !== to.deeds || from.mode !== to.mode || from.coming?.at !== to.coming?.at || from.coming?.deed !== to.coming?.deed) await update($, petSnow, () => to)
      }
      return {}
    }
    if (e.element !== 'pet') return next(e)
    const now = await $.clock.now()
    // a click while a reminder shows answers it, in every session, and starts its next interval
    const due = dueNudge(now)
    if (due) {
      await restartNudge($, due, now)
      $.ui.toast(`${NUDGES[due].thanks} Next one in ${minutesLabel(everyMinOf(await read($, settings), due))}.`)
    }
    const l = localTime(now)
    const s = await read($, settings)
    const hat = hatFor(s.hat, l)
    setSeason(hat === 'tet' || holidayHat(l.year, l.month, l.day) === 'tet' ? 'tet' : null)
    const anim = shufflePet(now, parseTheme(s.theme)) + (hat ? `+${hat}` : '')
    if (!isPerched((await read($, base)).kind, now)) return { props: { anim, art: lookArt(anim, false), px: PET_PX } }
    await update($, deskTick, n => (n + 1) % 100_000) // the new look's room may be another
    return { props: { anim, art: lookArt(anim, true), px: perchOf(anim).px, isRoomy: true, ...(await playOf($, anim, null)) } }
  })

  // a Client failed on the desktop: do without it for a while (see clientDown)
  on('ui.fault', async ($, e, next) => {
    if ((e.component === 'AbovePrompt' || e.component === 'BesidePrompt') && ['pet', 'cache', 'snow', 'trees'].includes(e.element)) {
      noteClientDown(e.element === 'trees' ? 'snow' : e.element, await $.clock.now())
      // the app redraws once after a fault, but not after one in that redraw: ask for it
      await update($, deskTick, n => (n + 1) % 100_000)
    }
    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.props.plugin !== 'clawd-buddy-gauges' || e.surface !== 'desktop') return next(e)
    const { Svg } = $.ui.resolve(e)
    return <Svg source={SKY} alt="Snow falling" isInteractive />
  })

  // /clawd-help: what the slash menu has, so a command added later is here by itself
  on('ui.render', { component: 'Pane', requestId: HELP_PANE }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const sections = sectionsOf(await $.command.list(), nowOn(await read($, snow)))
    const folds = await read($, helpFolds)
    const press = async (name: string) => {
      if (isWritten(name)) {
        const { text } = await $.prompt.read()
        if (text.trim()) $.ui.toast(takesMinutes(name) ? `Type /${name} <minutes> to set it.` : `Type /${name} in the message box.`)
        else await $.prompt.fill({ text: `/${name} ` })
        return
      }
      const ran = (await runClawd($, name)) ?? (await $.command.run({ command: name, args: '' }))
      if (ran.text) $.ui.toast(ran.text)
    }
    return (
      <Box flexDirection="column" gap={1}>
        {sections.map(s => ({ ...s, isOpen: folds[s.id] ?? s.isOpen })).map(s => (
          <Box flexDirection="column">
            <Button key={`fold ${s.id}`} plain label={s.title} onPress={() => update($, helpFolds, f => ({ ...f, [s.id]: !s.isOpen }))}>
              <Text bold>{s.isOpen ? '▾' : '▸'} {s.title}</Text><Text dimColor>  {String(s.rows.length)}</Text>
            </Button>
            {s.isOpen && s.rows.map(r => (
              <Box gap={1} justifyContent="space-between">
                <Box flexDirection="column" flexShrink={1}>
                  <Text>/{r.name}</Text>
                  <Text dimColor>{r.description}</Text>
                </Box>
                {r.name !== 'clawd-help' && <Button key={r.name} label={takesMinutes(r.name) ? 'Set' : isWritten(r.name) ? 'Write' : 'Run'} onPress={() => press(r.name)} />}
              </Box>
            ))}
          </Box>
        ))}
      </Box>
    )
  })

  // the pet and the snow float with no frame, standing on the band's top edge. The cell itself is empty, so it starts at the
  // message box's right edge and the snow reaches left from there, over the box's width: the chat pane's, less a gutter
  // each side
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    if (e.surface !== 'desktop') return next(e)
    const { isOn, reset, show = 'penguin', shown = 0, event = null } = await read($, snow)
    const { mood, cue, beat } = await read($, snowCue)
    const s = await read($, settings)
    const isPlay = !s.isPlayOff
    const { kind } = await read($, base)
    await read($, deskTick) // onTick's word that the pet changed
    const { now, pet, scene } = await viewAt($)
    const { Box, Client } = $.ui.resolve(e)
    const width = Math.floor(e.props.floatColumns - 2 * (e.props.maxColumns + 1)) - 2 // the band's edge is a column in, each side
    const height = Math.min(SNOW_ROWS, Math.floor(e.props.floatRows))
    hasPerch = e.props.floatRows >= PERCH_ROWS && width >= PERCH_COLUMNS
    const isPetHere = !s.isHidden && isPerched(kind, now)
    const isSnowHere = isOn && width >= 20 && height >= 3 && !isClientDown('snow', now)
    const perch = perchOf(pet.anim)
    const petHeight = Math.min(perch.height, e.props.floatRows)
    if (!isPetHere && !isSnowHere) return next(e)
    // room beside the band for what rolls off its ends; the app cuts the drawing at the band and the message box
    const side = Math.max(0, Math.min(6, Math.floor(e.props.maxColumns)))
    const below = side > 0 ? 4 : 0
    const look = isSnowHere && width >= 30 ? inSnow(pet.anim) : pet.anim // (as wide as snow-wide.ts asks for)
    // they know how he is, not which look he is in
    const stance = isPetHere ? stanceOf(scene.mood, !!scene.anim) : null
    const isAway = (await read($, petSnow)).mode === 'away'
    const big = stance && { stance, isPlain: isPlain(pet.anim), art: isAway ? playArt(pet.anim.split('+')[1] ?? '') : null, now: isAway ? { ...lookArt(onTheMove(look), true), px: 2.5 * petScale(onTheMove(look)) } : null, bit: bitOf(pet.anim) ?? (isPlain(pet.anim) ? null : ('hero' as const)), look: timesOf(look) }
    const play = { isPlay, event, big, mood, cue, beat, show, shown, reset, side, below }
    return (
      <Box width={0} height={1}>
        {isSnowHere && (
          <Box position="absolute" anchor="above" bottom={-below} right={1 - side} width={width + 2 * side} height={height + below}>
            <Box position="absolute" left={0} top={0} width={width + 2 * side} height={height + below}>
              <Client key="trees" module="./snow-client.tsx" props={{ ...play, part: 'trees' as const }} width={width + 2 * side} height={height + below} />
            </Box>
            <Box position="absolute" left={0} top={0} width={width + 2 * side} height={height + below}>
              <Client key="snow" module="./snow-client.tsx" props={play} width={width + 2 * side} height={height + below} />
            </Box>
          </Box>
        )}
        {/* after the snow, so Clawd stands in front of it and takes its own clicks */}
        {isPetHere && (
          <Box position="absolute" anchor="above" bottom={0} right={perch.right} width={perch.width} height={petHeight}>
            <Client key="pet" module="./pet-client.tsx" props={{ anim: pet.anim, art: lookArt(look, true), px: perch.px, isRoomy: true, ...(await playOf($, pet.anim, stance, isSnowHere)) }} width={perch.width} height={petHeight} />
          </Box>
        )}
      </Box>
    )
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const s: Settings = { ...(await read($, settings)) } as Settings
    if (e.props.hasSurvey || s.isHidden) return next(e)
    await loadCache($)
    await syncNudges($, await $.clock.now())

    // the app only, not the terminal; read deskTick so the band redraws when onTick finds a change
    if (e.surface === 'terminal') return next(e)
    await read($, deskTick)
    // the branch rows: read always (its writes redraw the band), shown only between turns where there is a repo
    // (a menu of the old shape, from before a reload, counts as closed)
    const hasRepo = repos.length > 0
    const openMenu = await read($, branchMenu)
    const isBranchShown = hasRepo && !info.working
    const menu = isBranchShown && openMenu?.items ? openMenu : null
    const { now, scene, pet, sub } = await viewAt($)

    const { Box, Text, Button, Svg } = $.ui.resolve(e)
    // Client is the desktop app's alone: VS Code draws the pet as an Svg (SMIL plays it) and no countdown
    const { Client } = e.surface === 'desktop' ? ($.ui.resolve(e) as Elements['desktop']) : { Client: undefined }
    // the app sizes an Svg from its width prop alone (none: 300px), so the meters' width comes from the band's
    // cells (8 CSS px each) less the pet (85), what the cells overcount past the band's own edge, the Compact button and
    // its gap, and the band's right padding (48 together: the bar then ends ~32 px short of the buttons), and in a repo the ⎇ button and its
    // gap (~48; kept while a turn hides it, so the meters never jump); no inner padding.
    // No border here either (a border pads the band and shifts it): needs-you and reactions speak through the text color
    const end = cacheEnd()
    const isPetClient = !!Client && !isClientDown('pet', now)
    const isCacheClient = !!Client && !isClientDown('cache', now)
    // up on the band's edge the pet leaves its room to the meters; the padding stands in for the gap after it
    const isPetUp = e.surface === 'desktop' && isPerched((await read($, base)).kind, now)
    const meterW = Math.max(300, e.props.bodyColumns * 8 - 48 - (isPetUp ? 0 : PET_W) - (hasRepo ? 48 : 0) - 48) // the last 48: the ⌫ button and its gap
    const row = (
      <Box alignItems="center" gap={1} paddingRight={1} paddingLeft={isPetUp ? 1 : 0}>
        {Svg && !isPetUp && (
          (Client && isPetClient ? (
            <Client key="pet" module="./pet-client.tsx" props={{ anim: pet.anim, art: lookArt(pet.anim, false), px: PET_PX }} width={PET_COLUMNS} height={PET_ROWS} />
          ) : (
            <Svg source={petSvg(pet.anim, now - pet.since)} alt={`Clawd: ${scene.main}`} width={PET_W} height={PET_H} />
          ))
        )}
        {/* minWidth 0 + overflow hidden: the column may shrink below its text, so a long step truncates instead of
            pushing the Compact button out of the band */}
        <Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0} overflow="hidden">
          {Svg && (
            <Box key="meters" width="100%" flexGrow={1}>
              <Svg source={metersFor(now)} alt={metersText()} width={meterW} height={METER_H} isInteractive />
            </Box>
          )}
          {/* one Text, one row: a long step is cut with an ellipsis at the column's edge; the cache countdown after it
              counts in its own Client, so its seconds never redraw the band */}
          <Box key="status" alignItems="center" gap={1} minWidth={0}>
            <Box flexShrink={1} minWidth={0} overflow="hidden">
              <Text mono size="caption" color={scene.isMainDim ? LABEL : scene.color} weight={scene.isMainDim ? 'regular' : 'bold'} wrap="truncate-end">
                {scene.main}
                {sub ? (
                  <Text color={LABEL} weight="regular">
                    {` · ${isPetClient ? sub : sub.replace('click Clawd', `/clawd ${NUDGES[dueNudge(now) ?? 'stand'].command}`)}`}
                  </Text>
                ) : null}
              </Text>
            </Box>
            {Client && isCacheClient && end !== null && (
              <Box key="cache" flexShrink={0}>
                <Client key="cache" module="./cache-client.tsx" props={{ endAt: end, now, color: LABEL, expiredColor: RED }} />
              </Box>
            )}
            {/* VS Code has no Client to count (nor the desktop while its Client is down): it shows only the expiry,
                which onTick's signature redraws once */}
            {!isCacheClient && end !== null && now >= end && (
              <Box key="cache" flexShrink={0}>
                <Text mono size="caption" color={RED} weight="bold" wrap="truncate-end">
                  · cache expired · compact?
                </Text>
              </Box>
            )}
          </Box>
        </Box>
        {/* no Compact while a turn runs: /compact would only queue behind it, and the native button's hover jumped
            with every redraw the turn brings */}
        {isBranchShown && (
          <Box flexShrink={0}>
            <Button key="branch" label={BRANCH_ICON} {...(menu ? { variant: 'primary' as const } : {})} onPress={pressBranch} />
          </Box>
        )}
        {!info.working && (
          <Box flexShrink={0}>
            <Button key="clear" label={CLEAR_ICON} onPress={pressClear} />
          </Box>
        )}
        {!info.working && (
          <Box flexShrink={0}>
            <Button key="compact" label="Compact" onPress={pressCompact} />
          </Box>
        )}
      </Box>
    )
    if (!menu) return row
    // the repos, or one repo's branches latest first (the current one drawn as the primary button). The desktop
    // leaves a wrapped row's rowGap out, so the rows are cut here, by each button's width as the app draws it
    // (~7.6 px a character plus 24 of chrome, measured), and stacked in a column whose gap matches the one across
    const avail = e.props.bodyColumns * 8 - 56
    const lines: (typeof menu.items)[] = [[]]
    let used = 0
    for (const it of menu.items) {
      const w = it.label.length * 7.6 + 24
      const line = lines[lines.length - 1]!
      if (line.length && used + 13 + w > avail) {
        lines.push([it])
        used = w
      } else {
        line.push(it)
        used += (line.length > 1 ? 13 : 0) + w
      }
    }
    return (
      <Box flexDirection="column" gap={1}>
        {row}
        <Box key="branches" flexDirection="column" gap="md" paddingRight={1}>
          {lines.map((line, n) => (
            <Box key={`branches-${n}`} flexWrap="wrap" gap="sm">
              {line.map(it => (it.isCurrent
                ? <Button key={it.key} label={it.label} variant="primary" onPress={pressBranch} />
                : <Button key={it.key} label={it.label} variant="secondary" onPress={pressBranch} />))}
            </Box>
          ))}
        </Box>
      </Box>
    )
  })
}
