import { ref, watch } from 'vue'
import { supabase, ensureAnonymousSession } from '../lib/supabase.js'
import { validateTasksFile } from '../lib/schema.js'

const CACHE_KEY = 'taskflow:v1'
const DEBOUNCE_MS = 300

function fromRow(r) {
  return {
    id: r.id,
    title: r.title,
    description: r.description ?? '',
    status: r.status,
    priority: r.priority,
    dueDate: r.due_date,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }
}

function toRow(t, userId) {
  return {
    id: t.id,
    user_id: userId,
    title: t.title,
    description: t.description ?? '',
    status: t.status,
    priority: t.priority,
    due_date: t.dueDate,
    created_at: t.createdAt,
    updated_at: t.updatedAt,
  }
}

export function useSupabaseSync(store, { notify } = {}) {
  const status = ref('idle')
  const userId = ref(null)
  const errorMessage = ref(null)
  const lastSyncedAt = ref(null)

  let cacheTimer = null
  function scheduleCacheWrite() {
    if (cacheTimer) clearTimeout(cacheTimer)
    cacheTimer = setTimeout(writeCacheNow, DEBOUNCE_MS)
  }
  function writeCacheNow() {
    try { localStorage.setItem(CACHE_KEY, store.exportJson()) } catch { /* quota or private mode */ }
  }

  function hydrateFromCache() {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return
    try {
      const parsed = JSON.parse(raw)
      const v = validateTasksFile(parsed)
      if (v.ok) store.hydrate(v.data)
    } catch { /* corrupt cache; ignore */ }
  }

  function _reportError(step, err) {
    errorMessage.value = err?.message || String(err)
    status.value = 'error'
    notify?.({ message: `Sync failed (${step}): ${errorMessage.value}`, kind: 'error', timeoutMs: 7000 })
  }

  async function fetchAllFromServer() {
    const { data, error } = await supabase
      .from('tasks')
      .select('id,title,description,status,priority,due_date,created_at,updated_at')
      .order('created_at', { ascending: false })
    if (error) throw error
    return data.map(fromRow)
  }

  async function init() {
    hydrateFromCache()
    status.value = 'auth'
    try {
      const session = await ensureAnonymousSession()
      userId.value = session.user.id
    } catch (e) { _reportError('auth', e); return }

    status.value = 'loading'
    try {
      const serverTasks = await fetchAllFromServer()
      store.hydrate({ tasks: serverTasks })
      writeCacheNow()
      lastSyncedAt.value = new Date().toISOString()
      status.value = 'ready'
    } catch (e) { _reportError('fetch', e); return }

    _installMutationHooks()
  }

  function _installMutationHooks() {
    const origAdd = store.addTask
    const origUpdate = store.updateTask
    const origToggle = store.toggleDone
    const origDelete = store.deleteTask
    const origClearCompleted = store.clearCompleted

    store.addTask = (fields) => {
      const t = origAdd(fields)
      scheduleCacheWrite()
      supabase.from('tasks').insert(toRow(t, userId.value)).then(({ error }) => {
        if (error) _reportError('insert', error)
      })
      return t
    }

    store.updateTask = (id, patch) => {
      const t = origUpdate(id, patch)
      if (!t) return null
      scheduleCacheWrite()
      const row = {}
      if ('title' in patch) row.title = t.title
      if ('description' in patch) row.description = t.description
      if ('status' in patch) row.status = t.status
      if ('priority' in patch) row.priority = t.priority
      if ('dueDate' in patch) row.due_date = t.dueDate
      row.updated_at = t.updatedAt
      supabase.from('tasks').update(row).eq('id', id).then(({ error }) => {
        if (error) _reportError('update', error)
      })
      return t
    }

    store.toggleDone = (id) => {
      const t = origToggle(id)
      if (!t) return null
      scheduleCacheWrite()
      supabase.from('tasks').update({ status: t.status, updated_at: t.updatedAt }).eq('id', id).then(({ error }) => {
        if (error) _reportError('update', error)
      })
      return t
    }

    store.deleteTask = (id) => {
      const result = origDelete(id)
      if (!result) return null
      scheduleCacheWrite()
      const serverPromise = supabase.from('tasks').delete().eq('id', id).then(({ error }) => {
        if (error) _reportError('delete', error)
      })
      const origUndo = result.undo
      result.undo = () => {
        origUndo()
        scheduleCacheWrite()
        const restored = store.tasks.value.find(t => t.id === id)
        if (restored) {
          serverPromise.finally(() => {
            supabase.from('tasks').insert(toRow(restored, userId.value)).then(({ error }) => {
              if (error) _reportError('undo-delete', error)
            })
          })
        }
      }
      return result
    }

    store.clearCompleted = () => {
      const result = origClearCompleted()
      scheduleCacheWrite()
      supabase.from('tasks').delete().eq('user_id', userId.value).eq('status', 'done').then(({ error }) => {
        if (error) _reportError('clear-completed', error)
      })
      return result
    }

    watch(() => [store.tasks.value.length], scheduleCacheWrite)
  }

  async function importText(text) {
    let parsed
    try { parsed = JSON.parse(text) } catch (e) { return { ok: false, errors: [`invalid JSON: ${e.message}`] } }
    const v = validateTasksFile(parsed)
    if (!v.ok) return v
    const newTasks = v.data.tasks

    const { error: delErr } = await supabase.from('tasks').delete().eq('user_id', userId.value)
    if (delErr) { _reportError('import-delete', delErr); return { ok: false, errors: [delErr.message] } }

    if (newTasks.length > 0) {
      const rows = newTasks.map(t => toRow(t, userId.value))
      const { error: insErr } = await supabase.from('tasks').insert(rows)
      if (insErr) { _reportError('import-insert', insErr); return { ok: false, errors: [insErr.message] } }
    }

    store.hydrate({ tasks: newTasks })
    writeCacheNow()
    return { ok: true }
  }

  function exportBlob() {
    return new Blob([store.exportJson()], { type: 'application/json' })
  }

  return {
    status,
    userId,
    errorMessage,
    lastSyncedAt,
    init,
    importText,
    exportBlob,
  }
}
