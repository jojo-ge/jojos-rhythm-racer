<template>
  <div class="game-container">
    <!-- Title Card (shows before game starts) -->
    <Transition name="fade">
      <div v-if="gameMode === 'idle'" class="title-card">
        <div class="title-main">JOJO'S</div>
        <div class="title-sub">RHYTHM RACER</div>
        <button class="title-start-button" @click="handleStart">
          🏁 START RACE 🏁
        </button>
      </div>
    </Transition>
    
    <!-- 3D Car Scene (Left/Center) -->
    <div class="car-scene">
      <ClientOnly>
        <Suspense>
          <CarScene ref="carSceneRef" />
        </Suspense>
      </ClientOnly>
    </div>
    
    <!-- Game UI (Right) -->
    <div class="game-ui">
      <!-- Score HUD -->
      <div class="hud">
        <div class="score-panel">
          <div class="score">Score: {{ score }}</div>
          <div class="combo" :class="{ visible: combo > 0 && gameMode === 'rhythm' }">
            {{ combo > 0 ? combo : 1 }}x COMBO!
          </div>
          <div class="gear-display" v-if="currentGear > 0">
            GEAR {{ currentGear }}
          </div>
        </div>
      </div>
      
      <!-- Big Combo Display (only in rhythm mode) -->
      <div class="big-combo" :class="{ visible: combo > 1 && gameMode === 'rhythm' }">
        <span class="big-combo-value">{{ combo }}</span>
        <span class="big-combo-label">COMBO!</span>
      </div>
      
      <!-- Note Highway (visible during count-in, rhythm, and gearshift) -->
      <Transition name="slide-right">
        <div v-if="gameMode === 'rhythm' || gameMode === 'countin' || gameMode === 'gearshift'" class="highway-container">
          <!-- Count-in Display (inside highway) -->
          <div v-if="gameMode === 'countin'" class="countin-overlay">
            <div class="countin-number-small">{{ countInNumber }}</div>
          </div>
          
          <!-- Gear Shift Display (inside highway) -->
          <div v-if="gameMode === 'gearshift'" class="gearshift-overlay">
            <!-- Show result message after shift -->
            <div v-if="gearShiftSuccess || gearShiftFail" class="shift-result" :class="{ 'success-result': gearShiftSuccess, 'fail-result': gearShiftFail }">
              <div class="result-icon">{{ gearShiftSuccess ? '🔥' : '❌' }}</div>
              <div class="result-text">{{ gearShiftSuccess ? 'PERFECT SHIFT!' : 'MISSED SHIFT!' }}</div>
            </div>
            <!-- Show gear shift UI only if user hasn't completed it yet -->
            <template v-else-if="!gearShiftCompleted">
              <div class="gearshift-title">SHIFT TO GEAR {{ currentGear + 1 }}</div>
              <div class="gearshift-countdown">{{ gearShiftCountdown }}</div>
              <div class="gearshift-instruction">Press ANY KEY in the zone!</div>
              <div class="gearshift-meter">
                <GearShift 
                  :accuracy="getAccuracy"
                  :target-gear="currentGear + 1"
                  :active="gameMode === 'gearshift' && !gearShiftCompleted"
                  @shift-complete="handleShiftComplete"
                />
              </div>
            </template>
            <!-- Just show countdown after completion -->
            <div v-else class="shift-waiting">
              <div class="waiting-text">Next gear in...</div>
              <div class="gearshift-countdown">{{ gearShiftCountdown }}</div>
            </div>
          </div>
          
          <NoteHighway 
            :visible-notes="filteredVisibleNotes"
            :pressed-keys="pressedKeys"
            :hit-feedback="hitFeedback"
          />
        </div>
      </Transition>
      
      <!-- Race Complete -->
      <Transition name="fade">
        <div v-if="gameMode === 'complete'" class="race-complete">
          <div class="complete-title">🏁 RACE COMPLETE! 🏁</div>
          <div class="final-score">Final Score: {{ score.toLocaleString() }}</div>
          <div class="gear-result">All {{ MAX_GEARS }} gears shifted!</div>
          <button class="play-again-button" @click="handleStop">
            🔄 Play Again
          </button>
        </div>
      </Transition>
      
      <!-- Start/Stop Controls -->
      <div class="controls">
        <button 
          v-if="!gameActive"
          @click="handleStart"
          class="start-button"
        >
          ▶️ Start Game
        </button>
        <button 
          v-else
          @click="handleStop"
          class="stop-button"
        >
          ⏹️ Stop Game
        </button>
      </div>
      
      <!-- Instructions -->
      <div class="instructions" v-if="gameMode === 'rhythm'">
        <p>Press <strong>Q, W, O, P</strong> when notes hit the zone!</p>
        <p><span class="green">GREEN</span> = Hit! <span class="red">RED</span> = Miss!</p>
      </div>
      <div class="instructions" v-else-if="gameMode === 'gearshift'">
        <p>Press <strong>ANY KEY</strong> when the indicator is in the green zone!</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import NoteHighway from '~/components/game/NoteHighway.vue'
