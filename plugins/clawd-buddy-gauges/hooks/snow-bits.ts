// What the small Clawds do along with the big one. His looks are sorted into bits; for each they have a hat, something
// in their hands and mostly a thing standing in the snow between them. A new look only needs its name in BITS.
import type { Kid, Pose } from './snow-kids'
import { G, depthAt, type Rect, type Sim } from './snow-sim'
import { BLUE, DARK, FLAME, GOLD, GREEN, GREY, ICE, RED, SNOW, STEEL, WOOD, actOf, beat, rising, type ActName, type Part } from './snow-acts'

/** those with a game of their own are in snow-acts.ts, the rest here */
export type Bit = ActName | 'ninja' | 'cook' | 'music' | 'sport' | 'garden' | 'build' | 'boom' | 'sweep' | 'rain' | 'fish' | 'stink' | 'podium' | 'lamp' | 'book' | 'laptop' | 'flag' | 'hero'
const BITS: Record<Bit, string> = {
  // sport
  ball: 'idle.keepie-ups', hoops: 'idle.hoops', skate: 'idle.kickflip', box: 'idle.boxing', yoga: 'idle.yoga', stretch: 'idle.stretch',
  jog: 'running.jog running.treadmill', surf: 'browsing.surf', dino: 'browsing.dino', sport: 'running.squat done.roid', fish: 'idle.fishing',
  // food
  cook: 'thinking.cooking reading.recipe', dine: 'responding.serve', toss: 'running.wok', chop: 'tooling.chop tooling.chop-front', drink: 'idle.drink compacting.blender idle.iron-man-coffee',
  // handing things on
  relay: 'delegating delegating.handoff running.carry', tower: 'delegating.tower', juggle: 'delegating.juggle', pack: 'compacting.suitcase', notes: 'planning.stickies',
  harvest: 'responding.harvest running.wheelbarrow', garden: 'planning.seed-tray done.sunflower waiting.thirsty-sprout',
  // music, and time off
  band: 'responding.sax', choir: 'rallying.conduct', disco: 'done.dance done.pole', music: 'done.clap waiting.butt', podium: 'done.trophy',
  film: 'browsing.window', claw: 'idle.claw-machine', crab: 'idle.real-crab', petals: 'idle.peach',
  // at work
  ninja: 'done.katana', leaf: 'running.naruto', clones: 'delegating.bunshin', sneak: 'searching.stealth', build: 'tooling.hammer tooling.toolbox tooling.build', dig: 'tooling.dig',
  boom: 'running.gatling running.bazooka', power: 'thinking.power', sweep: 'compacting compacting.sweep', gale: 'compacting.vacuum running.flash',
  lamp: 'searching searching.flashlight', spy: 'searching.binoculars', firefly: 'searching.firefly', map: 'planning planning.map',
  book: 'reading reading.paper reading.tablet', laptop: 'typing typing.desk typing.nod', matrix: 'typing.matrix reading.cyborg', flag: 'rallying rallying.line rallying.horde',
  // when it goes wrong
  rain: 'error error.rain', hose: 'error.smoke', bugs: 'error.debug', mop: 'error.spill', race: 'error.snail', roast: 'error.flamethrower', tongue: 'error.tongue', stink: 'error.fart', queue: 'thinking.toilet',
  // the heroes
  hero: 'idle.superman-cape running.iron-man', portal: 'thinking.doctor-strange', ants: 'reading.ant-man', web: 'searching.spider-man', thor: 'tooling.thor', shield: 'waiting.captain-america',
  float: 'responding.scarlet-witch', bubble: 'tooling.green-lantern', target: 'error.hawkeye', smash: 'compacting.hulk', bats: 'planning.batman', lasso: 'waiting.wonder-woman',
}
/** they have something of their own for these: they look on, tuck him in, wave at the person */
export const NO_BIT = ['idle.yawn', 'sleeping', 'sleeping.blanket', 'sleeping.doze', 'sleeping.snot-bubble', 'waiting', 'waiting.sign', 'waiting.bell']
const byLook = new Map(Object.entries(BITS).flatMap(([bit, looks]) => looks.split(' ').map(look => [look, bit as Bit] as const)))
export const bitOf = (look: string): Bit | null => byLook.get(look.split('+')[0]!) ?? null

// ---------------------------------------------------------------- what they wear: in the place of their own hat, facing right

