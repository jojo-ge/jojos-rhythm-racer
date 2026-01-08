<template>
  <div class="gear-shift-container">
    <div class="gear-label">SHIFT TO GEAR {{ targetGear }}</div>
    
    <!-- Timing meter -->
    <div class="timing-meter">
      <!-- Success zone (size based on accuracy) -->
      <div 
        class="success-zone" 
        :style="{ 
          left: `${50 - (zoneSize / 2)}%`, 
          width: `${zoneSize}%` 
        }"
      />
      
      <!-- Moving indicator -->
      <div 
        class="indicator" 
        :class="{ 
          'in-zone': isInZone,
          'success': shiftResult === 'success',
          'fail': shiftResult === 'fail'
        }"
        :style="{ left: `${indicatorPosition}%` }"
      />
      
      <!-- Center marker -->
      <div class="center-marker" />
    </div>
    
    <!-- Instructions -->
    <div class="shift-instructions">
      <template v-if="!shiftResult">
        Press <strong>ANY KEY</strong> in the zone!
      </template>
      <template v-else-if="shiftResult === 'success'">
        <span class="success-text">PERFECT SHIFT! 🔥</span>
      </template>
      <template v-else>
        <span class="fail-text">MISSED SHIFT!</span>
      </template>
    </div>
    
    <!-- Accuracy display -->
    <div class="accuracy-info">
      <div>Rhythm Accuracy: <strong>{{ Math.round(accuracy * 100) }}%</strong></div>
      <div class="difficulty-label" :class="difficultyClass">
        {{ difficultyText }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'

const props = defineProps<{
  accuracy: number // 0-1, from guitar hero performance
  targetGear: number
  active: boolean
}>()

const emit = defineEmits<{
  (e: 'shift-complete', success: boolean): void
}>()

// Zone size based on accuracy:
// - 0% accuracy = 4% zone (extremely hard!)
// - 50% accuracy = 9% zone (hard)
// - 100% accuracy = 16% zone (still challenging)
const zoneSize = computed(() => {
  const minZone = 4
  const maxZone = 16
  return minZone + (props.accuracy * (maxZone - minZone))
})

// Indicator position (0-100%)
const indicatorPosition = ref(0)
const direction = ref(1) // 1 = moving right, -1 = moving left
const speed = 180 // percent per second (very fast!)

// Shift result
const shiftResult = ref<'success' | 'fail' | null>(null)

// Check if indicator is in zone
const isInZone = computed(() => {
  const zoneStart = 50 - (zoneSize.value / 2)
  const zoneEnd = 50 + (zoneSize.value / 2)
  return indicatorPosition.value >= zoneStart && indicatorPosition.value <= zoneEnd
})

// Difficulty display
const difficultyText = computed(() => {
  if (props.accuracy >= 0.8) return 'EASIER'
  if (props.accuracy >= 0.5) return 'MEDIUM'
  if (props.accuracy >= 0.25) return 'HARD'
  return 'EXTREME!'
})

const difficultyClass = computed(() => {
  if (props.accuracy >= 0.8) return 'easy'
  if (props.accuracy >= 0.5) return 'medium'
  if (props.accuracy >= 0.25) return 'hard'
  return 'extreme'
})

let animationId: number | null = null
let lastTime = 0

const animate = (time: number) => {
  if (!props.active || shiftResult.value) {
    animationId = null
    return
  }
  
  const delta = lastTime ? (time - lastTime) / 1000 : 0
  lastTime = time
  
  // Move indicator
  indicatorPosition.value += direction.value * speed * delta
  
  // Bounce at edges
  if (indicatorPosition.value >= 100) {
    indicatorPosition.value = 100
    direction.value = -1
  } else if (indicatorPosition.value <= 0) {
    indicatorPosition.value = 0
    direction.value = 1
  }
  
  animationId = requestAnimationFrame(animate)
}

const handleKeyPress = (e: KeyboardEvent) => {
  if (!props.active || shiftResult.value) return
  
  // Check if in zone
  const success = isInZone.value
  shiftResult.value = success ? 'success' : 'fail'
  
  // Emit result after short delay for visual feedback
  setTimeout(() => {
    emit('shift-complete', success)
  }, 800)
}

// Start/stop animation based on active state
watch(() => props.active, (active) => {
  if (active) {
    // Reset state
    indicatorPosition.value = 0
    direction.value = 1
    shiftResult.value = null
    lastTime = 0
    
    // Start animation
    animationId = requestAnimationFrame(animate)
    
    // Add key listener
    window.addEventListener('keydown', handleKeyPress)
  } else {
    // Stop animation
    if (animationId) {
      cancelAnimationFrame(animationId)
      animationId = null
    }
    
    // Remove key listener
    window.removeEventListener('keydown', handleKeyPress)
  }
}, { immediate: true })

onUnmounted(() => {
  if (animationId) {
    cancelAnimationFrame(animationId)
  }
  window.removeEventListener('keydown', handleKeyPress)
})
</script>

<style scoped>
.gear-shift-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 30px;
  background: rgba(0, 0, 0, 0.8);
  border-radius: 20px;
  border: 3px solid rgba(255, 165, 0, 0.6);
  width: 380px;
}