import GearShift from '~/components/game/GearShift.vue'
import CarScene from '~/components/game/CarScene.vue'

const { 
  score, 
  combo, 
  isPlaying: rhythmGamePlaying, 
  hitFeedback,
  checkNoteHit, 
  startGame, 
  stopGame, 
  updateNotes,
  getVisibleNotes,
  getAccuracy,
  resetAccuracy,
  clearNotesInRange,
  setDifficulty,
  difficultyLevel,
  getMeasurePattern
} = useRhythmGame()

const { isPlaying: musicPlaying, startMusic, stopMusic, getCurrentTime, bpm, updateBassPattern, setMeasurePatternFunction } = useMusicEngine()

const carSceneRef = ref<InstanceType<typeof CarScene> | null>(null)

const pressedKeys = ref<Record<string, boolean>>({
  q: false,
  w: false,
  o: false,
  p: false
})

// Game mode: 'idle', 'countin', 'rhythm', 'gearshift', or 'complete'
const gameMode = ref<'idle' | 'countin' | 'rhythm' | 'gearshift' | 'complete'>('idle')
const currentGear = ref(0)
const currentBar = ref(0)
const MAX_GEARS = 5 // 5 gears total (0-5 difficulty levels)
const countInNumber = ref(8)
const gearShiftCountdown = ref(8)

// Pattern: 8 bars rhythm, 2 bars gear shift, 2 bars count-in (12 bars total per cycle)
// Gear shifts happen at bars: 9, 21, 33, 45, 57
// Count-ins after gear shift happen at bars: 11, 23, 35, 47, 59
// Rhythm resumes at bars: 13, 25, 37, 49, 61
const CYCLE_LENGTH = 12 // 8 rhythm + 2 gear shift + 2 count-in
const GEAR_SHIFT_BARS = [9, 21, 33, 45, 57]
const COUNTIN_AFTER_SHIFT_BARS = [11, 23, 35, 47, 59]
const RHYTHM_RESUME_BARS = [13, 25, 37, 49, 61]

// Count-in configuration
const COUNT_IN_BEATS = 8 // 8 beats (2 bars) count-in

// Bar tracking
const BEATS_PER_BAR = 4
const barDuration = computed(() => (60 / bpm) * BEATS_PER_BAR)
let barCheckInterval: number | null = null

// Game is active when music is playing OR count-in is happening
const gameActive = computed(() => musicPlaying.value || rhythmGamePlaying.value || gameMode.value === 'countin')

// Filter visible notes to hide them before gear shift to prevent overlap
const filteredVisibleNotes = computed(() => {
  if (gameMode.value === 'gearshift' || gameMode.value === 'countin') {
    return [] // Hide all notes during gear shift and count-in
  }
  
  // Check if we're approaching a gear shift
  if (gameMode.value === 'rhythm' && musicPlaying.value) {
    const currentTime = getCurrentTime()
    const currentBarNum = Math.floor(currentTime / barDuration.value) + 1
    
    // Find the next gear shift bar
    const nextGearShiftBar = GEAR_SHIFT_BARS.find(bar => bar > currentBarNum)
    
    if (nextGearShiftBar) {
      // Calculate time until next gear shift
      const gearShiftTime = (nextGearShiftBar - 1) * barDuration.value
      const timeUntilShift = gearShiftTime - currentTime
      
      // If we're within 2.5 seconds of a gear shift, hide notes that would cause overlap
      if (timeUntilShift < 2.5) {
        // Only show notes that are before the gear shift time minus 0.5 seconds buffer
        return getVisibleNotes.value.filter(note => note.time < gearShiftTime - 0.5)
      }
    }
  }
  
  return getVisibleNotes.value
})

