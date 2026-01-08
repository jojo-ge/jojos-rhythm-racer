<template>
  <div class="scene-container">
    <TresCanvas clear-color="#87CEEB" window-size>
      <!-- Fog for depth - objects fade between distance 15-45 -->
      <TresFog :args="['#a8d4e6', 20, 50]" />
      
      <!-- Camera with reactive position -->
      <TresPerspectiveCamera 
        ref="cameraRef"
        :position="cameraPosition" 
        :look-at="cameraLookAt" 
      />
      
      <!-- Daytime Lighting -->
      <TresAmbientLight :intensity="1.2" />
      <!-- Sun -->
      <TresDirectionalLight :position="[10, 20, -5]" :intensity="2.0" color="#fffaf0" />
      <!-- Fill light -->
      <TresDirectionalLight :position="[-8, 12, 10]" :intensity="0.8" color="#87CEEB" />
      <!-- Subtle warm bounce -->
      <TresDirectionalLight :position="[0, 5, 15]" :intensity="0.4" color="#ffeedd" />
      
      <!-- F1 Car Model -->
      <primitive 
        v-if="model" 
        :object="model"
      />
      
      <!-- Main Racing Track (scrolling road) -->
      <TresMesh 
        ref="roadMeshRef"
        :rotation="[-Math.PI / 2, 0, 0]" 
        :position="[0, -0.05, 0]"
      >
        <TresPlaneGeometry :args="[14, 200]" />
        <TresMeshStandardMaterial 
          :map="roadTexture" 
          :roughness="0.8"
          :metalness="0.1"
        />
      </TresMesh>
      
      <!-- Track curbs - Left side (red/white) -->
      <TresMesh 
        :rotation="[-Math.PI / 2, 0, 0]" 
        :position="[-6.5, -0.03, 0]"
      >
        <TresPlaneGeometry :args="[1.2, 200]" />
        <TresMeshStandardMaterial 
          :map="curbTexture" 
          :roughness="0.9"
        />
      </TresMesh>
      
      <!-- Track curbs - Right side (red/white) -->
      <TresMesh 
        :rotation="[-Math.PI / 2, 0, 0]" 
        :position="[6.5, -0.03, 0]"
      >
        <TresPlaneGeometry :args="[1.2, 200]" />
        <TresMeshStandardMaterial 
          :map="curbTexture" 
          :roughness="0.9"
        />
      </TresMesh>
      
      <!-- Ground beyond track - Left (grass) -->
      <TresMesh 
        :rotation="[-Math.PI / 2, 0, 0]" 
        :position="[-20, -0.1, 0]"
      >
        <TresPlaneGeometry :args="[30, 200]" />
        <TresMeshStandardMaterial color="#3d8c40" :roughness="1" />
      </TresMesh>
      
      <!-- Ground beyond track - Right (grass) -->
      <TresMesh 
        :rotation="[-Math.PI / 2, 0, 0]" 
        :position="[20, -0.1, 0]"
      >
        <TresPlaneGeometry :args="[30, 200]" />
        <TresMeshStandardMaterial color="#3d8c40" :roughness="1" />
      </TresMesh>
      
      <!-- Static White Barrier Wall - Left side -->
      <TresMesh :position="[-9.5, 0.8, -20]">
        <TresBoxGeometry :args="[0.6, 1.8, 150]" />
        <TresMeshStandardMaterial color="#f5f5f5" :roughness="0.4" />
      </TresMesh>
      
      <!-- Static White Barrier Wall - Right side -->
      <TresMesh :position="[9.5, 0.8, -20]">
        <TresBoxGeometry :args="[0.6, 1.8, 150]" />
        <TresMeshStandardMaterial color="#f5f5f5" :roughness="0.4" />
      </TresMesh>
      
      <!-- Track Barriers - Left side -->
      <TresMesh 
        v-for="barrier in leftBarriers" 
        :key="barrier.id"
        :position="[barrier.x, barrier.y, barrier.z]"
      >
        <TresBoxGeometry :args="[0.4, 1.2, 3]" />
        <TresMeshStandardMaterial :color="barrier.color" :roughness="0.6" />
      </TresMesh>
      
      <!-- Track Barriers - Right side -->
      <TresMesh 
        v-for="barrier in rightBarriers" 
        :key="barrier.id"
        :position="[barrier.x, barrier.y, barrier.z]"
      >
        <TresBoxGeometry :args="[0.4, 1.2, 3]" />
        <TresMeshStandardMaterial :color="barrier.color" :roughness="0.6" />
      </TresMesh>
      
      <!-- Track lights - Left poles -->
      <TresGroup v-for="light in leftLights" :key="light.id">
        <TresMesh :position="[light.x, light.y, light.z]">
          <TresCylinderGeometry :args="[0.15, 0.15, 8, 8]" />
          <TresMeshStandardMaterial color="#333333" :metalness="0.8" />
        </TresMesh>
        <TresPointLight 
          :position="[light.x + 2, light.y + 4, light.z]" 
          :intensity="0.8" 
          color="#ffaa44" 
          :distance="25"
        />
      </TresGroup>
      
      <!-- Track lights - Right poles -->
      <TresGroup v-for="light in rightLights" :key="light.id">
        <TresMesh :position="[light.x, light.y, light.z]">
          <TresCylinderGeometry :args="[0.15, 0.15, 8, 8]" />
          <TresMeshStandardMaterial color="#333333" :metalness="0.8" />
        </TresMesh>
        <TresPointLight 
          :position="[light.x - 2, light.y + 4, light.z]" 
          :intensity="0.8" 
          color="#ffaa44" 
          :distance="25"
        />
      </TresGroup>
    </TresCanvas>
    
    <!-- Score display (fixed top center) -->
    <div v-if="gameStarted" class="score-display">
      <span class="score-label">SCORE</span>
      <span class="score-value">{{ score.toLocaleString() }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { shallowRef, ref, reactive, onMounted, onUnmounted, computed, watch } from 'vue'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as THREE from 'three'
import type { Group, Mesh } from 'three'

// ============================================
// MUSIC ENGINE (shared state)
// ============================================
const { isPlaying, startMusic, stopMusic, getCurrentTime, bpm, setMeasurePatternFunction } = useMusicEngine()

// ============================================
// RHYTHM GAME (shared state)
// ============================================
const { startGame, stopGame, updateNotes, combo, score, clearNotesInRange, getMeasurePattern } = useRhythmGame()

// ============================================
// GAME STATE
// ============================================
const gameStarted = computed(() => isPlaying.value)
const currentBar = ref(0)
let barCheckInterval: number | null = null
let cameraFlipped = false

// Calculate bar duration: 4 beats per bar, 60 seconds per minute
const BEATS_PER_BAR = 4
const barDuration = computed(() => (60 / bpm) * BEATS_PER_BAR)

// ============================================
// TRACK CONFIGURATION
// ============================================
const TRACK_SPEED = 25 // Base track speed
// Track speed is 0 until game starts
const trackSpeed = computed(() => gameStarted.value ? TRACK_SPEED : 0)
const BARRIER_SPACING = 8
const NUM_BARRIERS = 15
const LIGHT_SPACING = 30
const NUM_LIGHTS = 5
const RESET_Z = -80 // Where objects reset to (behind camera)
const DESPAWN_Z = 35 // Where objects despawn (fully hidden by fog)

// ============================================
// PROCEDURAL TEXTURES
// ============================================

// Create road texture with lane markings
const createRoadTexture = (): THREE.CanvasTexture => {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 1024
  const ctx = canvas.getContext('2d')!
  
  // Road base color (lighter for daytime)
  ctx.fillStyle = '#4a4a55'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  
  // Add subtle asphalt texture noise
  for (let i = 0; i < 5000; i++) {
    const x = Math.random() * canvas.width
    const y = Math.random() * canvas.height
    const brightness = 60 + Math.random() * 25
    ctx.fillStyle = `rgb(${brightness}, ${brightness}, ${brightness + 5})`
    ctx.fillRect(x, y, 2, 2)
  }
  
  // Center dashed line
  ctx.fillStyle = '#ffffff'
  const dashLength = 80
  const gapLength = 60
  for (let y = 0; y < canvas.height; y += dashLength + gapLength) {
    ctx.fillRect(canvas.width / 2 - 4, y, 8, dashLength)
  }
  
  // Side lines (solid white)
  ctx.fillStyle = '#cccccc'
  ctx.fillRect(30, 0, 6, canvas.height)
  ctx.fillRect(canvas.width - 36, 0, 6, canvas.height)
  
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(1, 15)
  return texture
}

// Create curb texture (red/white stripes)
const createCurbTexture = (): THREE.CanvasTexture => {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  
  const stripeHeight = 32
  for (let y = 0; y < canvas.height; y += stripeHeight * 2) {
    ctx.fillStyle = '#dd2222'
    ctx.fillRect(0, y, canvas.width, stripeHeight)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, y + stripeHeight, canvas.width, stripeHeight)
  }
  
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(1, 25)
  return texture
}

