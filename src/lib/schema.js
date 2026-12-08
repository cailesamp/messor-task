import { newId } from './id.js'

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ISO_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

const STATUSES = new Set(['todo', 'in-progress', 'done'])
const PRIORITIES = new Set(['low', 'medium', 'high'])

export function validateTasksFile(data) {
  const errors = []
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, errors: ['root must be an object'] }
  }
  if (!data.meta || typeof data.meta !== 'object') {
    errors.push('meta is required')
  } else {
    if (typeof data.meta.version !== 'string') errors.push('meta.version must be string')
    if (typeof data.meta.lastUpdated !== 'string' || !ISO_DATETIME_RE.test(data.meta.lastUpdated)) {
      errors.push('meta.lastUpdated must be ISO-8601 Zulu')
    }
  }
  if (!Array.isArray(data.tasks)) {
    errors.push('tasks must be an array')
    return { ok: false, errors }
  }

  data.tasks.forEach((t, i) => {
    const where = `tasks[${i}]`
    if (!t || typeof t !== 'object') {
      errors.push(`${where} must be an object`)
      return
    }
    if (typeof t.id !== 'string' || !UUID_RE.test(t.id)) errors.push(`${where}.id must be a UUID`)
    if (typeof t.title !== 'string' || t.title.length === 0) errors.push(`${where}.title required`)
    if (typeof t.description !== 'string') errors.push(`${where}.description must be string`)
    if (!STATUSES.has(t.status)) errors.push(`${where}.status invalid: ${t.status}`)
    if (!PRIORITIES.has(t.priority)) errors.push(`${where}.priority invalid: ${t.priority}`)
    if (t.dueDate !== null && !(typeof t.dueDate === 'string' && ISO_DATE_RE.test(t.dueDate))) {
      errors.push(`${where}.dueDate must be ISO date or null`)
    }
    if (typeof t.createdAt !== 'string' || !ISO_DATETIME_RE.test(t.createdAt)) {
      errors.push(`${where}.createdAt must be ISO-8601 Zulu`)
    }
    if (typeof t.updatedAt !== 'string' || !ISO_DATETIME_RE.test(t.updatedAt)) {
      errors.push(`${where}.updatedAt must be ISO-8601 Zulu`)
    }
  })

  if (errors.length) return { ok: false, errors }
  return { ok: true, data }
}

export function blankTask(fields = {}) {
  const now = new Date().toISOString()
  return {
    id: fields.id ?? newId(),
    title: fields.title ?? '',
    description: fields.description ?? '',
    status: fields.status ?? 'todo',
    priority: fields.priority ?? 'medium',
    dueDate: fields.dueDate ?? null,
    createdAt: fields.createdAt ?? now,
    updatedAt: fields.updatedAt ?? now,
  }
}
