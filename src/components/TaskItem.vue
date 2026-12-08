<script setup>
import { ref, nextTick } from 'vue'

const props = defineProps({
  task: { type: Object, required: true },
})
const emit = defineEmits(['toggle', 'edit', 'delete', 'inline-save'])

const editing = ref(false)
const draft = ref('')

async function startEdit() {
  editing.value = true
  draft.value = props.task.title
  await nextTick()
  const input = document.querySelector(`input.title-edit[data-id="${props.task.id}"]`)
  if (input) { input.focus(); input.select() }
}

function saveEdit() {
  const t = draft.value.trim()
  if (t && t !== props.task.title) emit('inline-save', { id: props.task.id, title: t })
  editing.value = false
}

function cancelEdit() {
  editing.value = false
  draft.value = ''
}
</script>

<template>
  <li class="row" :class="{ 'is-done': task.status === 'done', [`prio-${task.priority}`]: true }">
    <input
      type="checkbox"
      :checked="task.status === 'done'"
      :aria-label="`Mark ${task.title} as ${task.status === 'done' ? 'not done' : 'done'}`"
      @change="emit('toggle', task.id)"
    />
    <div class="body">
      <input
        v-if="editing"
        class="title-edit"
        :data-id="task.id"
        v-model="draft"
        @keydown.enter.prevent="saveEdit"
        @keydown.escape.prevent="cancelEdit"
        @blur="saveEdit"
      />
      <span v-else class="title" @dblclick="startEdit">{{ task.title }}</span>
      <div class="meta">
        <span class="chip" :data-priority="task.priority">{{ task.priority }}</span>
        <span v-if="task.dueDate" class="chip">{{ task.dueDate }}</span>
        <span v-if="task.status === 'in-progress'" class="chip">in progress</span>
      </div>
    </div>
    <div class="actions">
      <button class="icon" aria-label="Edit task" @click="emit('edit', task.id)">Edit</button>
      <button class="icon danger" aria-label="Delete task" @click="emit('delete', task.id)">Delete</button>
    </div>
  </li>
</template>

<style scoped>
.row {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: var(--space-3);
  align-items: center;
  padding: var(--space-3) var(--space-4);
  transition: background 120ms ease, border-color 120ms ease;
}
.row:hover { background: var(--surface-glass-2); }
.is-done .title { text-decoration: line-through; color: var(--text-muted); }

input[type="checkbox"] {
  appearance: none;
  width: 18px; height: 18px;
  border: 1.5px solid var(--stroke-hairline);
  border-radius: 4px;
  cursor: pointer;
  position: relative;
  background: white;
  transition: background 120ms ease, border-color 120ms ease;
}
input[type="checkbox"]:hover { border-color: var(--accent-500); }
input[type="checkbox"]:checked {
  background: var(--accent-500);
  border-color: var(--accent-600);
}
input[type="checkbox"]:checked::after {
  content: '✓';
  color: white;
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 700;
}

.body { display: flex; flex-direction: column; gap: var(--space-1); min-width: 0; }
.title {
  font-size: var(--font-size-md);
  color: var(--text-primary);
  cursor: text;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.title-edit {
  font-size: var(--font-size-md);
  color: var(--text-primary);
  background: white;
  border: 1px solid var(--accent-500);
  border-radius: 6px;
  padding: 2px 6px;
}
.meta { display: flex; gap: var(--space-2); }
.chip[data-priority="low"]    { color: var(--priority-low); border-color: color-mix(in srgb, var(--priority-low) 30%, var(--stroke-glass)); }
.chip[data-priority="medium"] { color: var(--priority-med); border-color: color-mix(in srgb, var(--priority-med) 30%, var(--stroke-glass)); }
.chip[data-priority="high"]   { color: var(--priority-high); border-color: color-mix(in srgb, var(--priority-high) 30%, var(--stroke-glass)); }

.actions { display: flex; gap: var(--space-1); opacity: 0.6; transition: opacity 120ms ease; }
.row:hover .actions, .row:focus-within .actions { opacity: 1; }
.icon {
  min-height: 28px;
  padding: var(--space-1) var(--space-3);
  display: inline-flex; align-items: center;
  color: var(--text-secondary);
  border-radius: 6px;
  font-size: var(--font-size-sm);
  font-weight: 500;
}
.icon:hover { background: var(--stroke-glass); color: var(--text-primary); }
.icon.danger:hover { background: color-mix(in srgb, var(--priority-high) 12%, white); color: var(--priority-high); }
</style>
