import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import NotificationBar from '../../src/components/NotificationBar.vue'

describe('NotificationBar', () => {
  it('renders nothing when the list is empty', () => {
    const w = mount(NotificationBar, { props: { notifications: [] } })
    expect(w.find('.bar').exists()).toBe(false)
  })

  it('renders each notification with its message', () => {
    const w = mount(NotificationBar, {
      props: {
        notifications: [
          { id: 'a', message: 'Task deleted' },
          { id: 'b', message: 'Tasks imported' },
        ],
      },
    })
    expect(w.text()).toContain('Task deleted')
    expect(w.text()).toContain('Tasks imported')
    expect(w.findAll('.toast')).toHaveLength(2)
  })

  it('emits dismiss on × click with the id', async () => {
    const w = mount(NotificationBar, {
      props: { notifications: [{ id: 'xyz', message: 'hi' }] },
    })
    await w.get('button.dismiss').trigger('click')
    expect(w.emitted('dismiss')[0]).toEqual(['xyz'])
  })

  it('auto-dismisses after the default timeout', async () => {
    vi.useFakeTimers()
    const w = mount(NotificationBar, {
      props: {
        notifications: [{ id: 'z', message: 'bye' }],
        defaultTimeoutMs: 1500,
      },
    })
    vi.advanceTimersByTime(1600)
    await nextTick()
    expect(w.emitted('dismiss')[0]).toEqual(['z'])
    vi.useRealTimers()
  })

  it('respects per-notification timeoutMs override', async () => {
    vi.useFakeTimers()
    const w = mount(NotificationBar, {
      props: {
        notifications: [{ id: 'q', message: 'quick', timeoutMs: 500 }],
        defaultTimeoutMs: 5000,
      },
    })
    vi.advanceTimersByTime(600)
    await nextTick()
    expect(w.emitted('dismiss')[0]).toEqual(['q'])
    vi.useRealTimers()
  })

  it('renders an Undo action when undoLabel is set, emits undo with the id', async () => {
    const w = mount(NotificationBar, {
      props: {
        notifications: [{ id: 'u1', message: 'Task deleted', undoLabel: 'Undo' }],
        defaultTimeoutMs: 50000,
      },
    })
    const btn = w.get('button.action')
    expect(btn.text()).toBe('Undo')
    await btn.trigger('click')
    expect(w.emitted('undo')[0]).toEqual(['u1'])
  })
})
