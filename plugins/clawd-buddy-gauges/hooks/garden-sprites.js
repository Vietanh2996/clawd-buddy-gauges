// Clawd's Garden. Each beat is [ticks, prop pose, Clawd pose].
export function gardenLooks({ art, box, put, glyph, ink, shade }) {
  const seedTray = [
    'bbbbbbbbbbbbbbbb',
    'bskskbskskbskskb',
    'bskssbskssbskssb',
    'bbbbbbbbbbbbbbbb',
    '.ssssssssssssss.',
  ]
  const seedPouch = [
    'yyy..',
    'byyy.',
    'ylgby',
    'ygmbb',
    'ybbyb',
    '.bsb.',
  ]
  const seedRest = { eyes: 'downleft', armL: 'down', armR: 'down' }

  const scout = { dx: -2, eyes: 'upright', armR: 'down' }
  const atJar = { ...scout, eyes: 'downright', armR: 'mid' }
  const fireflyTrail = [[20, 5], [17, 3], [13, 2], [9, 3], [6, 5], [8, 7], [13, 6], [18, 8],
    [20, 11], [20, 14], [19, 15], [21, 14], [21, 12], [22, 9], [22, 7]]
  const jar = [
    '.tttt.',
    'u...un',
    'u....n',
    'u....n',
    'u...un',
    '.nnnn.',
  ]

  const trowels = {
    ready: [15, 6, ['.y...', 'yb...', '.b...', '..b..', '..ac.', '...cc', '...aa']],
    strike: [16, 9, ['y.....', 'bb....', '.b....', '..b...', '..c...', '..ac..', '...cac', '...aa.']],
    lever: [16, 14, ['yb....', '..bb..', '...cac', '....aa']],
    scoop: [15, 9, ['...ssb', '...sb.', 'ybaca.', '..aa..']],
    toss: [15, 7, ['yb...', '..b..', '..ccc', '...aa']],
  }
  const digRest = { dx: -3, eyes: 'downright', armR: 'up' }

  const bed = [
    '...bgb..',
    '..bbsbs.',
    '.bbstttt',
    'httttttn',
    '.tttttn.',
    '..nnnn..',
  ]
  const wheels = [
    ['.aa.', 'hakh', 'hkch', '.hh.'],
    ['.ah.', 'hkac', 'hkch', '.hh.'],
    ['.ah.', 'hkkh', 'hcca', '.hh.'],
    ['.ah.', 'hkkh', 'acch', '.hh.'],
  ]
  const push = { dx: -4, eyes: 'right', armR: 'mid' }

  const pot = [
    'dddddoo',
    '.ddbdd.',
    '.sddds.',
  ]
  const canLevel = [
    'nnu.......',
    'u.uttu....',
    'u.uttn..uu',
    '.uuttn.nu.',
    '..tttnnu..',
    '..nnnn....',
  ]
  const canTilt = [
    '.uu.......',
    'u.uttn....',
    'u.utttn...',
    '.nutttnn..',
    '..uttn.nuu',
    '...nn...un',
  ]
  const needsWater = { dx: -2, eyes: 'downright', armR: 'up' }
  const askForWater = { dx: -2, eyes: 'wide', armL: 'up', armR: 'up' }

  const carrot = [
    '...glg',
    '..glm.',
    '..yoo.',
    '.yood.',
    '.ood..',
    'od....',
    'd.....',
  ]
  const carrotLift = ['...gl.', '..gm..', '..oo..', 'yod...', 'od....']
  const fullBasket = [
    '..gg....lg...',
    '..mmo..gm.p..',
    '.yodd.goo.pr.',
    'yybbbbbbbbbyy',
    '.bybybybybyb.',
    '.sbbbbbbbbbs.',
    '..sssssssss..',
  ]
  const pickedBasket = [
    '........lg...',
    '.......gm.p..',
    '......goo.pr.',
    ...fullBasket.slice(3),
  ]
  const harvestRest = { dx: -2, eyes: 'downright', armR: 'down' }

  const sunflowerHead = [
    '...y.wy.y..',
    '..wyoyoyy..',
    '.wyobbboyy.',
    'yyobssboyyo',
    '.yobbsboyy.',
    'yoobbbsbooy',
    '.oyobbboyo.',
    '..oyoyoo...',
    '...o.oy....',
  ]
  const flowerOpening = [
    '..yy.y.',
    '.yyoyy.',
    'yobboyy',
    'yobsooy',
    '.ybbbdy',
    '..oyoy.',
    '...m...',
  ]
  const flowerRest = { dx: 3, eyes: 'upleft' }
  const bloom = { dx: 3, dy: -1, legs: 'tuck', eyes: 'happy', armL: 'up', armR: 'up' }

  const snail = [
    'c.c.ppp.',
    '.m..prrp',
    '.m.rppsr',
    '.lgrpsrp',
    '.lgglgg.',
    '..mmmmm.',
  ]
  const snailBack = snail.map(row => [...row].reverse().join(''))
  const snailTuck = ['....ppp.', '....prrp', '...rppsr', '...rpsrp', '.gmglgg.', '..mmmmm.']
  const seedling = [
    'lg..g',
    '.gmg.',
    '..m..',
    '..m..',
    '.sbs.',
  ]
  const snailRest = { dx: -4, eyes: 'downright', color: shade, armR: 'down' }

  return {
    'planning.seed-tray': {
      label: 'Seed tray',
      ms: 190,
      // Check both sides of the tray, then place a seed in the chosen cell.
      beats: [
        [3, 'left', seedRest],
        [2, 'middle', { ...seedRest, eyes: 'down' }],
        [3, 'right', { ...seedRest, eyes: 'downright' }],
        [1, 'select', { ...seedRest, eyes: 'downright', armR: 'mid' }],
        [1, 'drop', { ...seedRest, eyes: 'downright' }],
        [2, 'land', { ...seedRest, eyes: 'downright' }],
        [3, 'sown', { ...seedRest, eyes: 'happy' }],
        [1, 'left', { ...seedRest, eyes: 'closed' }],
        [2, 'left', seedRest],
      ],
      draw(g, step) {
        art(g, 1, 10, seedPouch, ink)
        art(g, 4, 13, seedTray, ink)
        const cell = step === 'left' ? 7 : step === 'middle' ? 12 : 17
        box(g, cell - 1, 13, 3, 1, ink.y)
        if (step === 'select') put(g, 18, 10, ink.w)
        if (step === 'drop') put(g, 17, 12, ink.w)
        if (step === 'land' || step === 'sown') put(g, 17, 14, ink.w)
        if (step === 'sown') art(g, 17, 6, ['..g', 'gg.', '.g.'], ink)
      },
    },

    'searching.firefly': {
      label: 'Firefly',
      ms: 125,
      hatless: true, // The fly passes across the space above Clawd's head.
      // Spot it, follow the light, catch it for a beat, then let it go.
      beats: [
        [2, 0, scout],
        [1, 1, scout],
        [1, 2, { ...scout, eyes: 'up' }],
        [1, 3, { ...scout, dx: -3, eyes: 'upleft' }],
        [2, 4, { ...scout, dx: -3, eyes: 'upleft' }],
        [1, 5, { ...scout, eyes: 'up' }],
        [1, 6, scout],
        [1, 7, { ...scout, eyes: 'right', armR: 'mid' }],
        [1, 8, atJar],
        [2, 9, atJar],
        [2, 10, atJar],
        [2, 11, { ...atJar, eyes: 'happy' }],
        [1, 12, { ...atJar, eyes: 'right' }],
        [1, 13, { ...atJar, eyes: 'upright' }],
        [1, 14, scout],
        [2, 0, scout],
      ],
      draw(g, step) {
        art(g, 17, 12, jar, ink)
        const [x, y] = fireflyTrail[step]
        art(g, x - 1, y - 1, ['.m.', 'mwm', '.m.'], ink)
        if (step >= 9 && step <= 11) {
          box(g, 17, 11, 6, 1, ink.u)
          put(g, x, y + 1, ink.y)
        } else {
          put(g, x + (step % 2 ? 1 : -1), y - 1, ink.l)
          if (step === 12 || step === 13) art(g, 17, 8, ['.uu..', '...uu', 'n....'], ink)
        }
      },
    },

    'tooling.dig': {
      label: 'Digging',
      ms: 135,
      beats: [
        [3, 'ready', digRest],
        [1, 'strike', { ...digRest, armR: 'mid' }],
        [2, 'lever', { ...digRest, squash: 1, armR: 'down', eyes: 'squeeze' }],
        [1, 'scoop', { ...digRest, armR: 'mid' }],
        [1, 'toss', { ...digRest, eyes: 'upright' }],
        [1, 'fall', { ...digRest, eyes: 'right' }],
        [1, 'land', digRest],
        [3, 'hole', digRest],
        [2, 'hole', { ...digRest, eyes: 'happy' }],
        [2, 'ready', digRest],
      ],
      draw(g, step) {
        art(g, 15, 15, ['......m..', '.s..bbgbs', 'sssbsssss'], ink)
        art(g, 20, 13, step === 'land' ? ['...', 'ggl'] : ['l..', '.gl'], ink)
        if (step !== 'ready' && step !== 'strike') box(g, 17, 16, 4, 1, ink.k)
        const [x, y, rows] = trowels[step] ?? trowels.ready
        art(g, x, y, rows, ink)
        if (step === 'toss') art(g, 19, 6, ['.bb', 'bs.', '..s'], ink)
        if (step === 'fall') art(g, 20, 10, ['..b', '.s.', '..b'], ink)
        if (step === 'land') art(g, 21, 14, ['..b', '.s.', 'b.b'], ink)
        if (step === 'hole') box(g, 22, 16, 2, 1, ink.b)
      },
    },

    'running.wheelbarrow': {
      label: 'Wheelbarrow',
      ms: 125,
      beats: [
        [1, 0, { ...push, legs: 'walkA' }],
        [1, 1, { ...push, armL: 'down' }],
        [1, 2, { ...push, legs: 'walkB' }],
        [1, 3, { ...push, armL: 'mid' }],
      ],
      draw(g, step) {
        const bump = step === 3 ? 1 : 0
        art(g, 16, 8 + bump, bed, ink)
        art(g, 19, 6 + bump, bump ? ['.g.', 'gl.'] : ['g..', '.lg'], ink)
        art(g, 14, 10 + bump, ['ccc..', '..aaa'], ink)
        art(g, 18, 14, wheels[step], ink)
        put(g, 17 - step * 2, 17, ink.s)
      },
    },

    'waiting.thirsty-sprout': {
      label: 'Thirsty sprout',
      ms: 165,
      beats: [
        [3, 'level', needsWater],
        [2, 'tilt', needsWater],
        [1, 'shake', { ...needsWater, eyes: 'right' }],
        [1, 'shakeBack', { ...needsWater, eyes: 'right' }],
        [2, 'dry', { ...needsWater, eyes: 'wide' }],
        [3, 'ask', askForWater],
        [1, 'ask', { ...askForWater, armL: 'mid' }],
        [2, 'ask', askForWater],
        [1, 'level', { ...needsWater, eyes: 'closed' }],
        [2, 'level', needsWater],
      ],
      draw(g, step) {
        art(g, 17, 15, pot, ink)
        const droop = step === 'dry' || step === 'ask'
        art(g, 19, 11, droop ? ['.....', '.gg..', '.m.gg', '.m..m'] : ['lgg..', '.mg..', '.m.g.', '.m...'], ink)
        const tilted = ['tilt', 'shake', 'shakeBack', 'dry'].includes(step)
        const lift = step === 'shake' ? -1 : step === 'shakeBack' ? 1 : 0
        art(g, 14, 5 + lift, tilted ? canTilt : canLevel, ink)
        if (step === 'ask') glyph(g, '!', 22, 0, ink.w)
      },
    },

    'responding.harvest': {
      label: 'Harvest',
      ms: 155,
      beats: [
        [3, 'basket', harvestRest],
        [1, 'reach', { ...harvestRest, armR: 'mid' }],
        [1, 'lift', { ...harvestRest, eyes: 'right', armR: 'mid' }],
        [3, 'show', { ...harvestRest, eyes: 'upright', armR: 'up' }],
        [1, 'lift', { ...harvestRest, eyes: 'right', armR: 'mid' }],
        [1, 'offer', { ...harvestRest, eyes: 'happy', armL: 'mid', armR: 'mid' }],
        [4, 'present', { ...harvestRest, eyes: 'happy', armL: 'mid', armR: 'mid' }],
        [1, 'offer', { ...harvestRest, eyes: 'closed', armR: 'mid' }],
        [2, 'basket', harvestRest],
      ],
      draw(g, step) {
        const present = step === 'present'
        const raised = step === 'lift' || step === 'show'
        art(g, present ? 9 : 10, 11, raised ? pickedBasket : fullBasket, ink)
        if (step === 'lift') art(g, 16, 7, carrotLift, ink)
        if (step === 'show') art(g, 16, 3, carrot, ink)
        if (step === 'show') put(g, 22, 4, ink.w)
        if (step === 'reach') put(g, 17, 11, ink.B)
      },
    },

    'done.sunflower': {
      label: 'Sunflower',
      ms: 130,
      beats: [
        [2, 'bud', flowerRest],
        [1, 'stretch', { ...flowerRest, squash: 1 }],
        [1, 'opening', { ...flowerRest, eyes: 'wide', armL: 'mid' }],
        [2, 'bloom', bloom],
        [1, 'sway', { ...flowerRest, squash: 1, eyes: 'happy', armL: 'up' }],
        [4, 'proud', { ...flowerRest, eyes: 'happy', armL: 'up' }],
        [2, 'sway', { ...flowerRest, eyes: 'happy' }],
        [1, 'opening', { ...flowerRest, eyes: 'left' }],
        [1, 'stretch', { ...flowerRest, eyes: 'closed' }],
        [2, 'bud', flowerRest],
      ],
      draw(g, step) {
        art(g, 1, 12, ['gg...lgg', '.lggggm.', '..gmgm..', '...g....', '..gm....', '.bsb....'], ink)
        if (step === 'bud') {
          art(g, 3, 10, ['.y.', 'gmg', '.g.'], ink)
          return
        }
        box(g, 4, 8, 1, 6, ink.g)
        if (step === 'stretch') {
          art(g, 3, 6, ['.y.', 'gog', '.g.'], ink)
        } else if (step === 'opening') {
          art(g, 1, 2, flowerOpening, ink)
        } else {
          art(g, step === 'sway' ? 1 : 0, 1, sunflowerHead, ink)
          if (step === 'bloom') glyph(g, '+', 12, 2, ink.y)
          if (step === 'proud') put(g, 13, 3, ink.y)
        }
      },
    },

    'error.snail': {
      label: 'Snail',
      ms: 150,
      // Let the empty stem and Clawd's stare linger after the chomp.
      beats: [
        [3, 'guard', snailRest],
        [1, 'edge', snailRest],
        [2, 'sneak', { ...snailRest, eyes: 'right' }],
        [1, 'pause', { ...snailRest, eyes: 'wide' }],
        [1, 'chomp', { ...snailRest, dy: -1, eyes: 'x', armL: 'up', armR: 'up' }],
        [2, 'caught', { ...snailRest, eyes: 'wide', armR: 'mid' }],
        [1, 'tuck', { ...snailRest, eyes: 'right' }],
        [1, 'turn', { ...snailRest, eyes: 'fierce' }],
        [1, 'flee', { ...snailRest, eyes: 'fierce' }],
        [1, 'scoot', { ...snailRest, eyes: 'right' }],
        [1, 'exit', { ...snailRest, eyes: 'right' }],
        [4, 'stump', { ...snailRest, eyes: 'open' }],
        [1, 'bud', { ...snailRest, eyes: 'closed' }],
        [2, 'guard', snailRest],
      ],
      draw(g, step) {
        const eaten = ['chomp', 'caught', 'tuck', 'turn', 'flee', 'scoot', 'exit', 'stump', 'bud'].includes(step)
        if (eaten) {
          art(g, 15, 15, [step === 'bud' ? '.g.' : '...', '.m.', 'sbs'], ink)
        } else {
          art(g, 14, 13, seedling, ink)
        }
        switch (step) {
          case 'edge': art(g, 20, 12, snail.map(row => row.slice(0, 4)), ink); break
          case 'sneak': art(g, 16, 12, snail, ink); break
          case 'pause': art(g, 15, 12, snail, ink); break
          case 'chomp':
            art(g, 15, 12, snail, ink)
            art(g, 16, 10, ['g..', '..l'], ink)
            break
          case 'caught': art(g, 15, 12, snail, ink); break
          case 'tuck': art(g, 15, 12, snailTuck, ink); break
          case 'turn': art(g, 15, 12, snailBack, ink); break
          case 'flee': art(g, 16, 12, snailBack, ink); break
          case 'scoot': art(g, 18, 12, snailBack.map(row => row.slice(0, 6)), ink); break
          case 'exit': art(g, 20, 12, snailBack.map(row => row.slice(0, 4)), ink); break
        }
      },
    },
  }
}
