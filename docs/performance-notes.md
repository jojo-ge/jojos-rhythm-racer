# Rhythm Racer - Performance & Optimization Guide

## Critical Performance Requirements

### Frame Rate
- **Target**: Stable 60 FPS throughout entire race
- **Minimum**: 50 FPS (below this, gameplay suffers)
- **Why**: Smooth animations, responsive input, accurate timing

### Audio Latency
- **Target**: <10ms latency
- **Maximum**: <30ms (above this, rhythm game feels "off")
- **Why**: Players need instant audio feedback for timing

### Input Latency
- **Target**: <16ms (1 frame at 60fps)
- **Why**: Rhythm games require immediate response to keypresses

## Pre-Loading Strategy

### CRITICAL: Load Before Race Starts

**3D Assets:**
```typescript
// Load all models during driver selection screen
const preloadModels = async () => {
  const [car, track] = await Promise.all([
    useGLTF('/models/f1-car.glb'),
    useGLTF('/models/track.glb')
  ])
  
  // Models are now cached and ready
  return { car, track }
}
```

**Audio Context:**
```typescript
// Must be activated by user interaction
const initAudio = async () => {
  // Resume audio context (browser requirement)
  await Tone.start()
  await audioContext.resume()
  
  // Pre-generate all audio samples
  await generateDrumSamples()
  await generateBassSamples()
  
  console.log('Audio ready')
}
```

**Assets Checklist:**
- ✅ F1 car GLB model
- ✅ Race track GLB model
- ✅ Particle textures (if using texture-based particles)
- ✅ Audio samples (drum hits, bass tones)
- ✅ UI sprites/icons
- ✅ Shader programs (if using custom shaders)

**Loading Screen Flow:**
1. User clicks "START RACE"
2. Show loading screen with progress bar
3. Load all assets in parallel
4. Initialize audio context
5. Generate procedural music elements
6. Only start countdown when everything is ready
7. No loading during gameplay

## Web Audio API Best Practices

### Use Audio Clock as Source of Truth

```typescript
// CORRECT: Use audio context time
const audioTime = audioContext.currentTime
const noteTime = startTime + (beatNumber * beatDuration)

if (Math.abs(inputTime - noteTime) < 0.05) {
  // Hit!
}

// WRONG: Using Date.now() or performance.now() for audio timing
// These can drift from audio playback
```

### Schedule Audio Ahead of Time

```typescript
// Schedule all notes at race start
const scheduleRaceAudio = (startTime: number) => {
  notes.forEach(note => {
    const noteTime = startTime + note.time
    
    if (note.type === 'kick') {
      kick.triggerAttackRelease('C1', '8n', noteTime)
    }
    // ... schedule all audio events
  })
}
```

### Pre-Generate Samples

```typescript
// Generate and store audio samples before race
const generateDrumSamples = async () => {
  const kick = new Tone.MembraneSynth()
  const snare = new Tone.NoiseSynth()
  
  // Pre-generate buffers (avoids real-time generation lag)
  await kick.sync()
  await snare.sync()
  
  return { kick, snare }
}
```

### Audio Performance Tips
- ✅ Use Web Audio API (not `<audio>` tags)
- ✅ Create all audio nodes before race starts
- ✅ Limit concurrent audio sources to <20
- ✅ Use compressed audio formats for samples (if any)
- ❌ Don't create/destroy audio nodes during gameplay
- ❌ Don't use setTimeout/setInterval for audio timing

## 3D Graphics Optimization

### Model Complexity

**F1 Car:**
- Target: 5,000-10,000 polygons
- Use LOD (Level of Detail) if needed
- Combine meshes where possible
- Single material where possible (texture atlas)

**Race Track:**
- Use instanced geometry for repeated sections
- Keep total under 20,000 polygons
- Bake lighting into textures
- Use simple collision meshes

### Rendering Optimization

```typescript
// Set renderer hints
renderer.powerPreference = 'high-performance'
renderer.antialias = true // Only if performance allows
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap

// Limit shadow casting
car.castShadow = true
track.receiveShadow = true
// Don't enable for all objects
```