let animationFrame: number | null = null
let countInInterval: number | null = null

let gearShiftCountdownInterval: number | null = null

// Start gear shift with countdown
const startGearShift = () => {
  gameMode.value = 'gearshift'
  gearShiftCountdown.value = 8
  // Reset result flags for new gear shift
  gearShiftSuccess.value = false
  gearShiftFail.value = false
  gearShiftCompleted.value = false
  
  const beatDuration = 60 / bpm // seconds per beat
  const beatDurationMs = beatDuration * 1000
  const gearShiftDuration = beatDuration * 8 // 2 bars = 8 beats
  const countInDuration = beatDuration * 8 // 2 bars = 8 beats
  
  // Clear notes that fall during gear shift and count-in period (4 bars total)
  // Start clearing 1 second BEFORE gear shift to prevent overlap
  const currentTime = getCurrentTime()
  const clearStartTime = currentTime - 1 // Clear notes 1 second before gear shift
  const clearEndTime = currentTime + gearShiftDuration + countInDuration
  clearNotesInRange(clearStartTime, clearEndTime)
  console.log(`Cleared notes from ${clearStartTime.toFixed(2)}s to ${clearEndTime.toFixed(2)}s`)
  
  // Countdown from 8 to 1 (8 beats = 2 bars)
  let beatsRemaining = 8
  
  gearShiftCountdownInterval = window.setInterval(() => {
    beatsRemaining--
    gearShiftCountdown.value = beatsRemaining
    
    if (beatsRemaining <= 0) {
      clearInterval(gearShiftCountdownInterval!)
      gearShiftCountdownInterval = null
    }
  }, beatDurationMs)
}

// Start bar tracking after music starts
const startBarTracking = () => {
  if (barCheckInterval) return
  
  barCheckInterval = window.setInterval(() => {
    if (gameMode.value === 'complete') return
    
    const currentTime = getCurrentTime()
    const newBar = Math.floor(currentTime / barDuration.value) + 1
    
    if (newBar !== currentBar.value) {
      currentBar.value = newBar
      console.log(`Bar ${newBar}, gameMode: ${gameMode.value}, gear: ${currentGear.value}`)
      
      // Check if it's time for a gear shift
      if (GEAR_SHIFT_BARS.includes(newBar) && currentGear.value < MAX_GEARS) {
        startGearShift()
        console.log(`Gear shift time! Shifting to gear ${currentGear.value + 1}`)
      }
      
      // Check if it's time for count-in after gear shift
      if (COUNTIN_AFTER_SHIFT_BARS.includes(newBar)) {
        // Gear shift phase ended, start count-in
        gameMode.value = 'countin'
        countInNumber.value = 8
        startCountInAfterShift()
        console.log('Starting count-in after gear shift')
      }
      
      // Check if we should return to rhythm mode after count-in
      if (RHYTHM_RESUME_BARS.includes(newBar)) {
        gameMode.value = 'rhythm'
        // Increase difficulty based on current gear (0-5)
        // Pass current time so notes before this point are cleared
        setDifficulty(currentGear.value, currentTime)
        // Update bass pattern to match new difficulty
        updateBassPattern(currentGear.value)
        console.log(`Returning to rhythm mode with difficulty ${currentGear.value}`)
      }
      
      // Check if race is complete (after 5 gear shifts + final section, at bar 69)
      // This gives 8 bars for the final "stupidly hard" section (bars 61-68)
      if (currentGear.value >= MAX_GEARS && newBar >= 69) {
        handleRaceComplete()
      }
    }
  }, 50)
  
  // Start the game loop
  const gameLoop = () => {
    if (!gameActive.value) {
      animationFrame = null
      return
    }
    
    const currentTime = getCurrentTime()
    // Update notes during rhythm mode and count-in (but not during gear shift)
    if (gameMode.value === 'rhythm') {
      updateNotes(currentTime, true) // Can mark notes as missed during rhythm mode
    } else if (gameMode.value === 'countin') {
      updateNotes(currentTime, false) // Just update positions during count-in, don't mark missed
    }
    animationFrame = requestAnimationFrame(gameLoop)
  }
  gameLoop()
}

