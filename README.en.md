<p align="center"><img src="assets/readme/banner-en.png" width="1280" alt="ASTRO DEFENDER banner. The player’s ship shoots a gold star back at the boss, Lumina. Chain your hits. Build your firepower."></p>

<h1 align="center">ASTRO DEFENDER — NEON ARCADE EDITION</h1>

*[日本語版はこちら / Japanese version](README.md)*

| Page | URL |
| --- | --- |
| ▶ **Play now** | <https://hnakada123.github.io/astro-defender/game.html> |
| 🎮 **Game guide** | <https://hnakada123.github.io/astro-defender/doc/index.en.html> |
| 📖 **Source code guide** (beginner-friendly, 23 chapters) | <https://hnakada123.github.io/astro-defender/doc/source.en.html> |
| 🌐 **ゲーム紹介・遊び方 (Japanese)** | <https://hnakada123.github.io/astro-defender/> |
| 🌐 **ソースコード解説 (Japanese)** | <https://hnakada123.github.io/astro-defender/doc/source.html> |

Current version: **v4.0.0** ([changelog](CHANGELOG.en.md))

A neo-retro fixed-screen shooter you play in the browser with the mouse.
In-game graphics and audio are generated from code, and the game runs from a single `game.html` file without external libraries.

Built on classic formation-shooter gameplay, with a modern arcade layer on top:
neon glow effects, a combo multiplier, power-ups and a synthwave soundtrack.

The game ships in both English and Japanese. It picks a language from your browser
settings on the first visit, and the buttons under the play field switch it at any time
(your choice is remembered in `localStorage`).

## Screenshots

| Title screen | Gameplay |
| :---: | :---: |
| ![Title screen](screenshots/title.png) | ![Gameplay](screenshots/gameplay.png) |

## Built with

- **HTML / CSS / JavaScript** (vanilla JS — no framework, no library, no build step)
- Rendering: **Canvas 2D API** (the pixel-art sprites and the pixel font for letters and digits are generated from code at runtime)
- Sound: **Web Audio API** (sound effects and music synthesized live — no audio files)
- High score: **localStorage**

## Running it

Just open `game.html` in a browser (Chrome / Firefox / Edge, …).

To preview the game over HTTP on this computer, copy `game.html` into an empty directory. To include the browser icons, also copy `favicon.ico` and `assets/icons/`, keeping their relative paths.

Run the following command in the preview directory and press Ctrl+C when you’re done. Any file in that directory can be served, including files ignored by Git.

```sh
python3 -m http.server --bind 127.0.0.1 8000
# → open http://127.0.0.1:8000/game.html
```

## Controls

| Input | Action |
| --- | --- |
| Move the mouse | Move your ship |
| Click (hold to auto-fire) | Shoot |
| Z / right-click / the laser button below the screen | Link laser (when the gauge is full) |
| X / the bomb button below the screen | Emergency bomb |
| P / Esc | Pause |
| M | Sound on / off |
| ← → + Space | Full keyboard control |

## Rules

- Wipe out the enemy formation to move straight on to the next wave
- Every fifth wave brings Lumina, the star-eating jellyfish. Shoot the golden star back for a chance to deal double damage
- Enemy bullets and diving enemies cost you a life. It is game over at 0 lives, or if the formation reaches the ground
- Shoot the bonus saucer that crosses the top of the screen for 50–300 points
- The green barriers block enemy bullets and erode with every hit. Your own shots pass straight through them
- You gain an extra life at 10,000 points and every 20,000 points after that (up to 5)
- The high score is saved in the browser's localStorage

## Modern arcade features

- **Four formations** — Arrow, Twin Wing, Crescent and Zigzag arrive in order between encounters with Lumina. The gold ace leads a different flight path in each one. In Twin Wing the squad turns back on its own side of the screen.
- **Gold aces** — Up to three squads of four leave the formation. Destroy the gold leader to take down the surviving escorts linked by a dotted line. Each kill counts towards the combo. Surviving enemies rejoin the formation.
  Each leader gives 100 extra points. Destroy all three in one wave to earn another 700. The ACE icons track your progress and the clear screen totals your bonus.