### Material Optimization

```typescript
// Use efficient materials
// MeshStandardMaterial is good balance of quality/performance
const carMaterial = new THREE.MeshStandardMaterial({
  metalness: 0.8,
  roughness: 0.3,
  envMapIntensity: 1.0
})

// Avoid expensive materials unless necessary:
// ❌ MeshPhysicalMaterial (too heavy for this use case)
// ❌ Custom shaders with complex calculations
```

### Particle Effects

```typescript
// Use point sprites for particles (fast)
const particleGeometry = new THREE.BufferGeometry()
const particleMaterial = new THREE.PointsMaterial({
  size: 0.1,
  transparent: true,
  opacity: 0.8
})

// Limit particle count
const MAX_PARTICLES = 200

// Reuse particle pool (don't create/destroy)
const particlePool = []
```

### Camera Optimization

```typescript
// Use reasonable camera frustum
camera.near = 0.1
camera.far = 1000 // Don't make this too large

// Update camera only when needed
// Don't recalculate matrices every frame if camera is static
```

## Timing & Input Optimization

### High-Precision Timing

```typescript
// Use performance.now() for input timestamps
let lastInputTime = 0

window.addEventListener('keydown', (e) => {
  const inputTime = performance.now()
  
  // Convert to audio context time
  const audioTime = audioContext.currentTime
  
  checkNoteHit(audioTime, e.key)
})
```

### Debounce Input (Prevent Key Repeat)

```typescript
const keyStates = new Map<string, boolean>()

window.addEventListener('keydown', (e) => {
  // Ignore if key is already pressed (prevents OS key repeat)
  if (keyStates.get(e.key)) return
  
  keyStates.set(e.key, true)
  handleKeyPress(e.key)
})

window.addEventListener('keyup', (e) => {
  keyStates.set(e.key, false)
})
```

### Input Polling vs Events

```typescript
// Events are better for rhythm games (more precise)
// Use keydown/keyup events, not polling in game loop

// CORRECT:
window.addEventListener('keydown', handleInput)

// WRONG (introduces lag):
// onLoop(() => {
//   if (keys.q.isPressed) handleInput()
// })
```

## Vue/Nuxt Specific Optimizations

### Avoid Reactivity Overhead in Game Loop

```typescript
// Use refs for game state, but avoid triggering reactivity in tight loops
const notesHit = ref(0)
const combo = ref(0)

// CORRECT: Update refs sparingly
function onNoteHit() {
  tempNotesHit++ // Local variable
  
  // Only update ref every 10 hits (or use debounce)
  if (tempNotesHit % 10 === 0) {
    notesHit.value = tempNotesHit
  }
}

// WRONG: Updating reactive state every frame
// onLoop(() => {
//   position.value += speed.value // Triggers reactivity every frame!
// })
```

### Use shallowRef for Large Objects

```typescript
// For game state that changes frequently
import { shallowRef } from 'vue'

// This won't deep-watch nested properties
const gameState = shallowRef<GameState>({
  notes: [...],
  // ... lots of data
})
```

### Render Throttling

```typescript
// Update visuals at lower rate than game logic if needed
let visualFrameCount = 0

onLoop(({ delta }) => {
  // Game logic runs every frame (60fps)
  updateGameState(delta)
  
  // Visuals update every other frame (30fps) if needed
  visualFrameCount++
  if (visualFrameCount % 2 === 0) {
    updateParticles(delta)
  }
})
```

## Memory Management

### Avoid Memory Leaks

```typescript
// Clean up on component unmount
onUnmounted(() => {
  // Remove event listeners
  window.removeEventListener('keydown', handleKeyDown)
  window.removeEventListener('keyup', handleKeyUp)
  
  // Dispose Three.js objects
  scene.traverse((object) => {
    if (object.geometry) object.geometry.dispose()
    if (object.material) {
      if (Array.isArray(object.material)) {
        object.material.forEach(m => m.dispose())
      } else {
        object.material.dispose()
      }
    }
  })
  
  // Stop audio
  Tone.Transport.stop()
  Tone.Transport.cancel()
})
```