// Count-in after gear shift (with notes scrolling)
let countInStartTime = 0
const countInDuration = computed(() => (60 / bpm) * COUNT_IN_BEATS) // seconds
let countInAfterShiftInterval: number | null = null

const startCountInAfterShift = () => {
  countInStartTime = getCurrentTime()
  
  const beatDuration = 60 / bpm
  const beatDurationMs = beatDuration * 1000
  
  let beatsRemaining = 8
  
  countInAfterShiftInterval = window.setInterval(() => {
    beatsRemaining--
    countInNumber.value = beatsRemaining
    
    if (beatsRemaining <= 0) {
      clearInterval(countInAfterShiftInterval!)
      countInAfterShiftInterval = null
      // Don't change mode here - bar tracking will handle it
    }
  }, beatDurationMs)
}

// Watch for rhythm game starting (for when started from CarScene button)
watch(rhythmGamePlaying, (playing) => {
  if (playing && gameMode.value === 'idle') {
    // Game was started from CarScene, sync our UI state
    gameMode.value = 'countin'
    countInNumber.value = COUNT_IN_BEATS
    currentGear.value = 0
    currentBar.value = 0
    
    // Sync count-in number with CarScene (CarScene manages the game loop)
    const syncCountIn = () => {
      if (gameMode.value !== 'countin') {
        return
      }
      
      // Sync count-in number from CarScene
      if (carSceneRef.value?.countInNumber !== undefined) {
        countInNumber.value = carSceneRef.value.countInNumber
      }
      
      // Check if CarScene's count-in ended
      if (carSceneRef.value?.isCountingIn === false) {
        // Count-in ended, music will start soon
        return
      }
      
      requestAnimationFrame(syncCountIn)
    }
    syncCountIn()
  }
})

// Watch for music starting (for when started from CarScene button)
watch(musicPlaying, (playing) => {
  if (playing) {
    // Music started - switch to rhythm mode if we were counting in
    if (gameMode.value === 'countin') {
      gameMode.value = 'rhythm'
      
      // Start audio-synced game loop
      const gameLoop = () => {
        if (!gameActive.value || gameMode.value === 'countin') {
          animationFrame = null
          return
        }
        
        const currentTime = getCurrentTime()
        if (gameMode.value === 'rhythm') {
          updateNotes(currentTime, true)
        }
        animationFrame = requestAnimationFrame(gameLoop)
      }
      gameLoop()
    }
    startBarTracking()
  } else if (!playing) {
    // Music stopped - cleanup
    if (barCheckInterval) {
      clearInterval(barCheckInterval)
      barCheckInterval = null
    }
    gameMode.value = 'idle'
    currentGear.value = 0
    currentBar.value = 0
  }
})

