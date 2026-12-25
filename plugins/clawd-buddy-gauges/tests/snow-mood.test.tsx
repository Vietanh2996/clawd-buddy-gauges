import { expect, test } from 'claude-code/testing'

import { createKids, drawKid, poseOf, stepKids, type Kid } from '../hooks/snow-kids'
import { cueIn, endOf, setMood } from '../hooks/snow-mood'
import { byId, createSim, rectsOf, riderOf, step, type Sim } from '../hooks/snow-sim'

const DT = 1 / 30
const world = () => {
  const s = createSim(900, 128, 48, 64)
  s.kids = createKids(s)
  const [a, b] = s.kids as [Kid, Kid]
  a.wait = b.wait = 999
  return { s, a, b }
}
const run = (s: Sim, seconds: number, until: () => boolean = () => false) => {
  for (let i = 0; i < seconds * 30 && !until(); i++) {
    stepKids(s, DT)
    step(s, DT)
    rectsOf(s)
  }
}
const end = (answer: string, more = {}) => endOf({ answer, durationMs: 60_000, reason: 'end_turn', isAborted: false, ...more })

test('what the end of a turn is to them', () => {
  expect(end('Done.')).toEqual({ mood: 'idle', cue: 'done' })
  expect(end('Hi.', { durationMs: 2000 })).toEqual({ mood: 'idle', cue: 'none' })
  for (const text of ['All set.\n\nPush it?', 'Which one? :))', '**Go on?**']) expect(end(text)).toEqual({ mood: 'ask', cue: 'ask' })
  expect(end('Why? Because it rained.').cue).toBe('done')
  expect(end('Push it?', { isAborted: true, reason: 'aborted' })).toEqual({ mood: 'idle', cue: 'none' })
  expect(end('', { reason: 'error' }).cue).toBe('fail')
})

test('done, both jump; an error, one slips; asked, they wave till the person answers', () => {
  const { s, a, b } = world()
  run(s, 0.1)
  cueIn(s, 'done')
  run(s, 0.2)
  expect([poseOf(a), poseOf(b)]).toEqual(['cheer', 'cheer'])
  run(s, 3)
  expect([a.mime, b.mime, a.act, a.z]).toEqual([null, null, 'rest', 0])

  s.slipAt = 0
  cueIn(s, 'fail')
  run(s, 1)
  expect([a, b].filter(k => poseOf(k) === 'prone').length).toBe(1)
  run(s, 3)
  cueIn(s, 'fail') // too soon for another
  run(s, 1)
  expect([a.mime, b.mime]).toEqual([null, null])

  setMood(s, 'ask')
  cueIn(s, 'ask')
  run(s, 0.5)
  expect([a.mime?.what, b.mime?.what]).toEqual(['wave', 'wave'])
  expect(JSON.stringify(drawKid(s, a))).toContain('sign0')
  run(s, 10)
  expect(a.mime).toBeNull()
  run(s, 30, () => a.mime !== null)
  expect(a.mime?.what).toBe('wave')
  setMood(s, 'work')
  expect([a.mime, b.mime]).toEqual([null, null])
  expect(a.wait - a.at).toBeLessThan(3.1)
})

test('jumping in the middle of a push, it finishes its snowman after', () => {
  for (let i = 0; i < 2; i++) {
    const { s, a, b } = world()
    s.kids = [a]
    a.wait = 0
    run(s, 40, () => a.act === 'push' && a.at > 1)
    const ball = byId(s, a.base)!
    cueIn(s, 'done')
    run(s, 0.3)
    const x = ball.x
    run(s, 1)
    expect(poseOf(a)).toBe('cheer')
    expect(Math.abs(ball.x - x)).toBeLessThan(2)
    run(s, 90, () => a.act === 'cheer')
    expect(s.balls.some(o => riderOf(s, o))).toBe(true)
    expect(b.act).toBe('rest')
  }
})
