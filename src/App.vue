<script setup>
import { provide, ref, computed, onMounted } from 'vue'
import TaskHeader from './components/TaskHeader.vue'
import TaskInput from './components/TaskInput.vue'
import TaskFilters from './components/TaskFilters.vue'
import TaskList from './components/TaskList.vue'
import TaskEditModal from './components/TaskEditModal.vue'
import NotificationBar from './components/NotificationBar.vue'
import { useTasks } from './composables/useTasks.js'
import { useSupabaseSync } from './composables/useSupabaseSync.js'
import { TASKS_KEY } from './composables/tasksKey.js'

const store = useTasks()
provide(TASKS_KEY, store)

const notifications = ref([])
const pendingUndos = new Map()
let notifSeq = 0
function notify(opts) {
  const id = `n-${++notifSeq}`
  notifications.value = [...notifications.value, { id, ...opts }]
  if (opts.undo) pendingUndos.set(id, opts.undo)
  return id
}
function dismissNotification(id) {
  notifications.value = notifications.value.filter(n => n.id !== id)
  pendingUndos.delete(id)
}
function undoNotification(id) {
  const undo = pendingUndos.get(id)
  if (undo) undo()
  dismissNotification(id)
}

const sync = useSupabaseSync(store, { notify })
onMounted(() => sync.init())

const statusLabel = computed(() => {
  switch (sync.status.value) {
    case 'auth': return 'Signing in…'
    case 'loading': return 'Loading tasks…'
    case 'ready': return 'Synced'
    case 'error': return 'Offline — using cache'
    default: return ''
  }
})

const editingId = ref(null)
const editingTask = ref(null)

function openEdit(id) {
  editingId.value = id
  editingTask.value = store.tasks.value.find(t => t.id === id) ?? null
}
function closeEdit() { editingId.value = null; editingTask.value = null }
function savePatch(patch) {
  if (editingId.value) {
    store.updateTask(editingId.value, patch)
    notify({ message: 'Task updated', kind: 'info' })
  }
  closeEdit()
}

function remove(id) {
  const result = store.deleteTask(id)
  if (!result) return
  notify({
    message: 'Task deleted',
    kind: 'info',
    timeoutMs: 5000,
    undoLabel: 'Undo',
    undo: result.undo,
  })
}

async function onImport() {
  if (store.tasks.value.length > 0) {
    const ok = window.confirm(`This will replace ${store.tasks.value.length} task(s) in Supabase with the imported file. Continue?`)
    if (!ok) return
  }
  const picker = document.createElement('input')
  picker.type = 'file'
  picker.accept = 'application/json,.json'
  picker.onchange = async () => {
    const file = picker.files?.[0]
    if (!file) return
    const text = await file.text()
    const r = await sync.importText(text)
    if (r.ok) notify({ message: `Imported ${store.tasks.value.length} task(s)`, kind: 'info' })
    else notify({ message: r.errors?.[0] || 'Import failed', kind: 'error', timeoutMs: 6000 })
  }
  picker.click()
}
function onExport() {
  const blob = sync.exportBlob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'tasks.json'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
  notify({ message: 'tasks.json downloaded', kind: 'info' })
}
</script>

<template>
  <main class="shell">
    <TaskHeader :statusLabel="statusLabel" @import="onImport" @export="onExport" />
    <section class="capture"><TaskInput /></section>
    <TaskFilters />
    <TaskList @edit="openEdit" @delete="remove" />
    <TaskEditModal :task="editingTask" @save="savePatch" @cancel="closeEdit" />
    <NotificationBar :notifications="notifications" @dismiss="dismissNotification" @undo="undoNotification" />
  </main>
</template>

<style scoped>
.shell {
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--space-6) var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}
.capture { max-width: 720px; }
</style>
