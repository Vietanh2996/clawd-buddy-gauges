import { expect, test } from 'claude-code/testing'

import { HERO_VARIANTS, VARIANTS, framesOf } from '../hooks/crew-sprites.js'
import { perchedOf } from '../hooks/crew-pet'
import { MOST, count } from '../hooks/fit'
import { timesOf } from '../hooks/look-art'
import type { Bit } from '../hooks/snow-bits'
import { setBig } from '../hooks/snow-big'
import { BEAT, CLICK, CUTTING, HIS, LEAD, LOW, darkAt, dodge } from '../hooks/snow-dark'
import { createKids, stepKids } from '../hooks/snow-kids'
import { createSim, makeBall, rectsOf, riderOf, sitOn, step, type Area, type Sim } from '../hooks/snow-sim'
import { LOOKS, isWideOn, tickLook } from '../hooks/snow-wide'

const F = 1 / 30
const field = (wide = 640) => {
  const s = createSim(wide, 128, 48, 64)
  s.kids = createKids(s)
  s.kids[0]!.x = wide * 0.55
  s.kids[1]!.x = wide * 0.3
  for (const k of s.kids) k.wait = 1e9
  s.visitAt = s.ploughAt = s.eventAt = s.fireAt = 1e9
  return s
}
/** as the client does it: his looks by a timer of 100 ms */
const play = (s: Sim, look: string, seconds: number, each: () => void = () => {}, isUnseen = false, bit: Bit | null = null) => {
  let tick = 0
  for (let t = 0; t < seconds; t += F) {
    setBig(s, 'busy', { isPlain: true, art: null, bit, look: timesOf(look) })
    if (!bit) s.big!.joinAt = 1e9
    if ((tick += F) >= 0.1) (tick -= 0.1), tickLook(s, 0.1, isUnseen)
    stepKids(s, F)
    step(s, F)
    each()
  }
}
const wideOf = (s: Sim, texts: Area[] = []) => rectsOf(s, texts).find(r => r.key === 'wide')?.kids ?? []

test('each line is of a look there is, at a frame it has', () => {
  const known = new Set(['play.katana', 'play.bazooka', 'play.flashlight', 'play.matrix', 'play.power', 'play.surf', ...Object.values(VARIANTS as Record<string, [string, string][]>).flat().map(v => v[0]), ...Object.values(HERO_VARIANTS as Record<string, Record<string, string>>).flatMap(o => Object.values(o))])
  for (const [look, line] of Object.entries(LOOKS)) {
    expect([look, known.has(look)]).toEqual([look, true])
    for (const [frame] of line.on ?? []) expect(frame < framesOf(look).frames.length).toBe(true)
  }
})

test('every one of them is seen far over the band, and never draws more than the app takes', () => {
  for (const look of Object.keys(LOOKS)) {
    const s = field()
    // from where to where, all in all: some of it goes along
    let [lo, hi, most] = [1e9, 0, 0]
    const last = LOOKS[look]!.on?.at(-1)?.[0] ?? 0
    play(s, look, (last * timesOf(look).ms) / 1000 + 3, () => {
      // (two of them are the whole band: tests/snow-show.test.tsx)
      for (const r of [...wideOf(s), ...rectsOf(s).filter(o => /^(night|code)/.test(o.key))]) (lo = Math.min(lo, r.x)), (hi = Math.max(hi, r.x + r.w))
      most = Math.max(most, count(rectsOf(s)))
    })
    // (the lasso goes no farther than the nearer of them)
    expect([look, hi - lo > (look.endsWith('wonder-woman') ? 200 : 300), most <= MOST]).toEqual([look, true, true])
  }
})

test('in the dark his cuts go on where those of his own drawing leave its frame, and all keep the same time', () => {
  const [was, now] = [perchedOf('done.katana'), perchedOf('play.katana')]
  const from = LOOKS['play.katana']!.on![0]![0]
  // the flash, the dark, the last flash and the click are where the band has them
  const at = (beat: number) => now.frames[from + beat]
  expect(at(LEAD)).toEqual(was.frames[4])
  expect(at(LEAD + 1)).toEqual(was.frames[5])
  expect(at(LEAD + 2 + CUTTING)).toEqual(was.frames[11])
  expect(at(Math.round(CLICK / BEAT))).toEqual(was.frames[14])
  expect(now.ms).toBe(BEAT * 1000)
  const white = framesOf('done.katana').frames[6]![15 * 24]
  for (let m = 0; m < CUTTING; m++)
    for (const [x0, y0, x1, y1] of HIS[m % 5]!) for (const [x, y] of [[x0, y0], [x1, y1]] as const)
      if (!(x === 22 && y === 1)) expect([m, x, y, at(LEAD + 2 + m)![y * now.w + now.w - 1 - x]]).toEqual([m, x, y, white])
  // then he rests: the band does not flash again at once
  expect(now.frames.length * now.ms > 14_000).toBe(true)
})