/** more colours for these, beside a small Clawd's own */
export const CLOTH: Record<string, string> = { y: '#F2C14E', g: '#5E8C4A', s: '#E3C16F', K: '#3B4E86' }
const HATS: Partial<Record<Bit, string[]>> = {
  ninja: ['...KKKKKKKK...', '...KKKKKKKK...', '.rrrrrrrrrr...'],
  cook: ['....wwwwww....', '...wwwwwwww...', '....wwwwww....'],
  sport: ['..............', '...oooooooo...', '...rrrrrrrr...'],
  garden: ['.....ssss.....', '....ssssss....', '..ssssssssss..'],
  build: ['.....yyyy.....', '....yyyyyy....', '...yyyyyyyyy..'],
  boom: ['..............', '....gggggg....', '...gggggggg...'],
  podium: ['......y.......', '.....rrrr.....', '....rrrrrr....'],
  hero: ['..............', '...oooooooo...', '..rrrrrrrrr...'],
}
export const hatOf = (bit: Bit | null) => (bit && (actOf(bit)?.hat ?? HATS[bit])) || null

// ---------------------------------------------------------------- how they hold themselves

const CUT = 3.2 // seconds from one cut of the dummy to the next
const GROWN = 5 // and till the flower is out

/** where they stand from the thing between them, and which way they look at it */
export const placeOf = (bit: Bit, isFront: boolean): { off: number; way: number } => {
  const own = actOf(bit)?.place?.(isFront)
  if (own) return own
  if (bit === 'boom') return isFront ? { off: -30, way: 1 } : { off: -58, way: 1 }
  if (['ninja', 'cook', 'garden', 'build', 'fish', 'sweep'].includes(bit)) return isFront ? { off: 34, way: -1 } : { off: -34, way: 1 }
  if (bit === 'rain') return isFront ? { off: 40, way: 1 } : { off: -10, way: 1 }
  if (bit === 'podium') return isFront ? { off: 28, way: 1 } : { off: -28, way: 1 }
  return isFront ? { off: 32, way: 1 } : { off: -32, way: 1 }
}

/** `t`: seconds they have been at it */
export const poseFor = (bit: Bit, isFront: boolean, t: number): Pose | null => {
  const act = actOf(bit)
  if (act) return act.pose(isFront, t)
  const isOdd = beat(t + (isFront ? 0 : 0.1), 5)
  switch (bit) {
    case 'ninja': return t % CUT > 1.4 && t % CUT < 2 ? 'pushA' : 'stand'
    case 'cook': return isFront ? 'sit' : beat(t, 3) ? 'stand' : 'bend'
    case 'music': return beat(t, 3) === isFront ? 'cheer' : 'walkB'
    case 'sport': return beat(t, 1.6) ? 'liftA' : 'sit'
    case 'garden': return t > GROWN ? 'cheer' : isFront ? 'sit' : 'stand'
    case 'build': return beat(t + (isFront ? 0.2 : 0), 3) ? 'bend' : 'stand'
    case 'boom': return 'sit'
    case 'sweep': return isOdd ? 'pushA' : 'pushB'
    case 'rain': return isFront ? 'stand' : 'sulk'
    case 'fish': return t % 5 > 3.7 ? 'stand' : 'sit'
    case 'stink': return 'sulk'
    case 'podium': return 'cheer'
    case 'lamp': return t % 3 < 1.5 ? (isOdd ? 'walkA' : 'walkB') : 'stand'
    case 'book': return t % 4 < 2.6 ? 'sit' : null
    case 'laptop': return t % 5 > 4 ? null : isOdd ? 'tapA' : 'tapB'
    case 'flag': return isOdd ? 'walkA' : 'walkB'
    case 'hero': return isOdd ? 'liftA' : 'liftB'
  }
  return null
}
/** off the snow, in px */
export const liftOf = (bit: Bit, isFront: boolean, t: number): number => {
  const act = actOf(bit)
  if (act) return act.lift?.(isFront, t) ?? 0
  if (bit === 'hero') return 14 + 6 * Math.sin(t * 2.4 + (isFront ? 0 : 1.6))
  if (bit === 'podium') return (isFront ? 6 : 8) + Math.abs(5 * Math.sin(t * 6))
  if (bit === 'music' || (bit === 'garden' && t > GROWN)) return Math.abs(6 * Math.sin(t * 9.4 + (isFront ? 0 : 1)))
  return 0
}

// ---------------------------------------------------------------- what they hold: art pixels from the middle of their feet, facing right

