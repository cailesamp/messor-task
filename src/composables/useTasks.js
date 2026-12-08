import { ref, computed } from 'vue'
import { blankTask, validateTasksFile } from '../lib/schema.js'

export function useTasks() {
  const tasks = ref([])
  const filter = ref('all')
  const search = ref('')
  const sort = ref('created-desc')

  const PRIORITY_RANK = { high: 3, medium: 2, low: 1 }

  function _touch(t) {
    t.updatedAt = new Date().toISOString()
  }

  function addTask(fields) {
    const title = (fields?.title ?? '').trim()
    if (!title) throw new Error('title is required')
    const t = blankTask({ ...fields, title })
    tasks.value.push(t)
    return t
  }

  function updateTask(id, patch) {
    const i = tasks.value.findIndex(t => t.id === id)
    if (i === -1) return null
    const merged = { ...tasks.value[i], ...patch }
    _touch(merged)
    tasks.value.splice(i, 1, merged)
    return merged
  }

  function toggleDone(id) {
    const i = tasks.value.findIndex(t => t.id === id)
    if (i === -1) return null
    const current = tasks.value[i]
    const next = current.status === 'done' ? 'todo' : 'done'
    return updateTask(id, { status: next })
  }

  function deleteTask(id) {
    const i = tasks.value.findIndex(t => t.id === id)
    if (i === -1) return null
    const [removed] = tasks.value.splice(i, 1)
    return {
      undo() {
        tasks.value.splice(i, 0, removed)
      },
    }
  }

  function clearCompleted() {
    const removed = []
    tasks.value = tasks.value.filter((t, i) => {
      if (t.status === 'done') {
        removed.push({ index: i, task: t })
        return false
      }
      return true
    })
    return {
      count: removed.length,
      undo() {
        for (const { index, task } of removed) {
          tasks.value.splice(index, 0, task)
        }
      },
    }
  }

  const visible = computed(() => {
    const q = search.value.trim().toLowerCase()
    const filtered = tasks.value.filter(t => {
      if (filter.value === 'active' && t.status === 'done') return false
      if (filter.value === 'done' && t.status !== 'done') return false
      if (!q) return true
      return (
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      )
    })
    const sorted = filtered.slice()
    switch (sort.value) {
      case 'created-asc':
        sorted.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        break
      case 'due-asc':
        sorted.sort((a, b) => {
          if (a.dueDate === b.dueDate) return b.createdAt.localeCompare(a.createdAt)
          if (a.dueDate === null) return 1
          if (b.dueDate === null) return -1
          return a.dueDate.localeCompare(b.dueDate)
        })
        break
      case 'priority-desc':
        sorted.sort((a, b) => {
          const d = PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]
          return d !== 0 ? d : b.createdAt.localeCompare(a.createdAt)
        })
        break
      case 'created-desc':
      default:
        sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    }
    return sorted
  })

  function hydrate(data) {
    tasks.value = data.tasks.slice()
  }

  function importJson(json) {
    let parsed
    try {
      parsed = JSON.parse(json)
    } catch (e) {
      return { ok: false, errors: [`invalid JSON: ${e.message}`] }
    }
    const v = validateTasksFile(parsed)
    if (!v.ok) return v
    hydrate(v.data)
    return { ok: true }
  }

  function exportJson() {
    const payload = {
      meta: { version: '1.0.0', lastUpdated: new Date().toISOString() },
      tasks: tasks.value,
    }
    return JSON.stringify(payload, null, 2)
  }

  return {
    tasks,
    filter,
    search,
    sort,
    visible,
    addTask,
    updateTask,
    toggleDone,
    deleteTask,
    clearCompleted,
    importJson,
    exportJson,
    hydrate,
  }
}
