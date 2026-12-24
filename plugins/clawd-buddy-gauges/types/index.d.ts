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
  /** snow on the band: `auto` (Christmas week, as the Santa hat) unless set, `on` or `off` */
  snow?: string
  /** with the snow, flakes over the whole window: a theme backdrop, so off unless asked for */
  isSnowSky?: boolean
}

/** the snow as it shows now; `reset` counts the times fresh snow was asked for */
export type Snow = { isOn: boolean; reset: number }

/** a button of the branch rows: `repo:<dir>`, `branch:<name>` or `branch-back` */
export type BranchItem = { key: string; label: string; isCurrent: boolean }
/**
 * the rows under the band: the session folder's repos (dir null), or one repo's local branches (dir relative to the
 * session's folder, current the branch it is on, '' when detached)
 */
export type BranchMenu = { dir: string | null; current: string; items: BranchItem[] }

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
    }
  }
}
