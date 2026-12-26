import type { Season } from './season'

export type Row = { name: string; description: string }
/** `id` stays the same all year; `isOpen` is how it stands until the person folds or unfolds it */
export type Section = { id: string; title: string; isOpen: boolean; rows: Row[] }
/** what is on the band now */
export type Now = { season: Season | null; event: 'noel' | 'newyear' | null }

// a command by its name, or all that begin with it where that ends in a dash. One that no section names is under More, so a
// new command always shows
type Part = { title: string; has: string[]; season?: Season; event?: Now['event'] }
const plays = (...scenes: string[]) => scenes.map(scene => `clawd-play-${scene}`)
const FIRST: Part[] = [
  { title: 'Show and hide', has: ['clawd', 'clawd-on', 'clawd-off', 'clawd-help'] },
  { title: 'On the band', has: ['clawd-play', ...plays('on', 'off'), 'clawd-scene', 'clawd-scene-auto', 'clawd-snow', 'clawd-snow-auto', 'clawd-snow-off'] },
]
// a season begins with the command that keeps it on the band
const YEAR: Part[] = [
  { title: 'Winter (December, January)', season: 'winter', has: ['clawd-scene-winter', 'clawd-snow-', ...plays('truck', 'penguin', 'flock', 'fort', 'fire')] },
  { title: 'Christmas (20 to 26 December)', season: 'winter', event: 'noel', has: plays('tree', 'gift', 'santa') },
  { title: 'New Year (31 December, 1 January)', season: 'winter', event: 'newyear', has: plays('fireworks') },
  { title: 'Spring (February to April)', season: 'spring', has: ['clawd-scene-spring', ...plays('flowers', 'rain', 'bees', 'fire')] },
  { title: 'Summer (May to August)', season: 'summer', has: ['clawd-scene-summer', ...plays('castle', 'wave', 'splash', 'crab', 'ball', 'kite')] },
  { title: 'Autumn (September to November)', season: 'autumn', has: ['clawd-scene-autumn', ...plays('leaves', 'ball', 'fire')] },
]
const LAST: Part[] = [
  { title: 'Hats', has: ['clawd-hat', 'clawd-hat-'] },
  { title: 'Themes', has: ['clawd-theme', 'clawd-theme-'] },
  { title: 'Reminders', has: ['clawd-remind', 'clawd-remind-', 'clawd-water', 'clawd-water-'] },
]

/** the holiday it is comes first of the year's, then the season on the band, then the seasons to come, in their order */
export function sectionsOf(commands: readonly Row[], now: Now = { season: null, event: null }): Section[] {
  const mine = commands.filter(c => /^clawd(-|$)/.test(c.name))
  const isNow = (p: Part) => p.season === now.season && (p.event === undefined || p.event === now.event)
  const from = Math.max(0, YEAR.findIndex(p => p.season === now.season))
  const year = [...YEAR.slice(from), ...YEAR.slice(0, from)]
  const all = [...FIRST, ...year.filter(p => p.event && isNow(p)), ...year.filter(p => !(p.event && isNow(p))), ...LAST]
  const named = new Set(all.flatMap(p => p.has))
  // by its full name if any section has that, else by what it begins with
  const isIn = (name: string, p: Part) => (named.has(name) ? p.has.includes(name) : p.has.some(h => h.endsWith('-') && name.startsWith(h)))
  const rowOf = (c: Row) => ({ name: c.name, description: c.description.replace(/^Clawd: /, '') })
  const at = (name: string, p: Part) => (p.has.includes(name) ? p.has.indexOf(name) : p.has.length)
  const parts = all.map(p => ({
    id: p.title,
    title: p.season && isNow(p) ? `${p.title} · now` : p.title,
    // what can be played now; with an empty band, how to fill it
    isOpen: now.season ? !!p.season && isNow(p) : p.title === 'On the band',
    rows: mine.filter(c => isIn(c.name, p)).sort((a, b) => at(a.name, p) - at(b.name, p)).map(rowOf),
  }))
  return [...parts, { id: 'More', title: 'More', isOpen: false, rows: mine.filter(c => !all.some(p => isIn(c.name, p))).map(rowOf) }].filter(s => s.rows.length > 0)
}

/** these take minutes, so a press writes them in the message box instead of running them */
export const takesMinutes = (name: string) => name === 'clawd-remind' || name === 'clawd-water'

export const asText = (sections: Section[]) =>
  sections.map(s => [s.title, ...s.rows.map(r => `  /${r.name}  ${r.description}`)].join('\n')).join('\n\n')