const handleStart = async () => {
  // Initialize music engine with rhythm game pattern
  setMeasurePatternFunction(getMeasurePattern)
  
  // Reset state
  currentGear.value = 0
  currentBar.value = 0
  countInNumber.value = COUNT_IN_BEATS
  
  // Enter count-in mode
  gameMode.value = 'countin'
  
  // Calculate beat duration
  const beatDuration = 60 / bpm // seconds per beat
  const beatDurationMs = beatDuration * 1000
  
  // Record when count-in starts
  countInStartTime = performance.now() / 1000
  
  // Start the rhythm game NOW with notes generated for time 0
  // During count-in, we'll use negative virtual time so notes scroll down
  // Start at difficulty 0
  startGame(0, 0)
  
  // Clear notes that fall during the initial count-in period (2 bars)
  // This prevents notes from appearing/being hittable during count-in
  const countInDurationInSeconds = beatDuration * COUNT_IN_BEATS
  clearNotesInRange(0, countInDurationInSeconds + 0.5)
  console.log(`Cleared initial count-in notes from 0s to ${(countInDurationInSeconds + 0.5).toFixed(2)}s`)
  
  // Start game loop during count-in to scroll notes
  const countInGameLoop = () => {
    if (gameMode.value !== 'countin') {
      return
    }
    
    // Calculate virtual time (negative during count-in)
    const elapsed = (performance.now() / 1000) - countInStartTime
    const virtualTime = elapsed - countInDuration.value
    
    // Update note positions (don't mark missed during count-in)
    updateNotes(virtualTime, false)
    
    animationFrame = requestAnimationFrame(countInGameLoop)
  }
  countInGameLoop()
  
  // Play count-in clicks
  let beatsRemaining = COUNT_IN_BEATS
  
  // Create a simple click sound using Web Audio API
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
  
  const playClick = () => {
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)
    
    oscillator.frequency.value = beatsRemaining === COUNT_IN_BEATS ? 1200 : 800 // Higher pitch for first beat
    oscillator.type = 'square'
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1)
    
    oscillator.start(audioContext.currentTime)
    oscillator.stop(audioContext.currentTime + 0.1)
  }
  
  // Play first click immediately
  playClick()
  
  // Set up interval for remaining clicks
  countInInterval = window.setInterval(() => {
    beatsRemaining--
    countInNumber.value = beatsRemaining
    
    if (beatsRemaining > 0) {
      playClick()
    } else {
      // Count-in complete - start the actual music!
      clearInterval(countInInterval!)
      countInInterval = null
      audioContext.close()
      
      // Start music
      startMusicAndGame()
    }
  }, beatDurationMs)
}

const startMusicAndGame = async () => {
  // Switch to rhythm mode
  gameMode.value = 'rhythm'
  
  // Start music (this is time 0)
  await startMusic()
  
  // Continue the game loop synced to audio
  const gameLoop = () => {
    if (!gameActive.value || gameMode.value === 'countin') {
      animationFrame = null
      return
    }
    
    const currentTime = getCurrentTime()
    if (gameMode.value === 'rhythm') {
      updateNotes(currentTime, true)
    }
    animationFrame = requestAnimationFrame(gameLoop)
  }
  gameLoop()
  
  // Start bar tracking
  startBarTracking()
}

const handleRaceComplete = () => {
  gameMode.value = 'complete'
  console.log('Race complete!')
  handleStop()
}

const handleStop = () => {
  stopGame()
  stopMusic()
  if (gameMode.value !== 'complete') {
    gameMode.value = 'idle'
  }
  currentGear.value = 0
  currentBar.value = 0
  countInNumber.value = COUNT_IN_BEATS
  gearShiftSuccess.value = false
  gearShiftFail.value = false
  gearShiftCompleted.value = false
  
  if (animationFrame !== null) {
    cancelAnimationFrame(animationFrame)
    animationFrame = null
  }
  
  if (countInInterval !== null) {
    clearInterval(countInInterval)
    countInInterval = null
  }
  
  if (barCheckInterval !== null) {
    clearInterval(barCheckInterval)
    barCheckInterval = null
  }
  
  if (gearShiftCountdownInterval !== null) {
    clearInterval(gearShiftCountdownInterval)
    gearShiftCountdownInterval = null
  }
  
  if (countInAfterShiftInterval !== null) {
    clearInterval(countInAfterShiftInterval)
    countInAfterShiftInterval = null
  }
}

const gearShiftSuccess = ref(false)
const gearShiftFail = ref(false)
const gearShiftCompleted = ref(false) // Track if user has attempted the shift

const handleShiftComplete = (success: boolean) => {
  gearShiftCompleted.value = true
  
  if (success) {
    currentGear.value++
    score.value += 500 * currentGear.value // Bonus for gear shift
    console.log(`Gear shifted to ${currentGear.value}!`)
    gearShiftSuccess.value = true
    
    // Change camera angle for the new gear
    if (carSceneRef.value?.setCameraAngle) {
      carSceneRef.value.setCameraAngle(currentGear.value)
    }
    
    // Hide success message and show countdown for remaining time
    setTimeout(() => {
      gearShiftSuccess.value = false
    }, 1000)
  } else {
    console.log('Missed gear shift!')
    // Still increment gear even on miss (but no bonus)
    currentGear.value++
    gearShiftFail.value = true
    
    // Hide fail message and show countdown for remaining time
    setTimeout(() => {
      gearShiftFail.value = false
    }, 1000)
  }
  
  // Don't change mode here - the bar tracking will handle transitioning
  // to count-in after the 2-bar gear shift phase completes
  // Reset accuracy for next rhythm section
  resetAccuracy()
}

