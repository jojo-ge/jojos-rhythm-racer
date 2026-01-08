# 🏎️ Rhythm Racer

A 3D rhythm-based F1 racing game where hitting musical beats keeps you accelerating and perfect gear shifts advance your position. Built with Nuxt 4, TresJS, and procedurally generated music.

## 🎮 Game Overview

**Genre:** Rhythm Racing  
**Platform:** Web (Desktop)  
**Session Length:** 60 seconds  
**Players:** Single-player with hotseat multiplayer scoring

Race against 8 AI opponents in a music-driven time trial. Hit notes on beat (Q/W/O/P keys) to maintain speed, then nail perfectly-timed gear shifts to advance positions. Miss 2 shifts in a row and it's game over!

## 📚 Documentation

All design and technical documentation is in the `/docs` folder:

- **[Game Concept](./docs/game-concept.md)** - High-level vision and design goals
- **[Game Mechanics](./docs/game-mechanics.md)** - Detailed breakdown of all systems
- **[Technical Stack](./docs/technical-stack.md)** - Architecture and tooling decisions
- **[Performance Notes](./docs/performance-notes.md)** - Optimization guide and best practices

**👉 Start with Game Concept, then read in order.**

## 🚀 Quick Start

```bash
# Install dependencies
pnpm install

# Run development server
pnpm dev

# Build for production
pnpm build
```

## 🛠️ Tech Stack

- **Nuxt 4** - Vue 3 meta-framework
- **TresJS** - Vue renderer for Three.js (3D graphics)
- **Tone.js** - Procedural music generation
- **TypeScript** - Type safety

## 🎵 MVP Features

- ✅ Single driver (Rock genre, 120 BPM)
- ✅ Procedural drums + bass generation
- ✅ 4-key rhythm gameplay (Q/W/O/P)
- ✅ Single-press gear shift mechanic
- ✅ Position-based racing (1st to 9th place)
- ✅ Scoring system (Position + Accuracy + Streak bonuses)
- ✅ Local leaderboard

## 🎯 Core Gameplay Loop

1. Choose driver (Rock for MVP)
2. Hit notes on beat for 8-10 seconds
3. Perform timed gear shift (advances/maintains/drops position)
4. Repeat through 6 gears
5. Finish race and see final score
6. Beat your friends' high scores!

## 📊 Project Status

Currently in **Design & Planning** phase.

Next steps:
- [ ] Set up TresJS and basic 3D scene
- [ ] Implement core timing engine
- [ ] Create note highway system
- [ ] Add gear shift mechanic
- [ ] Integrate procedural music
- [ ] Build scoring system

## 🤝 Development Philosophy

1. **Performance First** - Stable 60 FPS, <10ms audio latency
2. **Pre-load Everything** - No loading during gameplay
3. **Web Audio Clock** - Source of truth for all timing
4. **Smooth Over Complex** - 60 seconds of perfect performance beats elaborate features

## 📁 Project Structure

```
car-racer/
├── app/
│   ├── components/game/     # 3D components (car, track, highway)
│   ├── components/ui/        # UI overlays (HUD, menus)
│   ├── composables/          # Game logic (timing, scoring, input)
│   ├── pages/                # Routes
│   └── utils/                # Helpers and constants
├── docs/                     # Design documentation
├── public/
│   ├── models/              # F1 car and track GLB files
│   └── textures/            # Texture assets
└── nuxt.config.ts
```

## 🎨 Visual Style

- Modern, polished 3D aesthetic
- Cinematic camera work (especially during gear shifts)
- Stylized but realistic F1 cars
- Integrated note highway (runs alongside car)
- Dynamic visual feedback for rhythm hits

## 🔊 Audio Design

- Procedurally generated per race (infinite variety)
- Escalates in intensity through 6 gears
- Simple rock beat: drums (kick, snare, hi-hat) + bass line
- Tight, responsive feedback sounds
- Dramatic audio cues for gear shifts

## 🏆 Scoring Formula

```
Final Score = Position Points + Accuracy Points + Streak Bonus

Position Points: 1st = 1000, 2nd = 800, ... 9th = 50
Accuracy Points: (Notes Hit / Total Notes) × 1000
Streak Bonus: Best Streak × 10
```

## 🎮 Controls

- **Q, W, O, P** - Hit rhythm notes
- **Any of Q/W/O/P** - Gear shift when prompted
- **ESC** - Pause (future)

## 🌟 Future Expansion

- Multiple drivers (EDM, Jazz, Metal, Hip-Hop genres)
- Multiple tracks with different visual themes
- Difficulty modes
- Daily challenges
- Global leaderboards
- Custom music import

## 📝 License

Private project - All rights reserved

---

Built with ❤️ and 🎵 by the Rhythm Racer team