### Object Pooling

```typescript
// Reuse objects instead of creating/destroying
class NotePool {
  private pool: Note[] = []
  
  acquire(): Note {
    return this.pool.pop() || new Note()
  }
  
  release(note: Note) {
    note.reset()
    this.pool.push(note)
  }
}
```

## Performance Monitoring

### Add FPS Counter (Dev Mode)

```typescript
const fps = ref(0)
let frameCount = 0
let lastTime = performance.now()

onLoop(() => {
  frameCount++
  const now = performance.now()
  
  if (now - lastTime > 1000) {
    fps.value = Math.round(frameCount * 1000 / (now - lastTime))
    frameCount = 0
    lastTime = now
    
    // Warn if FPS drops
    if (fps.value < 50) {
      console.warn('Low FPS:', fps.value)
    }
  }
})
```

### Monitor Audio Latency

```typescript
// Check for audio drift
const checkAudioSync = () => {
  const expectedTime = startTime + elapsedBeats * beatDuration
  const actualTime = audioContext.currentTime
  const drift = Math.abs(expectedTime - actualTime)
  
  if (drift > 0.1) {
    console.warn('Audio drift detected:', drift)
  }
}
```

## Performance Checklist

### Before Starting Race
- [ ] All 3D models loaded
- [ ] All textures loaded
- [ ] Audio context resumed and ready
- [ ] Audio samples pre-generated
- [ ] Note sequence generated
- [ ] Music scheduled
- [ ] Shaders compiled
- [ ] Event listeners attached

### During Race
- [ ] Maintain 60 FPS
- [ ] Audio stays in sync
- [ ] Input latency <16ms
- [ ] No garbage collection pauses
- [ ] Memory usage stable

### After Race
- [ ] Clean up event listeners
- [ ] Stop audio transport
- [ ] Reset game state
- [ ] Clear temporary buffers

## Known Performance Pitfalls

### ❌ Don't Do This:

```typescript
// Creating objects in game loop
onLoop(() => {
  const newParticle = new Particle() // Creates garbage!
  particles.push(newParticle)
})

// Heavy calculations every frame
onLoop(() => {
  const distance = Math.sqrt(x*x + y*y + z*z) // If not needed
})

// Updating DOM directly
onLoop(() => {
  document.getElementById('score').innerHTML = score // Use Vue refs!
})

// Creating audio nodes during gameplay
function playSound() {
  const synth = new Tone.Synth() // Too slow!
  synth.triggerAttack('C4')
}
```

### ✅ Do This Instead:

```typescript
// Object pooling
const particle = particlePool.acquire()
particles.push(particle)

// Cache calculations
const distanceSquared = x*x + y*y + z*z // Skip sqrt if possible

// Use Vue reactivity
const score = ref(0)
score.value++ // Vue handles DOM update efficiently

// Pre-create audio nodes
const synth = new Tone.Synth() // Created once
function playSound() {
  synth.triggerAttack('C4') // Just trigger
}
```

## Optimization Priority

1. **Critical (Must do):**
   - Pre-load all assets
   - Use Web Audio clock
   - Maintain 60 FPS game loop
   - Event-based input

2. **Important (Should do):**
   - Object pooling for particles
   - Optimize model polygon count
   - Efficient material usage
   - Memory leak prevention

3. **Nice to have (If time permits):**
   - LOD system
   - Advanced shadow optimization
   - Custom shaders for effects
   - Adaptive quality settings

## Testing Performance

```typescript
// Add performance markers
performance.mark('race-start')
// ... race happens ...
performance.mark('race-end')
performance.measure('race-duration', 'race-start', 'race-end')

// Log performance metrics
const measure = performance.getEntriesByName('race-duration')[0]
console.log('Race took:', measure.duration, 'ms')
```

Remember: **60 seconds of perfect performance is better than elaborate features with stuttering.** Keep it smooth!

