import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import TaskInput from '../../src/components/TaskInput.vue'
import { useTasks } from '../../src/composables/useTasks.js'
import { TASKS_KEY } from '../../src/composables/tasksKey.js'

function mountWithStore(store = useTasks()) {
  const wrapper = mount(TaskInput, {
    global: { provide: { [TASKS_KEY]: store } },
  })
  return { wrapper, store }
}

describe('TaskInput', () => {
  it('submits on Enter and clears', async () => {
    const { wrapper, store } = mountWithStore()
    const input = wrapper.get('input[type="text"]')
    await input.setValue('Buy milk')
    await input.trigger('keydown.enter')
    expect(store.tasks.value.map(t => t.title)).toEqual(['Buy milk'])
    expect(input.element.value).toBe('')
  })

  it('submits on button click', async () => {
    const { wrapper, store } = mountWithStore()
    await wrapper.get('input[type="text"]').setValue('Call plumber')
    await wrapper.get('button[type="submit"]').trigger('click')
    expect(store.tasks.value).toHaveLength(1)
  })

  it('does not submit when title is blank', async () => {
    const { wrapper, store } = mountWithStore()
    await wrapper.get('input[type="text"]').setValue('   ')
    await wrapper.get('button[type="submit"]').trigger('click')
    expect(store.tasks.value).toHaveLength(0)
  })

  it('always shows the description, priority, and due-date fields (no progressive disclosure)', () => {
    const { wrapper } = mountWithStore()
    expect(wrapper.find('textarea').exists()).toBe(true)
    expect(wrapper.find('select[name="priority"]').exists()).toBe(true)
    expect(wrapper.find('input[name="dueDate"]').exists()).toBe(true)
  })

  it('submits with description, priority, and due date filled in', async () => {
    const { wrapper, store } = mountWithStore()
    await wrapper.get('input[type="text"]').setValue('x')
    await wrapper.get('textarea').setValue('detail here')
    await wrapper.get('select[name="priority"]').setValue('high')
    await wrapper.get('input[name="dueDate"]').setValue('2026-12-20')
    await wrapper.get('button[type="submit"]').trigger('click')
    const t = store.tasks.value[0]
    expect(t.title).toBe('x')
    expect(t.description).toBe('detail here')
    expect(t.priority).toBe('high')
    expect(t.dueDate).toBe('2026-12-20')
  })

  it('disables the Add button while title is empty or whitespace', async () => {
    const { wrapper } = mountWithStore()
    const submit = wrapper.get('button[type="submit"]')
    expect(submit.attributes('disabled')).toBeDefined()
    await wrapper.get('input[type="text"]').setValue('something')
    expect(submit.attributes('disabled')).toBeUndefined()
    await wrapper.get('input[type="text"]').setValue('   ')
    expect(submit.attributes('disabled')).toBeDefined()
  })

  it('shows "Task saved" confirmation after adding and clears after 2s', async () => {
    vi.useFakeTimers()
    const { wrapper } = mountWithStore()
    await wrapper.get('input[type="text"]').setValue('x')
    await wrapper.get('button[type="submit"]').trigger('click')
    expect(wrapper.text()).toContain('Task saved')
    vi.advanceTimersByTime(2100)
    await nextTick()
    expect(wrapper.text()).not.toContain('Task saved')
    vi.useRealTimers()
  })
})
