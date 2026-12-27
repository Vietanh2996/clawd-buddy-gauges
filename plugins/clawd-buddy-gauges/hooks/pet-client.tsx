// The desktop's pet, after clawd-crew's sprite-client.tsx (GPL-3.0): the crew pixel art drawn as boxes of colour
// and stepped by the surface's own frame clock, so the band's redraws never restart it. A click posts to the hooks
// module, which answers with the next animation of the mood.

import type { ClientSurface } from 'claude-code'

import type { LookArt } from './look-art'
import { SNOW, SNOW_COLOR, clearOf, snowOn } from './pet-snow'

// anim: the look, and `art`: its drawing (look-art.ts; so are `play` and `hold`). px: one art pixel, in columns (a row is twice as tall). isRoomy: with what the look draws past its usual frame.
// isDark: the band is dark from end to end and shows him there: what of his look is in the dark is left to it.
// Room larger than the drawing leaves it at the bottom right.
// From the snow games: how deep snow lies on him, and the `deeds`th thing that reached him, played once over his look (a pixel
// `playPx` large). That word takes a while to get here: `since` is when it was, and `next` the one on its way, played as its
// time comes without waiting to hear that it did. With no `play` he is only shaken, whatever he wears. `hold`: shown in the place of his look, over
// and over, while a game with him is on. isAway: he is out in the snow, that draws him
export type PetProps = { anim: string; art: LookArt; px: number; isRoomy?: boolean; snow?: number; deeds?: number; since?: number; next?: { n: number; at: number; play: LookArt | null } | null; play?: LookArt | null; playPx?: number; hold?: LookArt | null; isAway?: boolean; isInSnow?: boolean; isDark?: boolean }

type State = { anim: string; frame: number; epoch: number; deeds: number; play: { art: LookArt; at: number } | null; shake: number; hold: string; held: number; ahead: { n: number; name: string } | null }

const TICK_MS = 100
const SHAKES = 5 // ticks
const LATE_MS = 400 // so much of it is skipped at most, when the word of it comes late
// in time with what is seen of it out there
const acts = (now: State, art: LookArt | null | undefined, since: number): State => {
  const late = Math.min(LATE_MS, Math.max(0, Date.now() - since))
  return { ...now, play: art ? { art, at: Math.floor(late / TICK_MS) * TICK_MS } : null, shake: art ? 0 : SHAKES }
}

type Run = [color: string | null, length: number]
type Band = { rows: number; runs: Run[]; sig: string }

const bandsOf = (grid: Uint8Array, W: number, ROWS: number, colors: LookArt['colors']) => {
  const colorOf = (code = 0) => (code === SNOW ? SNOW_COLOR : colors[code] ?? null)
  const bands: Band[] = []
  for (let y = 0; y < ROWS; y++) {
    const runs: Run[] = []
    let x = 0
    while (x < W) {
      const color = colorOf(grid[y * W + x])
      let n = 1
      while (x + n < W && colorOf(grid[y * W + x + n]) === color) n += 1
      runs.push([color, n])
      x += n
    }
    const sig = JSON.stringify(runs)
    const last = bands[bands.length - 1]
    if (last && last.sig === sig) last.rows += 1
    else bands.push({ rows: 1, runs, sig })
  }
  return bands
}

type Animation = { ms: number; count: number; bandsAt: (n: number) => Band[]; w: number; h: number; right: number }
const animations = new Map<string, Animation>()
// a frame is worked out when it is first shown, so the first drawing does not wait for all of them
const animationOf = (art: LookArt, snow = 0, isInSnow = false, isDark = false) => {
  const key = `${art.name} ${art.w} ${snow} ${isInSnow} ${isDark}`
  let held = animations.get(key)
  if (!held) {
    const { ms, grids, frames, w, h, left, right, colors } = art
    const done: Band[][] = []
    const bandsAt = (n: number) => {
      const i = frames[n % frames.length]!
      if (done[i]) return done[i]!
      const runs = grids[i]!
      const grid = new Uint8Array(w * h)
      for (let k = 0, at = 0; k < runs.length; k += 2) grid.fill(runs[k]!, at, (at += runs[k + 1]!))
      return (done[i] = bandsOf(snowOn(art.name.startsWith('play.katana') ? (isDark && clearOf(grid) !== grid ? grid.fill(0) : grid) : isInSnow ? clearOf(grid) : grid, w, h, left, snow), w, h, colors))
    }
    held = { ms, count: frames.length, bandsAt, w, h, right }
    if (animations.size > 60) animations.clear()
    animations.set(key, held)
  }
  return held
}
// what the timer of each surface plays: the props' looks as last drawn
const arts = new WeakMap<object, { look: LookArt; hold?: LookArt | null; next?: PetProps['next'] }>()

const started = new WeakSet<object>()
const waits = new WeakMap<object, () => void>()

