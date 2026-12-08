import { describe, it, expect } from 'vitest'
import { validateTasksFile, blankTask } from '../../src/lib/schema.js'

const validFile = {
  meta: { version: '1.0.0', lastUpdated: '2026-12-07T14:30:00Z' },
  tasks: [
    {
      id: '550e8400-e29b-41d4-a716-446655440000',
      title: 'Configure backup',
      description: 'Nightly dumps',
      status: 'in-progress',
      priority: 'high',
      dueDate: '2026-12-10',
      createdAt: '2026-12-07T10:00:00Z',
      updatedAt: '2026-12-07T12:15:00Z',
    },
  ],
}

describe('validateTasksFile', () => {
  it('accepts a valid file', () => {
    const r = validateTasksFile(validFile)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.data.tasks).toHaveLength(1)
  })

  it('rejects non-object top level', () => {
    const r = validateTasksFile(null)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors[0]).toMatch(/object/i)
  })

  it('rejects missing tasks array', () => {
    const r = validateTasksFile({ meta: validFile.meta })
    expect(r.ok).toBe(false)
  })

  it('rejects unknown status', () => {
    const bad = structuredClone(validFile)
    bad.tasks[0].status = 'archived'
    const r = validateTasksFile(bad)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors.join(' ')).toMatch(/status/)
  })

  it('rejects unknown priority', () => {
    const bad = structuredClone(validFile)
    bad.tasks[0].priority = 'urgent'
    const r = validateTasksFile(bad)
    expect(r.ok).toBe(false)
  })

  it('rejects malformed id', () => {
    const bad = structuredClone(validFile)
    bad.tasks[0].id = 'not-a-uuid'
    const r = validateTasksFile(bad)
    expect(r.ok).toBe(false)
  })

  it('allows dueDate null', () => {
    const ok = structuredClone(validFile)
    ok.tasks[0].dueDate = null
    expect(validateTasksFile(ok).ok).toBe(true)
  })
})

describe('blankTask', () => {
  it('fills defaults', () => {
    const t = blankTask({ title: 'Buy milk' })
    expect(t.title).toBe('Buy milk')
    expect(t.status).toBe('todo')
    expect(t.priority).toBe('medium')
    expect(t.description).toBe('')
    expect(t.dueDate).toBeNull()
    expect(t.id).toMatch(/^[0-9a-f-]{36}$/)
    expect(t.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(t.updatedAt).toBe(t.createdAt)
  })

  it('accepts overrides', () => {
    const t = blankTask({ title: 'x', priority: 'high', status: 'in-progress' })
    expect(t.priority).toBe('high')
    expect(t.status).toBe('in-progress')
  })
})
