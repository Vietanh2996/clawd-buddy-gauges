import type { ClientSurface } from 'claude-code'

import { createKids, isPlaying, stepKids } from './snow-kids'
import { sendHome, show, type Show } from './snow-extras'
import { cueIn, setMood, type Cue, type Mood } from './snow-mood'
import type { Event } from './snow-event'
import { setBig, type About, type Deed, type Stance } from './snow-big'
import { tickLook } from './snow-wide'
import { darkAt, isDarkSoon } from './snow-dark'
import { signOf, signOfStop } from './scenery'
import { wordsOf } from './words'
import { createSim, hoverEnd, isBusy, pointerDown, pointerHover, pointerUp, rectsOf, resizeSim, step, treesOf, type Area, type Rect, type Sim } from './snow-sim'

// side: columns past each end of the ground; below: rows under it
// isPlay: the small Clawds are out
// mood: what Claude is at; cue: the last thing that happened, the `beat`th
// big: how the big Clawd on the band's edge is and what is known of him, or null while he is not there
// show: what to do right now, the `shown`th time it was asked
export type SnowProps = { show: Show; shown: number; mood: Mood; cue: Cue; beat: number; isPlay: boolean; event: Event | null; big?: (About & { stance: Stance }) | null; reset: number; side: number; below: number; part?: 'trees' }

// one CSS px: a cell of the band is about 8 by 16
const PW = 0.125
const PH = 0.0625
// boxes overlap by a hair, so rounding leaves no line between them
const SEAM = 0.03
const FRAME_MS = 16
const LOOK_MS = 100 // as pet-client.tsx goes through his look: the two are to keep in step
// with nothing going on but flakes, one frame in so many is drawn
const REST = 5

type Held = { shown: number; beat: number; sim: Sim | null; isPlay: boolean; reset: number; made: number; told: string; due: { deed: Deed; at: number } | null; frame: number; at: number }

const isNight = () => {
  const hour = new Date().getHours()
  return hour >= 20 || hour < 5
}

const textsUnder = (surface: ClientSurface<number>, side: number, tall: number): Area[] =>
  wordsOf(surface.beneath, side, surface.columns - side).map(b => ({ x: (b.x - side) / PW, z: tall - (b.y + b.rows) / PH, w: b.columns / PW, h: b.rows / PH }))
// The app takes the drawing away while it asks something: the next one picks the same snow up again. One that is still
// ticking (another view) keeps its own.
let kept: { sim: Sim; reset: number; at: number } | null = null
const instances = new WeakMap<object, Held>()

// The app takes only so much in one drawing, so the trees are one of their own, behind. It looks up the field its twin
// in front keeps (by width: another window has another), and says that it is there; without it the twin draws them.
const fields = new Map<number, { sim: Sim }>()
const treesAt = new Map<number, number>()
const TREES_MS = 50
const treesIn = new WeakMap<object, { wide: number; last: string }>()

function Trees(props: SnowProps, surface: ClientSurface<number>) {
  const { Box } = surface.elements
  const wide = Math.floor((surface.columns - 2 * props.side) / PW)
  const tall = Math.floor((surface.rows - props.below) / PH)
  let own = treesIn.get(surface)
  if (!own) {
    const me = { wide, last: '' }
    own = me
    treesIn.set(surface, me)
    let n = 0
    surface.every(TREES_MS, () => {
      const f = fields.get(me.wide)
      if (!f) return
      treesAt.set(me.wide, Date.now())
      const q = f.sim.trunk
      const now = JSON.stringify([f.sim.h, q.firs.map(signOf), signOf(q), signOfStop(f.sim)])
      if (now === me.last) return
      me.last = now
      surface.setState((n += 1))
    })
  }
  own.wide = wide
  const sim = fields.get(wide)?.sim
  return (
    <Box position="relative" width="100%" height="100%" overflow="hidden">
      {sim ? treesOf(sim, textsUnder(surface, props.side, tall)).map(r => draw(Box, r, props.side)) : null}
    </Box>
  )
}

const draw = (Box: ClientSurface<number>['elements']['Box'], r: Rect, side: number): ReturnType<typeof Box> => (
  <Box
    key={r.key}
    position="absolute"
    left={r.x * PW + side}
    top={r.y * PH}
    width={r.w * PW + SEAM}
    height={r.h * PH + SEAM}
    {...(r.color ? { backgroundColor: r.color } : {})}
  >
    {r.kids?.map(k => draw(Box, k, 0))}
  </Box>
)