const handleKeyDown = (e: KeyboardEvent) => {
  const key = e.key.toLowerCase()
  
  // Only handle rhythm game keys in rhythm mode
  if (gameMode.value === 'rhythm') {
    if (['q', 'w', 'o', 'p'].includes(key) && !pressedKeys.value[key]) {
      pressedKeys.value[key] = true
      
      if (gameActive.value) {
        const currentTime = getCurrentTime()
        checkNoteHit(key, currentTime)
      }
    }
  }
  // GearShift component handles its own key events
}

const handleKeyUp = (e: KeyboardEvent) => {
  const key = e.key.toLowerCase()
  if (['q', 'w', 'o', 'p'].includes(key)) {
    pressedKeys.value[key] = false
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
  window.addEventListener('keyup', handleKeyUp)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
  window.removeEventListener('keyup', handleKeyUp)
  handleStop()
})
</script>

<style scoped>
.game-container {
  min-height: 100vh;
  display: flex;
  align-items: stretch;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  position: relative;
}

/* Title Card */
.title-card {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 1000;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 4rem 6rem;
  background: rgba(0, 0, 0, 0.85);
  border: 4px solid #667eea;
  border-radius: 30px;
  box-shadow: 
    0 0 60px rgba(102, 126, 234, 0.6),
    0 0 120px rgba(102, 126, 234, 0.4),
    inset 0 0 40px rgba(102, 126, 234, 0.1);
  animation: title-glow 3s ease-in-out infinite;
}

@keyframes title-glow {
  0%, 100% {
    box-shadow: 
      0 0 60px rgba(102, 126, 234, 0.6),
      0 0 120px rgba(102, 126, 234, 0.4),
      inset 0 0 40px rgba(102, 126, 234, 0.1);
  }
  50% {
    box-shadow: 
      0 0 80px rgba(102, 126, 234, 0.8),
      0 0 160px rgba(102, 126, 234, 0.6),
      inset 0 0 60px rgba(102, 126, 234, 0.2);
  }
}

.title-main {
  font-size: 5rem;
  font-weight: 900;
  font-family: 'Impact', 'Arial Black', sans-serif;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  text-shadow: 0 0 40px rgba(102, 126, 234, 0.5);
  letter-spacing: 0.1em;
  line-height: 1;
  animation: title-pulse 2s ease-in-out infinite;
}

@keyframes title-pulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.05);
  }
}

.title-sub {
  font-size: 3rem;
  font-weight: 700;
  color: #43e97b;
  text-shadow: 
    0 0 20px rgba(67, 233, 123, 0.8),
    0 0 40px rgba(67, 233, 123, 0.5),
    0 2px 4px rgba(0, 0, 0, 0.5);
  letter-spacing: 0.15em;
  margin-top: -0.5rem;
}

.title-start-button {
  font-size: 2rem;
  font-weight: 800;
  color: white;
  margin-top: 2rem;
  padding: 1.5rem 4rem;
  background: linear-gradient(135deg, #ff4444 0%, #ff6b6b 50%, #ff4444 100%);
  border: 4px solid rgba(255, 255, 255, 0.4);
  border-radius: 60px;
  cursor: pointer;
  transition: all 0.3s ease;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.3);
  box-shadow: 0 8px 32px rgba(255, 68, 68, 0.4);
  animation: button-pulse-glow 2s ease-in-out infinite;
  letter-spacing: 0.1em;
}

