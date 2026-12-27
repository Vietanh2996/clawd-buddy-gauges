// The pet: clawd-crew's Clawds (crew-sprites.js) and its rules for which one shows. A tool picks a mood as crew's
// describeTool does, a mood plays one of its animations (three to six) at random, and a new mood waits until the shown one
// has had 2 s, unless either is urgent (waiting, done, error).

import type { PetTheme } from '../types'
import { HERO_VARIANTS, PALETTE, VARIANTS, W, framesOf, roomyFramesOf } from './crew-sprites.js'

export type Mood =
  | 'idle' | 'sleeping' | 'thinking' | 'responding' | 'typing' | 'reading' | 'searching' | 'running' | 'browsing'
  | 'delegating' | 'rallying' | 'planning' | 'tooling' | 'waiting' | 'done' | 'error' | 'compacting'

export const moodForTool = (tool: string): Mood => {
  switch (tool) {
    case 'Edit': case 'MultiEdit': case 'Write': case 'NotebookEdit':
      return 'typing'
    case 'Read':
      return 'reading'
    case 'Grep': case 'Glob': case 'ToolSearch':
      return 'searching'
    case 'Bash': case 'PowerShell': case 'BashOutput': case 'TaskOutput': case 'Monitor':
      return 'running'
    case 'WebFetch': case 'WebSearch':
      return 'browsing'
    case 'Agent': case 'Task': case 'SendMessage':
      return 'delegating'
    case 'Workflow':
      return 'rallying'
    case 'TodoWrite': case 'TaskCreate': case 'TaskUpdate': case 'TaskList': case 'TaskGet': case 'EnterPlanMode':
      return 'planning'
    case 'ExitPlanMode': case 'AskUserQuestion':
      return 'waiting'
  }
  if (tool.startsWith('mcp__') && /browser|chrome|playwright|puppeteer/i.test(tool.split('__')[1] ?? '')) return 'browsing'
  return 'tooling'
}

const HOLD_MS = 2_000
const URGENT = new Set<Mood>(['waiting', 'done', 'error'])
let shown: { mood: Mood; anim: string; since: number; theme: PetTheme } | null = null

// the time of day leans some moods to some looks: coffee and a stretch in the morning, yawns at night
export type DayPart = 'morning' | 'day' | 'night'
export const dayPartOf = (hour: number): DayPart => (hour >= 6 && hour < 9 ? 'morning' : hour >= 23 || hour < 5 ? 'night' : 'day')
const PREFER: Record<DayPart, Partial<Record<Mood, string[]>>> = {
  morning: { idle: ['idle.coffee'] },
  day: {},
  night: { idle: ['idle.yawn', 'idle'] },
}

// looks kept for their moment, never picked at random or by a click: the reminders' stretch and drink
const CUED = new Set(['idle.stretch', 'idle.drink'])
// looks put away: still drawn by crew-sprites.js (docs/PETS.md lists them), never shown
export const ARCHIVED = new Set(['idle.crab', 'thinking.cube', 'thinking.ultrathink', 'running.progress', 'idle.lixi', 'compacting.squeeze', 'idle', 'idle.coffee', 'idle.tune', 'thinking', 'thinking.pace', 'thinking.wizard', 'responding', 'responding.letter', 'responding.board', 'running', 'browsing', 'tooling', 'done', 'done.wink'])
// looks kept for their season: the peach-branch photo only over Tết
const SEASONAL: Record<string, string> = { 'idle.peach': 'tet' }
let season: string | null = null
export const setSeason = (s: string | null) => { season = s }
const variantsOf = (mood: Mood) =>
  (VARIANTS[mood] ?? [[mood, 'Classic']]).filter(([anim]) => !CUED.has(anim) && !ARCHIVED.has(anim) && (!SEASONAL[anim] || SEASONAL[anim] === season))

/** looks in a costume of their own */
export const HERO_LOOKS = new Set(Object.values(HERO_VARIANTS).flatMap(looks => Object.values(looks)))
const themedAnim = (theme: PetTheme, mood: Mood) => theme === 'classic' ? undefined : HERO_VARIANTS[theme]?.[mood]

