<script setup>
import { watch, onBeforeUnmount } from 'vue'

const props = defineProps({
  notifications: { type: Array, default: () => [] },
  defaultTimeoutMs: { type: Number, default: 3000 },
})
const emit = defineEmits(['dismiss', 'undo'])

const timers = new Map()

watch(() => props.notifications, (list) => {
  const currentIds = new Set(list.map(n => n.id))
  for (const id of timers.keys()) {
    if (!currentIds.has(id)) {
      clearTimeout(timers.get(id))
      timers.delete(id)
    }
  }
  for (const n of list) {
    if (timers.has(n.id)) continue
    const ms = n.timeoutMs ?? props.defaultTimeoutMs
    timers.set(n.id, setTimeout(() => {
      timers.delete(n.id)
      emit('dismiss', n.id)
    }, ms))
  }
}, { immediate: true, deep: true })

onBeforeUnmount(() => {
  for (const t of timers.values()) clearTimeout(t)
  timers.clear()
})
</script>

<template>
  <div
    v-if="notifications.length"
    class="bar"
    role="status"
    aria-live="polite"
    aria-atomic="false"
  >
    <div
      v-for="n in notifications"
      :key="n.id"
      class="toast"
      :class="n.kind || 'info'"
    >
      <span class="dot" aria-hidden="true"></span>
      <span class="msg">{{ n.message }}</span>
      <button
        v-if="n.undoLabel"
        class="action"
        :aria-label="`${n.undoLabel}: ${n.message}`"
        @click="emit('undo', n.id)"
      >{{ n.undoLabel }}</button>
      <button class="dismiss" :aria-label="`Dismiss: ${n.message}`" @click="emit('dismiss', n.id)">×</button>
    </div>
  </div>
</template>

<style scoped>
.bar {
  position: fixed;
  top: var(--space-5);
  right: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  z-index: 200;
  pointer-events: none;
  max-width: 360px;
}
.toast {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  color: var(--text-primary);
  font-size: var(--font-size-sm);
  background: white;
  border: 1px solid var(--stroke-glass);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-elevated);
  animation: slide-in 220ms ease-out;
}
@keyframes slide-in {
  from { transform: translateX(16px); opacity: 0; }
  to   { transform: translateX(0);    opacity: 1; }
}
.dot {
  width: 8px; height: 8px;
  border-radius: 50%;
  background: var(--status-done);
  flex-shrink: 0;
  box-shadow: 0 0 10px var(--status-done);
}
.toast.warning .dot { background: var(--priority-med); box-shadow: 0 0 10px var(--priority-med); }
.toast.error .dot   { background: var(--priority-high); box-shadow: 0 0 10px var(--priority-high); }
.toast.info .dot    { background: var(--accent-500); box-shadow: var(--accent-glow); }
.msg { flex: 1; line-height: 1.4; }
.action {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--accent-600);
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-chip);
  transition: background 120ms ease;
}
.action:hover { background: color-mix(in srgb, var(--accent-500) 10%, white); }
.dismiss {
  color: var(--text-muted);
  font-size: var(--font-size-lg);
  line-height: 1;
  padding: 0 var(--space-2);
  transition: color 180ms ease;
}
.dismiss:hover { color: var(--text-primary); }
</style>