export default function ClawdPet(props: PetProps, surface: ClientSurface<State>) {
  const { Box } = surface.elements
  let pw = props.px
  let ph = props.px / 2
  arts.set(surface, { look: props.art, hold: props.hold, next: props.isAway || surface.isMotionReduced ? null : props.next })

  if (!started.has(surface)) {
    started.add(surface)
    let t = 0
    let epoch = -1
    surface.every(TICK_MS, () => {
      const held = surface.state
      if (!held) return
      if (held.epoch !== epoch) {
        epoch = held.epoch
        t = 0
      }
      t += TICK_MS
      const { look, hold } = arts.get(surface)!
      const frame = Math.floor(t / look.ms) % look.frames.length
      if (held.play || held.shake > 0) {
        const at = (held.play?.at ?? 0) + TICK_MS
        const play = held.play && at < held.play.art.ms * held.play.art.frames.length ? { ...held.play, at } : null
        surface.setState({ ...held, frame, play, shake: Math.max(0, held.shake - 1) })
      } else if (hold) {
        const n = Math.floor((t - TICK_MS) / hold.ms) % hold.frames.length
        if (n !== held.held || frame !== held.frame) surface.setState({ ...held, frame, held: n })
      } else if (frame !== held.frame) surface.setState({ ...held, frame })
    })
    surface.onPointer(e => {
      if (e.type === 'down' && e.button !== 'right' && e.button !== 'middle') surface.post({ shuffle: true })
    })
  }

  // to the moment, so by a clock of its own, that runs only while something is on its way
  const next = arts.get(surface)!.next
  const stop = waits.get(surface)
  if (next && !stop) waits.set(surface, surface.every(20, () => {
    const [held, next] = [surface.state, arts.get(surface)!.next]
    if (!held || !next || Date.now() < next.at || next.n <= held.deeds || held.ahead?.n === next.n) return
    surface.setState({ ...acts(held, next.play, next.at), ahead: { n: next.n, name: next.play?.name ?? '' } })
  }))
  else if (!next && stop) stop(), waits.delete(surface)

  const was = surface.state
  let now: State = was ?? { anim: props.anim, frame: 0, epoch: 1, deeds: props.deeds ?? 0, play: null, shake: 0, hold: '', held: 0, ahead: null }
  if (now.anim !== props.anim) now = { ...now, anim: props.anim, frame: 0, epoch: now.epoch + 1 }
  const holds = props.hold?.name ?? ''
  if (holds !== now.hold) now = { ...now, hold: holds, held: 0 }
  if (props.deeds !== undefined && props.deeds !== now.deeds) {
    // (what he did out there was seen out there)
    const isNew = props.deeds > now.deeds && !props.isAway && !surface.isMotionReduced
    // (or is he at it already)
    const isOn = isNew && now.ahead?.n === props.deeds && now.ahead.name === (props.play?.name ?? '')
    now = { ...(isOn ? now : isNew ? acts(now, props.play, props.since || Date.now()) : { ...now, play: null, shake: 0 }), deeds: props.deeds, ahead: null }
  } else if (now.ahead && !props.next) now = { ...now, play: null, shake: 0, ahead: null } // it went by him after all
  if (now !== was) surface.setState(now)
  if (props.isAway) return <Box width="100%" height="100%" />

  const snow = props.isRoomy ? props.snow : 0
  const look = animationOf(props.art, snow, props.isInSnow, props.isDark)
  const acted = now.play?.art ?? props.hold
  // (with a ball on him, or round him, there is no more snow to lie on him)
  const played = acted ? animationOf(acted, now.play && /bonk|pancake|rolled/.test(acted.name) ? 0 : snow) : null
  const { count, bandsAt, w: wide, h: tall } = played ?? look
  const bands = bandsAt((played ? (now.play ? Math.floor(now.play.at / played.ms) : now.held) : now.frame) % count)
  // what he plays stands where he stood, however much room his look takes at his right
  if (played) (pw = props.playPx ?? pw), (ph = pw / 2)
  const inset = played ? Math.max(0, look.right * props.px - played.right * pw) : now.shake % 2 ? pw : 0
  return (
    <Box width="100%" height="100%" justifyContent="flex-end" alignItems="flex-end">
      <Box flexDirection="column" flexShrink={0} marginRight={inset} width={wide * pw} height={tall * ph}>
        {bands.map(band => {
          const height = band.rows * ph
          if (band.runs.length === 1 && band.runs[0]![0] === null) return <Box height={height} />
          return (
            <Box flexDirection="row" height={height}>
              {band.runs.map(([color, n]) =>
                color === null ? <Box width={n * pw} height={height} /> : <Box width={n * pw} height={height} backgroundColor={color} />,
              )}
            </Box>
          )
        })}
      </Box>
    </Box>
  )
}
