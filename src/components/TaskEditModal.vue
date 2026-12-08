<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  task: { type: Object, default: null },
})
const emit = defineEmits(['save', 'cancel'])

const draft = ref(blankDraft())

function blankDraft() {
  return { title: '', description: '', status: 'todo', priority: 'medium', dueDate: null }
}

watch(() => props.task, (t) => {
  if (t) {
    draft.value = {
      title: t.title,
      description: t.description,
      status: t.status,
      priority: t.priority,
      dueDate: t.dueDate,
    }
  }
}, { immediate: true })

function save() {
  emit('save', { ...draft.value, dueDate: draft.value.dueDate || null })
}
function cancel() { emit('cancel') }
</script>

<template>
  <div
    v-if="task"
    class="modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="modal-title"
    tabindex="-1"
    @keydown.escape.prevent="cancel"
  >
    <div class="backdrop" @click="cancel"></div>
    <form class="panel" @submit.prevent="save">
      <h2 id="modal-title">Edit task</h2>
      <label>
        <span>Title</span>
        <input name="title" v-model="draft.title" required />
      </label>
      <label>
        <span>Description</span>
        <textarea name="description" v-model="draft.description" rows="3"></textarea>
      </label>
      <div class="row">
        <label>
          <span>Status</span>
          <select name="status" v-model="draft.status">
            <option value="todo">To do</option>
            <option value="in-progress">In progress</option>
            <option value="done">Done</option>
          </select>
        </label>
        <label>
          <span>Priority</span>
          <select name="priority" v-model="draft.priority">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
        <label>
          <span>Due date</span>
          <input type="date" name="dueDate" :value="draft.dueDate || ''" @input="draft.dueDate = $event.target.value || null" />
        </label>
      </div>
      <div class="actions">
        <button type="button" class="btn-ghost" @click="cancel">Cancel</button>
        <button type="submit" class="btn-primary" @click.prevent="save">Save</button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.modal {
  position: fixed; inset: 0;
  display: grid; place-items: center;
  z-index: 50;
}
.backdrop {
  position: absolute; inset: 0;
  background: rgba(20, 22, 28, 0.45);
}
.panel {
  position: relative;
  width: min(560px, 92vw);
  padding: var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  background: white;
  border: 1px solid var(--stroke-glass);
  border-radius: var(--radius-card);
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.2);
}
h2 { margin: 0; font-size: var(--font-size-xl); color: var(--text-primary); font-weight: 600; }
label { display: flex; flex-direction: column; gap: var(--space-1); color: var(--text-secondary); font-size: var(--font-size-sm); }
label span { font-weight: 500; }
input, textarea, select {
  padding: var(--space-2) var(--space-3);
  background: white;
  border: 1px solid var(--stroke-glass);
  border-radius: 8px;
  color: var(--text-primary);
  font-size: var(--font-size-md);
  transition: border-color 120ms ease;
}
input:focus, textarea:focus, select:focus { border-color: var(--accent-500); }
textarea { resize: vertical; }
.row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: var(--space-3); }
.actions { display: flex; justify-content: flex-end; gap: var(--space-3); margin-top: var(--space-2); }
</style>