const randomAnim = (mood: Mood, part: DayPart = 'day') => {
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)]!
  const preferred = PREFER[part][mood]?.filter(anim => !ARCHIVED.has(anim))
  if (preferred?.length && Math.random() < 0.75) return pick(preferred)
  return pick(variantsOf(mood))[0]
}

// A click cycles the current mood's hero and classic looks, kept until the mood changes.
export const shufflePet = (now: number, theme: PetTheme = 'classic') => {
  const mood = shown?.mood ?? 'idle'
  const hero = themedAnim(theme, mood)
  const list = variantsOf(mood).map(([anim]) => anim)
  if (hero) list.unshift(hero)
  const current = shown?.theme === theme ? shown.anim : ''
  if (list.length) shown = { mood, anim: list[(list.indexOf(current) + 1) % list.length]!, since: now, theme }
  return shown?.anim ?? randomAnim(mood)
}

// the animation to show now, and when it started
export const petAnim = (wanted: Mood, now: number, part: DayPart = 'day', theme: PetTheme = 'classic') => {
  if (shown?.mood === wanted && shown.theme === theme) return shown
  const isDue = !shown || shown.theme !== theme || URGENT.has(wanted) || URGENT.has(shown.mood) || now - shown.since >= HOLD_MS
  if (isDue) shown = { mood: wanted, anim: themedAnim(theme, wanted) ?? randomAnim(wanted, part), since: now, theme }
  return shown!
}

// The three-quarter looks are drawn on a body 10 pixels wide, the others on one of 12: where there is room (on the band's
// edge) they are drawn that much larger, so Clawd keeps his size from look to look
export const NARROW = new Set([
  'reading.recipe', 'tooling.chop', 'responding.serve', 'running.wok', 'running.bazooka', 'error.flamethrower', 'done.katana',
  'searching.stealth', 'running.naruto', 'delegating.bunshin',
])
const NARROW_THERE = new Set(['play.katana', 'play.bazooka', 'play.naruto', 'play.stealth', 'play.lurk']) // the same, as they are over the snow
export const petScale = (anim: string) => (NARROW.has(anim.split('+')[0]!) || NARROW_THERE.has(anim.split('+')[0]!) ? 12 / 10 : 1)
// These aim, run or work to the right. On the edge he stands at the band's right end, with nothing beyond him: there they are
// drawn the other way about, towards the band
export const TURNED = new Set([
  'running.bazooka', 'running.gatling', 'error.flamethrower', 'done.katana', 'play.katana', 'play.bazooka', 'play.naruto', 'play.kickflip',
  'running.naruto', 'running.jog', 'running.treadmill', 'running.wheelbarrow', 'running.iron-man', 'running.flash', 'browsing.dino', 'idle.kickflip',
  'idle.boxing', 'idle.hoops', 'tooling.hammer', 'tooling.build', 'tooling.dig', 'tooling.chop', 'running.wok', 'compacting.vacuum', 'compacting.sweep',
  'searching.firefly', 'responding.sax', 'waiting.thirsty-sprout',
  'tooling.thor', 'waiting.captain-america', 'searching.spider-man', 'error.hawkeye', 'tooling.green-lantern', 'waiting.wonder-woman', 'reading.cyborg',
])
/** over the snow these go through the whole band (snow-dark.ts, snow-show.ts): what of that is in his frame is left to it */
const SNOWY: Record<string, string> = { 'done.katana': 'play.katana', 'running.bazooka': 'play.bazooka', 'searching.flashlight': 'play.flashlight', 'typing.matrix': 'play.matrix', 'thinking.power': 'play.power', 'browsing.surf': 'play.surf', 'searching.stealth': 'play.lurk' }
/** and these are on the move there: without the scenery that goes by in his frame */
const MOVING: Record<string, string> = { 'running.naruto': 'play.naruto', 'idle.kickflip': 'play.kickflip', 'play.lurk': 'play.stealth' }
const swap = (anim: string, by: Record<string, string>) => {
  const [base, hat] = anim.split('+') as [string, string?]
  return by[base] ? by[base] + (hat ? `+${hat}` : '') : anim
}
export const inSnow = (anim: string) => swap(anim, SNOWY)
export const onTheMove = (look: string) => swap(look, MOVING)
// what is written there still reads from left to right: the frames, and where in them
const WORDS: Record<string, [from: number, to: number, x: number, y: number, w: number, h: number][]> = {
  'idle.boxing': [[19, 19, 0, 3, 24, 7], [20, 23, 0, 2, 24, 7]],
  'waiting.captain-america': [[0, 4, 19, 0, 3, 6], [16, 18, 19, 0, 3, 6]],
  'waiting.wonder-woman': [[0, 5, 20, 1, 3, 11], [13, 14, 20, 1, 3, 6]],
}
type Roomy = ReturnType<typeof roomyFramesOf>
const turned = new Map<string, Roomy>()
/** a look as it is drawn on the band's edge, with all it draws past its frame */
export const perchedOf = (anim: string): Roomy => {
  const base = anim.split('+')[0]!
  const look = roomyFramesOf(anim)
  if (!TURNED.has(base)) return look
  const known = turned.get(anim)
  if (known) return known
  const { w, h } = look
  const out: Roomy = {
    ...look, left: look.right, right: look.left,
    frames: look.frames.map((grid, n) => {
      const g = new Uint8Array(w * h)
      for (let i = 0; i < w * h; i++) g[i - (i % w) + w - 1 - (i % w)] = grid[i]!
      for (const [from, to, x, y, wide, tall] of WORDS[base] ?? [])
        if (n >= from && n <= to) for (let r = y; r < y + tall; r++) g.set(grid.subarray(r * w + x, r * w + x + wide), r * w + w - x - wide)
      return g
    }),
  }
  turned.set(anim, out)
  return out
}
// how large the whole of a look is, in its own pixels, and how much of that is past the right of the usual frame
export const petRoom = (anim: string) => {
  const { w, h, right } = perchedOf(anim)
  return { w, h, right }
}

