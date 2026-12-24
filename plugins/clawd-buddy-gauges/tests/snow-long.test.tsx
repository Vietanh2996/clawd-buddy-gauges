import { expect, test } from 'claude-code/testing'

import { createKids, stepKids } from '../hooks/snow-kids'
import { createSim, riderOf, step } from '../hooks/snow-sim'

// ten minutes in all, in four parts
for (const part of [1, 2, 3, 4])
  test(`left alone they never have more than two snowmen (${part})`, () => {
    const s = createSim(900, 128, 48, 64)
    s.kids = createKids(s)
    let men = 0
    for (let i = 0; i < 150 * 30; i++) {
      stepKids(s, 1 / 30)
      step(s, 1 / 30)
      men = Math.max(men, s.balls.filter(o => o.on === null && riderOf(s, o)).length)
      if (s.balls.length > 7) break
    }
    expect(men).toBeGreaterThan(0)
    expect(men).toBeLessThan(3)
    expect(s.balls.length).toBeLessThan(8)
  })