const roadTexture = createRoadTexture()
const curbTexture = createCurbTexture()

// ============================================
// TRACK BARRIERS (moving objects)
// ============================================

interface Barrier {
  id: string
  x: number
  y: number
  z: number
  color: string
}

const createBarriers = (side: 'left' | 'right'): Barrier[] => {
  const barriers: Barrier[] = []
  const xPos = side === 'left' ? -8 : 8
  
  for (let i = 0; i < NUM_BARRIERS; i++) {
    const isRed = i % 2 === 0
    barriers.push({
      id: `${side}-barrier-${i}`,
      x: xPos,
      y: 0.5,
      z: DESPAWN_Z - (i * BARRIER_SPACING),
      color: isRed ? '#cc2222' : '#eeeeee'
    })
  }
  return barriers
}

const leftBarriers = reactive<Barrier[]>(createBarriers('left'))
const rightBarriers = reactive<Barrier[]>(createBarriers('right'))

// ============================================
// TRACK LIGHTS (moving objects)
// ============================================

interface TrackLight {
  id: string
  x: number
  y: number
  z: number
}

const createLights = (side: 'left' | 'right'): TrackLight[] => {
  const lights: TrackLight[] = []
  const xPos = side === 'left' ? -10 : 10
  
  for (let i = 0; i < NUM_LIGHTS; i++) {
    lights.push({
      id: `${side}-light-${i}`,
      x: xPos,
      y: 0,
      z: DESPAWN_Z - (i * LIGHT_SPACING)
    })
  }
  return lights
}

