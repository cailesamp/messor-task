import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import TaskItem from '../../src/components/TaskItem.vue'

const sampleTask = {
  id: 't1',
  title: 'Buy milk',
  description: '',
  status: 'todo',
  priority: 'high',
  dueDate: '2026-12-10',
  createdAt: '2026-12-07T10:00:00Z',
  updatedAt: '2026-12-07T10:00:00Z',
}

describe('TaskItem', () => {
  it('renders title, priority chip, due date', () => {
    const w = mount(TaskItem, { props: { task: sampleTask } })
    expect(w.text()).toContain('Buy milk')
    expect(w.text()).toContain('high')
    expect(w.text()).toContain('2026-12-10')
  })

  it('emits toggle on checkbox click', async () => {
    const w = mount(TaskItem, { props: { task: sampleTask } })
    await w.get('input[type="checkbox"]').trigger('change')
    expect(w.emitted('toggle')[0]).toEqual(['t1'])
  })

  it('emits delete immediately on delete button click (optimistic — undo lives at the toast)', async () => {
    const w = mount(TaskItem, { props: { task: sampleTask } })
    await w.get('button[aria-label="Delete task"]').trigger('click')
    expect(w.emitted('delete')[0]).toEqual(['t1'])
  })

  it('emits edit on edit button click', async () => {
    const w = mount(TaskItem, { props: { task: sampleTask } })
    await w.get('button[aria-label="Edit task"]').trigger('click')
    expect(w.emitted('edit')[0]).toEqual(['t1'])
  })

  it('inline-edits title on double-click and saves on Enter', async () => {
    const w = mount(TaskItem, { props: { task: sampleTask } })
    await w.get('.title').trigger('dblclick')
    const edit = w.get('input.title-edit')
    await edit.setValue('New title')
    await edit.trigger('keydown.enter')
    expect(w.emitted('inline-save')[0]).toEqual([{ id: 't1', title: 'New title' }])
  })

  it('cancels inline edit on Escape', async () => {
    const w = mount(TaskItem, { props: { task: sampleTask } })
    await w.get('.title').trigger('dblclick')
    const edit = w.get('input.title-edit')
    await edit.setValue('New title')
    await edit.trigger('keydown.escape')
    expect(w.emitted('inline-save')).toBeUndefined()
    expect(w.find('input.title-edit').exists()).toBe(false)
  })

  it('renders done status with strikethrough class', () => {
    const w = mount(TaskItem, { props: { task: { ...sampleTask, status: 'done' } } })
    expect(w.get('.row').classes()).toContain('is-done')
  })
})