const held = (bit: Bit, isFront: boolean, t: number): Part[] => {
  const up = beat(t, 3)
  switch (bit) {
    case 'ninja': return t % CUT > 1.4 && t % CUT < 2 ? [[7, -5, 9, 1, STEEL], [6, -5, 1, 1, GOLD]] : [[7, -13, 1, 9, STEEL], [7, -4, 1, 1, GOLD]]
    case 'cook': return isFront ? [[5, -5, 5, 2, SNOW], [6, -6, 3, 1, FLAME]] : [[7, up ? -11 : -8, 1, 7, WOOD]]
    case 'sport': return beat(t, 1.6) ? [[-8, -12, 16, 1, GREY], [-10, -14, 3, 5, SNOW], [7, -14, 3, 5, SNOW]] : [[-8, -5, 16, 1, GREY], [-10, -7, 3, 5, SNOW], [7, -7, 3, 5, SNOW]]
    case 'garden': return isFront || t > GROWN ? [] : [[7, -7, 4, 3, BLUE], [11, -7, 2, 1, BLUE], [13, -5 + (Math.floor(t * 8) % 4), 1, 1, BLUE], [12, -4 + (Math.floor(t * 8 + 2) % 4), 1, 1, BLUE]]
    case 'build': return beat(t + (isFront ? 0.2 : 0), 3) ? [[7, -3, 4, 1, WOOD], [10, -4, 2, 3, GREY]] : [[7, -10, 1, 5, WOOD], [6, -12, 3, 2, GREY]]
    case 'sweep': return [[7 + (up ? 1 : 0), -10, 1, 8, WOOD], [6 + (up ? 2 : 0), -2, 3, 2, GOLD]]
    case 'rain': return isFront ? [[7, -14, 1, 10, WOOD], [0, -16, 15, 2, RED], [2, -17, 11, 1, RED], [7, -18, 1, 1, WOOD]] : []
    case 'fish': return [[7, -6, 2, 1, WOOD], [9, -7, 2, 1, WOOD], [11, -8, 2, 1, WOOD], [13, -7, 1, 6, ICE]]
    case 'stink': return [[4, -7, 2, 1, GOLD]]
    case 'lamp': return [[8, -8, 1, 2, DARK], [7, -6, 3, 3, beat(t, 7) ? GOLD : '#FFE08A'], [7, -3, 3, 1, DARK]]
    case 'book': return [[5, -5, 5, 4, isFront ? BLUE : RED], [6, -5, 3, 3, SNOW]]
    case 'laptop': return [[7, -5, 5, 4, STEEL], [9, -4, 1, 1, SNOW], [5, -1, 7, 1, GREY]]
    case 'flag': return [[7, -14, 1, 11, WOOD], [8, -14, 5, 2, isFront ? RED : BLUE], [8 + (up ? 1 : 0), -12, 4, 1, isFront ? RED : BLUE]]
  }
  return []
}
/** behind its back */
const cape = (isFront: boolean, t: number): Part[] => {
  const color = isFront ? '#C23B3B' : '#3F63B5'
  return [[-6, -5, 4, 2, color], [beat(t, 6) ? -9 : -8, -3, 5, 2, color]]
}
const rects = (parts: Part[], way: number, name: string): Rect[] =>
  parts.map(([x, y, w, h, color], i) => ({ key: `${name}${i}`, x: (way > 0 ? x : -x - w) * G, y: y * G, w: w * G, h: h * G, color }))
export const heldBy = (k: Kid, bit: Bit, isFront: boolean, t: number) => ({
  behind: rects(bit === 'hero' ? cape(isFront, t) : actOf(bit)?.behind?.(isFront, t) ?? [], k.way, 'cape'),
  before: rects(actOf(bit)?.held?.(isFront, t) ?? held(bit, isFront, t), k.way, 'held'),
})

// ---------------------------------------------------------------- what stands between them

