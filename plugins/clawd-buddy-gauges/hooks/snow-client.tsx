import type { ClientSurface } from 'claude-code'

import { createKids, isPlaying, stepKids } from './snow-kids'
import { sendHome, show, type Show } from './snow-extras'
import { setMood, type Cue, type Mood } from './snow-mood'
import type { Event } from './snow-event'
import { tell } from './snow-games'
import type { Season } from './season'
import { wordsOf } from './words'
import { createSim, hoverEnd, isBusy, pointerDown, pointerHover, pointerUp, rectsOf, resizeSim, step, treesOf, type Area, type Rect, type Sim } from './snow-sim'

// side: columns past each end of the ground; below: rows under it
// isPlay: the small Clawds are out
// mood: what Claude is at; cue: the last thing that happened, the `beat`th
// show: what to do right now, the `shown`th time it was asked
export type SnowProps = { show: Show; shown: number; mood: Mood; cue: Cue; beat: number; isPlay: boolean; event: Event | null; season: Season; reset: number; side: number; below: number; part?: 'trees' }

// one CSS px: a cell of the band is about 8 by 16
const PW = 0.125
const PH = 0.0625
// boxes overlap by a hair, so rounding leaves no line between them
const SEAM = 0.03
const FRAME_MS = 16
// with nothing going on but flakes, one frame in so many is drawn
const REST = 5

type Held = { shown: number; beat: number; sim: Sim | null; isPlay: boolean; reset: number; made: number; frame: number; at: number }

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
const fieldFor = (wide: number, season: Season) => {
  const f = fields.get(wide)
  return f && f.sim.season === season ? f.sim : null
}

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
      const now = JSON.stringify([f.sim.season, f.sim.h, q.firs.map(o => [o.up, o.shook]), q.up, q.shook, q.nut])
      if (now === me.last) return
      me.last = now
      surface.setState((n += 1))
    })
  }
  own.wide = wide
  const sim = fieldFor(wide, props.season)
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
    const own: Held = { shown: props.shown, beat: props.beat, sim: null, isPlay: props.isPlay, reset: props.reset, made: 0, frame: 0, at: Date.now() }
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
      if (own.isPlay && !sim.kids.length && !sim.away) sim.kids = createKids(sim)
      const isPlay = isPlaying(sim)
      const isHeldBack = sim.hand === null && isPlay && own.frame % 2 !== 0
      if (!surface.isWindowFocused || isHeldBack || (!isActive && !isPlay && (surface.isMotionReduced || own.frame % REST !== 0))) {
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
      if (sim.made !== own.made) {
        own.made = sim.made
        surface.post({ snowman: true })
      }
      surface.setState(own.frame)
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
  if (!held.sim && kept && kept.reset === props.reset && kept.sim.season === props.season && Date.now() - kept.at > 250) {
    held.sim = kept.sim
    held.made = kept.sim.made
    pointerUp(held.sim)
    hoverEnd(held.sim)
  }
  // another season, another field
  if (!held.sim || held.reset !== props.reset || held.sim.season !== props.season) {
    held.sim = createSim(wide, tall, props.side / PW, props.below / PH, props.season)
    held.reset = props.reset
    held.made = 0
  } else if (held.sim.w !== wide || held.sim.h !== tall) resizeSim(held.sim, wide, tall)
  held.isPlay = props.isPlay
  if (!props.isPlay) {
    if (held.sim.kids.length || held.sim.away) sendHome(held.sim)
  } else if (!held.sim.kids.length && !held.sim.away) held.sim.kids = createKids(held.sim)
  setMood(held.sim, props.mood)
  if (held.beat !== props.beat) {
    held.beat = props.beat
    tell(held.sim, props.cue)
  }
  held.sim.isNight = isNight()
  held.sim.event = props.season === 'winter' ? props.event : null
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
