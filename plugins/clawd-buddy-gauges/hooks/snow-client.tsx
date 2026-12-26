import type { ClientSurface } from 'claude-code'

import { createKids, isPlaying, setKeep, stepKids } from './snow-kids'
import { sendHome, show, type Show } from './snow-extras'
import { cueIn, setMood, type Cue, type Mood } from './snow-mood'
import { createSim, hoverEnd, isBusy, pointerDown, pointerHover, pointerUp, rectsOf, resizeSim, step, type Area, type Rect, type Sim } from './snow-sim'

// keep: columns at the right end that are the big Clawd's, 0 while he is not there
// side: columns past each end of the ground; below: rows under it
// isPlay: the small Clawds are out
// mood: what Claude is at; cue: the last thing that happened, the `beat`th
// show: what to do right now, the `shown`th time it was asked
export type SnowProps = { show: Show; shown: number; mood: Mood; cue: Cue; beat: number; isPlay: boolean; reset: number; side: number; below: number; keep: number }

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

// lines of words alone: taller shapes are boxes, reported over blank room too
const textsUnder = (surface: ClientSurface<number>, side: number, tall: number): Area[] =>
  surface.beneath.filter(b => b.kind === 'conversation' && b.rows <= 2).map(b => ({ x: (b.x - side) / PW, z: tall - (b.y + b.rows) / PH, w: b.columns / PW, h: b.rows / PH }))
// The app takes the drawing away while it asks something: the next one picks the same snow up again. One that is still
// ticking (another view) keeps its own.
let kept: { sim: Sim; reset: number; at: number } | null = null
const instances = new WeakMap<object, Held>()

export default function Snow(props: SnowProps, surface: ClientSurface<number>) {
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
      const isActive = isBusy(sim) || sim.hand !== null
      // the small Clawds alone need no more than every other frame
      if (own.isPlay && !sim.kids.length) sim.kids = createKids(sim)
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
  setKeep(held.sim, (props.keep ?? 0) / PW)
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
  if (held.shown !== props.shown) {
    held.shown = props.shown
    if (props.isPlay) show(held.sim, props.show)
  }
  held.sim.side = props.side / PW
  held.sim.below = props.below / PH

  const draw = (r: Rect, side: number): ReturnType<typeof Box> => (
    <Box
      key={r.key}
      position="absolute"
      left={r.x * PW + side}
      top={r.y * PH}
      width={r.w * PW + SEAM}
      height={r.h * PH + SEAM}
      {...(r.color ? { backgroundColor: r.color } : {})}
    >
      {r.kids?.map(k => draw(k, 0))}
    </Box>
  )
  return (
    <Box position="relative" width="100%" height="100%" overflow="hidden">
      {rectsOf(held.sim, textsUnder(surface, props.side, tall)).map(r => draw(r, props.side))}
    </Box>
  )
}
