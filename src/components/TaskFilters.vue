<script setup>
import { inject } from 'vue'
import { TASKS_KEY } from '../composables/tasksKey.js'

const store = inject(TASKS_KEY)
const filters = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'done', label: 'Done' },
]
const sorts = [
  { key: 'created-desc', label: 'Newest first' },
  { key: 'created-asc',  label: 'Oldest first' },
  { key: 'due-asc',      label: 'Due date' },
  { key: 'priority-desc',label: 'Priority' },
]
</script>

<template>
  <div class="filters">
    <div class="tabs" role="tablist" aria-label="Filter tasks">
      <button
        v-for="f in filters"
        :key="f.key"
        role="tab"
        :data-filter="f.key"
        :aria-selected="store.filter.value === f.key"
        :class="{ active: store.filter.value === f.key }"
        @click="store.filter.value = f.key"
      >
        {{ f.label }}
      </button>
    </div>
    <div class="right">
      <label class="search">
        <span class="sr-only">Search tasks</span>
        <input
          type="search"
          placeholder="Search tasks…"
          :value="store.search.value"
          @input="store.search.value = $event.target.value"
        />
      </label>
      <label class="sort">
        <span class="sr-only">Sort tasks by</span>
        <select
          :value="store.sort.value"
          @change="store.sort.value = $event.target.value"
          aria-label="Sort tasks by"
        >
          <option v-for="s in sorts" :key="s.key" :value="s.key">{{ s.label }}</option>
        </select>
      </label>
    </div>
  </div>
</template>

<style scoped>
.filters {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  justify-content: space-between;
  flex-wrap: wrap;
}
.tabs {
  display: inline-flex;
  padding: 3px;
  background: var(--surface-glass-2);
  border: 1px solid var(--stroke-glass);
  border-radius: var(--radius-chip);
  gap: 2px;
}
.tabs button {
  padding: var(--space-2) var(--space-4);
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
  border-radius: var(--radius-chip);
  transition: color 120ms ease, background 120ms ease;
}
.tabs button:hover { color: var(--text-primary); }
.tabs button.active {
  color: var(--text-primary);
  background: white;
  box-shadow: var(--shadow-card);
}
.right { display: flex; gap: var(--space-2); align-items: center; flex: 1; justify-content: flex-end; min-width: 240px; }
.search {
  flex: 1;
  max-width: 280px;
  padding: var(--space-2) var(--space-4);
  background: white;
  border: 1px solid var(--stroke-glass);
  border-radius: var(--radius-chip);
  transition: border-color 120ms ease;
}
.search:focus-within { border-color: var(--accent-500); }
.search input {
  width: 100%;
  background: transparent;
  color: var(--text-primary);
  font-size: var(--font-size-sm);
}
.search input::placeholder { color: var(--text-muted); }
.sort select {
  padding: var(--space-2) var(--space-3);
  background: white;
  border: 1px solid var(--stroke-glass);
  border-radius: var(--radius-chip);
  color: var(--text-primary);
  font-size: var(--font-size-sm);
  cursor: pointer;
}
.sort select:hover { border-color: var(--stroke-hairline); }
</style>
