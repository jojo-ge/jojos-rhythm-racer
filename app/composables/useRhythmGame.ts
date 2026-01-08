import { ref, computed } from 'vue'

export interface Note {
  id: string
  key: 'q' | 'w' | 'o' | 'p'
  time: number // When the note should be hit (in seconds from game start)
  position: number // Visual position (0-1, where 1 is the hit zone)
  hit: boolean
  missed: boolean
}

export interface HitFeedback {
  key: string
  success: boolean
  timestamp: number
}

// Singleton state - shared across all uses
const notes = ref<Note[]>([])
const score = ref(0)
const combo = ref(0)
const isPlaying = ref(false)
const gameStartTime = ref(0)
const hitFeedback = ref<HitFeedback | null>(null)

// Performance tracking for gear shift difficulty
const totalHits = ref(0)
const totalAttempts = ref(0)

export const useRhythmGame = () => {
  // Note mapping (Q = lowest, P = highest)
  // D2 < E2 < G2 < A2
  const noteMap = {
    'q': 'D2',
    'w': 'E2',
    'o': 'G2',
    'p': 'A2'
  } as const
  
  const keys = ['q', 'w', 'o', 'p'] as const
  
  // BPM must match the music engine
  const bpm = 140
  
  // Current difficulty level (0 = easy/start, 5 = insane/final gear)
  const difficultyLevel = ref(0)
  
  // Get note timings for a single measure based on difficulty (in 8th notes from measure start)
  const getMeasurePattern = (difficulty: number): number[] => {
    // Base pattern: kick drum (bass follows): x---xx--
    // Beat 1, Beat 3, Beat 3.5 (in 8th notes: 0, 4, 5)
    const baseTimes = [0, 4, 5]
    const allTimes = [...baseTimes]
    
    if (difficulty >= 1) {
      // Gear 1+: Add beat 2 (8th note 2)
      allTimes.push(2)
    }
    
    if (difficulty >= 2) {
      // Gear 2+: Add beat 4 (8th note 6)
      allTimes.push(6)
    }
    
    if (difficulty >= 3) {
      // Gear 3+: Add beat 1.5 and 2.5 (8th notes 1, 3)
      allTimes.push(1, 3)
    }
    
    if (difficulty >= 4) {
      // Gear 4: Add beat 3.25 and 4.5 (8th notes 4.5, 7)
      allTimes.push(4.5, 7)
    }
    
    if (difficulty >= 5) {
      // Gear 5 (FINAL - INSANE): Every 16th note! (twice as dense)
      // Add all remaining 16th notes
      return [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5]
    }
    
    return allTimes.sort((a, b) => a - b)
  }
  
  // Generate notes based on kick drum pattern with progressive difficulty
  const generateNotes = (startTime: number, difficulty: number = 0) => {
    difficultyLevel.value = difficulty
    const generatedNotes: Note[] = []
    const beatsPerSecond = bpm / 60
    const eighthNote = 1 / (beatsPerSecond * 2) // Duration of an 8th note in seconds
    const measureDuration = eighthNote * 8 // 2n = 8 eighth notes
    
    // Generate notes for 90 seconds (enough for all phases including final section)
    const duration = 90
    const measures = Math.ceil(duration / measureDuration)
    
    // Get the pattern for this difficulty
    const pattern = getMeasurePattern(difficulty)
    
    for (let measure = 0; measure < measures; measure++) {
      const measureStart = startTime + (measure * measureDuration)
      
      pattern.forEach((eighthNoteOffset, index) => {
        const time = measureStart + (eighthNote * eighthNoteOffset)
        
        // Cycle through keys based on position
        const keyIndex = ((measure * pattern.length) + index) % keys.length
        const key = keys[keyIndex]!
        
        generatedNotes.push({
          id: `${measure}-${index}`,
          key,
          time,
          position: 0,
          hit: false,
          missed: false
        })
      })
    }
    
    notes.value = generatedNotes
    console.log(`Generated ${generatedNotes.length} notes at difficulty ${difficulty} starting at ${startTime}`)
  }
  
  // Update note positions based on current time
  const updateNotes = (currentTime: number, canMarkMissed: boolean = true) => {
    const lookAheadTime = 2 // Notes appear 2 seconds before they need to be hit
    
    notes.value.forEach(note => {
      const timeUntilHit = note.time - currentTime
      
      if (timeUntilHit < lookAheadTime && timeUntilHit > -0.3) {
        // Map time to position (0 = top of screen, 1 = at hit zone)
        note.position = 1 - (timeUntilHit / lookAheadTime)
      } else if (timeUntilHit <= -0.3 && !note.hit && !note.missed && canMarkMissed) {
        // Missed the note (only if we're in active gameplay mode)
        note.missed = true
        combo.value = 0
        showHitFeedback(note.key, false)
        totalAttempts.value++ // Count as an attempt
      }
    })
  }
  
  // Show visual feedback for hit/miss
  const showHitFeedback = (key: string, success: boolean) => {
    hitFeedback.value = { key, success, timestamp: Date.now() }
    
    // Clear feedback after 200ms
    setTimeout(() => {
      if (hitFeedback.value?.timestamp === hitFeedback.value?.timestamp) {
        hitFeedback.value = null
      }
    }, 200)
  }
  
  // Check if a key press hits a note
  const checkNoteHit = (key: string, currentTime: number): boolean => {
    const hitWindow = 0.15 // ±150ms window (more forgiving)
    
    // Find the closest unhit note for this key
    const targetNote = notes.value.find(note => 
      note.key === key && 
      !note.hit && 
      !note.missed &&
      Math.abs(note.time - currentTime) < hitWindow
    )
    
    totalAttempts.value++
    
    if (targetNote) {
      targetNote.hit = true
      combo.value++
      totalHits.value++
      score.value += 100 * combo.value
      showHitFeedback(key, true)
      return true
    } else {
      // Bad press - reset combo
      combo.value = 0
      showHitFeedback(key, false)
      return false
    }
  }
  
  // Get accuracy percentage (0-1)
  const getAccuracy = computed(() => {
    if (totalAttempts.value === 0) return 0 // Default to 0% if no attempts (hardest)
    return totalHits.value / totalAttempts.value
  })
  
  const startGame = (audioStartTime: number, difficulty: number = 0) => {
    // Reset state
    score.value = 0
    combo.value = 0
    hitFeedback.value = null
    gameStartTime.value = audioStartTime
    totalHits.value = 0
    totalAttempts.value = 0
    
    // Generate notes starting from audio start time with specified difficulty
    generateNotes(audioStartTime, difficulty)
    isPlaying.value = true
    
    console.log(`Game started at audio time: ${audioStartTime}, difficulty: ${difficulty}`)
  }
  
  // Set difficulty and regenerate notes (for progressive difficulty)
  const setDifficulty = (difficulty: number, currentTime: number = 0) => {
    if (isPlaying.value) {
      const lookAheadTime = 2 // Notes appear 2 seconds before they need to be hit
      
      // Clear all existing notes
      notes.value = []
      
      // Generate new notes from the start with new difficulty
      generateNotes(gameStartTime.value, difficulty)
      
      // Mark all notes before current time + a small buffer as missed so they don't appear
      // This ensures only fresh notes from the new difficulty appear
      const clearBeforeTime = currentTime + lookAheadTime
      notes.value.forEach(note => {
        if (note.time < clearBeforeTime) {
          note.missed = true
          note.position = 0
        }
      })
      
      console.log(`Set difficulty to ${difficulty}, cleared notes before ${clearBeforeTime.toFixed(2)}s`)
    }
  }
  
  const stopGame = () => {
    isPlaying.value = false
    notes.value = []
    combo.value = 0
    score.value = 0
    hitFeedback.value = null
  }
  
  const getVisibleNotes = computed(() => {
    return notes.value.filter(note => 
      note.position > 0 && 
      note.position <= 1.15 && 
      !note.hit && 
      !note.missed
    )
  })
  
  const resetAccuracy = () => {
    totalHits.value = 0
    totalAttempts.value = 0
  }
  
  // Clear notes that fall within a time range (useful for gear shift periods)
  const clearNotesInRange = (startTime: number, endTime: number) => {
    notes.value.forEach(note => {
      if (note.time >= startTime && note.time <= endTime && !note.hit) {
        note.missed = true // Mark as missed so they don't appear
      }
    })
  }
  
  return {
    notes,
    score,
    combo,
    isPlaying,
    noteMap,
    hitFeedback,
    totalHits,
    totalAttempts,
    difficultyLevel,
    bpm,
    getAccuracy,
    resetAccuracy,
    clearNotesInRange,
    setDifficulty,
    getMeasurePattern,
    generateNotes,
    updateNotes,
    checkNoteHit,
    startGame,
    stopGame,
    getVisibleNotes
  }
}
