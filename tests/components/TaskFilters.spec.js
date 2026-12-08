import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import TaskFilters from '../../src/components/TaskFilters.vue'
import { useTasks } from '../../src/composables/useTasks.js'
import { TASKS_KEY } from '../../src/composables/tasksKey.js'

function mountWithStore(store = useTasks()) {
  return {
    store,
    wrapper: mount(TaskFilters, {
      global: { provide: { [TASKS_KEY]: store } },
    }),
  }
}

describe('TaskFilters', () => {
  it('shows three filter buttons', () => {
    const { wrapper } = mountWithStore()
    expect(wrapper.findAll('button[role="tab"]')).toHaveLength(3)
  })

  it('switches filter on click', async () => {
    const { store, wrapper } = mountWithStore()
    await wrapper.get('button[data-filter="done"]').trigger('click')
    expect(store.filter.value).toBe('done')
  })

  it('types into search box', async () => {
    const { store, wrapper } = mountWithStore()
    await wrapper.get('input[type="search"]').setValue('milk')
    expect(store.search.value).toBe('milk')
  })
})
