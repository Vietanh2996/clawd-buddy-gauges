// Costume loops by lineup. Pose numbers repeat when an action needs a hold.
export function heroLooks({ art, box, put, glyph, clawd, ink }) {
  function stroke(g, x0, y0, x1, y1, color) {
    const length = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
    for (let i = 0; i <= length; i++) {
      put(g, Math.round(x0 + (x1 - x0) * i / length), Math.round(y0 + (y1 - y0) * i / length), color)
    }
  }

  function look(ms, poses, paint) {
    return {
      ms,
      poses,
      draw(g, step) {
        paint({
          art: (x, y, rows) => art(g, x, y, rows, ink),
          box: (x, y, w, h, color) => box(g, x, y, w, h, ink[color]),
          dot: (x, y, color) => put(g, x, y, ink[color]),
          line: (x0, y0, x1, y1, color) => stroke(g, x0, y0, x1, y1, ink[color]),
          signal: (symbol, x, y, color) => glyph(g, symbol, x, y, ink[color]),
          actor: (x, y, color, pose = {}) => clawd(g, { dx: x - 6, dy: y - 8, color: ink[color], ...pose }),
        }, step)
      },
    }
  }

  const shield = ['...rrr...', '..rwwwr..', '.rwwbwwr.', 'rwbbbbbwr', 'rwbbwbbwr',
    'rwbbbbbwr', '.rwwbwwr.', '..rwwwr..', '...rrr...']

  return {
    avengers: {
      'idle.iron-man-coffee': look(220, [
        0, 0, 0, 1, 1, 2, 0, 0,
        3, 4, 5, 5, 6, 6, 6, 7, 8, 8, 9,
        1, 0, 0, 10, 0, 1,
        11, 12, 13, 13, 14, 14, 14, 15, 0,
      ], ({ art, box }, step) => {
        // Quiet coffee break: slow breath & steam, visor flips up for a warm sip,
        // then later an absent-minded second sip dumps coffee straight down the closed visor!
        // Poses:
        // 0: rest (steam A), 1: breath/steam B, 2: blink,
        // 3: visor unlatches + reach, 4: visor open + mug near, 5: visor open + sip,
        // 6: savoring hold, 7: mug lowers, 8: visor snaps shut (squat), 9: settle,
        // 10: eye glance,
        // 11: raises mug toward closed visor, 12: tips mug! coffee splashes visor,
        // 13: cascade pours down chest -> floor puddle, 14: deadpan stare down at puddle, 15: lower mug & shake
        const squat = step === 8 ? 1 : 0
        const recoil = step === 12 || step === 13 ? -1 : 0
        const bx = 5 + recoil
        const by = 7 + squat
        const visorOpen = step >= 3 && step <= 7

        // Boots (planted on floor y=15..16)
        for (const dx of [1, 3, 8, 10]) box(bx + dx, 15, 1, 2, 'r')
        box(bx + 1, 16, 1, 1, 's')
        box(bx + 10, 16, 1, 1, 's')

        // Armored torso (Mark III crimson + gold trim + glowing arc reactor)
        box(bx, by + 4, 12, 4 - squat, 'r')
        box(bx, by + 4, 1, 4 - squat, 's')
        box(bx, by + 7 - squat, 12, 1, 's')
        box(bx - 2, by + 4, 2, 2, 'r')
        box(bx - 2, by + 5, 1, 1, 'y')
        art(bx + 4, by + 5 - (squat ? 1 : 0), ['.cc.', 'cwwc'])
        if (!squat) art(bx + 4, by + 7, ['.yy.'])

        // Helmet & face
        if (visorOpen) {
          box(bx, by, 12, 4, 'o')
          box(bx, by, 1, 4, 'r')
          box(bx + 11, by, 1, 4, 'r')
          const tiltY = step === 3 ? by - 2 : by - 3
          art(bx + 1, tiltY, ['.yyyyyyyy.', 'yygyyyggyy', '.gggggggg.'])
          if (step === 3 || step === 4 || step === 7) {
            art(bx + 2, by + 1, ['k......k', 'k......k'])
          } else if (step === 5) {
            art(bx + 2, by + 2, ['kk....kk'])
          } else {
            art(bx + 1, by + 1, ['.k......k.', 'k.k....k.k'])
          }
        } else {
          box(bx, by, 12, 4, 'r')
          box(bx, by, 1, 4, 's')
          art(bx + 1, by, ['.yyyyyyyy.', 'yggggggggy', 'yccccccccy', '.yggggggy.'])
          if (step === 2 || step === 12) {
            art(bx + 2, by + 2, ['gg....gg'])
          } else if (step === 10) {
            art(bx + 2, by + 2, ['.ww....ww'])
          } else if (step === 14) {
            // Staring down at the puddle on the floor!
            art(bx + 2, by + 2, ['gg....gg', 'cc....cc'])
          } else {
            art(bx + 2, by + 2, ['cw....wc'])
          }
        }

        // Right arm + coffee mug
        if (step <= 2 || step === 8 || step === 9 || step === 10) {
          box(bx + 12, by + 4, 2, 2, 'r')
          art(bx + 13, 12, ['.mm.', 'wmml', 'wmm.', '.mm.'])
        } else if (step === 3 || step === 7 || step === 15) {
          box(bx + 12, by + 3, 2, 2, 'r')
          art(bx + 13, by + 2, ['.mm.', 'wmml', 'wmm.', '.mm.'])
        } else if (step === 4 || step === 11) {
          box(bx + 11, by + 2, 2, 2, 'r')
          art(bx + 11, by + 1, ['.mm.', 'wmml', 'wmm.', '.mm.'])
        } else if (step === 5 || step === 6) {
          box(bx + 11, by + 3, 2, 2, 'r')
          art(bx + 9, by + 3, ['wmml', 'wmm.', '.mm.'])
        } else if (step === 12) {
          // Tilted upside-down mug against closed faceplate!
          box(bx + 11, by + 1, 2, 2, 'r')
          art(bx + 10, by, ['.mm.', 'mmw.', 'lmm.', 'l...'])
        } else if (step === 13) {
          // Recoiling back with empty tilted mug
          box(bx + 12, by + 2, 2, 2, 'r')
          art(bx + 11, by + 1, ['.mm.', 'mmw.', '.mm.'])
        } else if (step === 14) {
          // Holding mug limply while staring at puddle
          box(bx + 12, by + 4, 2, 2, 'r')
          art(bx + 13, 12, ['.mm.', 'wmm.', 'wmm.', '.mm.'])
        }

        // Lazy steam curl
        if (step === 0 || step === 10) art(19, 9, ['.a', 'a.'])
        else if (step === 1) art(19, 8, ['w.', '.a', 'a.'])
        else if (step === 6) art(17, 7, ['.w', 'a.'])

        // Unmistakable coffee spill: warm amber-brown splash off visor -> pouring stream -> floor puddle!
        if (step === 12) {
          art(bx + 7, by + 2, ['..w.y', '.llol', 'lo.l.', '.l...'])
        } else if (step === 13) {
          art(bx + 7, by + 4, ['..ll.', '..lo.', '..ll.', '.lool'])
          art(bx + 8, 16, ['lloll'])
        } else if (step === 14) {
          // Visible coffee puddle on the floor + single drip off chin
          art(bx + 9, by + 4, ['l'])
          art(bx + 8, 16, ['llolll'])
        } else if (step === 15) {
          art(bx + 9, 16, ['lll'])
        }
      }),

      'thinking.doctor-strange': look(110, [
        0, 0, 0, 1, 1, 2, 2, 3, 4, 5, 6, 7, 8, 9, 9, 9, 10, 10, 11, 11, 11, 11, 11, 12, 12, 0,
      ], ({ art, box, dot }, step) => {
        // Infinity War (Titan): Doctor Strange meditates cross-legged, activates the emerald Eye
        // of Agamotto, levitates as zero-G Titan dust & pebbles rise, sweeps smoothly through
        // orbiting Time-Stone runes + translucent astral multi-head echoes (14,000,605 futures),
        // snaps out of the trance as dust drops back down, and raises ONE finger beneath 1 star.
        const scanning = step >= 4 && step <= 8
        const orbiting = step >= 3 && step <= 8
        const recoil = step === 9
        const holdOne = step === 11
        const floatY = (step >= 3 && step <= 8) ? 3 : step === 2 ? 2 : (step === 1 || recoil) ? 1 : 0
        const bx = 6
        const by = 8 - floatY

        // 1. Titan rocky ground (rows 18..19 stay completely empty!)
        box(1, 16, 22, 1, 'd')
        box(4, 17, 16, 1, 'l')
        dot(2, 16, 'l'); dot(21, 16, 'l')
        if (floatY >= 1) box(bx + 2, 16, 8, 1, 's')

        // 2. Anti-gravity Titan dust & pebbles rising smoothly while Strange levitates (`steps 1..10`)
        if (step === 0 || step >= 11) {
          dot(3, 15, 'l'); dot(20, 15, 'l')
        } else if (step === 1) {
          dot(3, 14, 'l'); dot(20, 14, 'l'); dot(2, 15, 'd'); dot(21, 15, 'd')
        } else if (step === 2) {
          dot(3, 13, 'l'); dot(20, 13, 'l'); dot(4, 14, 'd'); dot(19, 14, 'd')
        } else if (orbiting) {
          const drift = step - 3
          dot(2, 12 - (drift % 3), 'l')
          dot(21, 13 - ((drift + 1) % 3), 'l')
          dot(4, 14 - (drift % 2), 'd')
          dot(19, 14 - ((drift + 1) % 2), 'd')
        } else if (recoil) {
          dot(3, 14, 'l'); dot(20, 14, 'l'); dot(4, 15, 'd'); dot(19, 15, 'd')
        } else if (step === 10) {
          dot(2, 15, 'd'); dot(3, 15, 'l'); dot(20, 15, 'l'); dot(21, 15, 'd')
        }

        // 3. Soft emerald-gold mystic hover aura beneath Strange while levitating (`steps 2..8`)
        if (step >= 2 && step <= 8) {
          const auraY = by + 9
          if (auraY <= 15) {
            box(bx + 1, auraY, 10, 1, step % 2 ? 'f' : 'i')
            dot(bx + 3, auraY, 'i'); dot(bx + 8, auraY, 'h')
          }
          dot(bx - 2, by + 7, step % 2 ? 'i' : 'h')
          dot(bx + 13, by + 7, step % 2 ? 'h' : 'i')
        }

        // 4. Sleek Cloak of Levitation: compact shoulder collar + flowing draped cape behind body!
        if (recoil) {
          art(bx - 3, by + 1, [
            '.s..............s.',
            'ssrr..........rrss',
            'ssr............rss',
            'sr..............rs',
            '.s..............s.',
          ])
        } else if (floatY >= 2) {
          art(bx - 2, by + 1, [
            'sr............rs',
            'sr............rs',
            'ss............ss',
            'ss............ss',
            'sr............rs',
            '.srr........rrs.',
            '..ssrrrrrrrrss..',
          ])
        } else {
          art(bx - 1, by + 1, [
            's............s',
            'r............r',
            'sr..........rs',
            'sr..........rs',
            'sr..........rs',
            'ss..........ss',
          ])
        }

        // 5. Translucent Astral Multi-Head Temporal Echoes (`steps 4..8`) — drawn behind main head
        if (scanning) {
          const echoes = [
            [[1, 4], [15, 4]],
            [[0, 3], [16, 3], [2, 6], [14, 6]],
            [[1, 2], [15, 2], [8, 0]],
            [[0, 3], [16, 3], [2, 6], [14, 6]],
            [[1, 4], [15, 4], [8, 1]],
          ][step - 4]
          for (const [ex, ey] of echoes) {
            box(ex + 1, ey, 6, 1, 't')
            box(ex, ey + 1, 8, 3, 'f')
            dot(ex + 1, ey + 2, 'i')
            dot(ex + 6, ey + 2, 'i')
            dot(ex + 1, ey + 1, 'h')
          }
        }

        // 6. Cross-legged boots, navy Sorcerer Supreme tunic, golden sash & Eye of Agamotto
        box(bx + 2, by + 8, 3, 1, 't')
        box(bx + 7, by + 8, 3, 1, 't')
        box(bx + 4, by + 8, 4, 1, 'b')
        box(bx, by + 4, 12, 4, 'b')
        box(bx, by + 4, 1, 4, 't')
        box(bx + 1, by + 7, 10, 1, 'y')
        const eyeLit = step >= 1 && step <= 8
        art(bx + 4, by + 4, eyeLit ? ['.y.', 'yiy', '.y.'] : ['.y.', 'yg.', '.y.'])
        if (step === 1 || (scanning && step % 2 === 0)) dot(bx + 5, by + 5, 'w')

        // 7. Arms & hands (casting lotus -> raises 1 lone index finger in `step 11`)
        if (step >= 1 && step <= 8) {
          box(bx - 2, by + 3, 2, 2, 'b'); dot(bx - 3, by + 3, 'o')
          box(bx + 12, by + 3, 2, 2, 'b'); dot(bx + 14, by + 3, 'o')
        } else if (step === 10) {
          box(bx - 2, by + 4, 2, 2, 'b'); dot(bx - 2, by + 5, 'o')
          box(bx + 12, by + 2, 2, 3, 'b'); box(bx + 14, by + 1, 1, 2, 'o')
        } else if (holdOne) {
          box(bx - 2, by + 4, 2, 2, 'b'); dot(bx - 2, by + 5, 'o')
          box(bx + 12, by + 2, 2, 3, 'b')
          box(bx + 13, by, 2, 2, 'o')
          box(bx + 14, by - 3, 1, 3, 'o')
          dot(bx + 14, by - 3, 'h')
        } else {
          box(bx - 2, by + 4, 2, 2, 'b'); dot(bx - 2, by + 5, 'o')
          box(bx + 12, by + 4, 2, 2, 'b'); dot(bx + 13, by + 5, 'o')
        }

        // 8. Main head (rhythmic subtle lateral trance vibration during scan)
        const hx = scanning ? bx + [-1, 1, 0, -1, 1][step - 4] : bx
        const hy = by
        box(hx, hy, 12, 4, 'o')
        art(hx, hy - 2, ['..tttttttt..', 'mttttttttttm', 'm..........m'])

        // Eyes: calm -> shut meditation -> emerald Time-Stone glow -> wide shocked recoil -> steady resolve
        if (step === 1) {
          art(hx + 2, hy + 2, ['kk....kk'])
        } else if (step === 2 || step === 3) {
          box(hx + 2, hy + 1, 1, 2, 'k'); dot(hx + 2, hy + 1, 'i')
          box(hx + 9, hy + 1, 1, 2, 'k'); dot(hx + 9, hy + 1, 'i')
        } else if (scanning) {
          box(hx + 2, hy + 1, 2, 2, 'i'); dot(hx + 2, hy + 1, 'w')
          box(hx + 8, hy + 1, 2, 2, 'i'); dot(hx + 9, hy + 1, 'w')
        } else if (recoil) {
          box(hx + 2, hy + 1, 1, 3, 'w'); dot(hx + 2, hy + 2, 'k')
          box(hx + 9, hy + 1, 1, 3, 'w'); dot(hx + 9, hy + 2, 'k')
        } else {
          box(hx + 2, hy + 2, 1, 2, 'k')
          box(hx + 9, hy + 2, 1, 2, 'k')
        }

        // 9. Clockwise Orbiting Time-Stone Runes, Mandala Sparks & Floating Titan Shards (`steps 2..8`)
        if (step === 2) {
          art(bx - 5, by + 2, ['.i.', 'iwi', '.i.'])
          art(bx + 14, by + 2, ['.i.', 'iwi', '.i.'])
        } else if (orbiting) {
          const ring = [
            [1, 6], [2, 2], [7, 0], [15, 0], [21, 2], [22, 6], [19, 11], [4, 11],
          ]
          const offset = step - 3
          const objs = [
            [0, [['i', 0, 0], ['w', 1, 0], ['i', 0, 1]]],
            [2, [['y', 0, 0], ['h', 1, 0], ['y', 1, 1]]],
            [4, [['c', 0, 0], ['i', 1, 0], ['c', 1, 1]]],
            [6, [['h', 0, 0], ['i', 0, 1], ['y', 1, 0]]],
          ]
          for (const [idx, shape] of objs) {
            const [ox, oy] = ring[(idx + offset) % ring.length]
            for (const [col, dx, dy] of shape) dot(ox + dx, oy + dy, col)
          }
          const wDot = step % 2 ? 'w' : 'i'
          dot(bx - 4, by + 3, 'i'); dot(bx - 3, by + 2, wDot)
          dot(bx + 15, by + 3, 'i'); dot(bx + 14, by + 2, wDot)
        }

        // 10. Payoff: ONE single glowing emerald-gold future hovering above the raised finger (`step 11`)!
        if (holdOne) {
          art(bx + 13, by - 7, [
            '.h.',
            'iwi',
            '.y.',
          ])
        }
      }),

      'reading.ant-man': look(115, [
        0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 8, 9, 9, 10, 11, 12, 13, 0,
      ], ({ art, box, dot }, step) => {
        // Pym-Particle Scale Adventure on a GIANT Open Blueprint/Book (`x = 11..23, y = 2..16`)!
        // Ant-Man triggers a cyan Pym-Particle shrink burst, hops tiny across giant printed
        // pages reading & illuminating key paragraphs under his boots, then blasts back up
        // via a crimson Pym-Particle grow ring with weighty squash landing!
        box(0, 17, 24, 1, 'd')

        // GIANT Open Book / Code Blueprint Pages filling `x = 11..23, y = 3..16`!
        box(11, 15, 13, 2, 'm')
        box(12, 14, 11, 1, 'a')
        box(12, 3, 11, 11, 'w')
        box(12, 3, 1, 11, 'a')
        box(22, 3, 1, 11, 'm')
        box(14, 5, 6, 1, (step === 4 || step === 5) ? 'c' : 'b')
        box(14, 8, 7, 1, (step === 6 || step === 7) ? 'c' : 'u')
        box(14, 11, 6, 1, (step === 8 || step === 9) ? 'y' : 'b')
        if (step === 9) dot(21, 10, 'y')

        // Full-size Ant-Man (`steps 0..1` and `12..13`) on left (`x = 0..10`)
        if (step <= 1 || step >= 12) {
          const crouch = (step === 1 || step === 12) ? 1 : 0
          const bx = 0
          const by = 8 + crouch
          for (const dx of [1, 3, 7, 9]) box(bx + dx, by + 8 - crouch, 1, 2 - crouch, 's')
          if (step === 12) { dot(0, 16, 'm'); dot(10, 16, 'm') }
          box(bx, by + 4, 11, 4 - crouch, 'r')
          box(bx + 4, by + 4, 3, 4 - crouch, 't')
          dot(bx + 5, by + 6 - crouch, 'c')
          box(bx - 1, by + 4, 1, 2, 't')
          box(bx + 11, by + (step === 1 || step === 13 ? 2 : 4), 1, 2, 'r')
          if (step === 1) dot(bx + 10, by + 2, 'c')
          if (step === 13) dot(bx + 11, by + 1, 'h')
          // Integrated sleek silver Ant-Man Helmet + crimson visor + silver antennae
          box(bx, by, 11, 4, 'a')
          box(bx + 1, by, 9, 1, 'm')
          box(bx + 2, by - 1, 7, 1, 't')
          dot(bx + 1, by - 1, 'm'); dot(bx + 9, by - 1, 'm')
          if (step === 13) {
            art(bx + 2, by + 1, ['.r...r.', 'r.r.r.r'])
          } else {
            box(bx + 2, by + 1, 2, 2, 'r'); dot(bx + 2, by + 1, 'w')
            box(bx + 7, by + 1, 2, 2, 'r'); dot(bx + 8, by + 1, 'w')
          }
          box(bx + 4, by + 3, 3, 1, 't')
        } else if (step === 2) {
          art(1, 7, [
            '..ccccc..',
            '.c.www.c.',
            'c.wrrrw.c',
            'c.wrwrw.c',
            '.c.www.c.',
            '..ccccc..',
          ])
        } else if (step === 11) {
          art(1, 6, [
            '..rrrrr..',
            '.r.hhh.r.',
            'r.hccch.r',
            'r.hcrch.r',
            '.r.hhh.r.',
            '..rrrrr..',
          ])
        } else {
          const [tx, ty] = [
            [9, 5],
            [14, 1],
            [17, 1],
            [15, 4],
            [18, 4],
            [15, 7],
            [17, 6],
            [10, 8],
          ][step - 3]
          art(tx, ty, step % 2 ? [
            '.mmm.',
            'arwra',
            '.rrr.',
            '.s.s.',
          ] : [
            '.mmm.',
            'arrra',
            '.rtr.',
            's...s',
          ])
          if (step === 9) art(tx + 1, ty - 2, ['hwh'])
        }
      }),

      'searching.spider-man': look(100, [
        0, 0, 1, 2, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0,
      ], ({ art, box, dot, line }, step) => {
        // Spider-Man drops in from above (empty scene at start) -> SUPERHERO LANDING with floor dust ->
        // spots & *THWIP*s the glowing target file -> shoots a web up-right and SWINGS out of frame!
        // 0: empty rooftop + glowing target file on right, 1: drops fast from top-left (`y=0..4`),
        // 2: SUPERHERO LANDING! deep 3-point crouch + dust burst + +1px floor impact,
        // 3: rises slightly & locks onto file, 4: *THWIP!* shoots web line to file,
        // 5: yanks file flying across toward hand, 6: catches file cleanly,
        // 7: shoots swing-web straight to top-right (`23, 0`)!, 8: swings up-right mid-air with file,
        // 9: rockets out top-right corner!, 10: trailing web vanishes, 11: fresh target file blinks in
        const shakeY = step === 2 ? 1 : 0
        box(0, Math.min(17, 17 + shakeY), 24, 1, 'd')

        // Target File on floor (`step 0..4` waiting at x=18, `step 5` flying to hand, `step 11` spawning back)
        if (step <= 4) {
          art(18, 12, ['.www.', 'wwwwm', 'wccwm', 'wbbwm', 'mmmmm'])
          if (step === 0) dot(20, 11, 'c')
        } else if (step === 5) {
          art(11, 10, ['.www.', 'wccwm', 'wbbwm', 'mmmmm'])
        } else if (step === 11) {
          art(19, 13, ['.mmm.', 'mcbbm', '.mmm.'])
        }

        // Empty scene frames (`step 0`, `step 10`, `step 11`)
        if (step === 0 || step === 11) return
        if (step === 10) {
          // Last tip of web line snapping out of top-right corner!
          line(19, 3, 23, 0, 'w')
          dot(18, 4, 'a')
          return
        }

        // Helper to draw upright Spider-Man Clawd (`bx, by, pose`)
        if (step === 1) {
          // Dropping rapidly from top-left with vertical speed streaks!
          const bx = 2, by = 2
          art(3, 0, ['w..r..u..w'])
          for (const dx of [1, 3, 8, 10]) box(bx + dx, by + 8, 1, 1, 'r')
          box(bx, by + 4, 12, 4, 'u'); box(bx + 4, by + 4, 4, 4, 'r')
          box(bx - 2, by + 2, 2, 2, 'r'); box(bx + 12, by + 2, 2, 2, 'r')
          box(bx, by, 12, 4, 'r'); box(bx, by, 1, 4, 's')
          art(bx + 2, by + 1, ['kw....wk', '.ww..ww.'])
          return
        }

        if (step === 2 || step === 3) {
          // SUPERHERO LANDING! Deep 3-point crouch on floor (`y = 11..16`), one fist slammed on floor!
          const bx = 2
          const by = step === 2 ? 10 : 9
          const bodyH = step === 2 ? 5 : 6
          // Dust & impact burst on landing (`step 2`)
          if (step === 2) {
            art(0, 15, ['a.', 'mw'])
            art(14, 15, ['.a', 'wm'])
          }
          // Wide planted crouched legs
          box(bx, 15, 2, 2, 'r'); box(bx + 3, 15, 2, 2, 'u')
          box(bx + 8, 15, 2, 2, 'r'); box(bx + 11, 15, 2, 2, 'r')
          // Braced left arm swept back + right red fist planted straight down on the rooftop!
          box(bx - 2, by + 2, 2, 2, 'r')
          box(bx + 11, 14, 2, 3, 'r'); dot(bx + 12, 16, 's')
          // Torso + Mask
          box(bx, by + 3, 12, bodyH - 3, 'u'); box(bx + 4, by + 3, 4, bodyH - 3, 'r')
          box(bx, by, 12, 3, 'r'); box(bx, by, 1, 3, 's')
          if (step === 2) {
            art(bx + 2, by + 1, ['kw....wk'])
          } else {
            // Head lifts slightly, eyes lock right onto the file!
            art(bx + 3, by + 1, ['kw....wk', '.ww..ww.'])
          }
          return
        }

        if (step >= 7 && step <= 9) {
          // WEB-SWING EXIT! Shoots taut swing-web to `(23, 0)` and arcs out top-right holding file!
          const [bx, by] = [[4, 7], [10, 4], [16, 1]][step - 7]
          line(bx + 11, by + 2, 23, 0, 'w')
          if (step === 8 || step === 9) {
            // Curved motion trail behind swinging Spidey
            art(bx - 4, by + 5, ['a..', '.m.', '..w'])
          }
          // Tucked swinging legs
          for (const dx of [1, 3, 8, 10]) dot(bx + dx, by + 8, 'r')
          // Torso
          box(bx, by + 4, 12, 4, 'u'); box(bx + 4, by + 4, 4, 4, 'r')
          dot(bx + 5, by + 5, 'k'); dot(bx + 6, by + 6, 'k')
          // Left arm clutching caught file!
          box(bx - 2, by + 4, 2, 2, 'r')
          art(bx - 4, by + 5, ['.www', 'wccw', 'mmmm'])
          // Right arm raised holding taut swing-web
          box(bx + 11, by + 1, 2, 3, 'r'); dot(bx + 12, by + 1, 'w')
          // Mask looking up-right along swing
          box(bx, by, 12, 4, 'r'); box(bx, by, 1, 4, 's')
          art(bx + 3, by + 1, ['kw....wk', '.ww..ww.'])
          return
        }

        // Standing/leaning web-zip & catch (`step 4, 5, 6`)
        const bx = step === 5 ? 1 : 2
        const by = 8
        for (const dx of [1, 3, 8, 10]) {
          box(bx + dx, 15, 1, 2, 'r')
          dot(bx + dx, 15, 'u')
        }
        box(bx - 2, by + 4, 2, 2, 'r')
        box(bx, by + 4, 12, 4, 'u'); box(bx, by + 4, 1, 4, 'b')
        box(bx + 4, by + 4, 4, 4, 'r')
        dot(bx + 5, by + 5, 'k'); dot(bx + 6, by + 6, 'k')
        box(bx, by, 12, 4, 'r'); box(bx, by, 1, 4, 's')
        if (step === 6) {
          art(bx + 2, by + 1, ['ww....ww', '.k....k.'])
        } else {
          art(bx + 3, by + 1, ['kw....wk', '.ww..ww.'])
        }

        // Right arm *THWIP!* & catch
        box(bx + 12, by + 3, 2, 2, 'r')
        if (step === 4) {
          line(bx + 13, by + 4, 18, 13, 'w')
          dot(bx + 13, by + 3, 'w')
        } else if (step === 5) {
          line(bx + 13, by + 4, 11, 11, 'w')
        } else if (step === 6) {
          // File caught cleanly in hand!
          art(bx + 12, by + 1, ['.www.', 'wccwm', 'wbbwm', 'mmmmm'])
          dot(bx + 16, by, 'y')
        }
      }),

      'running.iron-man': look(95, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], ({ art, box, dot }, step) => {
        // Unmistakably Clawd in Mark III armor: full 12x8 boxy crab silhouette leaning forward
        // in mid-air flight, blasting twin boot + swept-back claw repulsors over a scrolling skyline!
        // 18 frames * scroll +3/frame = 54 (cleanly divisible by 18 skyline period)
        const cycle = [
          // [bx, by, lean, thrust, boost, wind]
          [6, 5, 1, 2, 0, 0],
          [6, 6, 1, 2, 0, 1],
          [5, 6, 0, 3, 0, 2], // pull-back anticipation
          [7, 5, 1, 5, 1, 0], // thruster surge!
          [9, 4, 2, 6, 2, 1], // Mach boost peak!
          [9, 3, 2, 6, 0, 2],
          [9, 3, 1, 5, 0, 0],
          [9, 4, 1, 5, 0, 1],
          [8, 4, 1, 4, 0, 2],
          [8, 3, 1, 5, 0, 0],
          [8, 3, 1, 4, 0, 1],
          [8, 4, 1, 4, 0, 2],
          [7, 4, 1, 4, 0, 0],
          [7, 5, 1, 3, 0, 1],
          [7, 5, 1, 3, 0, 2],
          [6, 5, 1, 2, 0, 0],
          [6, 5, 1, 2, 0, 1],
          [6, 5, 1, 2, 0, 2],
        ][step]
        const [bx, by, lean, thrust, boost, wind] = cycle
        const scroll = step * 3

        // Scrolling city skyline (period 18) with lit windows
        for (let x = 0; x < 24; x++) {
          const wx = (x + scroll) % 18
          dot(x, 17, wx % 6 === 0 ? 'a' : 't')
          if (wx === 1 || wx === 2) {
            box(x, 14, 1, 3, 't')
            if (wx === 1) dot(x, 15, 'y')
          } else if (wx === 5 || wx === 6 || wx === 7) {
            box(x, 15, 1, 2, 'b')
            if (wx === 6) dot(x, 15, 'n')
          } else if (wx === 11 || wx === 12) {
            box(x, 14, 1, 3, 'b')
            if (wx === 12) dot(x, 14, 'c')
          } else if (wx === 15) {
            dot(x, 16, 't')
          }
        }

        // High-speed sky streaks rushing left
        const streakRows = [[2, 11], [3, 9], [1, 12]][wind]
        box(0, streakRows[0], 4, 1, 'a')
        dot(3, streakRows[0], 'w')
        box(1, streakRows[1], 3, 1, 'c')

        // Afterimage echo behind Clawd on Mach surge
        if (boost >= 1) {
          box(bx - 4, by + 1, 3, 2, 's')
          box(bx - 5, by + 5, 3, 2, 's')
        }

        // Twin boot thruster plumes trailing down-left behind the 4 legs
        const flicker = step % 2
        for (const lx of [bx + 1, bx + 8]) {
          for (let i = 0; i < thrust; i++) {
            const px = lx - 1 - i
            const py = by + 9 + Math.floor(i / 2)
            if (px >= 0 && py < 17) dot(px, py, i === 0 ? 'w' : i < 3 ? 'c' : flicker ? 'u' : 'h')
          }
        }

        // 4 signature stubby Clawd legs (1x2, angled back slightly in flight)
        for (const dx of [1, 3, 8, 10]) {
          dot(bx + dx, by + 8, 'r')
          dot(bx + dx - 1, by + 9, 's')
        }

        // Signature 12x8 boxy Clawd torso + head, leaning forward (+lean px on top half)
        const hx = bx + lean
        // Lower torso (Mark III crimson + centered cyan arc reactor)
        box(bx, by + 4, 12, 4, 'r')
        box(bx, by + 4, 1, 4, 's')
        box(bx, by + 7, 12, 1, 's')
        art(bx + 5, by + 5, ['.cc.', 'cwwc'])
        art(bx + 5, by + 7, ['.yy.'])

        // Left Clawd arm swept back + palm repulsor blast streaming left!
        box(bx - 2, by + 4, 2, 2, 'r')
        box(bx - 2, by + 5, 1, 1, 'y')
        const palmLen = Math.min(thrust + 1, bx - 2)
        if (palmLen > 0) {
          box(bx - 2 - palmLen, by + 5, palmLen, 1, flicker ? 'c' : 'u')
          dot(bx - 3, by + 5, 'w')
        }
        // Right Clawd arm tucked forward-down in flight stance
        box(bx + 12, by + 5, 2, 2, 'r')
        dot(bx + 13, by + 6, 'y')

        // Upper helmet (12x4 boxy Clawd head shifted forward by `lean`)
        box(hx, by, 12, 4, 'r')
        box(hx, by, 1, 4, 's')
        // Gold faceplate + big unmistakable 1x2 glowing cyan Clawd eyes (shifted +1 right for forward gaze)
        art(hx + 1, by, ['.yyyyyyyy.', 'yggggggggy', 'yggggggggy', '.yggggggy.'])
        box(hx + 3, by + 1, 1, 2, 'c')
        dot(hx + 3, by + 1, 'w')
        box(hx + 10, by + 1, 1, 2, 'c')
        dot(hx + 10, by + 1, 'w')

        // Crisp speed glint at brow on Mach surge
        if (boost === 2) {
          art(hx + 11, by - 1, ['w.', '.c'])
        }
      }),

      'tooling.thor': look(100, [
        0, 0, 1, 2, 2, 3, 4, 5, 6, 7, 8, 8, 9, 10, 10, 0,
      ], ({ art, box, dot, line }, step) => {
        // Thor raises Mjolnir skyward -> lightning bolt charges the hammer ->
        // cocked overhead -> THUNDEROUS smear arc down onto a steel anvil ->
        // frame shake + ground sparks + glowing forged core -> proud wink!
        // 0: ready holding Mjolnir, 1: step back & raise hammer, 2: skyward summon + LIGHTNING STRIKE!,
        // 3: supercharged hammer cocked high overhead, 4: full swing smear arc!,
        // 5: KABOOM! anvil impact (+1 shake down, electric bursts!), 6: aftershock shake (-1 left/up),
        // 7: anvil glowing bright cyan-gold, 8: lift hammer & proud happy/wink, 9..10: cool down & settle
        const shakeX = step === 6 ? -1 : 0
        const shakeY = step === 5 ? 1 : step === 6 ? -1 : 0
        const squat = step === 3 || step === 5 ? 1 : 0
        const bx = (step === 1 || step === 2 ? 1 : step === 4 || step === 5 ? 3 : 2) + shakeX
        const by = (step === 2 ? 7 : 8) + squat + shakeY

        // Floor line
        box(0, Math.min(17, 17 + shakeY), 24, 1, 'd')

        // Steel Anvil on the right (`x = 16..22, y = 12..16`)
        const ax = 16 + shakeX
        const ay = 12 + shakeY
        const anvilHot = step >= 5 && step <= 9
        art(ax, ay, [
          'mmmmmmm',
          '.aaaaa.',
          '..aaa..',
          '.ddddd.',
        ])
        if (anvilHot) {
          // Glowing forged runic core on top of anvil!
          box(ax + 1, ay, 5, 1, step === 5 || step === 6 ? 'w' : 'c')
          if (step === 5 || step === 7) dot(ax + 3, ay + 1, 'y')
        }

        // Crimson cape behind Thor
        art(bx - 2, by + 2, ['..rr', '.srr', 'ssrr', 'srr.'])

        // Legs (Asgardian boots)
        for (const dx of [1, 3, 8, 10]) {
          box(bx + dx, by + 8 - squat, 1, 2 - squat, 'b')
        }

        // Left arm
        box(bx - 2, by + 4, 2, 2, step === 5 ? 'o' : 'b')

        // Armored torso (navy Asgardian tunic + twin silver chest discs + gold belt!)
        box(bx, by + 4, 12, 4 - squat, 'b')
        box(bx, by + 4, 1, 4 - squat, 't')
        art(bx + 2, by + 4, ['mm....mm', '..m..m..'])
        if (!squat) box(bx + 1, by + 7, 10, 1, 'y')

        // Blonde hair + Winged Silver Helmet + Clawd face
        box(bx, by, 12, 4, 'o')
        art(bx - 1, by - 1, ['yy..........yy', 'gy..........yg'])
        // Winged helmet (`m` dome + `w` wing tips!)
        art(bx - 1, by - 3, [
          'w............w',
          'wm..mmmmmm..mw',
          '.ammmmmmmmmma.',
        ])

        // Expressive eyes
        if (step === 3 || step === 4 || step === 5) {
          // Fierce effort > < eyes!
          art(bx + 2, by + 1, ['k......k', '.k....k.', 'k......k'])
        } else if (step === 8) {
          // Proud wink after forging!
          box(bx + 2, by + 2, 1, 2, 'k')
          art(bx + 8, by + 2, ['kk'])
        } else if (step === 9) {
          art(bx + 1, by + 1, ['.k......k.', 'k.k....k.k'])
        } else {
          box(bx + 2, by + 2, 1, 2, 'k')
          box(bx + 9, by + 2, 1, 2, 'k')
        }

        // Mjolnir & Right Arm choreography (consistent chunky 5x3 hammer head!)
        const charged = step >= 2 && step <= 6
        const headColor = charged ? ['wccccw', 'cwwwwc', 'maaaam'] : ['mmmmmm', 'mwaaam', 'aaaaaa']
        if (step === 2) {
          // Raised high to sky + JAGGED SKY LIGHTNING STRIKE!
          box(bx + 12, by + 1, 2, 3, 'o')
          box(bx + 13, by - 2, 1, 4, 'l')
          art(bx + 11, by - 5, headColor)
          // Dramatic jagged lightning bolt from row 0 right into Mjolnir!
          art(bx + 13, 0, ['..w', '.cw', 'wc.', '.w.'])
          art(bx + 9, by - 5, ['c.......c'])
        } else if (step === 3) {
          // Cocked overhead crackling with cyan thunder!
          box(bx + 12, by + 1, 2, 3, 'o')
          box(bx + 11, by - 2, 1, 4, 'l')
          art(bx + 9, by - 5, headColor)
          dot(bx + 8, by - 4, 'w'); dot(bx + 15, by - 3, 'c')
        } else if (step === 4) {
          // THUNDEROUS DOWNWARD SMEAR ARC!
          box(bx + 12, by + 3, 2, 2, 'o')
          line(bx + 13, by + 3, 17, 7, 'l')
          art(11, 2, ['www...', '..ccw.', '....cw'])
          art(15, 6, ['wcccc', 'cwwwc', 'maaam'])
        } else if (step === 5 || step === 6) {
          // SLAM ONTO ANVIL! Electric shockwave + sparks blasting everywhere!
          box(bx + 12, by + 4, 2, 2, 'o')
          line(bx + 13, by + 4, ax + 1, ay - 1, 'l')
          art(ax, ay - 3, headColor)
          if (step === 5) {
            art(ax - 3, ay - 4, ['w..y....y..w', '.c........c.'])
            art(ax - 2, ay + 3, ['y..........y'])
          } else {
            art(ax - 1, ay - 5, ['c..w..c', '.y...y.'])
          }
        } else if (step === 7) {
          // Rebounding slightly up while anvil crackles
          box(bx + 12, by + 3, 2, 2, 'o')
          box(bx + 14, by + 2, 1, 3, 'l')
          art(bx + 13, by - 1, headColor)
          art(ax + 1, ay - 2, ['c..w', '.y..'])
        } else {
          // Held ready forward (`step 0, 1, 8, 9, 10`)
          const lift = step === 1 ? -1 : 0
          box(bx + 12, by + 3 + lift, 2, 2, 'o')
          box(bx + 14, by + 2 + lift, 1, 3, 'l')
          art(bx + 13, by - 1 + lift, headColor)
        }
      }),

      'waiting.captain-america': look(105, [
        0, 0, 1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 11, 12, 13, 13, 0,
      ], ({ art, box, dot, signal }, step) => {
        // Captain America waits under '?' -> winds up and flings his vibranium shield in a smooth
        // wide boomerang arc around the right side of the frame -> tracks it overhead ->
        // catches it cleanly on his forearm -> salutes under '!'!
        // 0: ready (?), 1: glance at ?, 2: wind-up lean back, 3: launch forward-low,
        // 4: curve up-right, 5: apex bank top-right, 6: high return glide, 7: swoop down to arm,
        // 8: crisp CATCH squash!, 9..12: attention salute under '!', 13: settle back to '?'
        const bx = step === 2 ? 1 : step === 8 ? 2 : 3
        const squat = step === 2 || step === 8 ? 1 : 0
        const by = 8 + squat
        const urgent = step >= 9 && step <= 12

        // Shield behind Cap on wind-up so face stays crisp
        if (step === 2) art(0, 7, shield)

        // Legs
        for (const dx of [1, 3, 8, 10]) {
          box(bx + dx, by + 8 - squat, 1, 2 - squat, 'r')
        }

        // Left arm (salute/wave when urgent)
        if (urgent) {
          box(bx - 2, by + 1, 2, 3, 'u')
          dot(bx - 2, by + 1, 'r')
        } else {
          box(bx - 2, by + 4, 2, 2, 'u')
          dot(bx - 2, by + 5, 'r')
        }

        // Tunic + chest star + belt
        box(bx, by + 4, 12, 4 - squat, 'u')
        box(bx, by + 4, 1, 4 - squat, 'b')
        art(bx + 4, by + 4, ['.w.', 'www', '.w.'])
        if (!squat) art(bx + 2, by + 7, ['rwrwrwrw'])

        // Helmet & face
        box(bx, by, 12, 4, 'o')
        art(bx, by - 2, ['..uuuuuuuu..', '.ubbwbbbuub.', 'uubwwwbbbuub', 'bbbwuwbbbbbb'])
        dot(bx - 1, by - 1, 'w'); dot(bx + 12, by - 1, 'w')

        // Expressive eyes tracking the arc!
        if (step === 1) {
          box(bx + 3, by + 1, 1, 2, 'k'); box(bx + 9, by + 1, 1, 2, 'k')
        } else if (step >= 3 && step <= 4) {
          box(bx + 3, by + 2, 1, 2, 'k'); box(bx + 9, by + 2, 1, 2, 'k')
        } else if (step >= 5 && step <= 7) {
          // Looking UP-RIGHT tracking the high boomerang return!
          box(bx + 3, by + 1, 1, 2, 'k'); box(bx + 9, by + 1, 1, 2, 'k')
        } else if (step === 8) {
          art(bx + 2, by + 2, ['kk....kk'])
        } else if (urgent) {
          box(bx + 2, by + 1, 1, 3, 'k'); box(bx + 9, by + 1, 1, 3, 'k')
        } else {
          box(bx + 2, by + 2, 1, 2, 'k'); box(bx + 9, by + 2, 1, 2, 'k')
        }

        // Right arm & smooth boomerang shield trajectory
        if (step <= 1 || step >= 9) {
          box(bx + 12, by + 3, 2, 2, 'u'); dot(bx + 13, by + 3, 'r')
          art(bx + 12, by, shield)
        } else if (step === 2) {
          box(bx + 12, by + 4, 2, 2, 'u')
        } else if (step === 3) {
          // Fling forward-low with speed trail
          box(bx + 12, by + 2, 2, 2, 'u'); dot(bx + 13, by + 2, 'r')
          art(14, 10, ['.rrr.', 'wbbbw', '.rrr.'])
          box(11, 11, 3, 1, 'w')
        } else if (step === 4) {
          // Curves upward on far right with curved cyan-white trail
          box(bx + 12, by + 2, 2, 2, 'u')
          art(18, 7, ['.rrr.', 'rwwbr', 'rbbwr', '.rrr.'])
          art(14, 9, ['..cc', 'ww..'])
        } else if (step === 5) {
          // Banks smoothly around top-right apex!
          box(bx + 12, by + 2, 2, 2, 'u')
          art(17, 3, ['..rrr.', 'rwwbwr', 'rbbwrr', '..rrr.'])
          art(21, 7, ['w', 'c', 'a'])
        } else if (step === 6) {
          // Glides leftward along high overhead arc!
          box(bx + 12, by + 2, 2, 2, 'u')
          art(13, 2, ['.rrrr.', 'rwwwwr', 'rbwwbr', '.rrrr.'])
          art(19, 3, ['www', '..c'])
        } else if (step === 7) {
          // Swoops down toward outstretched receiving arm!
          box(bx + 12, by + 1, 2, 2, 'u'); dot(bx + 13, by + 1, 'r')
          art(11, 5, ['..rrr.', '.rwwwr', 'rwbbwr', '.rwwwr', '..rrr.'])
          art(17, 3, ['..wc', 'ww..'])
        } else if (step === 8) {
          // Crisp CATCH! Full shield snaps onto forearm with catch flash
          box(bx + 12, by + 3, 2, 2, 'u')
          art(bx + 12, by, shield)
          art(bx + 11, by - 1, ['w.', '.y'])
        }

        // Waiting signal ('?' -> '!')
        if (urgent) {
          signal('!', 19, 0, step === 10 || step === 12 ? 'h' : 'y')
        } else if (step <= 2 || step === 13) {
          signal('?', 18, 1, step === 1 ? 'c' : 'y')
        }
      }),

      'responding.scarlet-witch': look(100, [
        0, 0, 1, 2, 3, 4, 5, 6, 7, 7, 8, 9, 10, 10, 11, 12, 13, 0,
      ], ({ art, box, dot, line }, step) => {
        // Scarlet Witch — Supreme Chaos Entity (`18` frames x `100ms` = `1.80s`):
        // Wanda rises off the ground as fractured floor debris levitates into orbit, ignites an
        // IMMENSE full-canvas Scarlet Chaos Mandala crown halo behind her while crimson tendrils
        // crack the four dark edges of reality, compresses both palms, then unleashes a blinding
        // white-crimson REALITY WARP FLASH (+1px shock shake) across the whole frame before settling!
        const hover = step >= 2 && step <= 11 ? (step >= 4 && step <= 9 ? 3 : 2) : step === 1 || step === 12 ? 1 : 0
        const shake = step === 8 ? 1 : 0
        const bx = 6
        const by = 8 - hover + shake

        // 1. REALITY WARP FLASH BACKDROP (`step 8` blinding scarlet-white horizontal fractures + wash!)
        if (step === 8) {
          box(0, 0, 24, 17, 's')
          box(0, 3, 24, 1, 'w')
          box(0, 8, 24, 1, 'q')
          box(0, 13, 24, 1, 'r')
        } else if (step === 9) {
          box(0, 0, 24, 1, 'r'); box(0, 16, 24, 1, 'r')
          box(0, 0, 1, 17, 'q'); box(23, 0, 1, 17, 'q')
        }

        // Fractured ground + Anti-gravity stone slabs lifting cleanly off floor (`steps 2..12`)
        box(0, Math.min(17, 17 + shake), 24, 1, step === 8 ? 'r' : 'd')
        if (hover >= 1) box(bx + 2, 16, 8, 1, 's')
        if (step >= 2 && step <= 12) {
          const lift = Math.min(4, step <= 7 ? step - 1 : 13 - step)
          box(1, 15 - lift, 2, 1, step >= 5 && step <= 9 ? 'r' : 'l')
          box(21, 14 - lift, 2, 1, step >= 5 && step <= 9 ? 'q' : 'l')
          dot(3, 16 - Math.floor(lift / 2), 'd')
          dot(20, 16 - Math.floor(lift / 2), 'd')
        }

        // 2. IMMENSE SCARLET CHAOS MANDALA & REALITY RIFT TENDRILS behind Wanda (`steps 3..10`)!
        if (step >= 3 && step <= 10 && step !== 8) {
          const rot = step % 2
          const haloCol = step === 7 ? 'w' : step >= 5 ? 'q' : 'r'
          // Massive arched Chaos Crown Rays framing the sky (`y = 0..12`, `x = 1..22`)
          line(11, by + 2, 2, rot ? 0 : 2, 'r')
          line(12, by + 2, 21, rot ? 0 : 2, 'r')
          line(11, by + 2, 0, 8 + rot, haloCol)
          line(12, by + 2, 23, 8 + rot, haloCol)
          if (step >= 4) {
            line(11, by + 1, 6, 0, 'q'); line(12, by + 1, 17, 0, 'q')
            // Glowing outer Mandala rim notches
            dot(1, 1, 'q'); dot(22, 1, 'q'); dot(0, 5, 'r'); dot(23, 5, 'r')
            dot(11, 0, haloCol); dot(12, 0, haloCol)
          }
        }

        // 3. Flowing Scarlet Sovereign Cloak (`s` shadow + `r` bright folds)
        art(bx - 2, by + 1, hover >= 2 ? [
          '.sr..........rs.',
          'srr..........rrs',
          'ss............ss',
          'sr............rs',
          '.s............s.',
        ] : [
          '.s..........s.',
          '.sr........rs.',
          '.ss........ss.',
        ])

        // Boots & Dark Sovereign Corset Armor (`t` obsidian + `s`/`r` scarlet trim)
        for (const dx of [1, 3, 8, 10]) box(bx + dx, by + 8, 1, hover >= 2 ? 1 : 2, 's')
        box(bx, by + 4, 12, 4, 's')
        box(bx + 3, by + 4, 6, 4, 't')
        dot(bx + 2, by + 5, 'r'); dot(bx + 9, by + 5, 'r')

        // Sovereign Gesturing Arms (wide reality command `3..6` -> chest compression `7` -> outward snap `8..10`)
        if (step >= 3 && step <= 6) {
          box(bx - 2, by + 2, 2, 2, 's'); dot(bx - 3, by + 1, 'o')
          box(bx + 12, by + 2, 2, 2, 's'); dot(bx + 14, by + 1, 'o')
          dot(bx - 4, by + 1, step % 2 ? 'q' : 'w')
          dot(bx + 15, by + 1, step % 2 ? 'q' : 'w')
        } else if (step === 7) {
          box(bx + 1, by + 5, 2, 2, 'r'); dot(bx + 3, by + 5, 'w')
          box(bx + 9, by + 5, 2, 2, 'r'); dot(bx + 8, by + 5, 'w')
          art(bx + 4, by + 5, ['.w.', 'qwq'])
        } else if (step >= 8 && step <= 10) {
          box(bx - 3, by + 3, 3, 2, 'r'); dot(bx - 4, by + 3, 'w')
          box(bx + 12, by + 3, 3, 2, 'r'); dot(bx + 15, by + 3, 'w')
        } else {
          box(bx - 2, by + 4, 2, 2, 's'); dot(bx - 2, by + 5, 'o')
          box(bx + 12, by + 4, 2, 2, 's'); dot(bx + 13, by + 5, 'o')
        }

        // Head + Dark Auburn Hair (`l`) + Razor Horned Scarlet Witch Crown (`r`/`s`)
        box(bx, by, 12, 4, 'o')
        box(bx, by, 1, 4, 'l'); box(bx + 11, by, 1, 4, 'l')
        art(bx, by - 3, [
          '.r........r.',
          '.sr......rs.',
          'llrrrrrrrrll',
        ])

        // Blinding Supreme Chaos Eyes (`w`/`q`/`r`)!
        if (step >= 3 && step <= 11) {
          const glow = step >= 7 && step <= 9 ? 'w' : 'q'
          box(bx + 2, by + 1, 2, 2, 'r'); dot(bx + 2, by + 1, glow)
          box(bx + 8, by + 1, 2, 2, 'r'); dot(bx + 9, by + 1, glow)
          if (step === 8) { dot(bx + 1, by + 1, 'w'); dot(bx + 10, by + 1, 'w') }
        } else {
          box(bx + 2, by + 2, 1, 2, 'k'); box(bx + 9, by + 2, 1, 2, 'k')
        }
      }),

      'error.hawkeye': look(125, [
        0, 0, 1, 1, 2, 3, 4, 5, 6, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 0,
      ], ({ art, box, dot, line }, step) => {
        // Hawkeye aims his bow at a bullseye, fires a trick suction arrow that BOUNCES back,
        // pops a soot-puff right in his face, and leaves him error-tinted with x eyes & drooping arrow!
        // 0: ready aim, 1: draw bowstring, 2: release arrow, 3: arrow mid-flight, 4: hits target (boing!),
        // 5: ricochets back!, 6: SMACK + smoke puff in face!, 7: dizzy recoil -1px,
        // 8..10: error-tinted dazed x-eyes + stars + drooping arrow, 11: sheepish blink, 12: shake off
        const hit = step >= 6 && step <= 11
        const recoil = step === 6 || step === 7 ? -1 : 0
        const bx = 2 + recoil
        const by = step === 6 ? 9 : 8
        const skin = hit ? 's' : 'o'
        const suit = hit ? 'd' : 't'
        const trim = hit ? 't' : 'v'

        // Bullseye target on stand on the right (`x = 19..23`)
        const targetShake = step === 4 || step === 5 ? 1 : 0
        box(21 + targetShake, 12, 1, 5, 'a')
        art(19 + targetShake, 7, [
          '.rrr.',
          'rwwwr',
          'rwryr',
          'rwwwr',
          '.rrr.',
        ])

        // Hawkeye Clawd legs (1x2 stubs)
        for (const dx of [1, 3, 8, 10]) {
          box(bx + dx, 15, 1, 2, suit)
        }

        // Torso (dark tactical tunic + purple chest sash)
        box(bx, by + 4, 12, 4 - (step === 6 ? 1 : 0), suit)
        art(bx + 2, by + 4, [trim + trim + '....' + trim + trim, '..' + trim + trim + trim + trim + '..'])
        // Left arm
        box(bx - 2, by + 4, 2, 2, hit ? 'd' : skin)

        // Head (warm orange -> error-tinted dark red `s` after backfire!) + purple mask/cowl
        box(bx, by, 12, 4, skin)
        art(bx, by - 2, [
          '.' + trim.repeat(10) + '.',
          trim + 'tttttttttt' + trim,
          'tt' + trim.repeat(8) + 'tt',
        ])
        // Purple domino mask band across eyes
        box(bx + 1, by + 1, 10, 2, trim)
        box(bx + 2, by + 1, 3, 2, skin)
        box(bx + 7, by + 1, 3, 2, skin)

        // Expressive eyes
        if (step === 1) {
          // Aiming squint
          dot(bx + 3, by + 2, 'k'); dot(bx + 8, by + 2, 'k')
        } else if (step === 5) {
          // Wide-eyed "uh oh!" as arrow bounces back
          box(bx + 3, by + 1, 1, 2, 'k'); dot(bx + 3, by + 1, 'w')
          box(bx + 8, by + 1, 1, 2, 'k'); dot(bx + 8, by + 1, 'w')
        } else if (step >= 6 && step <= 10) {
          // Classic error X-eyes (unmistakable defeat!)
          art(bx + 2, by + 1, ['k.k', '.k.', 'k.k'])
          art(bx + 7, by + 1, ['k.k', '.k.', 'k.k'])
        } else if (step === 11) {
          // Sheepish wince
          art(bx + 2, by + 2, ['kk....kk'])
        } else {
          box(bx + 3, by + 1, 1, 2, 'k')
          box(bx + 8, by + 1, 1, 2, 'k')
        }

        // Bow in right hand (`step 0..3` aiming, `step 4..12` lowered limply)
        if (step <= 3) {
          box(bx + 12, by + 3, 2, 2, skin)
          art(bx + 13, by, ['v..', '.v.', '..v', '..v', '.v.', 'v..'])
          if (step === 0 || step === 1) {
            const pull = step === 1 ? 1 : 0
            line(bx + 13, by + 1, bx + 13 - pull, by + 3, 'm')
            line(bx + 13 - pull, by + 3, bx + 13, by + 5, 'm')
            art(bx + 11 - pull, by + 2, ['rrrrw'])
          }
        } else {
          box(bx + 12, by + 5, 2, 2, hit ? 'd' : skin)
          art(bx + 13, by + 4, ['.v', '..v', '..v', '.v'])
        }

        // Arrow flight & comic backfire!
        if (step === 2) {
          art(14, 9, ['mmmmr'])
        } else if (step === 3) {
          art(16, 9, ['mmmmr'])
        } else if (step === 4) {
          // Boing! hits target and compresses
          art(16, 9, ['rmmm'])
          art(19, 6, ['y..', '...', 'y..'])
        } else if (step === 5) {
          // Arrow rockets backward cleanly above lowered bow toward Hawkeye's face!
          art(14, 8, ['rmmmmw'])
        } else if (step === 6) {
          // SMACK! Smoke puff & impact flash centered on his brow
          art(bx + 4, by - 2, ['.awa.', 'aadaa', '.awa.'])
        } else if (step >= 7 && step <= 11) {
          // Suction arrow stuck & drooping off his forehead + curling smoke + circling stars!
          const droop = step >= 9 ? 1 : 0
          art(bx + 9, by, droop ? ['r..', 'rm.', '..m'] : ['rmmm'])
          if (step === 7 || step === 9) {
            art(bx + 2, by - 4, ['y....h', '..a...'])
          } else if (step === 8 || step === 10) {
            art(bx + 3, by - 4, ['.h..y.', '...a..'])
          } else if (step === 11) {
            art(bx + 5, by - 4, ['a.'])
          }
        }
      }),

      'compacting.hulk': look(95, [
        0, 0, 1, 1,
        2, 3,
        4, 5, 5, 6, 6,
        7, 7, 8, 9,
        10, 11, 12, 13, 13,
        14, 15, 15, 15, 16, 16, 0,
      ], ({ art, box, dot }, step) => {
        // Cinematic Hulk Smash with vertical camera tracking:
        // Setup & crouch -> blasts skyward (ground & stack rush off bottom!) ->
        // hangs suspended at high-altitude apex -> slow-start accelerating dive ("VÚT!") ->
        // "RẦM!" full-body slam with frame shake, shockwave & cracked ground -> proud flex!
        const camShift = [0, 0, 7, 16, 22, 22, 22, 21, 12, 5, 0, 0, 0, 0, 0, 0, 0][step]
        const shakeX = step === 11 ? -1 : step === 12 ? 1 : 0
        const shakeY = step === 10 ? 1 : step === 11 ? -1 : 0
        const cracked = step >= 10 && step <= 16

        // High-altitude night sky stars/wind streaks when camera is up in the sky (`camShift >= 12`)
        if (camShift >= 12) {
          dot(3, (2 + step) % 14, 'a')
          dot(20, (5 + step * 2) % 13, 'a')
          if (camShift >= 20) dot(12, 1, 'm')
          // Downward-rushing streaks during ascent (`step 3`)
          if (step === 3) {
            box(3, 5, 1, 4, 'a'); box(20, 7, 1, 5, 'c')
          }
          // Upward-rushing wind streaks as accelerating drop begins (`step 8`)
          if (step === 8) {
            box(3, 3, 1, 5, 'w'); box(20, 2, 1, 6, 'a')
            box(4, 10, 1, 4, 'a'); box(19, 9, 1, 4, 'w')
          }
        }

        // World ground floor (`worldY = 17` -> scrolls off bottom during jump!)
        const floorY = 17 + camShift + shakeY
        if (floorY < 18) {
          if (cracked) {
            const fy = Math.min(16, 16 + shakeY)
            art(0 + shakeX, fy, ['dddkddadddkddddaddkddadd'])
            if (fy + 1 <= 17) art(0 + shakeX, fy + 1, ['..k.dk...k..d..k..k.dk..'])
          } else {
            box(0, floorY, 24, 1, 'd')
          }
        }

        // Towering messy stack (`worldY = 4..16`, `x = 11..20`) -> scrolls off bottom during sky jump!
        // Clamped strictly to rows `< 18` so rows 18..19 remain empty per band contract.
        if (step <= 9) {
          const stackTop = 4 + camShift + (step === 9 ? 3 : 0)
          if (stackTop < 18) {
            const wob = step === 1 ? 1 : 0
            const stackRows = step === 9 ? [
              'mwwwwwwwwm',
              'mbbwwwwbbm',
              'mmmmmmmmmm',
              'mwwwwwwwwm',
              'mwwccccwwm',
              'mmmmmmmmmm',
              'mwwwwwwwwm',
              'mbbwwwwbbm',
              'ssssssssss',
            ] : [
              '.mmmmmmmm.',
              'mwwwwwwwwm',
              'mbbwwwwbbm',
              '.mmmmmmmm.',
              'mwwwwwwm..',
              'mwwbbwwwwm',
              'mmmmmmmmmm',
              '.mwwwwwwmm',
              'mwwccccwwm',
              'mmmmmmmmmm',
              'mwwwwwwwwm',
              'mbbwwwwbbm',
              'ssssssssss',
            ]
            art(11 + wob, stackTop, stackRows.slice(0, 18 - stackTop))
          }
        } else if (step === 10) {
          // RẦM!! Stack crushed flat + golden shockwaves blasting out to edges + scraps!
          box(9 + shakeX, 14 + shakeY, 13, 2, 'u')
          box(10 + shakeX, 14 + shakeY, 12, 1, 'w')
          art(0 + shakeX, 13 + shakeY, ['y.w.................w.y', 'yyww...............wwyy'])
          art(2 + shakeX, 1, ['w..m............m..w', '.m................w.'])
          art(4 + shakeX, 5, ['m..................m'])
        } else if (step >= 11 && step <= 13) {
          // Compressed cube poking out beside Hulk in the shaking crater
          box(14 + shakeX, 13 + shakeY, 8, 3, 'u')
          box(14 + shakeX, 13 + shakeY, 8, 1, 'c')
          box(15 + shakeX, 14 + shakeY, 6, 1, 'm')
          if (step === 11) {
            art(3 + shakeX, 4, ['a..m............m..a'])
            art(4 + shakeX, 11, ['a...............a'])
          } else if (step === 12) {
            art(3 + shakeX, 12, ['a.................a'])
          }
        } else {
          // Neat compact 6x4 cube on the right (`x = 15..20, y = 13..16`)
          box(15, 13, 6, 4, 'u')
          box(15, 13, 6, 1, 'c')
          box(16, 14, 4, 2, 'm')
          box(16, 16, 4, 1, 'b')
          if (step === 15) art(19, 10, ['.y.', 'ywy', '.y.'])
          if (step === 16) art(11, 0, ['.mmmmmmmm.', 'mwwwwwwwwm', 'mbbwwwwbbm', '.mmmmmmmm.'])
        }

        // Hulk Clawd screen pose across the shot:
        // 0..1 ground -> 2..3 rocket launch -> 4..6 apex hang-time -> 7 slow fall start ->
        // 8 accelerating dive -> 9 supersonic VÚT smear -> 10..13 RẦM smash -> 14..16 flex & reset
        let hx = 1, hy = 8, bodyH = 8, arms = 'ready', eyes = 'fierce'
        if (step === 0) {
          hx = 1; hy = 8
        } else if (step === 1) {
          hx = 1; hy = 10; bodyH = 6; arms = 'crouch'; eyes = 'squeeze'
        } else if (step === 2) {
          hx = 4; hy = 5; bodyH = 8; arms = 'up'; eyes = 'fierce'
          art(5, 14, ['i..i..i..i', 'f..f..f..f'])
        } else if (step === 3) {
          hx = 6; hy = 4; bodyH = 8; arms = 'up'; eyes = 'fierce'
          art(7, 13, ['i..i..i..i', 'f..f..f..f', 'w..a..a..w'])
        } else if (step >= 4 && step <= 6) {
          // Apex hang-time in high sky! (`hy = 4 -> 3 -> 4`, arms cocked high overhead!)
          hx = 7
          hy = step === 5 ? 3 : 4
          bodyH = 7
          arms = 'smashUp'
          eyes = step === 6 ? 'down' : 'squeeze'
        } else if (step === 7) {
          // Slow start of fall (+1 px drop, arms shift forward-down ready to dive)
          hx = 7; hy = 5; bodyH = 7; arms = 'dive'; eyes = 'fierce'
          dot(8, 2, 'a'); dot(17, 2, 'a')
        } else if (step === 8) {
          // Accelerating downward! (`hy = 6`, wind streaks & blur above shoulders)
          hx = 8; hy = 6; bodyH = 8; arms = 'dive'; eyes = 'squeeze'
          art(9, 1, ['i..i..i..i', 'f..f..f..f', 'w..a..a..w'])
        } else if (step === 9) {
          // VÚT!! Supersonic meteoric drop right above the rushing stack!
          hx = 8; hy = 6; bodyH = 8; arms = 'slamDown'; eyes = 'squeeze'
          art(8, 0, ['w.i..i..i.w', '.f..f..f..', 'w.i..i..i.w', '.f..f..f..'])
        } else if (step >= 10 && step <= 13) {
          // RẦM!! Whole-body impact flattening stack + frame shake!
          hx = 6 + shakeX
          hy = (step === 10 ? 9 : 8) + shakeY
          bodyH = step === 10 ? 5 : 6
          arms = 'slamDown'
          eyes = step === 10 || step === 11 ? 'squeeze' : 'fierce'
        } else if (step === 14) {
          hx = 4; hy = 8; bodyH = 8; arms = 'ready'; eyes = 'happy'
        } else if (step === 15) {
          hx = 2; hy = 8; bodyH = 8; arms = 'flex'; eyes = 'happy'
        } else {
          hx = 1; hy = 8; bodyH = 8; arms = 'ready'; eyes = 'upRight'
        }

        // Legs
        if (step >= 2 && step <= 9) {
          // Tucked in mid-air / dive
          for (const dx of [1, 3, 8, 10]) box(hx + dx, hy + bodyH, 1, 1, 'i')
        } else if (step >= 10 && step <= 13) {
          for (const dx of [0, 2, 9, 11]) {
            box(hx + dx, hy + bodyH, 1, 2, 'i')
            dot(hx + dx, hy + bodyH, 'v')
          }
        } else {
          const legH = step === 1 ? 1 : 2
          for (const dx of [1, 3, 8, 10]) {
            box(hx + dx, hy + bodyH, 1, legH, 'i')
            dot(hx + dx, hy + bodyH, 'v')
          }
        }

        // Muscular green torso + purple tattered shorts
        box(hx, hy, 12, bodyH, 'i')
        box(hx, hy, 1, bodyH, 'f')
        box(hx, hy + bodyH - 2, 12, 2, 'v')
        box(hx + 4, hy + bodyH - 2, 4, 1, 'i')

        // Shaggy dark hair
        if (hy >= 1 && step !== 9) {
          art(hx - 1, hy - 1, ['.tttttttttttt.', 'tttttttttttttt', 'tt...t..t...tt'])
        } else if (step !== 9) {
          art(hx - 1, 0, ['tttttttttttttt', 'tt...t..t...tt'])
        } else {
          art(hx, hy - 1, ['tttttttttttt', 'tt..t..t..tt'])
        }

        // Expressive eyes
        const ey = hy + (bodyH <= 6 ? 1 : 2)
        if (eyes === 'squeeze') {
          art(hx + 2, ey, ['k......k', '.k....k.', 'k......k'])
        } else if (eyes === 'happy') {
          art(hx + 1, ey, ['.k......k.', 'k.k....k.k'])
        } else if (eyes === 'down') {
          box(hx + 3, ey + 1, 1, 2, 'k')
          box(hx + 9, ey + 1, 1, 2, 'k')
          dot(hx + 2, ey, 'k'); dot(hx + 8, ey, 'k')
        } else if (eyes === 'upRight') {
          box(hx + 3, ey - 1, 1, 2, 'k')
          box(hx + 9, ey - 1, 1, 2, 'k')
        } else {
          box(hx + 3, ey, 1, 2, 'k')
          box(hx + 9, ey, 1, 2, 'k')
          dot(hx + 2, ey - 1, 'k'); dot(hx + 8, ey - 1, 'k')
        }

        // Massive arms
        if (arms === 'smashUp') {
          // Both fists raised high above shoulders during apex hang!
          box(hx - 2, hy - 2, 2, 4, 'i')
          box(hx + 12, hy - 2, 2, 4, 'i')
          dot(hx - 2, hy - 2, 'f'); dot(hx + 13, hy - 2, 'f')
        } else if (arms === 'up' || arms === 'dive') {
          box(hx - 2, hy + 1, 2, 3, 'i')
          box(hx + 12, hy + 1, 2, 3, 'i')
        } else if (arms === 'slamDown') {
          box(hx - 3, hy + 2, 3, 4, 'i')
          box(hx + 12, hy + 2, 3, 4, 'i')
          dot(hx - 3, hy + 5, 'f'); dot(hx + 14, hy + 5, 'f')
        } else if (arms === 'flex') {
          box(hx - 2, hy + 1, 2, 3, 'i')
          box(hx + 12, hy + 1, 2, 3, 'i')
          dot(hx - 2, hy + 1, 'f'); dot(hx + 13, hy + 1, 'f')
        } else {
          box(hx - 2, hy + 3, 2, 3, 'i')
          box(hx + 12, hy + 3, 2, 3, 'i')
        }
      }),
    },
    'justice-league': {
      'idle.superman-cape': look(220, [
        0, 0, 0, 1, 1, 2, 0,
        3, 3, 4, 4, 0,
        5, 5, 6, 6, 7, 7, 8, 9, 9, 9, 9,
        10, 10, 11, 11, 12, 12, 2, 0,
      ], ({ art, box, dot }, step) => {
        // Clark Kent -> Superman secret-reveal idle (unhurried, readable beats):
        // Setup: calm Clark Kent in suit + tie + clean half-rim glasses checks left & right.
        // Transform: claws grab collar -> part jacket & remove glasses -> cape unfurls -> full Superman hover.
        // Reset: hears someone coming (!) -> pulls coat shut -> slides glasses back onto nose -> innocent blink.
        const reveal = step >= 8 && step <= 9
        const halfOpen = step === 6 || step === 11
        const wideOpen = step === 7
        const grabCollar = step === 5
        const putGlassesBack = step === 12
        const squat = step === 12 ? 1 : 0
        const breathe = step === 1 ? 1 : 0
        const hover = step === 9 ? 1 : 0
        const bx = 6
        const by = 7 - hover + breathe + squat

        // Crimson cape: tucked -> unfurling -> full heroic billow -> tucking away
        if (reveal) {
          art(bx - 4, by + 2, [
            '...rrr',
            '..srrr',
            '.ssrr.',
            'ssrr..',
            'srr...',
          ])
        } else if (wideOpen) {
          art(bx - 3, by + 2, ['..rr', '.srr', 'ssrr', 'srr.'])
        } else if (step === 6 || step === 11) {
          art(bx - 2, by + 3, ['rr', 'sr'])
        }

        // Legs: dark trousers as Clark, shifting to red boots as the reveal unfolds
        const legY = by + 8 - squat
        const legColor = step >= 7 && step <= 10 ? 'r' : 't'
        for (const dx of [1, 3, 8, 10]) {
          box(bx + dx, legY, 1, step === 9 ? 1 : 2, legColor)
        }

        // Torso transformation stages
        if (reveal) {
          // Full Superman: blue suit, arms on hips, S-shield, red trunks & gold belt buckle
          box(bx, by + 4, 12, 4, 'u')
          box(bx, by + 4, 1, 4, 'b')
          box(bx, by + 7, 12, 1, 'b')
          art(bx - 2, by + 4, ['.u', 'uu'])
          art(bx + 12, by + 4, ['u.', 'uu'])
          art(bx + 4, by + 4, ['rrrrr', 'ryyyr', '.ryr.'])
          box(bx + 3, by + 7, 6, 1, 'r')
          box(bx + 5, by + 7, 2, 1, 'y')
        } else if (wideOpen) {
          // Coat ripped wide open to outer edges, full blue suit + S-crest revealed in center
          box(bx, by + 4, 12, 4, 'u')
          box(bx, by + 4, 2, 4, 't')
          box(bx + 10, by + 4, 2, 4, 't')
          art(bx + 4, by + 4, ['rrrrr', 'ryyyr', '.ryr.'])
          box(bx + 4, by + 7, 4, 1, 'r')
          // Claws flinging coat open outward
          box(bx - 2, by + 3, 2, 2, 'o')
          box(bx + 12, by + 3, 2, 2, 'o')
        } else if (halfOpen) {
          // Jacket parted halfway, S-shield peeking between lapels
          box(bx, by + 4, 12, 4, 't')
          box(bx + 3, by + 4, 6, 4, 'u')
          art(bx + 4, by + 4, ['rrrr', 'ryyr', '.rr.'])
          box(bx + 1, by + 4, 2, 2, 'o')
          box(bx + 9, by + 4, 2, 2, 'o')
        } else if (step === 10) {
          // Startled! Still in Superman suit, arms flinch out before scrambling to dress
          box(bx, by + 4, 12, 4, 'u')
          box(bx, by + 4, 1, 4, 'b')
          art(bx - 2, by + 3, ['uu', '.o'])
          art(bx + 12, by + 3, ['uu', 'o.'])
          art(bx + 4, by + 4, ['rrrrr', 'ryyyr', '.ryr.'])
          box(bx + 3, by + 7, 6, 1, 'r')
        } else {
          // Clark Kent slate-grey suit + white shirt collar + red tie
          box(bx, by + 4, 12, 4 - squat, 't')
          box(bx, by + 4, 1, 4 - squat, 'd')
          art(bx + 4, by + 4, ['wrrw', '.rr.'])
          if (!squat) art(bx + 5, by + 6, ['rr', 'sr'])
          if (grabCollar) {
            // Both claws up tugging collar & tie!
            box(bx + 2, by + 4, 2, 2, 'o')
            box(bx + 8, by + 4, 2, 2, 'o')
          } else if (putGlassesBack) {
            // Right claw raised pushing glasses back onto nose
            box(bx - 2, by + 4, 2, 2, 't')
            dot(bx - 2, by + 5, 'o')
            box(bx + 12, by + 2, 2, 2, 't')
            dot(bx + 12, by + 2, 'o')
          } else {
            // Arms resting calmly at sides
            box(bx - 2, by + 4, 2, 2, 't')
            box(bx + 12, by + 4, 2, 2, 't')
            dot(bx - 2, by + 5, 'o')
            dot(bx + 13, by + 5, 'o')
          }
        }

        // Head: warm orange Clawd + navy S-curl hair
        box(bx, by, 12, 4, 'o')
        art(bx, by - 2, [
          '..nnnnnnnn..',
          '.nttttttttn.',
          'nt...tt....n',
        ])
        dot(bx + 5, by + 1, 'n')

        // Face & clean half-rim Clark Kent glasses (Option B: soft d-browline + c glint + Clawd 1x2 eyes)
        const glassesOn = step <= 5 || step >= 12
        if (glassesOn) {
          // Sleek half-rim browline glasses leaving cheeks warm orange
          const frameY = putGlassesBack ? by + 1 : by + 1
          art(bx + 1, frameY, ['dddd..dddd'])
          dot(bx + 5, frameY + 1, 'd')
          dot(bx + 6, frameY + 1, 'd')
          if (!putGlassesBack) {
            dot(bx + 1, frameY + 1, 'c')
            dot(bx + 10, frameY + 1, 'c')
          }
          if (step === 2) {
            // Cute calm blink behind glasses
            art(bx + 2, by + 3, ['kk....kk'])
          } else if (step === 3) {
            box(bx + 2, by + 2, 1, 2, 'k')
            box(bx + 8, by + 2, 1, 2, 'k')
          } else if (step === 4 || step === 5) {
            box(bx + 3, by + 2, 1, 2, 'k')
            box(bx + 9, by + 2, 1, 2, 'k')
          } else {
            box(bx + 2, by + 2, 1, 2, 'k')
            box(bx + 9, by + 2, 1, 2, 'k')
          }
        } else {
          // Glasses are OFF during the Superman reveal!
          if (step === 6) {
            // Left hand visibly holding the removed glasses to the side!
            art(bx - 4, by + 2, ['dd.d', 'c..d'])
          }
          if (step === 9) {
            art(bx + 1, by + 1, ['.k......k.', 'k.k....k.k'])
          } else if (step === 10) {
            // Wide startled eyes glancing right
            box(bx + 3, by + 1, 1, 3, 'k')
            box(bx + 9, by + 1, 1, 3, 'k')
          } else {
            box(bx + 2, by + 2, 1, 2, 'k')
            box(bx + 9, by + 2, 1, 2, 'k')
          }
        }

        // Startled alert glint when someone approaches (`step 10`)
        if (step === 10) art(bx + 13, by - 1, ['y', '.', 'y'])
      }),

      'planning.batman': look(95, [
        0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23,
      ], ({ art, box, dot }, step) => {
        // Gotham Night Rain & Lightning Reveal (`24` frames x `95ms` = `2.28s` exact zero-hitch loop!):
        // Pitch-dark rainy Gotham night (`z`/`j` barely visible dim silhouette on rooftop corner):
        // an ominous dark figure stands motionless above the city; a sudden blinding lightning strike
        // throws directional rim-light across Gotham & reveals BATMAN, before darkness swallows him
        // again leaving only his piercing white eyes for a few chilling beats.
        const flashPeak = step === 8
        const flashGlow = step === 9
        const eyesLinger = step >= 10 && step <= 13
        const lit = flashPeak || flashGlow
        const bx = 2
        const by = 4

        // 1. Distant Gotham City towers far below (`z` barely visible in dark, `b`/`u` during flash!)
        const towerBody = flashPeak ? 'b' : flashGlow ? 't' : 'z'
        box(11, 16, 13, 2, flashPeak ? 't' : 'z')
        box(12, 12, 3, 5, towerBody)
        box(16, 10, 3, 7, towerBody)
        box(20, 11, 4, 6, towerBody)
        if (flashPeak) {
          box(12, 12, 3, 1, 'u'); box(16, 10, 3, 1, 'u'); box(20, 11, 4, 1, 'u')
          box(16, 10, 1, 7, 'w')
        } else if (flashGlow) {
          box(12, 12, 3, 1, 'b'); box(16, 10, 3, 1, 'b'); box(20, 11, 4, 1, 'b')
        }
        dot(17, 13, lit ? 'y' : 'd')
        dot(21, 14, lit ? 'y' : 'd')
        dot(13, 15, lit ? 'g' : 'd')

        // 2. Jagged Cloud-to-Sky Lightning Strike (`step 8` bright `w`/`c`, `step 9` glow `b`/`u`)
        if (flashPeak) {
          art(15, 0, [
            '..ww..',
            '.wc...',
            'ww....',
            '.wcw..',
            '..w...',
            '.c....',
          ])
        } else if (flashGlow) {
          art(15, 0, [
            '..uc..',
            '.b....',
            'ub....',
          ])
        }

        // 3. Foreground Gothic Rooftop Corner (`z` dim dark masonry at night -> `d`/`t`/`w` in lightning!)
        box(0, 12, 10, 6, flashPeak ? 'd' : flashGlow ? 'j' : 'z')
        box(0, 12, 11, 1, flashPeak ? 'a' : flashGlow ? 't' : 'j')
        box(9, 11, 2, 6, flashPeak ? 't' : flashGlow ? 'j' : 'z')
        if (flashPeak) {
          dot(9, 11, 'm'); dot(10, 11, 'w'); box(10, 12, 1, 5, 'u')
        } else if (flashGlow) {
          dot(9, 11, 'u'); dot(10, 11, 'b')
        } else {
          dot(9, 11, 'j')
        }
        box(8, 13, 1, 5, flashPeak ? 't' : 'z')

        // 4. Continuous 6-frame Wind-Whipped Cape (`24 / 6 = 4` exact seamless cycles -> ZERO seam hitch!)
        const cw = step % 6
        const capeBase = flashPeak ? 'b' : flashGlow ? 'j' : 'z'
        const capeRim = flashPeak ? 'u' : flashGlow ? 't' : 'j'
        const capeShapes = [
          ['..bb.', '.utn.', 'btt..', 'tn...', 't....'],
          ['..bb.', 'ubtn.', 'utt..', 'bn...', 'u....'],
          ['..bb.', 'uttn.', 'btt..', 'tn...', '.....'],
          ['..bb.', '.utn.', 'bnt..', '.ut..', '..t..'],
          ['..bb.', '.ttn.', 'bnt..', 'tn...', '.t...'],
          ['..bb.', '.utn.', 'btt..', 'tn...', '.....'],
        ][cw]
        for (let r = 0; r < capeShapes.length; r++) {
          for (let c = 0; c < capeShapes[r].length; c++) {
            const ch = capeShapes[r][c]
            if (ch === '.') continue
            dot(c, by + 4 + r, (ch === 'u' || ch === 'b') ? capeRim : capeBase)
          }
        }

        // 5. Ominous Shadow Figure (`z`/`j`) -> Directional Lightning Reveal of BATMAN (`b`/`t`/`u`/`w`/`y`)!
        const suit = flashPeak ? 'b' : flashGlow ? 't' : 'z'
        const cowl = flashPeak ? 't' : flashGlow ? 'j' : 'z'
        const earTip = flashPeak ? 'w' : flashGlow ? 'u' : 'j'

        for (const dx of [1, 3, 6, 8]) dot(bx + dx, by + 7, suit)
        box(bx + 1, by + 4, 8, 3, suit)
        if (lit) {
          dot(bx + 8, by + 4, flashPeak ? 'w' : 'u')
          dot(bx + 8, by + 5, flashPeak ? 'u' : 'b')
          box(bx + 2, by + 6, 6, 1, flashPeak ? 'y' : 'g')
          if (flashPeak) dot(bx + 4, by + 6, 'h')
        } else {
          dot(bx + 8, by + 4, 'j'); dot(bx + 8, by + 5, 'j')
        }

        // Cowl (`8x4`) + Tall Pointed Bat-Ears (`by-2..by-1`) — directional right rim from lightning!
        box(bx + 1, by, 8, 4, cowl)
        dot(bx + 1, by - 2, flashPeak ? 'u' : earTip); dot(bx + 8, by - 2, earTip)
        dot(bx + 1, by - 1, cowl); dot(bx + 8, by - 1, flashPeak ? 'u' : cowl)
        dot(bx + 2, by - 1, 'z'); dot(bx + 7, by - 1, 'z')
        if (flashPeak) {
          dot(bx + 8, by, 'w'); dot(bx + 8, by + 1, 'w')
          box(bx + 2, by, 6, 1, 'u')
          box(bx + 3, by + 3, 4, 1, 'd')
        } else if (flashGlow) {
          dot(bx + 8, by, 'u'); box(bx + 2, by, 6, 1, 'b')
        } else {
          dot(bx + 8, by, 'j'); dot(bx + 8, by + 1, 'j')
        }

        // Piercing White Bat-Eyes: hidden in pitch-darkness (`0..7`, `14..23`), BLAZE during flash (`8..9`),
        // then linger chillingly in the pouring darkness (`10..13`: `w -> m -> a -> t` fade out!)
        if (lit || eyesLinger) {
          const eyeCol = (flashPeak || flashGlow || step === 10) ? 'w' : step === 11 ? 'm' : step === 12 ? 'a' : 't'
          box(bx + 3, by + 2, 2, 1, eyeCol)
          box(bx + 6, by + 2, 2, 1, eyeCol)
        }

        // 6. Seamless Exact-Lattice Driving Storm Rain (`N=24, dx=-1, dy=+3` -> 24%24=0, 72%18=0 -> ZERO SEAM HITCH!)
        const drops = [
          [1, 0], [4, 9], [7, 4], [10, 14], [13, 2], [16, 11], [19, 6], [22, 15],
          [2, 12], [6, 2], [9, 8], [12, 16], [15, 5], [18, 12], [21, 1], [23, 8],
        ]
        const dropHead = flashPeak ? 'w' : flashGlow ? 'c' : 't'
        const dropBody = flashPeak ? 'u' : flashGlow ? 'b' : 'j'
        for (let i = 0; i < drops.length; i++) {
          const [x0, y0] = drops[i]
          const rx = ((x0 - step) % 24 + 24) % 24
          const ry = (y0 + step * 3) % 18
          const hitSilhouette = rx >= bx + 1 && rx <= bx + 8 && ry >= by && ry <= by + 6
          if (!hitSilhouette) {
            dot(rx, ry, i % 2 === 0 ? dropHead : dropBody)
            if (ry + 1 < 18) dot(rx, ry + 1, dropBody)
            const rx2 = (rx + 23) % 24
            if (ry + 2 < 18 && !(rx2 >= bx + 1 && rx2 <= bx + 8 && ry + 2 >= by && ry + 2 <= by + 6)) {
              dot(rx2, ry + 2, 'z')
            }
          }
        }

        // Seamless rain splashes along wet rooftop edge (`y = 11`, period 3 divides 24 cleanly!)
        const sp = step % 3
        dot(sp * 3, 11, flashPeak ? 'w' : 't')
        dot((sp * 3 + 4) % 9, 11, flashPeak ? 'm' : 'j')
      }),

      'reading.cyborg': look(120, [
        0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 8, 9, 10, 0,
      ], ({ art, box, dot, line }, step) => {
        // Cyborg raises his cyber-arm -> projects a HUGE glowing Holographic Blueprint Wall (`x = 14..23, y = 2..15`) ->
        // fires a red optic scan laser STRAIGHT FROM HIS CYBER-EYE (`bx+9, by+2`) sweeping top-to-bottom across
        // scrolling schematic lines -> locks target match (`*BEEP!*` green-gold highlight) -> folds holo & winks!
        // 0: idle cyber stance, 1: raises cyber arm & emitter flares cyan, 2: holo screen expands upward,
        // 3..6: red eye-laser sweeps down lines y=4 -> 6 -> 8 -> 10 while code scrolls & eyes track!,
        // 7..8: match found! green/gold target block lights up + cool half-human wink, 9..10: holo folds down
        const lean = step >= 3 && step <= 6 ? 1 : 0
        const bx = 1 + lean
        const by = 8

        // Floor
        box(0, 17, 24, 1, 'd')

        // Legs (heavy silver cybernetic boots)
        for (const dx of [1, 3, 8, 10]) {
          box(bx + dx, 15, 1, 2, 'm')
          dot(bx + dx, 16, 'a')
        }

        // Left arm (armored silver/dark)
        box(bx - 1, by + 4, 2, 2, 'a')

        // Armored Cyborg torso (`m` silver plate + `a` dark steel + glowing cyan chest core!)
        box(bx, by + 4, 12, 4, 'm')
        box(bx, by + 4, 4, 4, 'a')
        art(bx + 5, by + 4, ['.c.', 'cwc', '.c.'])

        // Split Human / Cybernetic Clawd Head (`o` warm orange left half + `m`/`a` cyber right half!)
        box(bx, by, 6, 4, 'o')
        box(bx + 6, by, 6, 4, 'm')
        box(bx + 10, by, 2, 4, 'a')
        dot(bx + 6, by, 'a') // sleek cyber seam

        // Human Left Eye (`bx + 2..3`) + Cybernetic Red Optic Eye (`bx + 9, by + 2`)!
        if (step === 8) {
          // Cool human wink while red cyber-eye glows!
          art(bx + 2, by + 2, ['kk'])
          box(bx + 9, by + 1, 1, 2, 'r'); dot(bx + 9, by + 1, 'w')
        } else if (step >= 3 && step <= 6) {
          // Both eyes tracking right & scanning down (`step 5..6` drop 1px!)
          const eyeShiftY = step >= 5 ? 2 : 1
          box(bx + 3, by + eyeShiftY, 1, 2, 'k')
          box(bx + 9, by + eyeShiftY, 1, 2, 'r'); dot(bx + 9, by + eyeShiftY, 'w')
        } else {
          box(bx + 2, by + 1, 1, 2, 'k')
          box(bx + 9, by + 1, 1, 2, 'r'); dot(bx + 9, by + 1, 'w')
        }

        // Right cyber-arm emitter (`bx + 12`)
        const armUp = step >= 1 && step <= 9
        box(bx + 12, by + (armUp ? 3 : 4), 2, 2, 'a')
        dot(bx + 13, by + (armUp ? 3 : 4), armUp ? 'c' : 'm')

        // Holographic Blueprint Screen (`x = 15..23`)
        if (step === 1) {
          // Emitter sparks up
          art(bx + 13, by + 1, ['.c', 'wc'])
        } else if (step === 2 || step === 9) {
          // Expanding / folding holo panel
          box(15, 9, 9, 7, 'b')
          box(15, 9, 9, 1, 'c')
          box(15, 15, 9, 1, 'c')
          box(16, 11, 5, 1, 'u')
          box(16, 13, 7, 1, 'u')
        } else if (step >= 3 && step <= 8) {
          // FULL-HEIGHT HOLOGRAPHIC BLUEPRINT TERMINAL (`y = 2..15`)!
          box(15, 2, 9, 14, 'b')
          box(15, 2, 9, 1, 'c')
          box(15, 15, 9, 1, 'c')
          box(23, 2, 1, 14, 'c')

          // Scrolling code/blueprint lines inside hologram!
          const scanRow = step <= 6 ? [4, 6, 8, 10][step - 3] : 8
          for (let ly = 4; ly <= 13; ly += 2) {
            const w = ((ly + step) % 3 === 0) ? 6 : 4
            const isScanned = step <= 6 && ly === scanRow
            const isMatch = (step === 7 || step === 8) && ly === 8
            box(16, ly, w, 1, isMatch ? 'i' : isScanned ? 'w' : 'u')
            if (isMatch) box(16, ly + 1, 5, 1, 'y')
            else if (isScanned) box(16, ly + 1, 3, 1, 'h')
          }

          // Laser scan beam firing EXACTLY from Cyborg's red cyber-eye (`bx + 9, by + eyeShiftY`)!
          if (step <= 6) {
            const eyeY = by + (step >= 5 ? 2 : 1)
            line(bx + 10, eyeY, 15, scanRow, 'r')
            dot(15, scanRow, 'y')
          } else if (step === 7) {
            // Target locked flash!
            art(19, 0, ['.y.', 'ywy', '.y.'])
          }
        }
      }),

      'running.flash': look(70, [
        0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23,
      ], ({ box, dot }, step) => {
        // Flash — Wet-Paint Smear Wake & Slow-Motion 4-Legged Clawd (`24` x `70ms` = `1.68s`):
        // Like pressing a thumb into wet paint of Flash and smearing it straight backward across the
        // page! ONE solid, continuous, tapered Speed-Force smear ribbon (`y = 7..16` tapering cleanly
        // down toward `x = 0`) trails directly off Flash's body — crimson shadow -> bright red ->
        // blazing gold/white chest-lightning core -> amber heels — while Flash's 4 Clawd legs stride
        // serenely in slow motion (`210ms` per sub-step) and background world streaks fly by at `-6 px/frame`!

        // 1. Light-Speed World Streaks in top sky (`y=1,3`) & ground (`y=17`) at `-6 px/frame`
        const sFast = (step * 6) % 24
        const sMid = (step * 4) % 24
        for (const [x0, len, y, c1, c2] of [
          [1, 6, 1, 'w', 'c'],
          [14, 5, 3, 'u', 'b'],
        ]) {
          const sx = ((x0 - (y === 1 ? sFast : sMid)) % 24 + 24) % 24
          for (let i = 0; i < len; i++) dot((sx + i) % 24, y, i === 0 ? c1 : c2)
        }
        box(0, 17, 24, 1, 'z')
        for (const gx0 of [0, 12]) {
          const rx = ((gx0 - sFast) % 24 + 24) % 24
          for (let k = 0; k < 5; k++) dot((rx + k) % 24, 17, k < 2 ? 'y' : k < 4 ? 'm' : 'a')
        }

        // 2. Slow-Motion Graceful 4-Legged Clawd Anchor (`8` poses x `3` frames hold each = `210ms`/step!)
        const sm = Math.floor(step / 3) % 8
        const bx = 11 + [0, 0, 1, 1, 1, 0, 0, 0][sm]
        const by = 7

        // 3. SCARLET-PRIMARY WET-PAINT SMEAR FADING INTO SPEED-SHREDDED PARTICLES (`x = 0 .. bx`)
        // Flush vivid scarlet + thin gold streaks at Flash's back -> irregular staggered horizontal
        // droplets dissolving smoothly into darkness at tail (ZERO checkerboard pattern!).
        const pTick = step % 3
        const speck = (x, d, seed) => d <= 4 || (d <= 7 && (x + step + seed) % 3 !== 0) || (d > 7 && ((x * 3 + seed + step * 2) % 7 < 2))
        for (let x = 0; x <= bx; x++) {
          const d = bx - x
          if (d <= 5 && speck(x, d + 2, 1)) dot(x, 7, d <= 2 ? 'r' : 's')
          if (d <= 8 && speck(x, d + 1, 4)) dot(x, 8, d <= 3 ? 'y' : d <= 6 ? 'g' : 's')
          if (d <= 10 && speck(x, d, 2)) dot(x, 9, d <= 4 ? 'r' : d <= 7 ? 's' : 'd')
          if (d <= 11 && speck(x, d, 5)) dot(x, 10, d <= 4 ? 'r' : d <= 8 ? 's' : 'd')
          if (d <= 11 && speck(x, d, 0)) dot(x, 11, d <= 3 ? 'r' : d <= 6 ? 's' : 'd')
          if (d <= 11 && speck(x, d, 3)) dot(x, 12, d <= 3 ? 'y' : d <= 6 ? 'g' : d <= 9 ? 's' : 'd')
          if (d <= 8 && speck(x, d + 1, 6)) dot(x, 13, d <= 3 ? 'r' : d <= 6 ? 's' : 'd')
          if (d <= 6 && speck(x, d + 2, 2)) dot(x, 15, d <= 2 ? 'r' : 's')
          if (d <= 7 && speck(x, d + 1, pTick)) dot(x, 16, d <= 3 ? 'y' : d <= 5 ? 'g' : 'd')
        }
        dot((bx - 9 - (step % 4) + 24) % 24, 10, 's')
        dot((bx - 7 - ((step + 2) % 4) + 24) % 24, 13, 'g')

        // 4. Crisp Foreground 4-Legged Clawd-Flash (`bx = 11..12`, leading edge of the paint smear!)
        const [fA, fB] = [
          [0, 1], [0, 0], [-1, 0], [-1, 1],
          [1, 0], [0, 0], [0, -1], [1, -1],
        ][sm]
        for (const [lx, dy] of [[1, fA], [3, fB], [7, fB], [9, fA]]) {
          const rx = bx + lx + (dy < 0 ? 1 : dy > 0 ? -1 : 0)
          dot(rx, 15, 'r')
          dot(rx, 16, dy < 0 ? 'h' : 'y')
        }

        // Classic `11x7` Scarlet Clawd Body (`y = 7..13`)
        box(bx + 1, by, 10, 4, 'r')
        box(bx, by + 1, 1, 3, 's')
        box(bx, by + 4, 11, 3, 'r')
        box(bx, by + 4, 1, 3, 's')

        // Cowl Jaw & Focused 1x2 Clawd Eyes
        box(bx + 5, by + 2, 6, 2, 'o')
        dot(bx + 6, by + 1, 'k'); dot(bx + 6, by + 2, 'k')
        dot(bx + 10, by + 1, 'k'); dot(bx + 10, by + 2, 'k')

        // Swept Golden Ear-Bolt + Chest Bolt + Pumping Front Claw
        dot(bx + 2, by + 1, 'y'); dot(bx + 1, by, 'h'); dot(bx, by, 'y')
        dot(bx + 6, by + 5, 'w'); dot(bx + 7, by + 5, 'y'); dot(bx + 6, by + 6, 'y')
        dot(bx + 11, by + 4 + (fA > 0 ? 1 : 0), 'r')
        dot(bx + 11, by + 5 + (fA > 0 ? 1 : 0), 'y')
      }),

      'tooling.green-lantern': look(100, [
        0, 0, 1, 2, 3, 4, 5, 4, 5, 6, 7, 8, 8, 9, 0,
      ], ({ art, box, dot, line }, step) => {
        // Green Lantern charges his power ring -> projects a hard-light beam -> materializes
        // a giant glowing EMERALD POWER-DRILL -> drills the steel machine block with flying gold sparks ->
        // machine lights up cyan-complete -> construct dissolves into sparkles + cool wink!
        // 0: aim ring at steel block, 1: ring flares bright!, 2: hard-light beam builds emerald drill,
        // 3..6: RAPID DRILLING! (jitters +-1px, spinning bit, bright orange-gold sparks flying!),
        // 7: machine powered up! drill pops off, 8: construct dissolves into floating sparkles + wink,
        // 9: cool ring lower & settle
        const drilling = step >= 3 && step <= 6
        const jitterX = step === 3 || step === 5 ? 1 : 0
        const jitterY = step === 4 || step === 6 ? 1 : 0
        const bx = 2 + (step === 2 ? -1 : 0) + jitterX
        const by = 8 + jitterY

        // Floor
        box(0, 17, 24, 1, 'd')

        // Steel target machine/console on right (`x = 18..23, y = 10..16`)
        const fixed = step >= 6 && step <= 8
        const mx = 18 + (step === 4 || step === 6 ? 1 : 0)
        art(mx, 10, [
          '.aaaa.',
          'ammmma',
          'abbbba',
          'abbbba',
          'adddda',
          'dddddd',
        ])
        // Indicator light on machine: dark -> pulsing -> bright cyan-green!
        box(mx + 2, 12, 2, 2, fixed ? 'c' : drilling ? 'y' : 'b')
        if (fixed) dot(mx + 2, 12, 'w')

        // Boots (`i` emerald + `t` dark shade)
        for (const dx of [1, 3, 8, 10]) {
          box(bx + dx, 15, 1, 2, 'i')
          dot(bx + dx, 16, 'f')
        }

        // Left arm (emerald + crisp white glove!)
        box(bx - 2, by + 4, 2, 2, 'i')
        dot(bx - 2, by + 5, 'w')

        // Torso: dark tactical suit (`t`) + bright emerald shoulders (`i`) + glowing Lantern emblem
        box(bx, by + 4, 12, 4, 't')
        box(bx, by + 4, 12, 1, 'i')
        art(bx + 4, by + 4, ['.ww.', 'wiww', '.ww.'])

        // Face + crisp emerald domino mask + dark brown/black hair
        box(bx, by, 12, 4, 'o')
        art(bx, by - 2, ['..llllllll..', '.llllllllll.'])
        box(bx + 1, by + 1, 10, 2, 'i')
        box(bx + 2, by + 1, 2, 2, 'o')
        box(bx + 8, by + 1, 2, 2, 'o')

        // Expressive eyes
        if (drilling) {
          // Intense grit squint while drilling!
          art(bx + 2, by + 1, ['k......k', '.k....k.'])
        } else if (step === 8) {
          // Cool wink when construct dissolves & target lights up!
          box(bx + 3, by + 1, 1, 2, 'k')
          art(bx + 8, by + 2, ['kk'])
        } else {
          box(bx + 3, by + 1, 1, 2, 'k')
          box(bx + 8, by + 1, 1, 2, 'k')
        }

        // Right arm (white glove + glowing emerald Power Ring!)
        const armY = step === 1 ? by + 2 : by + 3
        box(bx + 12, armY, 2, 2, 'w')
        dot(bx + 13, armY, step === 1 || step === 2 ? 'w' : 'i')

        // Hard-light Ring Beam & Emerald Power-Drill Construct!
        if (step === 1) {
          // Ring flares bright green-white!
          art(bx + 13, armY - 2, ['.i.', 'iwc', '.i.'])
        } else if (step === 2) {
          // Hard-light beam shoots from ring and materializes the green drill outline!
          line(bx + 13, armY, 18, 11, 'c')
          art(12, 9, ['.iii.', 'icwwi', '.iii.'])
        } else if (drilling) {
          // Solid glowing EMERALD JACKHAMMER / POWER-DRILL driving into the machine!
          const spin = step % 2
          art(bx + 11, by + 1, [
            '.iiii.',
            'iwwwwi',
            'icccci',
            '.iiii.',
          ])
          // Spinning glowing drill bit biting into machine (`x = bx+16..mx`)!
          art(bx + 16, by + 2, spin ? ['wci', 'ciw'] : ['ciw', 'wci'])
          // Bright orange/yellow welding sparks flying UP and BACK!
          if (step === 3 || step === 5) {
            art(15, 5, ['y..w', '.h..'])
            art(17, 7, ['.y'])
          } else {
            art(14, 6, ['w..y', '..h.'])
            art(16, 4, ['h.'])
          }
        } else if (step === 7) {
          // Construct pops away with burst + machine sparkles!
          art(14, 9, ['i..c', '.w..', 'c..i'])
          art(mx + 1, 7, ['.y.', 'ywy', '.y.'])
        } else if (step === 8) {
          // Floating emerald ring particles fading upward
          art(15, 6, ['.i', 'c.'])
          dot(20, 7, 'y')
        }
      }),

      'waiting.wonder-woman': look(115, [
        0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 8, 9, 9, 10, 0,
      ], ({ art, box, dot, line, signal }, step) => {
        // Wonder Woman twirls her glowing golden Lasso of Truth in wide arcs overhead while '?' waits ->
        // whips the lasso across the entire tile to snare '?', and pulls it taut into a glowing '!'!
        // 0: coiled lasso stance (?), 1..4: wide overhead golden lasso spin (`y`/`h`),
        // 5: forward whip cast! golden arc shoots across to x=21, 6: snare wraps around '?'!,
        // 7: lean back & TUG! pulling rope taut (squash/lean!), 8: '?' snaps into glowing '!',
        // 9: confident hold with glowing '!', 10: coil lasso back cleanly
        const lean = step === 7 || step === 8 ? -1 : step === 5 ? 1 : 0
        const squat = step === 7 ? 1 : 0
        const bx = 2 + lean
        const by = 8 + squat
        const converted = step >= 8 && step <= 9

        // Flowing dark navy-black hair (`t` with `n` shine framing sides — dominant hair silhouette!)
        art(bx - 1, by - 2, [
          '..tttttttttt..',
          '.nttttttttttn.',
          'nt..........tn',
          't............t',
          't............t',
          '.t..........t.',
        ])

        // Red boots with white cuff
        for (const dx of [1, 3, 8, 10]) {
          box(bx + dx, by + 8 - squat, 1, 2 - squat, 'r')
          if (!squat) dot(bx + dx, by + 8, 'w')
        }

        // Left arm (hand on hip, or braced back pulling the rope taut!)
        box(bx - 2, by + 4, 2, 2, 'o')
        dot(bx - 2, by + 4, 'm')

        // Red armor bodice + gold W trim + starry blue skirt
        box(bx, by + 4, 12, 4 - squat, 'r')
        art(bx + 2, by + 4, ['yyyyyyyy', '.yy..yy.'])
        if (!squat) {
          box(bx, by + 7, 12, 1, 'u')
          dot(bx + 2, by + 7, 'w'); dot(bx + 6, by + 7, 'w'); dot(bx + 9, by + 7, 'w')
        }

        // Face + SLIM centered gold tiara with red star (`4-6px` wide center, dark hair visible on edges!)
        box(bx, by, 12, 4, 'o')
        art(bx + 3, by - 1, ['yyyyyy', '.yry..'])

        // Expressive eyes
        if (step === 7) {
          // Effort tug!
          art(bx + 2, by + 2, ['kk....kk'])
        } else if (step >= 1 && step <= 4) {
          // Looking right/up at spinning lasso & '?'
          box(bx + 3, by + 1, 1, 2, 'k'); box(bx + 9, by + 1, 1, 2, 'k')
        } else if (converted) {
          // Proud alert eyes under '!'
          box(bx + 2, by + 1, 1, 3, 'k'); box(bx + 9, by + 1, 1, 3, 'k')
        } else {
          box(bx + 2, by + 2, 1, 2, 'k'); box(bx + 9, by + 2, 1, 2, 'k')
        }

        // Right arm & Glowing Golden Lasso of Truth choreography
        if (step === 0 || step === 10) {
          // Coiled golden lasso held at right hip
          box(bx + 12, by + 4, 2, 2, 'o'); dot(bx + 12, by + 4, 'm')
          art(bx + 13, by + 4, ['.yy.', 'y..y', '.hh.'])
          signal('?', 19, 2, 'y')
        } else if (step >= 1 && step <= 4) {
          // Wide connected golden lasso loop spinning OVERHEAD (`y = 1..4`)!
          box(bx + 12, by + 1, 2, 3, 'o'); dot(bx + 12, by + 2, 'm')
          line(bx + 13, by + 1, 13, 3, 'y')
          const spin = [
            ['..yyyyyyyyy..', 'hy.........yh', '..hhhhhhhhh..'],
            ['....yyyyy....', '..hy.....yh..', '....hhhhh....'],
            ['..hhhhhhhhh..', 'yh.........hy', '..yyyyyyyyy..'],
            ['....hhhhh....', '..yh.....hy..', '....yyyyy....'],
          ][step - 1]
          art(3, 1, spin)
          signal('?', 19, 6, step === 2 ? 'c' : 'y')
        } else if (step === 5) {
          // WHIP! Golden lasso shoots straight forward in a sweeping bright arc across to '?'!
          box(bx + 12, by + 3, 2, 2, 'o'); dot(bx + 12, by + 3, 'm')
          line(bx + 13, by + 3, 18, 9, 'y')
          art(17, 7, ['.yyy.', 'h...y', '.hhh.'])
          signal('?', 19, 6, 'y')
        } else if (step === 6) {
          // Snare wraps cleanly around '?'!
          box(bx + 12, by + 3, 2, 2, 'o')
          line(bx + 13, by + 3, 18, 9, 'y')
          signal('?', 19, 6, 'w')
          art(18, 5, ['.yyyy.', 'h....h', 'y....y', '.hhhh.'])
        } else if (step === 7) {
          // TUG! Pulls rope taut & yanks '?' 1px left while compressing into '!'
          box(bx + 12, by + 3, 2, 2, 'o')
          line(bx + 13, by + 4, 18, 8, 'h')
          signal('?', 18, 5, 'h')
          art(17, 6, ['.yyy.', 'h...h', '.yyy.'])
        } else {
          // Snapped into glowing '!' held by golden lasso loop!
          box(bx + 12, by + 3, 2, 2, 'o'); dot(bx + 12, by + 3, 'm')
          line(bx + 13, by + 4, 19, 9, 'y')
          signal('!', 20, 4, step === 8 ? 'w' : 'h')
          art(18, 8, ['.yyy.', 'y...h', '.hhh.'])
        }
      }),

    },
  }
}