const stage = (bit: Bit, t: number): Part[] => {
  switch (bit) {
    case 'ninja': {
      // a dummy of snow: cut, the top of it slides off, and it is made up again
      const c = t % CUT
      const gone = Math.max(0, c - 1.5)
      const x = Math.round(gone * 9)
      const y = Math.min(9, Math.round(gone * gone * 14))
      const isNew = c < 0.4 && t > CUT
      const top: Part[] = isNew ? [] : [[-3 + x, -14 + y, 6, 4, SNOW], [-3 + x, -13 + y, 6, 1, RED], [-1 + x, -12 + y, 1, 1, DARK], [1 + x, -12 + y, 1, 1, DARK], [-4 + x, -10 + y, 8, 2, ICE]]
      const slash: Part[] = c > 1.45 && c < 1.7 ? [-3, -2, -1, 0, 1, 2].map(i => [i * 3, -9 - i, 3, 1, '#DCEBFA'] as Part) : []
      return [[-1, -4, 2, 4, WOOD], [-4, -8, 8, 5, ICE], [-6, -7, 2, 1, WOOD], [4, -7, 2, 1, WOOD], ...top, ...slash]
    }
    case 'cook': return [
      [-3, -2, 6, 2, FLAME], [beat(t, 7) ? -2 : 0, -3, 2, 1, RED], [-5, -7, 1, 7, WOOD], [4, -7, 1, 7, WOOD], [-4, -7, 8, 4, '#5B6275'], [-5, -8, 10, 1, GREY],
      ...[0, 1, 2].map(i => [...rising(t, i, i * 3 - 3, -10, 8), 1, 1, ICE] as Part),
    ]
    case 'music': return [
      [-4, -11, 8, 11, '#4A5166'], beat(t, 3) ? [-2, -10, 4, 3, GREY] : [-1, -9, 2, 2, GREY], beat(t, 3) ? [-3, -6, 6, 5, GREY] : [-2, -5, 4, 3, GREY],
      ...[0, 1, 2].flatMap(i => {
        const [x, y] = rising(t, i, i * 6 - 6, -13, 12)
        const color = [GOLD, BLUE, RED][i]!
        return [[x, y - 3, 1, 4, color], [x - 1, y, 1, 1, color], [x + 1, y - 3, 1, 1, color]] as Part[]
      }),
    ]
    case 'garden': {
      const h = Math.round(9 * Math.min(1, t / GROWN))
      const leaves: Part[] = h > 4 ? [[-2, -4, 2, 1, GREEN], [1, -5, 2, 1, GREEN]] : []
      const bloom: Part[] = t > GROWN ? [[-2, -h - 3, 5, 3, GOLD], [-1, -h - 4, 3, 5, GOLD], [0, -h - 2, 1, 1, WOOD]] : []
      return [[-4, -1, 9, 1, WOOD], [0, -h - 1, 1, h, GREEN], ...leaves, ...bloom]
    }
    case 'build': return Array.from({ length: Math.min(12, Math.floor(t * 1.7)) }, (_, i) => {
      const row = Math.floor(i / 3)
      return [(i % 3) * 5 - 8 + (row % 2) * 2, -3 * (row + 1), 5, 3, (i + row) % 2 ? ICE : '#E3EDF7'] as Part
    })
    case 'boom': return [[-6, -4, 5, 4, '#D9E2EE'], [-1, -4, 5, 4, SNOW], [-4, -7, 5, 3, SNOW], [1, -7, 2, 3, '#D9E2EE'], [-2, -9, 3, 2, '#D9E2EE']]
    case 'sweep': {
      const h = 5 - Math.floor((t % 5) / 1.1)
      return Array.from({ length: Math.max(1, h) }, (_, i) => [-h - 1 + i, -1 - i, (h + 1 - i) * 2, 1, i === h - 1 ? SNOW : ICE] as Part)
    }
    case 'fish': {
      const c = t % 5
      const u = (c - 3.7) / 1.1
      const fish: Part[] = u > 0 && u < 1 ? [[-2, -2 - Math.round(11 * Math.sin(u * Math.PI)), 4, 2, FLAME], [u < 0.5 ? -3 : 2, -3 - Math.round(11 * Math.sin(u * Math.PI)), 1, 3, FLAME]] : []
      return [[-7, -1, 14, 1, '#3D6FA0'], [-8, -1, 1, 1, SNOW], [7, -1, 1, 1, SNOW], [-4, -2 + (beat(t, 2) ? 0 : 1), 1, 1, RED], [3, -2 + (beat(t, 2) ? 1 : 0), 1, 1, RED], ...fish]
    }
    case 'stink': return [0, 1, 2, 3].map(i => [30 - (Math.floor(t * 7 + i * 7) % 28), -6 - ((i * 3) % 5) + Math.round(Math.sin(t * 3 + i)), 2, 2, i % 2 ? '#8FAE5A' : '#A9C46C'] as Part)
    case 'podium': return [
      [-21, -4, 14, 4, ICE], [-7, -8, 14, 8, '#E3EDF7'], [7, -3, 14, 3, ICE], [-1, -6, 1, 4, GREY],
      [-2, -14, 5, 3, GOLD], [-3, -14, 1, 2, GOLD], [3, -14, 1, 2, GOLD], [0, -11, 1, 2, GOLD], [-1, -9, 3, 1, GOLD],
    ]
  }
  return []
}

export const drawStage = (s: Sim, bit: Bit, x: number, t: number): Rect | null => {
  const act = actOf(bit)
  const parts = act ? act.stage?.(t) ?? [] : stage(bit, t)
  if (!parts.length) return null
  const ground = Math.max(...[-10, -4, 0, 4, 10].map(d => depthAt(s, x + d)))
  return { key: 'stage', x: Math.round(x / G) * G, y: s.h - Math.round(ground / G) * G, w: 0, h: 0, kids: rects(parts, 1, 's') }
}