const leftLights = reactive<TrackLight[]>(createLights('left'))
const rightLights = reactive<TrackLight[]>(createLights('right'))

// ============================================
// CAMERA SYSTEM
// ============================================

// Camera angles for each gear (5 total: start + 4 gears)
const CAMERA_ANGLES = [
  { // Gear 0 - Starting position (left shoulder, far)
    position: [-7, 3, -8] as [number, number, number],
    lookAt: [0.5, 0, -1] as [number, number, number]
  },
  { // Gear 1 - Right shoulder, closer
    position: [6, 2.5, -6] as [number, number, number],
    lookAt: [0, 0.5, -2] as [number, number, number]
  },
  { // Gear 2 - Behind and above
    position: [0, 5, -12] as [number, number, number],
    lookAt: [0, 0, 2] as [number, number, number]
  },
  { // Gear 3 - Low left dramatic
    position: [-5, 1.5, -4] as [number, number, number],
    lookAt: [1, 1, 0] as [number, number, number]
  },
  { // Gear 4 - Chase cam (behind)
    position: [0, 3, -14] as [number, number, number],
    lookAt: [0, 0, 5] as [number, number, number]
  }
]

const currentCameraIndex = ref(0)
const cameraPosition = ref<[number, number, number]>([...CAMERA_ANGLES[0].position])
const cameraLookAt = ref<[number, number, number]>([...CAMERA_ANGLES[0].lookAt])

// Legacy support
const isLeftShoulder = computed(() => currentCameraIndex.value === 0)

let cameraAnimationId: number | null = null

const lerp = (start: number, end: number, t: number) => start + (end - start) * t

const animateCamera = (
  targetPos: [number, number, number],
  targetLookAt: [number, number, number],
  duration: number = 1000
) => {
  if (cameraAnimationId) {
    cancelAnimationFrame(cameraAnimationId)
  }
  
  const startPos = [...cameraPosition.value] as [number, number, number]
  const startLookAt = [...cameraLookAt.value] as [number, number, number]
  const startTime = performance.now()
  
  const animate = (currentTime: number) => {
    const elapsed = currentTime - startTime
    const progress = Math.min(elapsed / duration, 1)
    const eased = 1 - Math.pow(1 - progress, 3)
    
    cameraPosition.value = [
      lerp(startPos[0], targetPos[0], eased),
      lerp(startPos[1], targetPos[1], eased),
      lerp(startPos[2], targetPos[2], eased)
    ]
    
    cameraLookAt.value = [
      lerp(startLookAt[0], targetLookAt[0], eased),
      lerp(startLookAt[1], targetLookAt[1], eased),
      lerp(startLookAt[2], targetLookAt[2], eased)
    ]
    
    if (progress < 1) {
      cameraAnimationId = requestAnimationFrame(animate)
    } else {
      cameraAnimationId = null
    }
  }
  
  cameraAnimationId = requestAnimationFrame(animate)
}

