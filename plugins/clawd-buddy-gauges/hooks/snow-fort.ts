// A fight now and then is one of forts: each builds a wall first, and has to have it shot down before it can be hit well.
import type { Kid, Shot } from './snow-kids'
import { G, around, ballAt, cut, depthAt, isRolled, spend, spray, type Rect, type Sim } from './snow-sim'
import { isRunOver } from './snow-truck'

export type Wall = { x: number; by: number; left: number } // left: rows of blocks standing, down to none

const FULL = 6
const TAKES = 3.6 // seconds to build
const ROW = 4 // its height in px

export const tallOf = (q: Wall) => Math.ceil(q.left) * ROW

/** true once it stands */
export const buildWall = (s: Sim, k: Kid, dt: number) => {
  let wall = s.walls.find(q => q.by === k.id)
  if (!wall || k.at <= dt) {
    s.walls = s.walls.filter(q => q.by !== k.id)
    wall = { x: k.x + k.way * 20, by: k.id, left: 0.1 }
    s.walls.push(wall)
  }
  wall.left = Math.min(FULL, wall.left + (FULL / TAKES) * dt)
  // out of the snow behind it
  around(s, k.x - k.way * 14, 16, i => cut(s, i, 2, Math.min(1, 0.8 * dt)))
  if (Math.random() < 4 * dt) spray(s, 1, wall.x, depthAt(s, wall.x) + tallOf(wall), 0, 50, 50)
  return wall.left >= FULL
}

/** the other one's snowball meets the wall: a row of it goes */
export const blocks = (s: Sim, q: Shot) => {
  const wall = s.walls.find(w => w.by !== q.by && Math.abs(q.x - w.x) < 8 && q.z < depthAt(s, w.x) + tallOf(w))
  if (!wall) return false
  wall.left = Math.ceil(wall.left) - 1
  spray(s, 7, q.x, q.z, q.vx * -0.15, 70, 100)
  return true
}

export const stepWalls = (s: Sim, dt: number) => {
  for (const q of s.walls) {
    const b = ballAt(s, q.x, 3, tallOf(q))
    if (b && !isRolled(s, b)) {
      // thrown at it: half of it goes, and the ball
      q.left = Math.ceil(q.left) - 3
      spray(s, 9, q.x, b.z, b.vx * 0.1, 90, 120)
      spend(s, b)
    } else if (b || isRunOver(s, q.x)) {
      // rolled through it, or the plough
      spray(s, 12, q.x, 12, 0, 110, 140)
      q.left = 0
    }
    // nobody fights behind it any more: it sinks away
    if (s.kids.find(k => k.id === q.by)?.hits == null) q.left -= 0.7 * dt
  }
  s.walls = s.walls.filter(q => q.left > 0)
}

export const drawWall = (s: Sim, q: Wall): Rect => {
  const rows = Math.ceil(q.left)
  const ground = Math.round(depthAt(s, q.x) / G) * G
  const kids: Rect[] = []
  const put = (x: number, y: number, w: number, h: number, color: string) => kids.push({ key: `${kids.length}`, x: x * G, y: y * G, w: w * G, h: h * G, color })
  for (let i = 0; i < rows; i++) {
    const y = -(i + 1) * 2 + 2 // its foot a little in the snow
    put(-4, y, 8, 2, '#e3e8f0')
    // blocks laid like bricks
    put(-4, y + 1, 8, 1, '#b3c0d6')
    for (const x of i % 2 ? [-2, 2] : [0]) put(x, y, 1, 1, '#b3c0d6')
  }
  const top = -rows * 2 + 2
  put(-4, top, 8, 1, '#ffffff')
  // battlements while it is whole
  if (rows === FULL) for (const x of [-4, -1, 2]) put(x, top - 2, 2, 2, '#ffffff')
  return { key: `wall${q.by}`, x: Math.round(q.x / G) * G, y: s.h - ground, w: 0, h: 0, kids }
}
