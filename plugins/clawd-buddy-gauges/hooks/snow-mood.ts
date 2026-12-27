// What Claude is doing, as the small Clawds take it, and how they act it out. An act of this kind only pauses what one of
// them is at: it goes on with that after. One that has its hands full does it a little later, or not at all.
import { spray, type Sim, byId } from './snow-sim'
import type { Act, Kid } from './snow-kids'

export type Mood = 'idle' | 'work' | 'ask' // ask: the answer ended in a question, and it is the person's turn
export type Cue = 'done' | 'fail' | 'ask' | 'none'
export type Mime = { what: 'hooray' | 'slip' | 'wave' | 'hello'; at: number }

const LONG = 8000 // ms: a shorter answer is nothing to jump about
const AGAIN = 30 // seconds between two waves
const SPARE = 20 // and between two slips: errors come in bunches

/** what the end of a turn is to them */
export const endOf = (e: { answer: string; durationMs: number; reason: string; isAborted: boolean }): { mood: Mood; cue: Cue } => {
  if (e.isAborted || e.reason === 'aborted') return { mood: 'idle', cue: 'none' }
  if (e.reason === 'error' || e.reason === 'refusal') return { mood: 'idle', cue: 'fail' }
  // the last line asks something, whatever marks or smileys come after
  const last = e.answer.trim().split('\n').pop() ?? ''
  if (/[?？][\s*_)"'”’:;=]*$/.test(last)) return { mood: 'ask', cue: 'ask' }
  return { mood: 'idle', cue: e.durationMs >= LONG ? 'done' : 'none' }
}

const due = (s: Sim, k: Kid, what: Mime['what'], seconds: number) => (k.due = { what, until: s.time + seconds })

export const setMood = (s: Sim, mood: Mood) => {
  if (s.mood === mood) return
  s.mood = mood
  for (const k of s.kids) {
    // up and at it
    if (mood === 'work' && k.act === 'rest') k.wait = Math.min(k.wait, k.at + 1 + Math.random() * 2)
    if (mood !== 'ask') {
      if (k.due?.what === 'wave') k.due = null
      if (k.mime?.what === 'wave') (k.mime = null), (k.z = 0)
    }
  }
}

export const cueIn = (s: Sim, cue: Cue) => {
  if (cue === 'done') for (const k of s.kids) due(s, k, 'hooray', 20)
  if (cue === 'ask') {
    s.askAt = s.time + AGAIN
    for (const k of s.kids) due(s, k, 'wave', 20)
  }
  if (cue === 'fail' && s.time > s.slipAt) {
    s.slipAt = s.time + SPARE
    const free = s.kids.filter(k => CAN.includes(k.act))
    const k = free[Math.floor(Math.random() * free.length)]
    if (k) due(s, k, 'slip', 5)
  }
}

const CAN: Act[] = ['rest', 'walk', 'sulk', 'help', 'push', 'scoop', 'pile', 'ready', 'pack', 'toast', 'beside', 'tail']
const TAKES = { hooray: 2.4, slip: 2.4, wave: 4.5, hello: 3 }

/** true while it acts one out, and what it was at waits */
export const mimes = (s: Sim, k: Kid, dt: number): boolean => {
  if (k.due && s.time > k.due.until) k.due = null
  if (k.due && !k.mime && CAN.includes(k.act)) {
    k.mime = { what: k.due.what, at: 0 }
    k.due = null
  }
  const m = k.mime
  if (!m) return false
  m.at += dt
  const ball = byId(s, s.worked)
  if (ball && (ball.id === k.base || ball.id === k.head)) ball.vx = 0
  const was = m.at - dt
  if (m.what === 'hooray') {
    k.z = Math.abs(11 * Math.sin(m.at * 7))
    if (Math.floor(m.at / 0.4) !== Math.floor(was / 0.4)) spray(s, 3, k.x, 28 + k.z, 0, 150, 90)
  } else if (m.what === 'slip') {
    k.z = m.at < 0.4 ? 13 * Math.sin((m.at / 0.4) * Math.PI) : m.at > 2.05 ? 8 * Math.sin(((m.at - 2.05) / 0.35) * Math.PI) : 0
    if (was < 0.4 && m.at >= 0.4) spray(s, 7, k.x, 6, 0, 70, 120)
  }
  k.z = Math.max(0, k.z)
  if (m.at < TAKES[m.what]) return true
  k.mime = null
  k.z = 0
  return false
}

// while it is the person's turn, they wave now and then
export const stepMood = (s: Sim) => {
  if (s.mood === 'ask' && s.time > s.askAt) cueIn(s, 'ask')
}
