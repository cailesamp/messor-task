import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import TaskEditModal from '../../src/components/TaskEditModal.vue'

const sample = {
  id: 't1',
  title: 'Buy milk',
  description: '',
  status: 'todo',
  priority: 'medium',
  dueDate: null,
  createdAt: '2026-12-07T10:00:00Z',
  updatedAt: '2026-12-07T10:00:00Z',
}

describe('TaskEditModal', () => {
  it('hides when task is null', () => {
    const w = mount(TaskEditModal, { props: { task: null } })
    expect(w.find('.modal').exists()).toBe(false)
  })

  it('prefills fields from task', () => {
    const w = mount(TaskEditModal, { props: { task: sample } })
    expect(w.get('input[name="title"]').element.value).toBe('Buy milk')
  })

  it('emits save with changed fields', async () => {
    const w = mount(TaskEditModal, { props: { task: sample } })
    await w.get('input[name="title"]').setValue('Buy oat milk')
    await w.get('select[name="status"]').setValue('in-progress')
    await w.get('form').trigger('submit.prevent')
    const patch = w.emitted('save')[0][0]
    expect(patch).toEqual({
      title: 'Buy oat milk',
      description: '',
      status: 'in-progress',
      priority: 'medium',
      dueDate: null,
    })
  })

  it('emits cancel on Esc and discards edits', async () => {
    const w = mount(TaskEditModal, { props: { task: sample } })
    await w.get('input[name="title"]').setValue('dirty')
    await w.trigger('keydown.escape')
    expect(w.emitted('cancel')).toBeTruthy()
    expect(w.emitted('save')).toBeUndefined()
  })

  it('emits cancel on backdrop click', async () => {
    const w = mount(TaskEditModal, { props: { task: sample } })
    await w.get('.backdrop').trigger('click')
    expect(w.emitted('cancel')).toBeTruthy()
  })
})
