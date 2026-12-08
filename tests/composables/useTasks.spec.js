import { describe, it, expect, beforeEach } from 'vitest'
import { useTasks } from '../../src/composables/useTasks.js'

describe('useTasks', () => {
  let s
  beforeEach(() => { s = useTasks() })

  describe('addTask', () => {
    it('appends a new task and returns it', () => {
      const t = s.addTask({ title: 'Buy milk' })
      expect(s.tasks.value).toHaveLength(1)
      expect(s.tasks.value[0].id).toBe(t.id)
      expect(t.status).toBe('todo')
    })

    it('throws on empty title', () => {
      expect(() => s.addTask({ title: '' })).toThrow()
      expect(() => s.addTask({ title: '   ' })).toThrow()
    })

    it('trims the title', () => {
      const t = s.addTask({ title: '  hello  ' })
      expect(t.title).toBe('hello')
    })
  })

  describe('updateTask', () => {
    it('merges patch and bumps updatedAt', async () => {
      const t = s.addTask({ title: 'x' })
      const before = t.updatedAt
      await new Promise(r => setTimeout(r, 5))
      const u = s.updateTask(t.id, { title: 'y', priority: 'high' })
      expect(u.title).toBe('y')
      expect(u.priority).toBe('high')
      expect(u.updatedAt).not.toBe(before)
    })

    it('returns null for missing id', () => {
      expect(s.updateTask('nope', { title: 'y' })).toBeNull()
    })
  })

  describe('toggleDone', () => {
    it('flips todo -> done -> todo', () => {
      const t = s.addTask({ title: 'x' })
      s.toggleDone(t.id)
      expect(s.tasks.value[0].status).toBe('done')
      s.toggleDone(t.id)
      expect(s.tasks.value[0].status).toBe('todo')
    })

    it('from in-progress goes to done', () => {
      const t = s.addTask({ title: 'x', status: 'in-progress' })
      s.toggleDone(t.id)
      expect(s.tasks.value[0].status).toBe('done')
    })
  })

  describe('deleteTask + undo', () => {
    it('removes the task and restores on undo at the same index', () => {
      s.addTask({ title: 'a' })
      const b = s.addTask({ title: 'b' })
      s.addTask({ title: 'c' })
      const { undo } = s.deleteTask(b.id)
      expect(s.tasks.value.map(t => t.title)).toEqual(['a', 'c'])
      undo()
      expect(s.tasks.value.map(t => t.title)).toEqual(['a', 'b', 'c'])
    })

    it('returns null if id missing', () => {
      expect(s.deleteTask('nope')).toBeNull()
    })
  })

  describe('clearCompleted', () => {
    it('removes done tasks and undo restores them', () => {
      s.addTask({ title: 'a' })
      const b = s.addTask({ title: 'b' }); s.toggleDone(b.id)
      const c = s.addTask({ title: 'c' }); s.toggleDone(c.id)
      s.addTask({ title: 'd' })
      const { count, undo } = s.clearCompleted()
      expect(count).toBe(2)
      expect(s.tasks.value.map(t => t.title)).toEqual(['a', 'd'])
      undo()
      expect(s.tasks.value.map(t => t.title)).toEqual(['a', 'b', 'c', 'd'])
    })

    it('reports zero when nothing is done', () => {
      s.addTask({ title: 'a' })
      expect(s.clearCompleted().count).toBe(0)
    })
  })

  describe('visible (filter + search)', () => {
    it('filter=active hides done', () => {
      s.addTask({ title: 'a' })
      const b = s.addTask({ title: 'b' }); s.toggleDone(b.id)
      s.filter.value = 'active'
      expect(s.visible.value.map(t => t.title)).toEqual(['a'])
    })

    it('filter=done shows only done', () => {
      s.addTask({ title: 'a' })
      const b = s.addTask({ title: 'b' }); s.toggleDone(b.id)
      s.filter.value = 'done'
      expect(s.visible.value.map(t => t.title)).toEqual(['b'])
    })

    it('search matches title case-insensitively', () => {
      s.addTask({ title: 'Buy Milk' })
      s.addTask({ title: 'Call plumber' })
      s.search.value = 'milk'
      expect(s.visible.value.map(t => t.title)).toEqual(['Buy Milk'])
    })

    it('search also matches description', () => {
      s.addTask({ title: 'a', description: 'important dairy run' })
      s.search.value = 'dairy'
      expect(s.visible.value).toHaveLength(1)
    })
  })

  describe('sort', () => {
    it('defaults to created-desc (newest first)', async () => {
      s.addTask({ title: 'first' })
      await new Promise(r => setTimeout(r, 5))
      s.addTask({ title: 'second' })
      await new Promise(r => setTimeout(r, 5))
      s.addTask({ title: 'third' })
      expect(s.visible.value.map(t => t.title)).toEqual(['third', 'second', 'first'])
    })

    it('created-asc reverses to oldest first', async () => {
      s.addTask({ title: 'a' })
      await new Promise(r => setTimeout(r, 5))
      s.addTask({ title: 'b' })
      s.sort.value = 'created-asc'
      expect(s.visible.value.map(t => t.title)).toEqual(['a', 'b'])
    })

    it('due-asc orders by due date, nulls last', () => {
      s.addTask({ title: 'later', dueDate: '2026-12-20' })
      s.addTask({ title: 'none', dueDate: null })
      s.addTask({ title: 'sooner', dueDate: '2026-12-10' })
      s.sort.value = 'due-asc'
      expect(s.visible.value.map(t => t.title)).toEqual(['sooner', 'later', 'none'])
    })

    it('priority-desc orders high > medium > low', () => {
      s.addTask({ title: 'med', priority: 'medium' })
      s.addTask({ title: 'lo', priority: 'low' })
      s.addTask({ title: 'hi', priority: 'high' })
      s.sort.value = 'priority-desc'
      expect(s.visible.value.map(t => t.title)).toEqual(['hi', 'med', 'lo'])
    })
  })

  describe('importJson / exportJson', () => {
    it('exportJson then importJson round-trips', () => {
      s.addTask({ title: 'a' })
      s.addTask({ title: 'b' })
      const json = s.exportJson()
      const s2 = useTasks()
      const r = s2.importJson(json)
      expect(r.ok).toBe(true)
      expect(s2.tasks.value.map(t => t.title)).toEqual(['a', 'b'])
    })

    it('rejects invalid JSON', () => {
      const r = s.importJson('{not json')
      expect(r.ok).toBe(false)
    })

    it('rejects schema-invalid JSON', () => {
      const r = s.importJson('{"meta":{"version":"1.0.0","lastUpdated":"2026-12-07T00:00:00Z"},"tasks":[{"id":"x","title":"a"}]}')
      expect(r.ok).toBe(false)
      expect(r.errors.length).toBeGreaterThan(0)
    })
  })
})
