export type BaseKind = 'thinking' | 'working' | 'needs' | 'done' | 'compacting' | 'idle'

export type Base = {
  kind: BaseKind
  since: number
  /** thinking verb, tool detail, done summary, what is needed */
  line: string
  /** tool name, or permission / question / plan for needs */
  detail: string
}

export type ReactionKind = 'oops' | 'testsFail' | 'testsPass'

export type Reaction = { kind: ReactionKind; line: string; until: number }

export type PetTheme = 'classic' | 'avengers' | 'justice-league'

export type Settings = {
  isHidden: boolean
  /** minutes between stand-up reminders: unset 60, 0 off */
  remindMin?: number
  /** minutes between drink-water reminders: unset 45, 0 off */
  waterMin?: number
  /** `auto` (the calendar and the clock), `none`, or a hat's name */
  hat?: string
  theme?: PetTheme
  /** what lies on the band: `auto` (by the season) unless set, `on` (snow), `off`, or a season by name */
  snow?: string
  /** with the snow, flakes over the whole window: a theme backdrop, so off unless asked for */
  isSnowSky?: boolean
  /** no small Clawds playing, whatever the season */
  isPlayOff?: boolean
}

/** the snow as it shows now; `reset` counts the times fresh snow was asked for, `shown` those a scene was */
export type Snow = {
  isOn: boolean; reset: number; show?: SnowScene; shown?: number
  /** the holiday it is */
  event?: 'noel' | 'newyear' | null
  /** what it is made of */
  season?: Season
}
export type Season = 'winter' | 'spring' | 'summer' | 'autumn'
export type SnowScene = 'truck' | 'fire' | 'penguin' | 'flock' | 'fort' | 'tree' | 'gift' | 'fireworks' | 'santa' | 'ball' | 'kite' | 'flowers' | 'castle' | 'wave' | 'leaves' | 'splash' | 'crab' | 'rain' | 'bees'

/** what Claude is at, for the small Clawds in the snow; `beat` counts the things that happened, `cue` is the last */
export type SnowCue = { mood: 'idle' | 'work' | 'ask'; cue: 'done' | 'fail' | 'ask' | 'none'; beat: number }

/** a button of the branch rows: `repo:<dir>`, `branch:<name>` or `branch-back` */
export type BranchItem = { key: string; label: string; isCurrent: boolean }
/**
 * the rows under the band: the session folder's repos (dir null), or one repo's local branches (dir relative to the
 * session's folder, current the branch it is on, '' when detached)
 */
export type BranchMenu = { dir: string | null; current: string; items: BranchItem[] }

/** the help's sections the person folded (false) or unfolded (true), by id */
export type HelpFolds = Record<string, boolean>

export type ToolsToday = { date: string; count: number }

declare module 'claude-code' {
  interface PluginState {
    'clawd-buddy-gauges': {
      base: Base
      reaction: Reaction | null
      settings: Settings
      tick: number
      deskTick: number
      toolsToday: ToolsToday
      demoStart: number | null
      branchMenu: BranchMenu | null
      snow: Snow
      snowCue: SnowCue
      helpFolds: HelpFolds
    }
  }
}
