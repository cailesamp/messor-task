<script setup>
import { inject, ref, computed, onBeforeUnmount } from 'vue'
import { TASKS_KEY } from '../composables/tasksKey.js'

const store = inject(TASKS_KEY)

const title = ref('')
const description = ref('')
const priority = ref('medium')
const dueDate = ref('')
const justSaved = ref(false)

const canSubmit = computed(() => title.value.trim().length > 0)

let savedTimer = null

function submit() {
  if (!canSubmit.value) return
  store.addTask({
    title: title.value.trim(),
    description: description.value,
    priority: priority.value,
    dueDate: dueDate.value || null,
  })
  title.value = ''
  description.value = ''
  priority.value = 'medium'
  dueDate.value = ''
  justSaved.value = true
  if (savedTimer) clearTimeout(savedTimer)
  savedTimer = setTimeout(() => { justSaved.value = false }, 2000)
}

onBeforeUnmount(() => { if (savedTimer) clearTimeout(savedTimer) })
</script>

<template>
  <form class="task-input glass" @submit.prevent="submit">
    <input
      class="title"
      type="text"
      v-model="title"
      placeholder="What needs doing?"
      aria-label="Task title"
      @keydown.enter.prevent="submit"
    />
    <textarea
      class="desc"
      v-model="description"
      placeholder="Description (optional)"
      aria-label="Task description"
      rows="2"
    ></textarea>
    <div class="meta">
      <label class="field">
        <span>Priority</span>
        <select name="priority" v-model="priority">
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </label>
      <label class="field">
        <span>Due date</span>
        <input type="date" name="dueDate" v-model="dueDate" />
      </label>
      <div class="spacer"></div>
      <span v-if="justSaved" class="saved" role="status" aria-live="polite">Task saved</span>
      <button
        type="submit"
        class="btn-primary"
        :disabled="!canSubmit"
        :aria-disabled="!canSubmit"
        @click.prevent="submit"
      >+ Add</button>
    </div>
  </form>
</template>

<style scoped>
.task-input {
  padding: var(--space-4);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.title {
  width: 100%;
  padding: var(--space-3) var(--space-4);
  font-size: var(--font-size-lg);
  font-weight: 500;
  color: var(--text-primary);
  background: white;
  border: 1px solid var(--stroke-glass);
  border-radius: 8px;
  transition: border-color 120ms ease;
}
.title:focus { border-color: var(--accent-500); }
.title::placeholder { color: var(--text-muted); font-weight: 400; }

.desc {
  width: 100%;
  padding: var(--space-2) var(--space-4);
  font-size: var(--font-size-sm);
  color: var(--text-primary);
  background: white;
  border: 1px solid var(--stroke-glass);
  border-radius: 8px;
  resize: vertical;
  min-height: 48px;
  transition: border-color 120ms ease;
}
.desc:focus { border-color: var(--accent-500); }
.desc::placeholder { color: var(--text-muted); }

.meta {
  display: flex;
  align-items: flex-end;
  gap: var(--space-3);
  flex-wrap: wrap;
}
.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  font-size: var(--font-size-xs);
  color: var(--text-secondary);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  font-weight: 600;
}
.field select,
.field input {
  padding: var(--space-2) var(--space-3);
  background: white;
  border: 1px solid var(--stroke-glass);
  border-radius: 6px;
  color: var(--text-primary);
  font-size: var(--font-size-sm);
  font-weight: 400;
  text-transform: none;
  letter-spacing: normal;
  transition: border-color 120ms ease;
}
.field select:focus, .field input:focus { border-color: var(--accent-500); }

.spacer { flex: 1; }

.btn-primary[disabled] {
  opacity: 0.45;
  cursor: not-allowed;
  box-shadow: none;
}
.btn-primary[disabled]:hover {
  background: var(--accent-500);
  box-shadow: none;
}

.saved {
  font-size: var(--font-size-xs);
  color: var(--status-done);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  font-weight: 600;
}
</style>
