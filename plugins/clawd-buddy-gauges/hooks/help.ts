export type Row = { name: string; description: string }
/** `id` stays the same; `isOpen` is how it stands until the person folds or unfolds it */
export type Section = { id: string; title: string; isOpen: boolean; rows: Row[] }
/** what is on the band now */
export type Now = { isSnow: boolean; event: 'noel' | 'newyear' | null }

// a command by its name, or all that begin with it where that ends in a dash. One that no section names is under More, so a
// new command always shows
type Part = { title: string; has: string[]; event?: Now['event'] }
const plays = (...scenes: string[]) => scenes.map(scene => `clawd-play-${scene}`)
const SNOW: Part = { title: 'Snow', has: ['clawd-snow', 'clawd-snow-auto', 'clawd-snow-on', 'clawd-snow-off', 'clawd-snow-'] }
const PLAY: Part = { title: 'Small Clawds in the snow', has: ['clawd-play', ...plays('on', 'off', 'truck', 'penguin', 'flock', 'fort', 'fire', 'buddy', 'prank'), 'clawd-play-'] }
const HOLIDAYS: Part[] = [
  { title: 'Christmas (20 to 26 December)', event: 'noel', has: plays('tree', 'gift', 'santa') },
  { title: 'New Year (31 December, 1 January)', event: 'newyear', has: plays('fireworks') },
]
const PARTS: Part[] = [
  { title: 'Show and hide', has: ['clawd', 'clawd-on', 'clawd-off', 'clawd-help'] },
  SNOW, PLAY, ...HOLIDAYS,
  { title: 'Hats', has: ['clawd-hat', 'clawd-hat-'] },
  { title: 'Themes', has: ['clawd-theme', 'clawd-theme-'] },
  { title: 'Reminders', has: ['clawd-remind', 'clawd-remind-', 'clawd-water', 'clawd-water-'] },
  { title: 'Accounts', has: ['clawd-accounts', 'clawd-accounts-'] },
]

/** the holiday it is comes before the snow it is in */
export function sectionsOf(commands: readonly Row[], now: Now = { isSnow: false, event: null }): Section[] {
  const mine = commands.filter(c => /^clawd(-|$)/.test(c.name))
  const isNow = (p: Part) => now.isSnow && !!p.event && p.event === now.event
  const all = [PARTS[0]!, ...PARTS.filter(isNow), ...PARTS.slice(1).filter(p => !isNow(p))]
  const named = new Set(all.flatMap(p => p.has))
  // by its full name if any section has that, else by what it begins with
  const isIn = (name: string, p: Part) => (named.has(name) ? p.has.includes(name) : p.has.some(h => h.endsWith('-') && name.startsWith(h)))
  const rowOf = (c: Row) => ({ name: c.name, description: c.description.replace(/^Clawd: /, '') })
  const at = (name: string, p: Part) => (p.has.includes(name) ? p.has.indexOf(name) : p.has.length)
  const parts = all.map(p => ({
    id: p.title,
    title: isNow(p) ? `${p.title} · now` : p.title,
    // what can be played now; without snow, how to have some
    isOpen: now.isSnow ? isNow(p) || p === PLAY : p === SNOW,
    rows: mine.filter(c => isIn(c.name, p)).sort((a, b) => at(a.name, p) - at(b.name, p)).map(rowOf),
  }))
  return [...parts, { id: 'More', title: 'More', isOpen: false, rows: mine.filter(c => !all.some(p => isIn(c.name, p))).map(rowOf) }].filter(s => s.rows.length > 0)
}

/** these take minutes, so a press writes them in the message box instead of running them */
export const takesMinutes = (name: string) => name === 'clawd-remind' || name === 'clawd-water'

/** so do these: one takes a number and a name, the other answers with a list too long for a toast */
export const isWritten = (name: string) => takesMinutes(name) || name === 'clawd-accounts' || name === 'clawd-accounts-name'

export const asText = (sections: Section[]) =>
  sections.map(s => [s.title, ...s.rows.map(r => `  /${r.name}  ${r.description}`)].join('\n')).join('\n\n')