.title-start-button:hover {
  transform: scale(1.1) translateY(-5px);
  box-shadow: 0 12px 48px rgba(255, 68, 68, 0.7);
  background: linear-gradient(135deg, #ff6b6b 0%, #ff4444 50%, #ff6b6b 100%);
}

.title-start-button:active {
  transform: scale(1.05) translateY(-2px);
}

@keyframes button-pulse-glow {
  0%, 100% {
    box-shadow: 0 8px 32px rgba(255, 68, 68, 0.4);
  }
  50% {
    box-shadow: 0 8px 48px rgba(255, 68, 68, 0.8);
  }
}

/* 3D Car Scene - takes up left/center of screen */
.car-scene {
  flex: 1;
  min-height: 100vh;
  position: relative;
}

/* Game UI - fixed width on the right */
.game-ui {
  width: 450px;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  padding: 1rem;
  background: rgba(0, 0, 0, 0.3);
  border-left: 2px solid rgba(255, 255, 255, 0.1);
}

.hud {
  width: 100%;
  max-width: 400px;
}

.score-panel {
  background: rgba(255, 255, 255, 0.1);
  padding: 1rem 2rem;
  border-radius: 10px;
  text-align: center;
}

.score {
  font-size: 1.8rem;
  font-weight: bold;
  color: white;
  margin-bottom: 0.5rem;
}

.combo {
  font-size: 1.3rem;
  font-weight: bold;
  color: #43e97b;
  opacity: 0;
  transition: opacity 0.1s ease;
}

.combo.visible {
  opacity: 1;
  animation: pulse 0.3s ease-out;
}

@keyframes pulse {
  0% { transform: scale(1); }
  50% { transform: scale(1.2); }
  100% { transform: scale(1); }
}

.highway-container {
  position: relative;
  display: flex;
  justify-content: center;
}

.controls {
  margin: 0.5rem 0;
}

button {
  font-size: 1.2rem;
  padding: 0.8rem 2rem;
  border: none;
  border-radius: 50px;
  cursor: pointer;
  font-weight: 700;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
}

.start-button {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.start-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
}

.stop-button {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
}

.stop-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(245, 87, 108, 0.4);
}

.instructions {
  text-align: center;
  color: rgba(255, 255, 255, 0.7);
  font-size: 0.9rem;
}

.instructions p {
  margin: 0.3rem 0;
}

.instructions strong {
  color: white;
  font-weight: bold;
}

.instructions .green {
  color: #43e97b;
  font-weight: bold;
}

.instructions .red {
  color: #f5576c;
  font-weight: bold;
}

.big-combo {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 80px;
  opacity: 0;
  background: black;
  border-radius: 20px;
  padding: 8px;
  transform: scale(0.8);
  transition: all 0.15s ease-out;
}

.big-combo.visible {
  opacity: 1;
  transform: scale(1);
  animation: combo-bounce 0.2s ease-out;
}

.big-combo-value {
  font-size: 3.5rem;
  font-weight: 900;
  color: #43e97b;
  text-shadow: 
    0 0 20px rgba(67, 233, 123, 0.8),
    0 0 40px rgba(67, 233, 123, 0.5),
    0 2px 4px rgba(0, 0, 0, 0.5);
  line-height: 1;
  font-family: 'Impact', 'Arial Black', sans-serif;
}

.big-combo-label {
  font-size: 1.2rem;
  font-weight: 800;
  color: white;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
  letter-spacing: 3px;
  margin-top: -4px;
}

@keyframes combo-bounce {
  0% {
    transform: scale(1.3);
  }
  50% {
    transform: scale(0.95);
  }
  100% {
    transform: scale(1);
  }
}

/* Gear display */
.gear-display {
  font-size: 1.5rem;
  font-weight: bold;
  color: #ffa500;
  margin-top: 0.5rem;
  text-shadow: 0 0 10px rgba(255, 165, 0, 0.5);
}

/* Gear shift container */
.gearshift-container {
  display: flex;
  justify-content: center;
}

/* Count-in display (inside highway) */
.countin-overlay {
  position: absolute;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 15px 40px;
  background: rgba(0, 0, 0, 0.9);
  border: 3px solid #ffa500;
  border-radius: 15px;
  box-shadow: 0 4px 20px rgba(255, 165, 0, 0.5);
}

.countin-number-small {
  font-size: 4rem;
  font-weight: 900;
  color: #ffa500;
  text-shadow: 
    0 0 20px rgba(255, 165, 0, 0.8),
    0 0 40px rgba(255, 165, 0, 0.5);
  line-height: 1;
  font-family: 'Impact', 'Arial Black', sans-serif;
  animation: count-pulse 0.15s ease-out;
}

@keyframes count-pulse {
  0% { transform: scale(1.3); opacity: 0.7; }
  100% { transform: scale(1); opacity: 1; }
}

