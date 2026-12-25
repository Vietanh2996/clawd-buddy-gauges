export type Row = { name: string; description: string }
export type Section = { title: string; rows: Row[] }

// by the word after /clawd-; a word not named here lands in the last section, so a new command always shows
const TITLES: [string, string[]][] = [
  ['Show and hide', ['', 'on', 'off', 'help']],
  ['Hats', ['hat']],
  ['Themes', ['theme']],
  ['Snow', ['snow']],
  ['Playground', ['play']],
  ['Reminders', ['remind', 'water']],
  ['Accounts', ['accounts']],
]

export function sectionsOf(commands: readonly Row[]): Section[] {
  const mine = commands.filter(c => /^clawd(-|$)/.test(c.name))
  const wordOf = (name: string) => name.split('-')[1] ?? ''
  const known = new Set(TITLES.flatMap(([, words]) => words))
  const rows = (isIn: (word: string) => boolean) =>
    mine.filter(c => isIn(wordOf(c.name))).map(c => ({ name: c.name, description: c.description.replace(/^Clawd: /, '') }))
  return [
    ...TITLES.map(([title, words]) => ({ title, rows: rows(w => words.includes(w)) })),
    { title: 'More', rows: rows(w => !known.has(w)) },
  ].filter(s => s.rows.length > 0)
}

/** these take minutes, so a press writes them in the message box instead of running them */
export const takesMinutes = (name: string) => name === 'clawd-remind' || name === 'clawd-water'

/** so do these: one takes a number and a name, the other answers with a list too long for a toast */
export const isWritten = (name: string) => takesMinutes(name) || name === 'clawd-accounts' || name === 'clawd-accounts-name'

export const asText = (sections: Section[]) =>
  sections.map(s => [s.title, ...s.rows.map(r => `  /${r.name}  ${r.description}`)].join('\n')).join('\n\n')
