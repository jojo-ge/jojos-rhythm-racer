import { ref } from 'vue'

// Singleton state
const isPlaying = ref(false)
const bpm = 140
const currentDifficulty = ref(0)

// Tone.js module - loaded dynamically
type ToneType = typeof import('tone')
let Tone: ToneType | null = null

// Instruments
let kick: any = null
let snare: any = null
let bass: any = null
let bassFilter: any = null

// Hi-hat pool (multiple instances to avoid timing conflicts)
let hihats: any[] = []
let hihatIndex = 0

// Parts for scheduling
let drumPart: any = null
let bassPart: any = null

let isInitialized = false

// Reference to rhythm game pattern
let getMeasurePatternFn: ((difficulty: number) => number[]) | null = null

export const useMusicEngine = () => {
  
  const loadTone = async () => {
    if (!Tone) {
      Tone = await import('tone')
    }
    return Tone
  }
  
  const initializeInstruments = async () => {
    if (isInitialized || !Tone) return
    
    // Kick drum
    kick = new Tone.MembraneSynth({
      pitchDecay: 0.08,
      octaves: 8,
      oscillator: { type: 'sine' },
      envelope: {
        attack: 0.001,
        decay: 0.3,
        sustain: 0,
        release: 0.8,
        attackCurve: 'exponential'
      }
    }).toDestination()
    kick.volume.value = -3
    
    // Snare
    snare = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: {
        attack: 0.001,
        decay: 0.15,
        sustain: 0
      }
    }).toDestination()
    snare.volume.value = -8
    
    // Create pool of hi-hats to avoid timing conflicts
    hihats = []
    for (let i = 0; i < 8; i++) {
      const hh = new Tone.NoiseSynth({
        noise: { type: 'white' },
        envelope: {
          attack: 0.001,
          decay: 0.04,
          sustain: 0
        }
      }).toDestination()
      hh.volume.value = -18
      hihats.push(hh)
    }
    
    // Bass
    bass = new Tone.Synth({
      oscillator: { type: 'sawtooth' },
      envelope: {
        attack: 0.005,
        decay: 0.1,
        sustain: 0.1,
        release: 0.2
      }
    })
    
    bassFilter = new Tone.Filter({
      type: 'lowpass',
      frequency: 400,
      rolloff: -24
    }).toDestination()
    
    bass.connect(bassFilter)
    bass.volume.value = -6
    
    isInitialized = true
    console.log('Instruments initialized')
  }
  
  const createDrumPart = () => {
    if (!Tone || !kick || !snare || hihats.length === 0) return
    
    // Drum pattern for one measure (2n = half note loop)
    // hihat: x x x x x x x x (8th notes)
    // snare: - - x - - - x - (on 2 and 4)
    // kick:  x - - - x x - - (on 1, 3, 3.5)
    
    const events: Array<{ time: string; type: string }> = []
    
    // Hi-hats on every 8th note
    for (let i = 0; i < 8; i++) {
      events.push({ time: `0:${Math.floor(i/2)}:${(i % 2) * 2}`, type: 'hihat' })
    }
    
    // Kick on beat 1, 3, and 3.5
    events.push({ time: '0:0:0', type: 'kick' })
    events.push({ time: '0:2:0', type: 'kick' })
    events.push({ time: '0:2:2', type: 'kick' })
    
    // Snare on beats 2 and 4
    events.push({ time: '0:1:0', type: 'snare' })
    events.push({ time: '0:3:0', type: 'snare' })
    
    drumPart = new Tone.Part((time: number, event: { type: string }) => {
      if (event.type === 'kick') {
        kick.triggerAttackRelease('C1', '8n', time)
      } else if (event.type === 'snare') {
        snare.triggerAttackRelease('8n', time)
      } else if (event.type === 'hihat') {
        // Use rotating hi-hat pool
        const hh = hihats[hihatIndex % hihats.length]
        hh.triggerAttackRelease('32n', time)
        hihatIndex++
      }
    }, events)
    
    drumPart.loop = true
    drumPart.loopEnd = '1m' // One measure in 4/4 time
    drumPart.start(0)
  }
  
  const createBassPart = (difficulty: number = 0) => {
    if (!Tone || !bass) return
    
    const bassNotes = ['D2', 'E2', 'G2', 'A2']
    
    // Get pattern from rhythm game if available, otherwise use default
    const pattern = getMeasurePatternFn ? getMeasurePatternFn(difficulty) : [0, 4, 5]
    
    // Create bass events for one measure that repeats
    const events: Array<{ time: string; note: string }> = []
    
    // Convert pattern (in 8th notes) to Tone.js time notation
    // In 4/4 time: 1 measure = 4 beats = 8 eighth notes = 16 sixteenth notes
    pattern.forEach((eighthNoteOffset, index) => {
      // Convert eighth note offset to beat and sixteenth
      // Each beat = 2 eighth notes = 4 sixteenth notes
      const beat = Math.floor(eighthNoteOffset / 2)
      const sixteenth = Math.round((eighthNoteOffset % 2) * 2)
      const note = bassNotes[index % bassNotes.length]!
      
      events.push({
        time: `0:${beat}:${sixteenth}`,
        note
      })
    })
    
    bassPart = new Tone.Part((time: number, event: { note: string }) => {
      bass.triggerAttackRelease(event.note, '16n', time)
    }, events)
    
    bassPart.loop = true
    bassPart.loopEnd = '1m' // One measure in 4/4 time
    bassPart.start(0)
    
    console.log(`Bass part created with difficulty ${difficulty}, ${pattern.length} notes per measure`, events)
  }
  
  const updateBassPattern = (difficulty: number) => {
    if (!Tone || !bass || !isPlaying.value) return
    
    currentDifficulty.value = difficulty
    
    // Stop and dispose old bass part
    if (bassPart) {
      bassPart.stop()
      bassPart.dispose()
      bassPart = null
    }
    
    // Create new bass part with new difficulty
    createBassPart(difficulty)
    
    console.log(`Updated bass pattern to difficulty ${difficulty}`)
  }
  
  const startMusic = async (): Promise<number> => {
    // Load Tone.js dynamically
    const ToneModule = await loadTone()
    
    // Start Tone.js (requires user interaction)
    await ToneModule.start()
    console.log('Audio context started')
    
    // Set BPM
    ToneModule.Transport.bpm.value = bpm
    
    // Initialize instruments
    await initializeInstruments()
    
    // Clean up old parts
    if (drumPart) {
      drumPart.stop()
      drumPart.dispose()
      drumPart = null
    }
    if (bassPart) {
      bassPart.stop()
      bassPart.dispose()
      bassPart = null
    }
    
    // Reset hi-hat index
    hihatIndex = 0
    
    // Create parts
    createDrumPart()
    createBassPart(currentDifficulty.value)
    
    // Start transport
    ToneModule.Transport.start()
    isPlaying.value = true
    
    console.log('Music started at', bpm, 'BPM', 'difficulty:', currentDifficulty.value)
    
    // Return current time for syncing
    return ToneModule.Transport.seconds
  }
  
  const setMeasurePatternFunction = (fn: (difficulty: number) => number[]) => {
    getMeasurePatternFn = fn
  }
  
  const stopMusic = async () => {
    if (!Tone) return
    
    Tone.Transport.stop()
    Tone.Transport.cancel()
    
    if (drumPart) {
      drumPart.stop()
      drumPart.dispose()
      drumPart = null
    }
    if (bassPart) {
      bassPart.stop()
      bassPart.dispose()
      bassPart = null
    }
    
    isPlaying.value = false
    console.log('Music stopped')
  }
  
  const getCurrentTime = (): number => {
    if (!Tone) return 0
    return Tone.Transport.seconds
  }
  
  return {
    isPlaying,
    startMusic,
    stopMusic,
    getCurrentTime,
    bpm,
    updateBassPattern,
    setMeasurePatternFunction
  }
}
