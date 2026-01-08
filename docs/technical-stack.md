# Rhythm Racer - Technical Stack & Architecture

## Technology Stack

### Frontend Framework
- **Nuxt 4** - Vue 3 meta-framework with SSR capabilities
- **Vue 3** - Composition API for reactive state management
- **TypeScript** - Type safety and better DX

### 3D Graphics
- **TresJS (@tresjs/core)** - Vue 3 renderer for Three.js
- **@tresjs/cientos** - Helper components and utilities
- **Three.js** - WebGL rendering engine
- **@types/three** - TypeScript definitions

### Audio
- **Web Audio API** (native) - Audio generation and playback
- **Tone.js** - High-level audio synthesis and scheduling
  - Simplifies procedural music generation
  - Built on Web Audio API
  - Excellent timing precision

### Physics (Optional)
- **@tresjs/physics** - If we need collision or physics-based effects
- Likely not needed for MVP (visual effects only)

### State Management
- **Vue Composition API** - Reactive refs for game state
- **Pinia** (if needed) - For global state like leaderboard
- Keep it simple - most state can be local to game component

### Input Handling
- **Native KeyboardEvent API** - Direct keyboard input
- `performance.now()` - High-precision timestamps
- Event listeners on window/document

### Storage
- **localStorage** - Leaderboard persistence
- **IndexedDB** (future) - For larger data if needed

### Build & Dev Tools
- **Vite** - Fast build tool (comes with Nuxt 4)
- **pnpm** - Package manager
- **ESLint + Prettier** - Code quality
- **TypeScript** - Type checking

## Project Structure

```
car-racer/
├── app/
│   ├── components/
│   │   ├── game/
│   │   │   ├── F1Car.vue           # 3D car component
│   │   │   ├── RaceTrack.vue       # 3D track component
│   │   │   ├── NoteHighway.vue     # Single lane note system
│   │   │   ├── GearShiftUI.vue     # Shift indicator overlay
│   │   │   ├── RaceHUD.vue         # Position, combo, score UI
│   │   │   └── ParticleEffects.vue # Visual effects
│   │   ├── ui/
│   │   │   ├── DriverSelect.vue    # Character/genre selection
│   │   │   ├── Countdown.vue       # Pre-race countdown
│   │   │   ├── ScoreScreen.vue     # Post-race results
│   │   │   └── Leaderboard.vue     # Score tracking
│   │   └── scene/
│   │       ├── GameCamera.vue      # Camera controller
│   │       ├── Lighting.vue        # Scene lighting
│   │       └── Environment.vue     # Skybox, atmosphere
│   ├── composables/
│   │   ├── useGameLoop.ts          # Main game loop (60fps)
│   │   ├── useInputDetection.ts    # Keyboard input handler
│   │   ├── useTimingEngine.ts      # Beat timing calculations
│   │   ├── useNoteGeneration.ts    # Procedural note patterns
│   │   ├── useMusicGeneration.ts   # Procedural music (Tone.js)
│   │   ├── useGearShifting.ts      # Gear shift logic
│   │   ├── usePositionSystem.ts    # Race positioning
│   │   ├── useScoring.ts           # Score calculation
│   │   └── useLeaderboard.ts       # Leaderboard management
│   ├── utils/
│   │   ├── audio.ts                # Audio utilities
│   │   ├── timing.ts               # Timing calculations
│   │   ├── math.ts                 # Math helpers
│   │   └── constants.ts            # Game constants
│   ├── types/
│   │   ├── game.ts                 # Game state types
│   │   ├── audio.ts                # Audio types
│   │   └── score.ts                # Scoring types
│   ├── pages/
│   │   ├── index.vue               # Main menu
│   │   └── race.vue                # Main game page
│   └── app.vue
├── public/
│   ├── models/
│   │   ├── f1-car.glb             # F1 car model
│   │   └── track.glb              # Race track model
│   ├── textures/
│   │   └── (any texture files)
│   └── audio/
│       └── (any pre-loaded audio samples)
├── docs/
│   ├── game-concept.md
│   ├── game-mechanics.md
│   ├── technical-stack.md
│   └── performance-notes.md
├── nuxt.config.ts
├── package.json
├── tsconfig.json
└── README.md
```

## Key Technical Patterns

### 1. Game Loop Architecture

```typescript
// useGameLoop.ts
export function useGameLoop() {
  const { onLoop } = useRenderLoop() // TresJS
  const audioContext = useAudioContext()
  
  onLoop(({ delta, elapsed }) => {
    const audioTime = audioContext.currentTime
    
    // Update game state based on audio time (not frame time)
    updateNotePositions(audioTime)
    checkNoteHits(audioTime)
    updateVisualEffects(delta)
    updateCamera(delta)
  })
}
```

### 2. Timing Precision