/* Gear shift overlay (on top of highway) */
.gearshift-overlay {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 100;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 30px 50px;
  background: rgba(0, 0, 0, 0.95);
  border: 4px solid #ff6b6b;
  border-radius: 20px;
  box-shadow: 0 8px 32px rgba(255, 107, 107, 0.6);
  width: 90%;
  max-width: 350px;
}

.gearshift-title {
  font-size: 1.8rem;
  font-weight: 900;
  color: #ff6b6b;
  text-transform: uppercase;
  letter-spacing: 2px;
  text-shadow: 0 0 20px rgba(255, 107, 107, 0.8);
}

.gearshift-countdown {
  font-size: 3rem;
  font-weight: 900;
  color: #ffa500;
  text-shadow: 
    0 0 20px rgba(255, 165, 0, 0.8),
    0 0 40px rgba(255, 165, 0, 0.5);
  line-height: 1;
  font-family: 'Impact', 'Arial Black', sans-serif;
  animation: count-pulse 0.15s ease-out;
}

.gearshift-instruction {
  font-size: 1rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.8);
  text-align: center;
}

.gearshift-meter {
  width: 100%;
}

/* Shift result display */
.shift-result {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
  animation: shift-result-appear 0.3s ease-out;
}

@keyframes shift-result-appear {
  0% {
    transform: scale(0.8);
    opacity: 0;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

.result-icon {
  font-size: 4rem;
  line-height: 1;
  animation: icon-bounce 0.5s ease-out;
}

@keyframes icon-bounce {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.2); }
}

.result-text {
  font-size: 2.5rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 3px;
  line-height: 1;
  font-family: 'Impact', 'Arial Black', sans-serif;
}

.success-result .result-text {
  color: #43e97b;
  text-shadow: 
    0 0 20px rgba(67, 233, 123, 0.8),
    0 0 40px rgba(67, 233, 123, 0.5);
}

.fail-result .result-text {
  color: #ff6b6b;
  text-shadow: 
    0 0 20px rgba(255, 107, 107, 0.8),
    0 0 40px rgba(255, 107, 107, 0.5);
}

/* Waiting state after shift completion */
.shift-waiting {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
}

.waiting-text {
  font-size: 1.2rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.7);
  text-transform: uppercase;
  letter-spacing: 2px;
}

/* Slide transitions */
.slide-right-enter-active,
.slide-right-leave-active {
  transition: all 0.5s ease;
}

.slide-right-enter-from {
  opacity: 0;
  transform: translateX(-100px);
}

.slide-right-leave-to {
  opacity: 0;
  transform: translateX(100px);
}

.slide-left-enter-active,
.slide-left-leave-active {
  transition: all 0.5s ease;
}

.slide-left-enter-from {
  opacity: 0;
  transform: translateX(-100px);
}

.slide-left-leave-to {
  opacity: 0;
  transform: translateX(-100px);
}

/* Fade transition */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Race complete */
.race-complete {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 40px;
  background: linear-gradient(135deg, rgba(67, 233, 123, 0.2), rgba(56, 249, 215, 0.2));
  border: 3px solid #43e97b;
  border-radius: 20px;
  text-align: center;
}

.complete-title {
  font-size: 2.5rem;
  font-weight: 900;
  color: #43e97b;
  text-shadow: 
    0 0 20px rgba(67, 233, 123, 0.8),
    0 0 40px rgba(67, 233, 123, 0.5);
  animation: celebrate 0.5s ease-out;
}

@keyframes celebrate {
  0% { transform: scale(0.5); opacity: 0; }
  50% { transform: scale(1.2); }
  100% { transform: scale(1); opacity: 1; }
}

.final-score {
  font-size: 2rem;
  font-weight: bold;
  color: white;
}

.gear-result {
  font-size: 1.2rem;
  color: rgba(255, 255, 255, 0.8);
}

.play-again-button {
  margin-top: 10px;
  padding: 15px 40px;
  font-size: 1.3rem;
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
  color: white;
  border: none;
  border-radius: 50px;
  cursor: pointer;
  font-weight: bold;
  transition: all 0.3s ease;
}

.play-again-button:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 25px rgba(67, 233, 123, 0.4);
}
</style>