- **Last rush** — Starting on wave 1, the last three enemies can dive one at a time. The red dotted path locks onto your position for a 0.65-second warning. Shoot into the dive or dodge sideways.
- **Title and results** — The title alternates a short silent demonstration with the points table. Game over shows the total number of aces destroyed. Click or press Space to retry, or wait 15 seconds for the title screen.

- **Combo multiplier** — chain kills within about 2 seconds to raise the multiplier, up to ×8.
  Each tier needs a longer chain: ×2 at 3 kills, ×3 at 7, and ×8 at 42 kills in a row.
  Taking a hit, running out of time, or moving on to the next wave resets it
- **Power-ups** — enemies occasionally drop a capsule; pick it up to activate it
  - `W` 3-way shot (8s) / `R` rapid fire (8s) / `S` shield (absorbs one hit)
  - `B` beam link — each pickup adds one cannon, alternating between the sides of your ship (up to 4).
    They fire alongside your main gun and stack with `W`, `R` and `S`.
    Each cannon can have one beam on screen at a time and fires again once it is gone.
    There is no timer and they carry over into the next wave, but a miss costs you two of them
    (a shield-blocked hit keeps them). The link count is shown at the bottom of the screen
  - An `S` while shielded, or a `B` with all four cannons linked, scores 500 points instead
- **Perfect bonus** — clear a wave without taking damage for bonus points
- **Presentation** — neon glow, bullet trails, particle explosions, shockwave rings,
  hit-stop, screen shake, and a parallax starfield with nebulae
- **Music** — a synthwave loop generated live with Web Audio

## Combat systems

- **Link laser** — killing enemies and hitting the boss with normal shots charges the gauge;
  at full charge you fire a 1.2 second piercing laser. It clears every enemy and enemy bullet
  in its path and leaves the barriers intact. More linked beam cannons make it wider and stronger,
  and it works with no linked cannons at all. While it fires, the recoil slows your ship
  to 70px per second. Firing it does not consume your cannons,
  and kills made by the laser do not recharge the gauge
- **Lumina, the star-eating jellyfish** — Dodge the red tentacle lanes. Hit the golden star with a shot or the link laser to send it back.
  When it reaches Lumina, it deals 8 damage, awards 250 points and adds 40 points to the laser gauge unless the laser is firing.
  Lumina is stunned for 2.25 seconds and takes double damage from shots and the laser.
  A missed star splits into three bullets above the barriers. At half health Lumina turns red, strikes with two tentacles and fires seven shots per fan instead of five.
  Boss waves allow five main shots on screen. Defeating Lumina restores one bomb.
  - From wave 10 (Lv.2), a missed star splits into five bullets.
  - From wave 15 (Lv.3), each fan gains two more shots.
  - Health stops growing at wave 20 (Lv.4). The gaps between attacks shorten from Lv.4 to Lv.6.
- **Diving enemies** — from wave 2 on, enemies telegraph and then dive, zigzag, or sweep in
  from the side. Any that get past you rejoin the formation, and the wave continues until they are destroyed
- **New attacks in later waves** — red shots aimed at your ship join in from wave 6,
  diving enemies fire once on the way down from wave 11, and formations fire 3-way volleys from wave 16.
  Enemy fire rate and the cap on enemy bullets keep rising until around wave 30 (the formation's base speed
  stops growing at wave 13). The wave-clear screen announces each new attack just before it starts
- **Emergency bomb** — you start with 2, up to a maximum of 3. It erases every enemy bullet on
  screen and destroys enemies within 240px of your ship. It deals 5 damage to Lumina, cancels tentacle attacks and clears falling stars.
  Stars you have already returned stay in flight. You are invincible for 1.6 seconds afterwards.
  It leaves the barriers intact, and a miss does not restock it

## Source code guide

A beginner-friendly guide walks through `game.html` in 23 chapters: the game loop, the state machine,
sprite generation, collision detection, sound synthesis with Web Audio, and more, with line-numbered
excerpts from the real source and interactive labs that run in the browser.
The English guide puts all 23 chapters on one page; the Japanese guide lists them in four parts, one page per chapter.