```typescript
// Always use Web Audio time as source of truth
const audioTime = audioContext.currentTime
const beatTime = startTime + (beatNumber * (60 / bpm))

// Check if note should be hit
if (Math.abs(inputTime - beatTime) < hitWindow) {
  // Register hit
}
```

### 3. Asset Preloading

```typescript
// Before race starts
const preloadAssets = async () => {
  // Load 3D models
  await Promise.all([
    useGLTF('/models/f1-car.glb'),
    useGLTF('/models/track.glb')
  ])
  
  // Initialize audio context (requires user interaction)
  await audioContext.resume()
  
  // Pre-generate audio buffers
  await generateDrumSamples()
  await generateBassTones()
  
  // Signal ready to start
  assetsLoaded.value = true
}
```

### 4. State Management Pattern

```typescript
// Game state (single source of truth)
const gameState = ref<GameState>({
  phase: 'menu', // menu | countdown | racing | finished | gameover
  currentGear: 1,
  position: 5,
  totalPositions: 9,
  combo: 0,
  bestStreak: 0,
  accuracy: 100,
  notesHit: 0,
  totalNotes: 0,
  raceTime: 0,
  consecutiveMisses: 0
})
```

### 5. Note Generation

```typescript
// Generate notes for entire race upfront
const generateRaceNotes = (bpm: number, duration: number) => {
  const notes: Note[] = []
  const keys = ['q', 'w', 'o', 'p']
  const beatDuration = 60 / bpm
  
  let currentTime = 0
  let noteIndex = 0
  
  while (currentTime < duration) {
    // Skip gear shift times (every 10 seconds)
    if (currentTime % 10 < 0.5) {
      notes.push({
        type: 'shift',
        time: Math.floor(currentTime / 10) * 10,
        key: null // any key works
      })
      currentTime += 2 // 2 second gap for shift
    } else {
      // Regular note
      notes.push({
        type: 'note',
        time: currentTime,
        key: keys[Math.floor(Math.random() * keys.length)]
      })
      currentTime += beatDuration / 2 // Half beat
    }
    noteIndex++
  }
  
  return notes
}
```

### 6. Music Generation (Tone.js)

```typescript
import * as Tone from 'tone'

const initializeMusic = () => {
  // Drums
  const kick = new Tone.MembraneSynth().toDestination()
  const snare = new Tone.NoiseSynth().toDestination()
  const hihat = new Tone.MetalSynth().toDestination()
  
  // Bass
  const bass = new Tone.Synth({
    oscillator: { type: 'sawtooth' }
  }).toDestination()
  
  // Schedule drums
  const drumPattern = new Tone.Pattern((time, note) => {
    if (note === 'kick') kick.triggerAttackRelease('C1', '8n', time)
    if (note === 'snare') snare.triggerAttack(time)
    if (note === 'hihat') hihat.triggerAttack(time)
  }, ['kick', null, 'snare', null])
  
  // Start transport
  Tone.Transport.start()
}
```

## Development Workflow

### Phase 1: Core Setup
1. Install dependencies
2. Set up TresJS basic scene
3. Create basic F1 car placeholder
4. Implement game loop

### Phase 2: Input & Timing
1. Keyboard input detection
2. Web Audio context setup
3. Timing engine (beat detection)
4. Note generation logic

### Phase 3: Visual Gameplay
1. Note highway component
2. Note scrolling animation
3. Hit detection visualization
4. Basic UI (position, combo)

### Phase 4: Gear Shifting
1. Gear shift trigger logic
2. Shift UI component
3. Position change system
4. Visual effects for shifts

### Phase 5: Audio
1. Tone.js integration
2. Procedural drum generation
3. Procedural bass generation
4. Audio escalation system

### Phase 6: Scoring & Polish
1. Scoring calculation
2. Score screen
3. Leaderboard
4. Camera animations
5. Particle effects
6. UI polish

### Phase 7: Assets & Art
1. Acquire/create F1 car model
2. Create track model
3. Lighting and atmosphere
4. UI design and styling

## Package Dependencies

```json
{
  "dependencies": {
    "@tresjs/cientos": "^4.x",
    "@tresjs/core": "^4.x",
    "nuxt": "^4.2.2",
    "three": "^0.170.0",
    "tone": "^15.0.4",
    "vue": "^3.5.26"
  },
  "devDependencies": {
    "@types/three": "^0.170.0",
    "@typescript-eslint/eslint-plugin": "^8.x",
    "@typescript-eslint/parser": "^8.x",
    "eslint": "^9.x",
    "prettier": "^3.x",
    "typescript": "^5.x"
  }
}
```

## Environment Considerations

### Target Browsers
- Chrome 90+
- Firefox 90+
- Safari 14+
- Edge 90+

### Minimum Requirements
- WebGL 2.0 support
- Web Audio API support
- Keyboard input
- 1920×1080 resolution recommended
- 60Hz+ display

### Not Supporting
- Mobile devices (no keyboard)
- Older browsers (IE, old Safari)
- Touch controls (MVP)

