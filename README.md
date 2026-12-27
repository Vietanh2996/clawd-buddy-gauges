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

- **The buddy.** In the desktop app Clawd stands on the band's top edge, at the right; in VS Code, and while Claude asks
  you something, it sits in the band, at the left. Clawd acts out what Claude is doing: thinking, reading, editing, running commands, waiting
  for you, done, failing tests, compacting. Seventeen moods, three to six animations each.
  [See them all](docs/PETS.md). In the desktop app, click Clawd to step through the animations of the mood it is in.
- **Middle, the gauges.** `CTX` (context used, with a tick where auto-compact kicks in), `5H` and `7D` (your
  5-hour and weekly usage limits, with the 5-hour pace projected to its reset), and the turn clock. Under them, a
  line on what Claude is doing.
- **Right, Compact.** Runs the same compaction as `/compact`. In the desktop app it also counts down the prompt
  cache and turns red when the cache has run out.
- **⌫, left of Compact.** Runs `/clear`: a fresh conversation, with one click.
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
- **Two small Clawds in the snow.** While it snows, two small Clawds play in it (desktop app only). Firs and a bare tree
  stand behind: press one and snow comes down. They dissolve while the chat has words there.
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
  - They go and see the big Clawd: while he idles they throw snowballs at him and he throws one back, while he sleeps they
    throw softly, while he works they only sit and watch, and they hop along when he is done and comfort him when
    something failed. Once he is tucked in they pitch their tent near him and sleep as well, until he wakes up.
  - The big Clawd plays along while he has nothing to do: throw a snowball at him and he throws one back, roll one at
    him and he kicks it away. Hold one over his head and he sees it coming: dropped, it stays there for a hat, and a big one
    has him flat as a pancake. A really big one rolled at him takes him round and round with it. That happens at work too,
    for a moment; with nothing to do he pays you back.
  - The plough comes from the left alone while he is there, with the small ones behind his back. It has him against the end of
    the band till he goes red: then he throws it right across, where it blows up, or the next time takes the wheel and drives
    it off himself.
  - When he cuts, blasts or burns what is theirs, the small ones turn their backs on him in a huff, put their heads together
    and get him back: a big ball on his head, one rolled right over him, or all they can throw (`hooks/snow-feud.ts`).
  - With nothing to do he also leaves his corner to give one of them a ride, and a mound that comes down on him buries him till
    he digs himself out. As soon as there is work he runs back. While a game with him is on he puts by looks such as the
    kickflip; a hero's costume he keeps.
  - In looks that get somewhere he does: he runs, jogs, flies, rides an avalanche, skates, sweeps or looks about with his torch over the band and back, and
    the small ones leap over him or run along (`MOVES` in `hooks/snow-roam.ts`).
  - Whatever look he is in, they join in with it, some seventy games in all, and in most he has a part: the ball goes round the
    three of them, he tosses food and they catch it in their bowls, he shoots the apple off one's head, holds the other end of
    the skipping rope, smokes and is hosed down. Nearly every look and hero has a game of its own (`hooks/snow-acts.ts`, and
    which look has which in `hooks/snow-bits.ts`).
  - What he does with force goes through the whole band, in step with him: with the katana the whole band
    goes black, the small ones are two grey shapes with white eyes that duck, jump and roll out of the way of the cuts, and as
    the sword clicks home the trees lose their tops (once in 15 seconds: `hooks/snow-dark.ts`), the bazooka's rocket bursts at
    the far end, all goes white and then black, and the shock wave comes back through the dark and leaves the trees burning. His torch is all
    the light there is, at the laptop the world turns to green code, he powers up and blows snow, trees and small ones away, and the gatling has a landing on
    the beach to stop (`hooks/snow-show.ts`). Thor calls lightning down, he rides an avalanche that lifts the small ones, hangs head down from the
    street lamp at the bus stop and is off with the treasure, the small ones, as guards, firing after him… nearly forty looks in all (`hooks/snow-wide.ts`, a line each). Looks that aim, run or work to the right are drawn
    turned round on the band's edge, towards the band (`TURNED` in `hooks/crew-pet.ts`). It is seen every time; it
    knocks things over once in 14 seconds at most. The trees take each in their own way: cut, burnt to ashes, pulled out, bent by the
    wind, with arrows or stars stuck in them; and they grow again; so does the bus stop, which stands among them (`hooks/scenery.ts`). Nothing of it is drawn over the chat's words, or at all under reduced motion.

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
- `/clawd accounts` lists the usage limits of every account you have used on this machine, each from its last reply
  (a window past its reset counts as whole), to pick which one to sign in to when this one runs out. The 5H and 7D
  tooltips show them too. Accounts are told apart by the time their weekly limit resets, which each one keeps fixed:
  nothing is asked or guessed. `/clawd accounts name 2 work` names one, `/clawd accounts forget 2` drops one. Two
  accounts whose weeks reset within the same 10 minutes count as one.
- `/clawd-snow-on` keeps the snow on all year, `/clawd-snow-off` melts it, `/clawd-snow-auto` follows the calendar
  again; `/clawd-snow-reset` lays fresh snow, and `/clawd-snow-sky` adds flakes over the whole window, or takes them
  away (it is a theme backdrop, so it takes the place of another mod's theme).
- `/clawd-play-off` sends the small Clawds home and leaves the snow, `/clawd-play-on` brings them back, with snow if
  there is none; `/clawd-play-truck`, `/clawd-play-fire`, `/clawd-play-penguin`, `/clawd-play-flock`,
  `/clawd-play-fort`, `/clawd-play-buddy`, `/clawd-play-prank`, `/clawd-play-tree`, `/clawd-play-gift`, `/clawd-play-santa` and
  `/clawd-play-fireworks` show that scene now.
- `/clawd-help` lists every command by section in a panel, the holiday it is first (press a heading to fold or unfold
  it), each with a button to run it (as text where there is no panel).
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