test('the katana: the whole band goes dark, they are grey with white eyes and get out of the way, and with the click all comes apart', () => {
  const s = field()
  const body = makeBall(s, 260, 14, 900)
  const head = makeBall(s, 260, 34, 400)
  body.isGrounded = true
  sitOn(s, head, body)
  const beats = new Map<number, string>()
  let most = 0
  let stood: number[] | null = null
  play(s, 'play.katana', 2.4, () => {
    const dark = darkAt(s)
    if (!dark) return
    stood ??= s.kids.map(k => k.x)
    expect(s.kids.map(k => k.x)).toEqual(stood) // time stands still
    const all = rectsOf(s)
    most = Math.max(most, count(all))
    const sheet = all.filter(r => r.key.startsWith('dark'))
    expect(sheet.reduce((n, r) => n + r.w * r.h, 0)).toBe(s.w * s.h)
    beats.set(dark.n, sheet[0]!.color!)
    const kids = all.filter(r => r.key.startsWith('kid'))
    expect(kids.length).toBe(2)
    for (const k of kids) expect([new Set(k.kids!.map(o => o.color)).size <= 3, k.kids!.some(o => o.color === '#FFFFFF')]).toEqual([true, true])
  })
  expect([beats.get(0), beats.get(1), beats.get(9), most <= MOST]).toEqual(['#FFFFFF', '#1C1B1A', '#1C1B1A', true])
  expect([riderOf(s, body)?.id, s.trunk.firs.some(f => f.cut > 0), s.big!.feud]).toEqual([head.id, false, null])
  play(s, 'play.katana', 1.1)
  expect(s.big!.feud !== null).toBe(true)
  expect([riderOf(s, body), s.trunk.firs.every(f => f.cut > 0)]).toEqual([undefined, true])
  play(s, 'idle.yawn', 4)
  // and grow again; the head stays off
  expect([riderOf(s, body), s.trunk.firs.every(f => f.cut === 0), isWideOn(s)]).toEqual([undefined, true, false])
})

test('none of the cuts straight across meets one of them', () => {
  for (const id of [0, 1]) {
    // flat while it goes over them, in the air while it goes along the ground, between the two at the last
    expect(dodge(2.5, id)).toMatchObject({ pose: 'prone', up: 0 })
    for (const at of [LOW + 0.1, LOW + 0.9]) expect(dodge(at, id).up > 14).toBe(true)
    for (const at of [12.1, 12.9]) expect([dodge(at, id).pose, dodge(at, id).up > 8, dodge(at, id).up + 12 < 34]).toEqual(['prone', true, true])
  }
})

test('the blast bowls them over once in a while; their wall is good against fire', () => {
  const s = field()
  let falls = 0
  let was = 0
  const watch = () => {
    const now = s.kids.filter(k => k.act === 'fall').length
    if (now > was) falls += now - was
    was = now
  }
  play(s, 'play.bazooka', 12, watch)
  expect(falls).toBe(2)
  // (the second finds them getting back at him: that is not disturbed)
  play(s, 'play.bazooka', 24, watch)
  expect(falls > 2).toBe(true)

  const safe = field()
  play(safe, 'idle.yawn', 5, undefined, false, 'boom')
  let isHurt = false
  play(safe, 'error.flamethrower', 3, () => (isHurt ||= safe.kids.some(k => k.act === 'fall')), false, 'boom')
  expect([safe.kids.map(k => k.act), isHurt]).toEqual([['beside', 'beside'], false])
})

test('the wave takes them up and sets them down', () => {
  const s = field()
  const feet = () => rectsOf(s).find(r => r.key === 'kid0')!.y
  const low = (play(s, 'idle.yawn', 0.5), feet())
  let high = low
  play(s, 'play.surf', 4.5, () => (high = Math.min(high, feet())))
  expect(low - high > 20).toBe(true)
  play(s, 'idle.yawn', 5)
  expect(Math.abs(feet() - low) < 6).toBe(true)
})

test('none of it is on the words of the chat, and with him out of his look there is none', () => {
  const words = { x: 100, z: 20, w: 200, h: 60 }
  for (const look of ['play.katana', 'play.matrix', 'play.bazooka', 'play.flashlight', 'play.power', 'running.gatling', 'idle.boxing']) {
    const s = field()
    play(s, look, 3.2, () => {
      for (const r of [...wideOf(s, [words]).map(o => ({ ...o, y: o.y + s.h })), ...rectsOf(s, [words]).filter(o => /^(dark|cut|he|him|sky|night|code|drop)\d/.test(o.key))].map(o => ({ ...o, y: o.y - s.h }))) expect(r.x + r.w > words.x && r.x < words.x + words.w && -r.y > words.z && -r.y - r.h < words.z + words.h).toBe(false)
    })
  }
  const s = field()
  play(s, 'play.katana', 3, () => expect(isWideOn(s)).toBe(false), true)
})
