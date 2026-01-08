# Rhythm Racer - Game Mechanics

## Core Mechanics

### 1. Note Highway System

**Visual Layout:**
- Single lane running parallel to the F1 car (left or right side)
- Notes scroll down the highway toward a "hit zone" marker
- 4 different note types corresponding to Q, W, O, P keys
- Color-coded for easy identification
- Scrolling speed matches 120 BPM tempo

**Input:**
- Press Q, W, O, or P when note reaches hit zone
- Timing window determines hit quality:
  - **Perfect**: ±50ms (full points, visual sparkle)
  - **Good**: ±100ms (reduced points, standard visual)
  - **Miss**: Outside window (no points, red flash)

**Feedback:**
- **Hit**: Subtle particle effects from tires, satisfying audio cue, note explodes
- **Miss**: Car audio stutters slightly, visual dulling, red flash on highway

### 2. Gear Shifting Mechanic

**Trigger:**
- Occurs approximately every 10 seconds (6 total shifts in 60 seconds)
- Between shifts, players hit ~16-20 regular notes

**The Shift Challenge:**
- Note highway clears
- Large "SHIFT!" indicator appears
- Single note/target appears at the hit zone
- Player must press ANY of the four keys (Q/W/O/P) with precise timing

**Timing Window:**
- Base window: ±80ms
- Window adjusts based on performance in that gear:
  - High accuracy (90%+): Window widens to ±100ms
  - Medium accuracy (70-89%): Standard ±80ms
  - Low accuracy (<70%): Window tightens to ±60ms

**Outcomes:**

| Result | Effect | Visual Feedback |
|--------|--------|-----------------|
| **Perfect Shift** | Advance 1 position | Slow-mo, camera zoom, explosion effect, surge forward |
| **Good Shift** | Maintain position | Quick flash, car continues smoothly |
| **Missed Shift** | Drop 1 position | Camera shake, car stutters, glitch effect |
| **2 Consecutive Misses** | GAME OVER | Screen shake, car stops, "DNF" message |

### 3. Position/Racing System

**Race Structure:**
- Player vs 8 abstract AI opponents (9 racers total)
- Starting position: 5th place
- Position changes only through gear shift results

**Position Changes:**
- Perfect shift: Move up 1 position (5th → 4th → 3rd → 2nd → 1st)
- Missed shift: Move down 1 position (5th → 6th → 7th → 8th → 9th)
- Can't go higher than 1st or lower than 9th

**Opponent Visualization:**
- Abstract representation (not physical cars)
- UI elements: "5th / 9" display
- Position dots/progress bar showing relative placement
- Smooth animations when position changes

### 4. Combo/Streak System

**Combo Building:**
- Each consecutive hit (Perfect or Good) increases combo
- Combo counter displayed on screen
- Visual intensity increases with combo (glow effects)

**Combo Breaking:**
- Any missed note resets combo to 0
- Combo does NOT affect gameplay speed
- Combo only affects final score calculation

**Combo Scoring:**
- Best streak is tracked throughout race
- Bonus points awarded based on longest streak:
  - 10+ streak: +100 points
  - 20+ streak: +300 points
  - 30+ streak: +600 points
  - 40+ streak: +1000 points

### 5. Scoring System

**Final Score Calculation:**

```
POSITION POINTS:
1st: 1000 points
2nd: 800 points
3rd: 600 points
4th: 500 points
5th: 400 points
6th: 300 points
7th: 200 points
8th: 100 points
9th: 50 points

ACCURACY POINTS:
(Notes Hit / Total Notes) × 1000
Example: 80% accuracy = 800 points

STREAK BONUS:
Best streak × 10
Example: 35 note streak = 350 points

TOTAL SCORE = Position + Accuracy + Streak Bonus
```

**Score Display:**
- Animated breakdown after race
- Shows each component separately
- Compares to previous best
- Updates leaderboard

## Race Structure & Timing

### 60-Second Race Breakdown

| Time | Gear | Music Intensity | Notes | Shift Window |
|------|------|-----------------|-------|--------------|
| 0-10s | 1st | Intro - Simple drums | 16-20 notes | Normal |
| 10-20s | 2nd | Bass enters | 16-20 notes | Based on Gear 1 |
| 20-30s | 3rd | Drums more complex | 16-20 notes | Based on Gear 2 |
| 30-40s | 4th | Bass more active | 16-20 notes | Based on Gear 3 |
| 40-50s | 5th | Full intensity | 16-20 notes | Based on Gear 4 |
| 50-60s | 6th | Climax | 16-20 notes | Based on Gear 5 |

### Note Generation
- 120 BPM = 2 beats per second
- Quarter note resolution = 2 notes per second
- 8-10 seconds per gear = 16-20 notes
- Total race: ~100-120 notes

### Pattern Complexity
- All four keys (Q, W, O, P) used
- Patterns get more varied in higher gears
- No held notes (all single presses)
- No chords (one note at a time)

## Game States

### 1. Driver Selection
- Choose driver (Rock for MVP)
- Display driver stats/theme
- "START RACE" button

### 2. Pre-Race Countdown
- 3-2-1-GO animation
- Music fade-in with intro
- Camera positions on car
- 3-5 second duration

### 3. Active Race
- Note highway active
- Regular notes + gear shifts
- Position tracking
- Combo building
- 60-second duration

### 4. Race Complete
- Finish line animation
- Music resolves
- Camera celebrates or commiserates
- Transition to score screen

### 5. Score Screen
- Animated score breakdown
- Final position reveal
- Leaderboard update
- Options: Retry, Change Driver, Main Menu

### 6. Game Over (DNF)
- Failed 2 shifts in a row
- Car stops
- "DID NOT FINISH" message
- Score calculated with harsh penalties
- Options: Retry, Main Menu

## Difficulty Considerations

### MVP (Rock Driver)
- Single difficulty level
- 120 BPM (moderate tempo)
- Simple 4/4 patterns
- Standard timing windows
- Focus on mastering core mechanics

### Future Difficulty Options
- **Easy**: Slower BPM, wider timing windows, simpler patterns
- **Medium**: Standard (MVP experience)
- **Hard**: Faster BPM, tighter windows, complex patterns
- **Expert**: Per-genre extreme challenges