export default function Snow(props: SnowProps, surface: ClientSurface<number>) {
  if (props.part === 'trees') return Trees(props, surface)
  const { Box } = surface.elements
  let held = instances.get(surface)
  if (!held) {
    const own: Held = { shown: props.shown, beat: props.beat, sim: null, isPlay: props.isPlay, reset: props.reset, made: 0, told: '', due: null, frame: 0, at: Date.now() }
    held = own
    instances.set(surface, own)
    surface.every(FRAME_MS, () => {
      const { sim } = own
      if (!sim) return
      own.frame += 1
      const now = Date.now()
      kept = { sim, reset: own.reset, at: now }
      if (fields.size > 6 && !fields.has(sim.w)) fields.clear()
      fields.set(sim.w, { sim })
      const isActive = isBusy(sim) || sim.hand !== null
      // the small Clawds alone need no more than every other frame
      if (own.isPlay && !sim.kids.length) sim.kids = createKids(sim)
      const isPlay = isPlaying(sim)
      const isHeldBack = sim.hand === null && isPlay && own.frame % 2 !== 0
      // (the dark does not stay because the window is left)
      if ((!surface.isWindowFocused && !darkAt(sim)) || isHeldBack || (!isActive && !isPlay && (surface.isMotionReduced || own.frame % REST !== 0))) {
        if (!surface.isWindowFocused) own.at = now
        return
      }
      // by the clock, so a late frame moves things further, not slower
      const gone = Math.min(0.1, (now - own.at) / 1000)
      own.at = now
      const n = Math.max(1, Math.ceil(gone / 0.05))
      for (let k = 0; k < n; k++) {
        if (!surface.isMotionReduced) stepKids(sim, gone / n)
        step(sim, gone / n, !surface.isMotionReduced)
      }
      // one post a frame is all that gets through, so what there is to say goes in one
      // His own drawing gets it by way of the hooks module, which takes a while: so what is on its way to him is told ahead,
      // with the time by the clock, and what has happened with the time it did
      const clock = (at: number) => Math.round(now + (at - sim.time) * 1000)
      const next = sim.big?.coming
      let due = next ? { deed: next.deed, at: clock(next.at) } : null
      if (due && own.due?.deed === due.deed && Math.abs(own.due.at - due.at) < 80) due = own.due
      own.due = due
      const big = sim.big && { coming: due, since: clock(sim.big.deedAt), snow: Math.floor(sim.big.snow), deed: sim.big.deed, deeds: sim.big.deeds, mode: isDarkSoon(sim) && sim.big.mode === 'look' ? 'dark' : sim.big.mode }
      const told = big ? `${big.snow} ${big.deeds} ${big.mode} ${due ? `${due.deed} ${due.at}` : ''}` : own.told
      if (sim.made !== own.made || told !== own.told) {
        surface.post({ ...(sim.made !== own.made ? { snowman: true } : {}), ...(told !== own.told ? { big } : {}) })
        own.made = sim.made
        own.told = told
      }
      surface.setState(own.frame)
    })
    surface.every(LOOK_MS, () => {
      if (own.sim) tickLook(own.sim, LOOK_MS / 1000, !surface.isWindowFocused || surface.isMotionReduced || own.sim.big === null || (own.sim.big.mode !== 'look' && own.sim.big.out?.what !== 'look'))
    })
    surface.onPointer(e => {
      const { sim } = own
      if (!sim) return
      if (e.type === 'enter' || e.type === 'leave') {
        if (sim.held === null && !sim.grab) hoverEnd(sim)
        return
      }
      const x = (e.fine?.x ?? e.x + 0.5) / PW - sim.side
      const y = (e.fine?.y ?? e.y + 0.5) / PH
      if (e.type === 'down' && e.button !== 'right' && e.button !== 'middle') pointerDown(sim, x, y)
      else if (e.type === 'up') {
        pointerHover(sim, x, y)
        pointerUp(sim)
      } else pointerHover(sim, x, y)
    })
  }

  const wide = Math.floor((surface.columns - 2 * props.side) / PW)
  const tall = Math.floor((surface.rows - props.below) / PH)
  if (wide < 80 || tall < 40) return <Box width="100%" height="100%" />
  if (!held.sim && kept && kept.reset === props.reset && Date.now() - kept.at > 250) {
    held.sim = kept.sim
    held.made = kept.sim.made
    pointerUp(held.sim)
    hoverEnd(held.sim)
  }
  if (!held.sim || held.reset !== props.reset) {
    held.sim = createSim(wide, tall, props.side / PW, props.below / PH)
    held.reset = props.reset
    held.made = 0
  } else if (held.sim.w !== wide || held.sim.h !== tall) resizeSim(held.sim, wide, tall)
  held.isPlay = props.isPlay
  if (!props.isPlay) {
    if (held.sim.kids.length) sendHome(held.sim)
  } else if (!held.sim.kids.length) held.sim.kids = createKids(held.sim)
  setMood(held.sim, props.mood)
  if (held.beat !== props.beat) {
    held.beat = props.beat
    cueIn(held.sim, props.cue)
  }
  held.sim.isNight = isNight()
  held.sim.event = props.event
  setBig(held.sim, props.big?.stance ?? null, props.big ?? undefined)
  // nothing moves for one who wants no motion: he stays in
  if (surface.isMotionReduced && held.sim.big?.out) held.sim.big.out = null
  if (held.shown !== props.shown) {
    held.shown = props.shown
    if (props.isPlay) show(held.sim, props.show)
  }
  held.sim.side = props.side / PW
  held.sim.below = props.below / PH

  return (
    <Box position="relative" width="100%" height="100%" overflow="hidden">
      {rectsOf(held.sim, textsUnder(surface, props.side, tall), Date.now() - (treesAt.get(wide) ?? 0) < 1000).map(r => draw(Box, r, props.side))}
    </Box>
  )
}
