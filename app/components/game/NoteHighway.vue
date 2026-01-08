<template>
  <div class="note-highway">
    <!-- Lane guides -->
    <div class="lane-guides">
      <div class="lane-guide"></div>
      <div class="lane-guide"></div>
      <div class="lane-guide"></div>
      <div class="lane-guide"></div>
    </div>
    
    <!-- Notes container -->
    <div class="notes-area">
      <div
        v-for="note in visibleNotes"
        :key="note.id"
        class="note"
        :class="[`note-${note.key}`]"
        :style="{ top: `${note.position * 100}%` }"
      />
    </div>
    
    <!-- Hit zone -->
    <div class="hit-zone">
      <div 
        v-for="key in ['q', 'w', 'o', 'p']" 
        :key="key"
        class="hit-zone-lane"
        :class="{ 
          active: pressedKeys[key],
          hit: hitFeedback?.key === key && hitFeedback?.success,
          miss: hitFeedback?.key === key && !hitFeedback?.success
        }"
      >
        <span class="key-label">{{ key.toUpperCase() }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Note, HitFeedback } from '~/composables/useRhythmGame'

defineProps<{
  visibleNotes: Note[]
  pressedKeys: Record<string, boolean>
  hitFeedback: HitFeedback | null
}>()
</script>

<style scoped>
.note-highway {
  position: relative;
  width: 400px;
  height: 600px;
  background: linear-gradient(to bottom, 
    rgba(0, 0, 0, 0.9) 0%,
    rgba(20, 20, 40, 0.95) 100%
  );
  border: 3px solid #444;
  border-radius: 10px;
  overflow: hidden;
}

.lane-guides {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 100px;
  display: flex;
  pointer-events: none;
}

.lane-guide {
  flex: 1;
  border-left: 1px solid rgba(255, 255, 255, 0.1);
  border-right: 1px solid rgba(255, 255, 255, 0.1);
}

.notes-area {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 100px;
  pointer-events: none;
}

.note {
  position: absolute;
  width: 90px;
  height: 30px;
  border-radius: 6px;
  transform: translateY(-50%);
}

/* Position notes in their lanes */
.note-q { left: 10px; }
.note-w { left: 105px; }
.note-o { left: 200px; }
.note-p { left: 295px; }

/* Note colors */
.note-q {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  box-shadow: 0 0 15px rgba(102, 126, 234, 0.8);
  border: 2px solid rgba(255, 255, 255, 0.5);
}

.note-w {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  box-shadow: 0 0 15px rgba(240, 147, 251, 0.8);
  border: 2px solid rgba(255, 255, 255, 0.5);
}

.note-o {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  box-shadow: 0 0 15px rgba(79, 172, 254, 0.8);
  border: 2px solid rgba(255, 255, 255, 0.5);
}

.note-p {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
  box-shadow: 0 0 15px rgba(67, 233, 123, 0.8);
  border: 2px solid rgba(255, 255, 255, 0.5);
}

/* Hit zone at bottom */
.hit-zone {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 100px;
  display: flex;
  gap: 5px;
  padding: 10px;
  background: linear-gradient(to top, 
    rgba(50, 50, 80, 0.9) 0%,
    rgba(30, 30, 50, 0.5) 100%
  );
  border-top: 3px solid rgba(255, 255, 255, 0.3);
}

.hit-zone-lane {
  flex: 1;
  background: rgba(255, 255, 255, 0.1);
  border: 3px solid rgba(255, 255, 255, 0.3);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.05s ease;
}

.hit-zone-lane.active {
  background: rgba(255, 255, 255, 0.3);
  border-color: white;
  transform: scale(0.95);
}

/* Hit feedback - GREEN */
.hit-zone-lane.hit {
  background: rgba(67, 233, 123, 0.6) !important;
  border-color: #43e97b !important;
  box-shadow: 0 0 30px rgba(67, 233, 123, 0.8);
}

/* Miss feedback - RED */
.hit-zone-lane.miss {
  background: rgba(245, 87, 108, 0.6) !important;
  border-color: #f5576c !important;
  box-shadow: 0 0 30px rgba(245, 87, 108, 0.8);
}

.key-label {
  font-size: 2rem;
  font-weight: bold;
  color: white;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.8);
  user-select: none;
}
</style>
