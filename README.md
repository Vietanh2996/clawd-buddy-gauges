# clawd-buddy-gauges

[Tiếng Việt](README.vi.md)

A little crab that keeps you company while Claude Code works, and tells you at a glance what is going on.

**clawd-buddy-gauges** puts one band above the prompt. Clawd acts out every step: thinks with a wizard hat, types
in the Matrix, jogs while a command runs, flexes when the turn is done. Beside it sit the gauges you otherwise go
looking for: how full the context is, how much of your 5-hour and weekly limits is left, and how long the prompt
cache still holds. When the cache runs out, the band says so in red, and Compact is one click away.

**Thinking**<br>
<img src="docs/demo/band-thinking.png" width="760" alt="Thinking">

**Editing a file**<br>
<img src="docs/demo/band-coding.png" width="760" alt="Editing a file">

**Turn done**<br>
<img src="docs/demo/band-done.png" width="760" alt="Turn done">

**Resting, the prompt cache counting down**<br>
<img src="docs/demo/band-idle.png" width="760" alt="Resting, the prompt cache counting down">

**Cache run out: time to Compact**<br>
<img src="docs/demo/band-cache-expired.png" width="760" alt="Cache run out: time to Compact">

**An hour at the desk: stand up**<br>
<img src="docs/demo/band-standup.png" width="760" alt="An hour at the desk: stand up">

**45 minutes on: a sip of water**<br>
<img src="docs/demo/band-water.png" width="760" alt="45 minutes on: a sip of water">

<sub>Drawn from the mod's own code with sample numbers.</sub>

<p>
  <img src="docs/pets/thinking.wizard.svg" width="150" alt="Clawd casting a spell while thinking">
  <img src="docs/pets/running.jog.svg" width="150" alt="Clawd jogging while a command runs">
  <img src="docs/pets/done.roid.svg" width="150" alt="Clawd flexing when a turn is done">
  <img src="docs/pets/idle.crab.svg" width="150" alt="Clawd scuttling sideways while idle">
</p>

**[▶ See every Clawd animation, mood by mood](docs/PETS.md)**

## What's in the band

- **Left, the buddy.** Clawd acts out what Claude is doing: thinking, reading, editing, running commands, waiting
  for you, done, failing tests, compacting. Seventeen moods, three to six animations each.
  [See them all](docs/PETS.md). In the desktop app, click Clawd to step through the animations of the mood it is in.
- **Middle, the gauges.** `CTX` (context used, with a tick where auto-compact kicks in), `5H` and `7D` (your
  5-hour and weekly usage limits, with the 5-hour pace projected to its reset), and the turn clock. Under them, a
  line on what Claude is doing.
- **Right, Compact.** Runs the same compaction as `/compact`. In the desktop app it also counts down the prompt
  cache and turns red when the cache has run out.
- **⎇** opens the session folder's git repos and their branches, to switch branch from the band. Unsaved edits are stashed under the branch you leave and come back when you switch to it again.
- **Stand up!** Every hour at the desk, the status line turns amber and asks you to stand up, and Clawd stretches.
  Click Clawd once you have (in VS Code, `/clawd remind`): the next hour counts from then. One reminder for all
  your sessions, and answering it in one clears it in all.
- **Drink water!** Every 45 minutes, on a clock of its own, the line turns light blue and Clawd drinks a glass of
  water. Click Clawd once you have had a sip. When both are due, standing up comes first.