- English: <https://hnakada123.github.io/astro-defender/doc/source.en.html> ([doc/source.en.html](doc/source.en.html))
- 日本語: <https://hnakada123.github.io/astro-defender/doc/source.html> ([doc/source.html](doc/source.html))

## Files

| Path | Contents |
| --- | --- |
| `game.html` | The game itself (HTML, CSS and JavaScript in one file). Add `?lang=en` or `?lang=ja` to open it in that language |
| `game.en.html` | An entry page for sharing in English. It shows the English card image and moves straight on to the game in English |
| `index.html` | The Japanese game guide, the top page of the site (`doc/index.html` has the same content) |
| `doc/` | The English game guide (`index.en.html`), the source code guides (`source.en.html`, `source.html`, `guide/`), and their shared CSS, JavaScript and images |
| `favicon.ico`, `assets/icons/` | Browser icons |
| `assets/fonts/` | The Silkscreen font used for labels on the guide pages |
| `assets/readme/` | The banner at the top of this README (`generation.txt` explains how to rebuild it) |
| `assets/social/` | Card images shown when the game guide is shared on X and similar sites (`generation.txt` explains how to rebuild them) |
| `screenshots/` | Screenshots for this README |
| `promo/` | Trailer videos (v1.0.0, English and Japanese) |
| `tests/` | Tests for the game logic and guides |

When you change the CSS or JavaScript of the guide pages, also bump the `?v=date-number` tag (for example `?v=20261010-1`) that each page adds to those files,
so browsers don't pair a new page with an old cached file.

After editing JavaScript or CSS inside HTML, run `node scripts/csp.cjs` and commit the updated pages.
Each page’s Content Security Policy (CSP) allows only inline code matching its hashes.
You can still open `game.html` on its own. When JavaScript is enabled, an embedded page replaces its own frame with a blank page.

## Tests

Node.js's built-in test runner covers the linked cannons, the special attacks, the boss,
the diving enemies, later-wave enemy fire, combos and extra lives, input handling, the dot font,
the particle cap, and what happens on a miss or a wave transition (no extra packages required).
The tests also check collisions between frames, scoring for simultaneous kills, high scores across tabs
and old chapter bookmarks. Each numbered excerpt in both guides is compared with the corresponding source lines.

```sh
node --test tests/*.test.cjs
```

Changes to `main` go through pull requests. GitHub Actions also runs `prototype/boss/trial.test.cjs` using the project history and checks new commit messages for private development session links.
To check before pushing, copy `scripts/commit-msg` to `.git/hooks/commit-msg` with execute permissions if you have no existing hook there.

## Versioning

Releases follow [Semantic Versioning](https://semver.org/) and are recorded as `vX.Y.Z` git tags.
The current version is **v4.0.0**. It is also shown in the bottom-right corner of the title screen, and the changes are listed in [CHANGELOG.en.md](CHANGELOG.en.md).

- X (major): changes that affect how the game plays, such as new controls or rules
- Y (minor): new features, enemies or effects
- Z (patch): bug fixes and small balance tweaks

To bump the version, update the `VERSION` constant at the top of `game.html`, this README and `CHANGELOG.en.md`,
then run `git tag vX.Y.Z` and `git push --tags`.

## Rights

This is an original work built on the conventions of the fixed-screen formation-shooter genre.
It uses no copyrighted material from any existing commercial game.

- The name and logo are original to this project
- Every sprite, enemies included, and the pixel font used for on-screen letters and digits were newly designed for this project
- All sound effects and music are synthesized live with the Web Audio API (no sampled material)

## License

[CC0 1.0 Universal](LICENSE) (effectively public domain).
No credit and no permission required — anyone may use, modify, redistribute,
or sell this work freely.

The one exception is the Silkscreen font ([assets/fonts/](assets/fonts/)) used for labels on the guide pages.
It is the work of The Silkscreen Project Authors and is distributed under the
[SIL Open Font License 1.1](assets/fonts/OFL.txt), not CC0. The game itself (`game.html`) does not use it.
