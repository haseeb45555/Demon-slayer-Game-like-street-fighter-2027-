# Demon Slayer — Fan Fighting Game

**A fan-made 2D fighting game in the style of Street Fighter, inspired by *Demon Slayer: Kimetsu no Yaiba*. Pick a fighter, choose your stage, and fight — against the CPU or a friend on the same keyboard.**

> ⚠️ Fan game, made for fun. Not affiliated with Koyoharu Gotouge, Shueisha, ufotable or Aniplex. Non-commercial tribute — please support the official release.
how to play link play online https://demon-slayer-game-2027-amber.vercel.app/
## Screenshots

![image alt](https://github.com/haseeb45555/Demon-slayer-Game-like-street-fighter-2027-/blob/0fb5e1d1a7ced8425ac49184f5a03459bfd21d42/Annotation%202026-12-09%20192056.png)

![image alt](https://github.com/haseeb45555/Demon-slayer-Game-like-street-fighter-2027-/blob/0fb5e1d1a7ced8425ac49184f5a03459bfd21d42/Annotation%202026-12-09%20192255.png)



## About

Fight as your favourite Demon Slayer in fast, arcade-style battles. Every fighter has their own look, attacks, Special and Ultimate, with health bars, a 60-second round timer and a best-of-rounds fight flow. The game runs entirely in your browser — no install, no build step, just open `index.html` and play.

Built with **HTML5, CSS3 and JavaScript (Canvas)**.

## Features

- 🗡️ **8 playable fighters** — Tanjiro, Nezuko, Zenitsu, Inosuke, Giyu, Shinobu, Rengoku and Kanao
- 🤖 **VS CPU mode** — rewritten AI that moves, dashes, jumps, blocks, baits and punishes whiffs, and uses Specials and Ultimates
- 👥 **Local 2-player versus** — two players, one keyboard
- ⏱️ **60-second rounds** with a Street Fighter–style HUD and timer
- 🎬 **Street Fighter–style character select** with video background
- 🗺️ **3 stages** — Forest Clearing, Entertainment District, Snowy Mountain
- 📱 **Mobile touch controls** — virtual joystick (move / jump / block / dash) + action buttons, with auto-pause and a rotate-your-phone hint
- 🎵 **Fight music from the Yoriichi trailer**, balanced volume
- 🏆 **Custom WIN / LOSS screens** with photos
- ⏸️ **Pause menu with a How to Play tutorial**
- 🖥️ **Refresh-rate selector (60 Hz / 120 Hz)** on the main menu, with auto-detect

## Fighters

| Fighter | Fighter |
| --- | --- |
| Kamado Tanjiro | Kamado Nezuko |
| Agatsuma Zenitsu | Hashibira Inosuke |
| Giyu Tomioka | Kocho Shinobu |
| Kyojuro Rengoku | Tsuyuri Kanao |

## Controls

### Player 1 (keyboard)

| Action | Key |
| --- | --- |
| Move | A / D |
| Jump / Double jump | W |
| Block | S |
| Attack | SPACE or J (or left mouse click on the fight area) |
| Heavy attack | F or K |
| Dash | Double-tap A or D |
| Special attack | SHIFT |
| Ultimate | Q |
| Taunt | T |
| Pause | ESC or P |

### Player 2 (keyboard)

| Action | Key |
| --- | --- |
| Move / Jump / Block | Arrow keys |
| Attack | 3 |
| Heavy attack | 0 |
| Special attack | 1 |
| Ultimate | 2 |
| Taunt | 9 |
| Dash | Double-tap ← or → |

### Mobile (touch)

Virtual joystick on the left (move, push up to jump, push down to block, flick twice to dash) and action buttons on the right. Play in landscape for the best experience.

## How to play

1. Download or clone this repository.
2. Open `index.html` in your browser (Chrome recommended).
3. Pick **Start Game**, choose your mode (VS CPU or 2-player), pick a fighter and a stage — and fight.

Best on PC / laptop with a keyboard. Mobile works with the on-screen touch controls.

> If the game feels too slow or too fast, change the refresh-rate setting on the main menu (60 Hz / 120 Hz).

## What's new in v4.4

- **CPU AI rewritten** (`src/js/ai.js`) — the CPU now fights at the real reach of its moves, baits and punishes whiffs, blocks after a human-like reaction delay, uses its Ultimate as a finisher, plays the clock late in a round, and picks a new style (rushdown / balanced / zoner) every round. Fixed the old bug where the CPU stayed in "block" while attacking, and fixed left-facing Special/Ultimate reach.
- **Mobile controls rebuilt** — floating joystick (touch anywhere on the left), new DASH button, hold-ATK to keep attacking, 0.28s input buffer, buttons no longer drop when your thumb slides. Auto-pause when you switch apps or hold the phone in portrait, "rotate your phone" hint, and a FULLSCREEN button in the pause menu.
- **Refresh-rate auto-detect** on the main menu (60 Hz phones were running the 120 Hz profile at half speed). A manual choice always wins.
- **Performance** — removed ~240 `setTimeout`s per second from the game loop (big win on phones).

Earlier versions added: the SF6-style character select with video background (v4.1), the 8-fighter roster, 60-second timer, pause-menu tutorial, redesigned Forest Clearing and the Yoriichi fight music (v4.2), and the photo-first WIN/LOSS screens with SHIFT-only Special and mouse-click attack (v4.3).

## Tech stack

- HTML5 + CSS3
- JavaScript (Canvas 2D, no framework, no build step)

## Project structure

```
index.html                  # Main menu
html/
  character-select.html     # Fighter / mode / stage select
  game.html                 # The fight
  tutorial.html             # How to play
  options.html              # Settings
  credits.html              # Credits
src/
  js/                       # Game logic, fighters, AI, input
  css/                      # Menu, game, pages and mobile styles
  imagens/                  # Fighter sprites and stage art
assets/
  audio/                    # Music and sound effects
  video/                    # Character-select background video
  win-screen.jpg            # WIN screen photo
  lose-screen.jpg           # LOSS screen photo
screenshots/               # Screenshots used in this README
```

## Credits

- Original fighting-game project by **JhonFXA**, following the **ChrisCourses** JavaScript fighting-game tutorial.
- Reworked and expanded by **Haseeb Ullah** — character select, roster, stages, CPU AI, mobile controls, music, WIN/LOSS screens and more.
- *Demon Slayer: Kimetsu no Yaiba* © Koyoharu Gotouge / Shueisha / ufotable. This is a non-commercial fan tribute.

## Author

**Haseeb Ullah**

- GitHub: https://github.com/haseeb45555
- LinkedIn: https://www.linkedin.com/in/haseeb-ullah-0a64b9351/

Found a bug or have an idea? Open an Issue — suggestions are welcome.
![image alt](https://github.com/haseeb45555/Demon-slayer-Game-like-street-fighter-2027-/blob/0fb5e1d1a7ced8425ac49184f5a03459bfd21d42/Screenshot_9-12-2026_192142_.jpeg)