const toggleCamera = () => {
  // Cycle to next camera angle
  currentCameraIndex.value = (currentCameraIndex.value + 1) % CAMERA_ANGLES.length
  const target = CAMERA_ANGLES[currentCameraIndex.value]
  animateCamera(target.position, target.lookAt, 800)
}

// Set camera to specific angle (for gear shifts)
const setCameraAngle = (index: number) => {
  if (index >= 0 && index < CAMERA_ANGLES.length) {
    currentCameraIndex.value = index
    const target = CAMERA_ANGLES[index]
    animateCamera(target.position, target.lookAt, 1000)
    console.log(`Camera set to angle ${index}`)
  }
}

// ============================================
// GAME START (manual trigger from button)
// ============================================
let gameLoopId: number | null = null
let countInInterval: number | null = null
const countInNumber = ref(8)
const isCountingIn = ref(false)
const COUNT_IN_BEATS = 8
let countInStartTime = 0
const countInDuration = (60 / bpm) * COUNT_IN_BEATS // seconds

const handleStartGame = async () => {
  // Initialize music engine with rhythm game pattern
  setMeasurePatternFunction(getMeasurePattern)
  
  // Start count-in
  isCountingIn.value = true
  countInNumber.value = COUNT_IN_BEATS
  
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
  console.log(`[CarScene] Cleared initial count-in notes from 0s to ${(countInDurationInSeconds + 0.5).toFixed(2)}s`)
  
  // Start game loop during count-in to scroll notes
  const countInGameLoop = () => {
    if (!isCountingIn.value) {
      return
    }
    
    // Calculate virtual time (negative during count-in)
    const elapsed = (performance.now() / 1000) - countInStartTime
    const virtualTime = elapsed - countInDuration
    
    // Update note positions (don't mark missed during count-in)
    updateNotes(virtualTime, false)
    
    gameLoopId = requestAnimationFrame(countInGameLoop)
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
    
    oscillator.frequency.value = beatsRemaining === COUNT_IN_BEATS ? 1200 : 800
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
      isCountingIn.value = false
      
      // Start music (continues game loop)
      startMusicAndGameInternal()
    }
  }, beatDurationMs)
}

const startMusicAndGameInternal = async () => {
  // Start music (this is time 0)
  await startMusic()
  
  // Continue the game loop synced to audio
  const gameLoop = () => {
    if (!isPlaying.value) {
      gameLoopId = null
      return
    }
    
    const currentTime = getCurrentTime()
    updateNotes(currentTime, true)
    gameLoopId = requestAnimationFrame(gameLoop)
  }
  
  // Start the audio-synced game loop
  gameLoop()
}

const handleStopGame = () => {
  stopMusic()
  stopGame()
  isCountingIn.value = false
  
  if (gameLoopId !== null) {
    cancelAnimationFrame(gameLoopId)
    gameLoopId = null
  }
  
  if (countInInterval !== null) {
    clearInterval(countInInterval)
    countInInterval = null
  }
}

// ============================================
// WATCH FOR GAME START/STOP (reacts to music engine)
// ============================================

// Watch for music playing state changes
watch(isPlaying, (playing) => {
  if (playing) {
    // Game started - begin tracking bars
    currentBar.value = 0
    cameraFlipped = false
    
    barCheckInterval = window.setInterval(() => {
      const currentTime = getCurrentTime()
      const newBar = Math.floor(currentTime / barDuration.value) + 1
      
      if (newBar !== currentBar.value) {
        currentBar.value = newBar
        console.log(`Bar ${newBar}`)
        
        // After 8 bars, flip the camera
        if (newBar === 9 && !cameraFlipped) {
          cameraFlipped = true
          toggleCamera()
          console.log('Camera flipped after 8 bars!')
        }
      }
    }, 50) // Check every 50ms for precision
  } else {
    // Game stopped - cleanup
    currentBar.value = 0
    cameraFlipped = false
    
    if (barCheckInterval !== null) {
      clearInterval(barCheckInterval)
      barCheckInterval = null
    }
  }
})

defineExpose({
  toggleCamera,
  setCameraAngle,
  isLeftShoulder,
  trackSpeed,
  gameStarted,
  currentCameraIndex,
  isCountingIn,
  countInNumber
})

// ============================================
// CAR MODEL
// ============================================

const model = shallowRef<Group | null>(null)
const wheelPivots: THREE.Object3D[] = []

// ============================================
// MAIN ANIMATION LOOP
// ============================================

let animationFrameId: number | null = null
let lastTime = 0