- **Hats and the time of day.** Clawd wears a red áo dài for Tết, a Santa hat at Christmas, a party hat at New Year,
  a pumpkin for Halloween, and a nightcap late at night, when it also yawns and dozes off sooner. Mornings bring
  coffee. [The hats](docs/PETS.md#hats).
- **Snow.** All winter, December and January, pixel snow settles on top of the band (desktop app only). Move the pointer
  through it to plough it up and roll a snowball; press and drag to lift one, stack two or three for a snowman, or throw
  one at it.
- **Holidays in the snow.** In Christmas week the small Clawds trim a tree and give each other presents, some of them
  with a snowball inside, and snowmen wear a Santa hat. Santa flies over and drops presents: press him for one more, or
  hit him with a snowball. In them are toys, sweets, socks or a lump of coal. At New Year they let off fireworks. Press
  the tree to shake it, a present to open it, a rocket to light it; a ball knocks any of them over.
- **A season on the band** (desktop app only), and something else to do in each. Snow is for December and January.
  - Spring, till April: grass, with petals in the air. One small Clawd digs and the other waters, and the flowers grow
    while Claude works; click one to water it, or to pick it in bloom. A shower makes the flowers shoot up: they share
    an umbrella, then jump in the puddles, and a pointer brushed through one splashes them. At times the queen bee comes
    for the blooms. One swings a net, the other has a spray; if her bees carry off four, she has won. Swat bees, press
    her, or take the hive and throw it out.
  - Summer, till August: a beach. They build sandcastles, and now and then a wave comes in and takes them. Press the
    sand to build one yourself, a piece at a time: they finish what you began. They also throw water balloons at each
    other, and there is a bucket of them for you: take one and throw it. At times a giant crab comes: one has a water
    gun, the other sand for its eyes, and if it catches them three times it has won. Your balloons and pokes count too.
  - Autumn, till November: dry leaves. They rake them into a pile, run up and jump in. Rake with the pointer, and they
    jump into yours; press a pile to send it flying.
  - And there is football (summer and autumn: a goal each, first to three) and a kite (summer). Pick up the ball and
    throw it, or brush it along; take hold of the kite and it drags them after it, let go and it is gone.
  - Each has its tree: blossom, a coconut palm, autumn leaves, bare branches under snow and a row of firs. Press one and
    down comes what it has. It dissolves while the chat has words there.
- **Two small Clawds in it.** Two small Clawds play there all year (desktop app only); this is winter.
  - They build snowmen, slide down a hill they piled up, and throw snowballs, at times from behind walls. At night they
    pitch a tent, toast marshmallows at a fire, and crawl in to sleep. Now and then a penguin comes by, or a whole
    family: the two march along behind, slide into them like ninepins, or throw a snowball and get chased.
  - Sometimes a snowplough comes. They pelt it till it stalls, or it runs them flat; then they meet the next one with a
    giant snowball. You can step in: press the plough to make it honk, hold it back, lift it and drop it, throw it over
    the end. A ball rolled into its back pushes it on, a big one dropped on it buries the cab; from the front it is just
    cleared. A giant one takes the whole plough along, either way. Whoever is under it runs. Fling it to the ground and
    it blows up: the sparks melt balls, snowmen and walls, and whoever they land on runs about on fire, then rolls in
    the snow to put it out.
  - Roll a ball into them and it takes them along. A ball you roll and the plough both bring down any snowman in their way.
  - Snowballs, rolling balls and the plough also meet the rest: the penguin gets rolled up, tipped over or shoved along, the
    fire goes out in steam, and the walls come down.
  - They follow Claude: they jump when a long turn is done, one slips when a tool fails, and they hold up a question mark
    when the answer ends in a question.

Shows in the Claude Code desktop app and in the VS Code extension. The terminal is left as it is.

## Install

**The easy way:** open Claude Code (desktop app or VS Code), paste this in and send it:

```text
Install the Claude Code plugin clawd-buddy-gauges for me. Run these two commands in the terminal:
claude plugin marketplace add Vietanh2996/clawd-buddy-gauges
claude plugin install clawd-buddy-gauges@clawd-buddy-gauges
Then run "claude plugin list" to check it is installed and enabled, and tell me in plain words whether it worked. If it did, remind me to start a new session to see the band.
```

**Or by hand,** in a terminal:

```bash
claude plugin marketplace add Vietanh2996/clawd-buddy-gauges
```

```bash
claude plugin install clawd-buddy-gauges@clawd-buddy-gauges
```

Start a new session to see the band. Later updates:

```bash
claude plugin marketplace update clawd-buddy-gauges
```

## Use

- `/clawd theme avengers` or `/clawd theme justice-league` selects a [superhero lineup](docs/PETS.md#superhero-lineups). `/clawd theme classic` restores the default looks.
- `/clawd` shows or hides the band; `/clawd on` and `/clawd off` say which.
- `/clawd remind 45` reminds you to stand up every 45 minutes instead of 60; `/clawd remind off` stops it;
  `/clawd remind` alone answers the reminder and counts afresh.
- `/clawd water 30` reminds you to drink water every 30 minutes instead of 45; `/clawd water off` stops it;
  `/clawd water` alone answers it.
- `/clawd hat santa` keeps a hat on (`tet`, `santa`, `party`, `pumpkin`, `nightcap`); `/clawd hat none` takes it off;
  `/clawd hat auto` follows the calendar again.
- `/clawd-scene-winter`, `/clawd-scene-spring`, `/clawd-scene-summer` and `/clawd-scene-autumn` keep that season on the
  band; `/clawd-scene-auto` follows the calendar again.
- `/clawd-snow-on` keeps snow on all year, `/clawd-snow-off` clears the band, `/clawd-snow-auto` follows the calendar;
  `/clawd-snow-reset` lays it all fresh, and `/clawd-snow-sky` adds flakes over the whole window in winter, or takes
  them away (it is a theme backdrop, so it takes the place of another mod's theme).
- `/clawd-play-off` sends the small Clawds home and leaves the rest, `/clawd-play-on` brings them back;
  `/clawd-play-truck`, `/clawd-play-penguin`, `/clawd-play-flock`, `/clawd-play-fort`, `/clawd-play-tree`,
  `/clawd-play-gift`, `/clawd-play-santa` and `/clawd-play-fireworks` show that scene now, in winter;
  `/clawd-play-flowers`, `/clawd-play-rain`, `/clawd-play-bees`, `/clawd-play-castle`, `/clawd-play-wave`,
  `/clawd-play-splash`, `/clawd-play-crab`, `/clawd-play-leaves`, `/clawd-play-ball` and `/clawd-play-kite` do in the
  seasons that have them, and `/clawd-play-fire` in all but summer.
- `/clawd-help` lists every command in a panel, by season and holiday with the present one first and unfolded (press a
  heading to fold or unfold it), each with a button to run it (as text where there is no panel).
- Each of these is also a command of its own, so typing `/clawd` lists them all: `/clawd-on`, `/clawd-hat-tet`,
  `/clawd-hat-auto`, `/clawd-remind 45`, `/clawd-water-off` and the rest.

## Work on it

Clone the repo, edit, then run `./reinstall.sh` to install your checkout as the copy Claude Code runs (it bumps the
patch version each time; `--minor` for a bigger round). Tests sit in `plugins/clawd-buddy-gauges/tests`.

## Credits and license

Built on three open projects, with thanks:

- [clawd-crew](https://github.com/hudcolighting/clawd-crew) by hudcolighting (GPL-3.0-or-later): the Clawd pixel
  art and its animations. Twenty more animations and the hats were drawn here in the same style.
- [clawd-pet](https://github.com/Revono/clawd-pet) by Revono (MIT): where the band started, and its icon.
- [clawd-companion](https://github.com/DevVaradPatil/clawd-companion) by Varad Patil (MIT): the gauges, from its
  clawd-bar mod.

Licensed under the GNU General Public License v3.0 or later, see [LICENSE](LICENSE). What came from where, and the
original MIT notices: [NOTICE.md](NOTICE.md).

Unofficial fan project. Claude, Claude Code and Clawd are Anthropic's; this mod is not made, endorsed or supported
by Anthropic.