.gear-label {
  font-size: 1.8rem;
  font-weight: 800;
  color: #ffa500;
  text-shadow: 0 0 20px rgba(255, 165, 0, 0.5);
  letter-spacing: 2px;
}

.timing-meter {
  position: relative;
  width: 100%;
  height: 60px;
  background: linear-gradient(to bottom, #1a1a2e, #2a2a4e);
  border-radius: 10px;
  border: 2px solid #444;
  overflow: hidden;
}

.success-zone {
  position: absolute;
  top: 0;
  height: 100%;
  background: linear-gradient(to bottom, 
    rgba(67, 233, 123, 0.4),
    rgba(67, 233, 123, 0.6)
  );
  border-left: 3px solid #43e97b;
  border-right: 3px solid #43e97b;
}

.center-marker {
  position: absolute;
  left: 50%;
  top: 0;
  width: 4px;
  height: 100%;
  background: rgba(255, 255, 255, 0.3);
  transform: translateX(-50%);
}

.indicator {
  position: absolute;
  top: 5px;
  width: 8px;
  height: 50px;
  background: linear-gradient(to bottom, #ff4444, #ff6666);
  border-radius: 4px;
  transform: translateX(-50%);
  box-shadow: 0 0 15px rgba(255, 68, 68, 0.8);
  transition: background 0.1s ease;
}

.indicator.in-zone {
  background: linear-gradient(to bottom, #43e97b, #38f9d7);
  box-shadow: 0 0 20px rgba(67, 233, 123, 0.8);
}

.indicator.success {
  background: linear-gradient(to bottom, #43e97b, #38f9d7);
  box-shadow: 0 0 30px rgba(67, 233, 123, 1);
  animation: success-pulse 0.3s ease-out;
}

.indicator.fail {
  background: linear-gradient(to bottom, #ff4444, #ff6666);
  box-shadow: 0 0 30px rgba(255, 68, 68, 1);
  animation: fail-shake 0.3s ease-out;
}

@keyframes success-pulse {
  0%, 100% { transform: translateX(-50%) scale(1); }
  50% { transform: translateX(-50%) scale(1.5); }
}

@keyframes fail-shake {
  0%, 100% { transform: translateX(-50%); }
  25% { transform: translateX(calc(-50% - 10px)); }
  75% { transform: translateX(calc(-50% + 10px)); }
}

.shift-instructions {
  font-size: 1.2rem;
  color: white;
  text-align: center;
}

.shift-instructions strong {
  color: #ffa500;
}

.success-text {
  color: #43e97b;
  font-weight: bold;
  font-size: 1.5rem;
  text-shadow: 0 0 15px rgba(67, 233, 123, 0.8);
}

.fail-text {
  color: #ff4444;
  font-weight: bold;
  font-size: 1.5rem;
  text-shadow: 0 0 15px rgba(255, 68, 68, 0.8);
}

.accuracy-info {
  font-size: 0.85rem;
  color: rgba(255, 255, 255, 0.6);
  text-align: center;
}

.accuracy-info strong {
  color: white;
}

.difficulty-label {
  font-size: 1rem;
  font-weight: bold;
  margin-top: 4px;
  padding: 4px 12px;
  border-radius: 4px;
}

.difficulty-label.easy {
  color: #43e97b;
  background: rgba(67, 233, 123, 0.2);
}

.difficulty-label.medium {
  color: #ffa500;
  background: rgba(255, 165, 0, 0.2);
}

.difficulty-label.hard {
  color: #ff6b6b;
  background: rgba(255, 107, 107, 0.2);
}

.difficulty-label.extreme {
  color: #ff4444;
  background: rgba(255, 68, 68, 0.3);
  animation: pulse-danger 0.5s ease-in-out infinite;
}

@keyframes pulse-danger {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}
</style>