// rows 0-17: the last two only ever held the tile's shadow
const ROWS_DRAWN = 18
export const PET_ASPECT = W / ROWS_DRAWN

const svgCache = new Map<string, string>()

// one animation as a self-contained SVG, no tile: SMIL flips the frames. The app rebuilds the Svg on every redraw
// of the band (4 a second), which restarts SMIL, so each build begins `elapsed` into the loop and plays on from there
export const petSvg = (anim: string, elapsed = 0) => {
  const begin = (Math.max(0, elapsed) / 1000).toFixed(2)
  const hit = svgCache.get(anim)
  if (hit) return hit.replaceAll('@B@', begin)
  const { ms, frames } = framesOf(anim)
  const n = frames.length
  const dur = +((ms * n) / 1000).toFixed(4)
  const t = (x: number) => +x.toFixed(4)
  const groups = frames.map((grid, i) => {
    const byColor = new Map<number, string>()
    for (let y = 0; y < ROWS_DRAWN; y++) {
      let x = 0
      while (x < W) {
        const c = grid[y * W + x] ?? 0
        let w = 1
        while (x + w < W && grid[y * W + x + w] === c) w++
        if (c) byColor.set(c, (byColor.get(c) ?? '') + `M${x} ${y}h${w}v1h-${w}z`)
        x += w
      }
    }
    const paths = [...byColor].map(([c, d]) => `<path fill="${PALETTE[c]}" d="${d}"/>`).join('')
    if (n === 1) return `<g>${paths}</g>`
    const from = t(i / n)
    const to = t((i + 1) / n)
    const [values, keyTimes] =
      i === 0 ? ['visible;hidden', `0;${to}`] : i === n - 1 ? ['hidden;visible', `0;${from}`] : ['hidden;visible;hidden', `0;${from};${to}`]
    return `<g visibility="${i === 0 ? 'visible' : 'hidden'}"><animate attributeName="visibility" values="${values}" keyTimes="${keyTimes}" dur="${dur}s" calcMode="discrete" begin="-@B@s" repeatCount="indefinite"/>${paths}</g>`
  })
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${ROWS_DRAWN}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet"><g shape-rendering="crispEdges">${groups.join('')}</g></svg>`
  svgCache.set(anim, svg)
  return svg.replaceAll('@B@', begin)
}
