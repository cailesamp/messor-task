<script setup>
defineProps({
  statusLabel: { type: String, default: '' },
})
defineEmits(['import', 'export'])
</script>

<template>
  <header class="top">
    <nav class="nav glass-2">
      <div class="brand">Taskflow</div>
      <div class="actions">
        <span v-if="statusLabel" class="status" :data-status="statusLabel">{{ statusLabel }}</span>
        <button class="btn-ghost" @click="$emit('import')" aria-label="Import JSON">Import</button>
        <button class="btn-ghost" @click="$emit('export')" aria-label="Export JSON">Export</button>
      </div>
    </nav>
    <div class="greeting">
      <h1>My Tasks</h1>
    </div>
  </header>
</template>

<style scoped>
.top { display: flex; flex-direction: column; gap: var(--space-6); }
.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-3) var(--space-5);
  gap: var(--space-5);
}
.brand { font-size: var(--font-size-lg); font-weight: 700; color: var(--text-primary); letter-spacing: -0.01em; }
.actions { display: flex; gap: var(--space-2); align-items: center; }
.status { font-size: var(--font-size-xs); color: var(--text-muted); letter-spacing: 0.06em; text-transform: uppercase; }
.greeting { display: flex; flex-direction: column; gap: var(--space-1); }
.greeting h1 { font-size: var(--font-size-2xl); font-weight: 700; margin: 0; color: var(--text-primary); letter-spacing: -0.02em; }
.eyebrow { margin: 0; color: var(--text-muted); font-size: var(--font-size-xs); letter-spacing: 0.16em; font-weight: 600; }
</style>