const animate = (time: number) => {
  const delta = (time - lastTime) / 1000
  lastTime = time
  
  const speed = trackSpeed.value
  
  // 1. Scroll road texture (toward camera)
  roadTexture.offset.y -= delta * speed * 0.08
  curbTexture.offset.y -= delta * speed * 0.08
  
  // 2. Move barriers (coming toward camera = negative Z direction)
  const moveObjects = (objects: Barrier[] | TrackLight[]) => {
    objects.forEach(obj => {
      obj.z -= delta * speed
      if (obj.z < RESET_Z) {
        obj.z += (DESPAWN_Z - RESET_Z) - (RESET_Z - obj.z)
      }
    })
  }
  
  moveObjects(leftBarriers)
  moveObjects(rightBarriers)
  moveObjects(leftLights)
  moveObjects(rightLights)
  
  // 3. Rotate wheels (speed tied to track speed)
  wheelPivots.forEach((pivot) => {
    pivot.rotation.x += delta * speed * 0.5
  })
  
  animationFrameId = requestAnimationFrame(animate)
}

// ============================================
// LIFECYCLE
// ============================================

onMounted(() => {
  const loader = new GLTFLoader()
  
  loader.load('/generic_f1.glb', (gltf) => {
    const scene = gltf.scene
    
    scene.scale.set(2, 2, 2)
    scene.position.set(0, -3, 0)
    scene.rotation.set(0, Math.PI / 150 - 0.02, 0)  // 15 degrees (was 45°, turned 30° clockwise)
    
    const rimsToProcess: Mesh[] = []
    
    scene.traverse((child) => {
      const name = child.name
      if (child.type === 'Mesh' && name.includes('pivot_rims') && name.includes('car_mclaren')) {
        rimsToProcess.push(child as Mesh)
      }
    })
    
    rimsToProcess.forEach((rim) => {
      rim.geometry.computeBoundingBox()
      const bbox = rim.geometry.boundingBox
      if (!bbox) return
      
      const center = new THREE.Vector3()
      bbox.getCenter(center)
      
      const worldCenter = center.clone()
      rim.localToWorld(worldCenter)
      
      const pivot = new THREE.Object3D()
      pivot.position.copy(worldCenter)
      
      const originalParent = rim.parent
      if (originalParent) {
        originalParent.worldToLocal(pivot.position)
        originalParent.add(pivot)
        // @ts-ignore
        originalParent.remove(rim)
        // @ts-ignore
        pivot.add(rim)
        rim.position.set(0, 0, 0)
        rim.geometry.translate(-center.x, -center.y, -center.z)
        // @ts-ignore - Three.js type mismatch
        wheelPivots.push(pivot)
      }
    })
    
    model.value = scene
    
    lastTime = performance.now()
    animationFrameId = requestAnimationFrame(animate)
  })
})

onUnmounted(() => {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId)
  }
  if (cameraAnimationId !== null) {
    cancelAnimationFrame(cameraAnimationId)
  }
  if (barCheckInterval !== null) {
    clearInterval(barCheckInterval)
  }
  if (gameLoopId !== null) {
    cancelAnimationFrame(gameLoopId)
  }
  // Stop the game properly
  handleStopGame()
})
</script>

<style scoped>
.scene-container {
  position: relative;
  width: 100%;
  height: 100%;
}

.speed-indicator {
  position: absolute;
  bottom: 20px;
  right: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px 24px;
  background: rgba(0, 0, 0, 0.7);
  border: 2px solid rgba(255, 68, 68, 0.6);
  border-radius: 12px;
  z-index: 10;
}

.speed-value {
  font-size: 2.5rem;
  font-weight: 700;
  color: #ff4444;
  line-height: 1;
  font-family: 'Courier New', monospace;
}

.speed-unit {
  font-size: 0.8rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.7);
  letter-spacing: 2px;
  margin-top: 4px;
}

.score-display {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px 32px;
  background: rgba(0, 0, 0, 0.85);
  border: 3px solid rgba(67, 233, 123, 0.6);
  border-radius: 16px;
  z-index: 100;
  box-shadow: 0 4px 20px rgba(67, 233, 123, 0.3);
}

.score-label {
  font-size: 0.9rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.7);
  letter-spacing: 2px;
  margin-bottom: 4px;
}

.score-value {
  font-size: 2.5rem;
  font-weight: 700;
  color: #43e97b;
  font-family: 'Courier New', monospace;
  line-height: 1;
  text-shadow: 0 0 10px rgba(67, 233, 123, 0.5);
}

</style>
