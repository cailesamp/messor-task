<script setup>
import { inject } from 'vue'
import TaskItem from './TaskItem.vue'
import { TASKS_KEY } from '../composables/tasksKey.js'

const store = inject(TASKS_KEY)
const emit = defineEmits(['edit', 'delete'])

function onInlineSave({ id, title }) {
  store.updateTask(id, { title })
}
function onToggle(id) {
  store.toggleDone(id)
}
</script>

<template>
  <section class="list-wrap glass-2">
    <header class="list-header">
      <h2>Active tasks</h2>
      <span class="count">{{ store.visible.value.length }} shown</span>
    </header>
    <ul v-if="store.visible.value.length" class="list">
      <TaskItem
        v-for="t in store.visible.value"
        :key="t.id"
        :task="t"
        @toggle="onToggle"
        @edit="emit('edit', $event)"
        @delete="emit('delete', $event)"
        @inline-save="onInlineSave"
      />
    </ul>
    <div v-else class="empty">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="4" y="5" width="16" height="15" rx="2"/>
        <path d="M8 2v4M16 2v4M4 10h16M9 15l2 2 4-4"/>
      </svg>
      <p v-if="store.tasks.value.length === 0">No tasks yet. Add one above to get started.</p>
      <p v-else>No tasks match the current filter.</p>
    </div>
  </section>
</template>

<style scoped>
.list-wrap {
  padding: 0;
  display: flex;
  flex-direction: column;
  background: white;
  border: 1px solid var(--stroke-glass);
  border-radius: var(--radius-card);
  overflow: hidden;
}
.list-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--stroke-glass);
  background: var(--surface-glass-2);
}
.list-header h2 {
  font-size: var(--font-size-md);
  font-weight: 600;
  margin: 0;
  color: var(--text-primary);
}
.count { color: var(--text-secondary); font-size: var(--font-size-sm); }
.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
}
.list > :deep(.row:not(:last-child)) {
  border-bottom: 1px solid var(--stroke-glass);
}
.empty {
  padding: var(--space-7) var(--space-4);
  text-align: center;
  color: var(--text-secondary);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
}
.empty svg { color: var(--text-muted); }
</style>
