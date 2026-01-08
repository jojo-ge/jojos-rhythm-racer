<template>
  <div class="music-test-container">
    <div class="content">
      <h1>🎸 Rhythm Racer</h1>
      <p class="subtitle">Procedural Rock Music Engine Test</p>
      
      <div class="controls">
        <button 
          v-if="!isPlaying" 
          @click="handleStart"
          class="start-button"
        >
          ▶️ Start Music
        </button>
        <button 
          v-else 
          @click="handleStop"
          class="stop-button"
        >
          ⏹️ Stop Music
        </button>
      </div>
      
      <div v-if="isPlaying" class="now-playing">
        <div class="pulse"></div>
        <p>🥁 Now playing: Classic Rock Beat</p>
        <p class="details">Simple Drums + Bass @ 140 BPM 🎸</p>
      </div>
      
      <div class="info">
        <p>Click Start to hear procedurally generated rock music!</p>
        <p class="tech">Built with Tone.js + Web Audio API</p>
        
        <NuxtLink to="/game" class="game-link">
          🎮 Play Rhythm Game →
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { isPlaying, startMusic, stopMusic } = useMusicEngine()

const handleStart = async () => {
  try {
    await startMusic()
  } catch (error) {
    console.error('Failed to start music:', error)
  }
}

const handleStop = () => {
  stopMusic()
}
</script>

<style scoped>
.music-test-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  padding: 2rem;
}

.content {
  text-align: center;
  background: rgba(255, 255, 255, 0.95);
  padding: 3rem;
  border-radius: 20px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  max-width: 500px;
  width: 100%;
}

h1 {
  font-size: 3rem;
  margin: 0 0 0.5rem 0;
  color: #2d3748;
  font-weight: 800;
}

.subtitle {
  font-size: 1.1rem;
  color: #718096;
  margin: 0 0 2rem 0;
  font-weight: 500;
}

.controls {
  margin: 2rem 0;
}

button {
  font-size: 1.5rem;
  padding: 1.2rem 3rem;
  border: none;
  border-radius: 50px;
  cursor: pointer;
  font-weight: 700;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
}

.start-button {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.start-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
}

.start-button:active {
  transform: translateY(0);
}

.stop-button {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
}

.stop-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(245, 87, 108, 0.4);
}

.stop-button:active {
  transform: translateY(0);
}

.now-playing {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 1.5rem;
  border-radius: 15px;
  margin: 2rem 0;
  position: relative;
  overflow: hidden;
}

.now-playing p {
  margin: 0.3rem 0;
  position: relative;
  z-index: 1;
}

.details {
  font-size: 0.9rem;
  opacity: 0.9;
}

.pulse {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 100px;
  height: 100px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  animation: pulse 2s ease-out infinite;
}

@keyframes pulse {
  0% {
    transform: translate(-50%, -50%) scale(0.5);
    opacity: 1;
  }
  100% {
    transform: translate(-50%, -50%) scale(3);
    opacity: 0;
  }
}

.info {
  margin-top: 2rem;
  padding-top: 2rem;
  border-top: 2px solid #e2e8f0;
}

.info p {
  color: #4a5568;
  margin: 0.5rem 0;
}

.tech {
  font-size: 0.85rem;
  color: #a0aec0;
  font-family: 'Monaco', 'Courier New', monospace;
}

.game-link {
  display: inline-block;
  margin-top: 2rem;
  padding: 1rem 2rem;
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
  color: white;
  text-decoration: none;
  border-radius: 50px;
  font-weight: bold;
  font-size: 1.2rem;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(67, 233, 123, 0.3);
}

.game-link:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(67, 233, 123, 0.5);
}
</style>

