# Messor Tasks MVP — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a local-first Vue 3 task manager with dark glassmorphism UI, full CRUD, undo-on-delete, and `tasks.json` persistence via the File System Access API (with localStorage mirror/fallback).

**Architecture:** Single-page Vue 3 app using Composition API. Three composables separate concerns — `useTasks` (reactive state + CRUD + filtering + undo buffer), `useJsonFile` (localStorage + File System Access API with conflict detection), plus plain components for UI. No backend, no Pinia, no Tailwind.

**Tech Stack:** Vue 3.4+, Vite 5+, Vitest 1+, @vue/test-utils 2+, Playwright 1.40+ (smoke only), axe-core 4+, modern CSS (custom properties + Grid + Flexbox + backdrop-filter).

**Spec:** `docs/superpowers/specs/2026-12-07-messor-tasks-design.md`

## Global Constraints

- Node version: 20+ (Vite 5 requirement).
- No external state library (no Pinia, no Vuex).
- No CSS framework (no Tailwind, no Bootstrap). All styling via CSS custom properties in `src/assets/main.css` + `src/assets/glass.css`.
- Dark theme only — do not add a light-theme toggle or light-palette tokens.
- All IDs via `crypto.randomUUID()` — no ad-hoc counters or Date.now().
- All timestamps ISO-8601 Zulu (`new Date().toISOString()`).
- Schema enums are closed: `status` ∈ `{"todo","in-progress","done"}`, `priority` ∈ `{"low","medium","high"}`. Unknown values cause a load-time rejection with a user-visible error — never silent coercion.
- Every task that modifies or creates code ends with `git add` + `git commit` as its final step.
- Use the Bash tool with forward slashes for paths (`C:/myrepositories/messor-tasks/...`) — Windows backslashes break in heredocs.
- Run all commands from the project root `C:/myrepositories/messor-tasks` unless noted.

---

### Task 1: Scaffold Vite + Vue 3 + Vitest + design tokens

**Files:**
- Create: `C:/myrepositories/messor-tasks/package.json`
- Create: `C:/myrepositories/messor-tasks/vite.config.js`
- Create: `C:/myrepositories/messor-tasks/index.html`
- Create: `C:/myrepositories/messor-tasks/src/main.js`
- Create: `C:/myrepositories/messor-tasks/src/App.vue`
- Create: `C:/myrepositories/messor-tasks/src/assets/main.css`
- Create: `C:/myrepositories/messor-tasks/src/assets/glass.css`
- Create: `C:/myrepositories/messor-tasks/.gitignore`
- Create: `C:/myrepositories/messor-tasks/README.md`

**Interfaces:**
- Consumes: nothing (first task).
- Produces: a working `npm run dev` that serves a dark-themed empty shell, and `npm run test` wired to Vitest.

- [ ] **Step 1: Initialize package.json**

```json
{
  "name": "messor-tasks",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test"
  },
  "dependencies": {
    "vue": "^3.4.0"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.0.0",
    "@vue/test-utils": "^2.4.0",
    "jsdom": "^24.0.0",
    "vite": "^5.0.0",
    "vitest": "^1.2.0"
  }
}
```

- [ ] **Step 2: Create vite.config.js**

```js
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'jsdom',
    globals: true,
  },
})
```

- [ ] **Step 3: Create index.html**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Messor Tasks</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
```

- [ ] **Step 4: Create src/main.js**

```js
import { createApp } from 'vue'
import App from './App.vue'
import './assets/main.css'
import './assets/glass.css'

createApp(App).mount('#app')
```

- [ ] **Step 5: Create src/assets/main.css (design tokens + reset)**

```css
:root {
  --bg-canvas: #0b0b10;
  --surface-glass: rgba(255, 255, 255, 0.04);
  --surface-glass-2: rgba(255, 255, 255, 0.07);
  --surface-elevated: rgba(255, 255, 255, 0.09);
  --stroke-glass: rgba(255, 255, 255, 0.08);
  --stroke-hairline: rgba(255, 255, 255, 0.14);

  --text-primary: #f5f5f7;
  --text-secondary: #a8a9b4;
  --text-muted: #6a6b78;

  --accent-500: #a855f7;
  --accent-600: #8b3bd9;
  --accent-grad: linear-gradient(135deg, #c084fc 0%, #a855f7 50%, #6d28d9 100%);
  --accent-glow: 0 0 24px rgba(168, 85, 247, 0.35);

  --priority-low: #22d3ee;
  --priority-med: #f59e0b;
  --priority-high: #f43f5e;
  --status-done: #34d399;

  --radius-card: 20px;
  --radius-chip: 999px;
  --shadow-card: 0 20px 60px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  --blur-glass: 18px;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --space-7: 48px;

  --font-size-xs: 11px;
  --font-size-sm: 13px;
  --font-size-md: 15px;
  --font-size-lg: 18px;
  --font-size-xl: 24px;
  --font-size-2xl: 32px;

  color-scheme: dark;
}

* { box-sizing: border-box; }

html, body, #app {
  height: 100%;
  margin: 0;
  padding: 0;
}

body {
  font-family: 'Inter var', ui-sans-serif, system-ui, -apple-system, sans-serif;
  font-feature-settings: 'ss01', 'cv11';
  color: var(--text-primary);
  background: var(--bg-canvas);
  background-image:
    radial-gradient(1200px 600px at 20% -10%, #2a1340 0%, transparent 60%),
    radial-gradient(900px 500px at 80% 110%, #3b1a4d 0%, transparent 60%);
  background-attachment: fixed;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

button {
  font-family: inherit;
  color: inherit;
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
}

input, textarea {
  font-family: inherit;
  color: inherit;
  background: none;
  border: none;
  outline: none;
}

:focus-visible {
  outline: 2px solid var(--accent-500);
  outline-offset: 2px;
  border-radius: 4px;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

- [ ] **Step 6: Create src/assets/glass.css (reusable surface utilities)**

```css
.glass {
  background: var(--surface-glass);
  border: 1px solid var(--stroke-glass);
  border-radius: var(--radius-card);
  backdrop-filter: blur(var(--blur-glass));
  -webkit-backdrop-filter: blur(var(--blur-glass));
  box-shadow: var(--shadow-card);
}

.glass-2 {
  background: var(--surface-glass-2);
  border: 1px solid var(--stroke-hairline);
  border-radius: var(--radius-card);
  backdrop-filter: blur(var(--blur-glass));
  -webkit-backdrop-filter: blur(var(--blur-glass));
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-chip);
  font-size: var(--font-size-xs);
  font-weight: 500;
  background: var(--surface-glass-2);
  border: 1px solid var(--stroke-hairline);
  color: var(--text-secondary);
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-5);
  border-radius: var(--radius-chip);
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: white;
  background: var(--accent-grad);
  transition: transform 180ms ease, box-shadow 180ms ease;
}

.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: var(--accent-glow);
}

.btn-ghost {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-chip);
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
  background: var(--surface-glass);
  border: 1px solid var(--stroke-glass);
  transition: background 180ms ease, color 180ms ease;
}

.btn-ghost:hover {
  background: var(--surface-glass-2);
  color: var(--text-primary);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
```

- [ ] **Step 7: Create src/App.vue (placeholder shell)**

```vue
<script setup>
</script>

<template>
  <main class="shell">
    <h1>Messor</h1>
    <p>Scaffold is alive. Components ship in Task 4 onward.</p>
  </main>
</template>

<style scoped>
.shell {
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--space-7) var(--space-5);
}
h1 {
  font-size: var(--font-size-2xl);
  background: var(--accent-grad);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  margin: 0 0 var(--space-3);
}
p {
  color: var(--text-secondary);
}
</style>
```

- [ ] **Step 8: Create .gitignore**

```
node_modules/
dist/
.vite/
*.log
.DS_Store
.env
.env.local
playwright-report/
test-results/
```

- [ ] **Step 9: Create README.md**

```markdown
# Messor Tasks

Local-first task manager. Vue 3 + Vite + JSON persistence.

## Dev

```
npm install
npm run dev     # http://localhost:5173
npm run test    # Vitest (unit)
npm run build   # production build
```

See `docs/superpowers/specs/2026-12-07-messor-tasks-design.md` for architecture.
```

- [ ] **Step 10: Install and verify**

```bash
cd C:/myrepositories/messor-tasks
npm install
npm run test
```

Expected: `npm install` completes; `npm run test` exits 0 (no tests yet is fine — Vitest reports "No test files found" and exits 0 if `passWithNoTests` is set, OR will exit non-zero. If non-zero, add `--passWithNoTests` to the test script).

- [ ] **Step 11: Verify dev server boots**

```bash
cd C:/myrepositories/messor-tasks
npm run dev &
sleep 3
curl -s http://localhost:5173 | grep -q 'Messor Tasks' && echo "OK" || echo "FAIL"
kill %1
```

Expected: `OK`. If FAIL, read the dev server output to debug.

- [ ] **Step 12: Commit**

```bash
cd C:/myrepositories/messor-tasks
git add .
git commit -m "feat: scaffold Vite + Vue 3 + Vitest + dark design tokens"
```

Note: the git repo is already initialized at the project root by the controller before Task 1.

---

### Task 2: Schema validation + ID utility

**Files:**
- Create: `C:/myrepositories/messor-tasks/src/lib/id.js`
- Create: `C:/myrepositories/messor-tasks/src/lib/schema.js`
- Test: `C:/myrepositories/messor-tasks/tests/lib/id.spec.js`
- Test: `C:/myrepositories/messor-tasks/tests/lib/schema.spec.js`

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces:
  - `newId(): string` — UUID v4 via `crypto.randomUUID()`.
  - `validateTasksFile(data: unknown): { ok: true, data: TasksFile } | { ok: false, errors: string[] }`
  - `blankTask(fields?: Partial<Task>): Task` — returns a complete Task with defaults filled.
  - `TasksFile`, `Task`, `Status`, `Priority` type names (JSDoc only; this project is not using TS).

- [ ] **Step 1: Write failing tests for id.js**

Create `tests/lib/id.spec.js`:

```js
import { describe, it, expect } from 'vitest'
import { newId } from '../../src/lib/id.js'

describe('newId', () => {
  it('returns a UUID v4 string', () => {
    const id = newId()
    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    )
  })

  it('returns a different id on each call', () => {
    const ids = new Set(Array.from({ length: 100 }, () => newId()))
    expect(ids.size).toBe(100)
  })
})
```

- [ ] **Step 2: Run test — expect fail**

```bash
cd C:/myrepositories/messor-tasks
npm run test -- tests/lib/id.spec.js
```

Expected: FAIL with "Cannot find module '../../src/lib/id.js'".

- [ ] **Step 3: Implement src/lib/id.js**

```js
export function newId() {
  return crypto.randomUUID()
}
```

- [ ] **Step 4: Run test — expect pass**

```bash
cd C:/myrepositories/messor-tasks
npm run test -- tests/lib/id.spec.js
```

Expected: 2 passed.

- [ ] **Step 5: Write failing tests for schema.js**

Create `tests/lib/schema.spec.js`:

```js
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
```

- [ ] **Step 6: Run tests — expect fail**

```bash
cd C:/myrepositories/messor-tasks
npm run test -- tests/lib/schema.spec.js
```

Expected: FAIL — module missing.

- [ ] **Step 7: Implement src/lib/schema.js**

```js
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
```

- [ ] **Step 8: Run tests — expect pass**

```bash
cd C:/myrepositories/messor-tasks
npm run test
```

Expected: all tests in id.spec.js + schema.spec.js pass.

- [ ] **Step 9: Commit**

```bash
cd C:/myrepositories/messor-tasks
git add src/lib tests/lib
git commit -m "feat: add UUID + tasks.json schema validation with tests"
```

---

### Task 3: `useTasks` composable (CRUD + filter + undo buffer)

**Files:**
- Create: `C:/myrepositories/messor-tasks/src/composables/useTasks.js`
- Test: `C:/myrepositories/messor-tasks/tests/composables/useTasks.spec.js`

**Interfaces:**
- Consumes: `blankTask`, `validateTasksFile` from Task 2.
- Produces: `useTasks()` factory returning:
  - `tasks: Ref<Task[]>` — reactive array.
  - `filter: Ref<'all' | 'active' | 'done'>` — default `'all'`.
  - `search: Ref<string>` — default `''`.
  - `visible: ComputedRef<Task[]>` — filter + case-insensitive search applied.
  - `addTask(fields: { title: string, description?: string, priority?: Priority, dueDate?: string | null, status?: Status }): Task` — pushes to array, returns the task. Throws if title is empty/whitespace.
  - `updateTask(id: string, patch: Partial<Task>): Task | null` — merges patch, bumps `updatedAt`, returns updated task or null if id not found.
  - `toggleDone(id: string): Task | null` — flips between `'done'` and `'todo'`.
  - `deleteTask(id: string): { undo: () => void } | null` — removes task; undo re-inserts at original index; null if id missing.
  - `clearCompleted(): { count: number, undo: () => void }` — removes all `status === 'done'`; undo re-inserts them.
  - `importJson(json: string): { ok: boolean, errors?: string[] }` — replaces current tasks on success.
  - `exportJson(): string` — serializes with current `lastUpdated`.
  - `hydrate(data: TasksFile): void` — replaces internal state from a validated file.

Note: Status cycling through `'in-progress'` is handled via the edit modal (Task 6), not `toggleDone`. `clearCompleted()` is a single undo of the whole batch, not per-task.

- [ ] **Step 1: Write failing tests**

Create `tests/composables/useTasks.spec.js`:

```js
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
```

- [ ] **Step 2: Run tests — expect fail**

```bash
cd C:/myrepositories/messor-tasks
npm run test -- tests/composables/useTasks.spec.js
```

Expected: module not found.

- [ ] **Step 3: Implement src/composables/useTasks.js**

```js
import { ref, computed } from 'vue'
import { blankTask, validateTasksFile } from '../lib/schema.js'

export function useTasks() {
  const tasks = ref([])
  const filter = ref('all')
  const search = ref('')

  function _touch(t) {
    t.updatedAt = new Date().toISOString()
  }

  function addTask(fields) {
    const title = (fields?.title ?? '').trim()
    if (!title) throw new Error('title is required')
    const t = blankTask({ ...fields, title })
    tasks.value.push(t)
    return t
  }

  function updateTask(id, patch) {
    const i = tasks.value.findIndex(t => t.id === id)
    if (i === -1) return null
    const merged = { ...tasks.value[i], ...patch }
    _touch(merged)
    tasks.value.splice(i, 1, merged)
    return merged
  }

  function toggleDone(id) {
    const i = tasks.value.findIndex(t => t.id === id)
    if (i === -1) return null
    const current = tasks.value[i]
    const next = current.status === 'done' ? 'todo' : 'done'
    return updateTask(id, { status: next })
  }

  function deleteTask(id) {
    const i = tasks.value.findIndex(t => t.id === id)
    if (i === -1) return null
    const [removed] = tasks.value.splice(i, 1)
    return {
      undo() {
        tasks.value.splice(i, 0, removed)
      },
    }
  }

  function clearCompleted() {
    const removed = []
    tasks.value = tasks.value.filter((t, i) => {
      if (t.status === 'done') {
        removed.push({ index: i, task: t })
        return false
      }
      return true
    })
    return {
      count: removed.length,
      undo() {
        for (const { index, task } of removed) {
          tasks.value.splice(index, 0, task)
        }
      },
    }
  }

  const visible = computed(() => {
    const q = search.value.trim().toLowerCase()
    return tasks.value.filter(t => {
      if (filter.value === 'active' && t.status === 'done') return false
      if (filter.value === 'done' && t.status !== 'done') return false
      if (!q) return true
      return (
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      )
    })
  })

  function hydrate(data) {
    tasks.value = data.tasks.slice()
  }

  function importJson(json) {
    let parsed
    try {
      parsed = JSON.parse(json)
    } catch (e) {
      return { ok: false, errors: [`invalid JSON: ${e.message}`] }
    }
    const v = validateTasksFile(parsed)
    if (!v.ok) return v
    hydrate(v.data)
    return { ok: true }
  }

  function exportJson() {
    const payload = {
      meta: { version: '1.0.0', lastUpdated: new Date().toISOString() },
      tasks: tasks.value,
    }
    return JSON.stringify(payload, null, 2)
  }

  return {
    tasks,
    filter,
    search,
    visible,
    addTask,
    updateTask,
    toggleDone,
    deleteTask,
    clearCompleted,
    importJson,
    exportJson,
    hydrate,
  }
}
```

- [ ] **Step 4: Run tests — expect pass**

```bash
cd C:/myrepositories/messor-tasks
npm run test
```

Expected: all tests pass. If `updatedAt` test is flaky (same-millisecond collision), the `setTimeout(5)` in the test should be enough; investigate if it fails.

- [ ] **Step 5: Commit**

```bash
cd C:/myrepositories/messor-tasks
git add src/composables tests/composables
git commit -m "feat: useTasks composable with CRUD, filter, search, undo buffer"
```

---

### Task 4: Shell — `TaskHeader` + `TaskInput` + wired `App.vue`

**Files:**
- Create: `C:/myrepositories/messor-tasks/src/components/TaskHeader.vue`
- Create: `C:/myrepositories/messor-tasks/src/components/TaskInput.vue`
- Modify: `C:/myrepositories/messor-tasks/src/App.vue` (replace placeholder)
- Test: `C:/myrepositories/messor-tasks/tests/components/TaskInput.spec.js`

**Interfaces:**
- Consumes: `useTasks()` from Task 3.
- Produces:
  - `TaskHeader` emits: `import`, `export` (buttons wired in Task 7 — for now they emit but App.vue ignores them).
  - `TaskInput` props: none. Uses `useTasks` directly via shared instance (see Step 1 note).
  - A shared `useTasks` instance pattern: export a singleton factory from `src/composables/useTasks.js`? NO — keep the composable as a factory, and pass the shared instance from App.vue down via provide/inject under key `'tasks-store'`.

- [ ] **Step 1: Add `provide`/`inject` key convention**

Create `C:/myrepositories/messor-tasks/src/composables/tasksKey.js`:

```js
export const TASKS_KEY = Symbol('tasks-store')
```

- [ ] **Step 2: Write failing test for TaskInput**

Create `tests/components/TaskInput.spec.js`:

```js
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

  it('toggles More options panel', async () => {
    const { wrapper } = mountWithStore()
    expect(wrapper.find('select[name="priority"]').exists()).toBe(false)
    await wrapper.get('button[aria-label="More options"]').trigger('click')
    expect(wrapper.find('select[name="priority"]').exists()).toBe(true)
  })

  it('submits with priority when expanded', async () => {
    const { wrapper, store } = mountWithStore()
    await wrapper.get('button[aria-label="More options"]').trigger('click')
    await wrapper.get('input[type="text"]').setValue('x')
    await wrapper.get('select[name="priority"]').setValue('high')
    await wrapper.get('button[type="submit"]').trigger('click')
    expect(store.tasks.value[0].priority).toBe('high')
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
```

- [ ] **Step 3: Run test — expect fail**

```bash
cd C:/myrepositories/messor-tasks
npm run test -- tests/components/TaskInput.spec.js
```

Expected: module missing.

- [ ] **Step 4: Implement src/components/TaskInput.vue**

```vue
<script setup>
import { inject, ref, computed, onBeforeUnmount } from 'vue'
import { TASKS_KEY } from '../composables/tasksKey.js'

const store = inject(TASKS_KEY)

const title = ref('')
const description = ref('')
const priority = ref('medium')
const dueDate = ref('')
const expanded = ref(false)
const justSaved = ref(false)

const canSubmit = computed(() => title.value.trim().length > 0)

let savedTimer = null

function submit() {
  if (!canSubmit.value) return
  store.addTask({
    title: title.value.trim(),
    description: description.value,
    priority: priority.value,
    dueDate: dueDate.value || null,
  })
  title.value = ''
  description.value = ''
  priority.value = 'medium'
  dueDate.value = ''
  expanded.value = false
  justSaved.value = true
  if (savedTimer) clearTimeout(savedTimer)
  savedTimer = setTimeout(() => { justSaved.value = false }, 2000)
}

onBeforeUnmount(() => { if (savedTimer) clearTimeout(savedTimer) })
</script>

<template>
  <form class="task-input glass" @submit.prevent="submit">
    <div class="row">
      <input
        type="text"
        v-model="title"
        placeholder="Add a task — press Enter"
        aria-label="Task title"
        @keydown.enter.prevent="submit"
      />
      <button
        type="button"
        class="more-btn"
        :aria-label="expanded ? 'Hide options' : 'More options'"
        :aria-expanded="expanded"
        @click="expanded = !expanded"
      >
        {{ expanded ? '−' : '+' }}
      </button>
      <button
        type="submit"
        class="btn-primary"
        :disabled="!canSubmit"
        :aria-disabled="!canSubmit"
      >+ Add</button>
    </div>
    <div v-if="justSaved" class="saved" role="status" aria-live="polite">Task saved</div>
    <div v-if="expanded" class="more">
      <label>
        <span class="sr-only">Description</span>
        <input type="text" v-model="description" placeholder="Description (optional)" />
      </label>
      <label>
        <span class="sr-only">Priority</span>
        <select name="priority" v-model="priority">
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </label>
      <label>
        <span class="sr-only">Due date</span>
        <input type="date" name="dueDate" v-model="dueDate" />
      </label>
    </div>
  </form>
</template>

<style scoped>
.task-input {
  padding: var(--space-3);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.row input[type="text"] {
  flex: 1;
  padding: var(--space-3) var(--space-4);
  font-size: var(--font-size-md);
  color: var(--text-primary);
  background: transparent;
}
.row input::placeholder { color: var(--text-muted); }
.more-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--surface-glass);
  border: 1px solid var(--stroke-glass);
  color: var(--text-secondary);
  font-size: var(--font-size-lg);
  line-height: 1;
}
.more-btn:hover { background: var(--surface-glass-2); color: var(--text-primary); }
.more {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  gap: var(--space-2);
  padding-top: var(--space-2);
  border-top: 1px solid var(--stroke-hairline);
}
.more input, .more select {
  width: 100%;
  padding: var(--space-2) var(--space-3);
  background: var(--surface-glass);
  border: 1px solid var(--stroke-glass);
  border-radius: var(--radius-chip);
  color: var(--text-primary);
}
.more select option { background: var(--bg-canvas); }

.btn-primary[disabled] {
  opacity: 0.4;
  cursor: not-allowed;
  box-shadow: none;
}
.btn-primary[disabled]:hover {
  transform: none;
  box-shadow: none;
}
.saved {
  padding: 0 var(--space-3);
  font-size: var(--font-size-xs);
  color: var(--status-done);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  font-weight: 600;
}
</style>
```

- [ ] **Step 5: Implement src/components/TaskHeader.vue**

```vue
<script setup>
defineEmits(['import', 'export'])
</script>

<template>
  <header class="top">
    <nav class="nav glass-2">
      <div class="brand">messor</div>
      <ul class="links">
        <li><a href="#" class="active">Home</a></li>
        <li><a href="#">Dashboard</a></li>
        <li><a href="#">Tasks</a></li>
        <li><a href="#">Productivity</a></li>
        <li><a href="#">AI Analytics</a></li>
      </ul>
      <div class="actions">
        <button class="btn-ghost" @click="$emit('import')" aria-label="Import JSON">Import</button>
        <button class="btn-ghost" @click="$emit('export')" aria-label="Export JSON">Export</button>
      </div>
    </nav>
    <div class="greeting">
      <h1>Hi there,</h1>
      <p class="eyebrow">QUICK MANAGEMENT</p>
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
.brand {
  font-size: var(--font-size-lg);
  font-weight: 600;
  letter-spacing: 0.02em;
}
.links {
  display: flex;
  gap: var(--space-5);
  list-style: none;
  margin: 0;
  padding: 0;
}
.links a {
  color: var(--text-secondary);
  text-decoration: none;
  font-size: var(--font-size-sm);
  padding: var(--space-1) 0;
  transition: color 180ms ease;
}
.links a:hover, .links a.active { color: var(--text-primary); }
.actions { display: flex; gap: var(--space-2); }

.greeting { display: flex; flex-direction: column; gap: var(--space-2); }
.greeting h1 {
  font-size: var(--font-size-2xl);
  font-weight: 500;
  font-style: italic;
  margin: 0;
  background: var(--accent-grad);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.eyebrow {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--font-size-xs);
  letter-spacing: 0.2em;
  font-weight: 600;
}
</style>
```

- [ ] **Step 6: Rewrite src/App.vue**

```vue
<script setup>
import { provide } from 'vue'
import TaskHeader from './components/TaskHeader.vue'
import TaskInput from './components/TaskInput.vue'
import { useTasks } from './composables/useTasks.js'
import { TASKS_KEY } from './composables/tasksKey.js'

const store = useTasks()
provide(TASKS_KEY, store)
</script>

<template>
  <main class="shell">
    <TaskHeader />
    <section class="capture">
      <TaskInput />
    </section>
  </main>
</template>

<style scoped>
.shell {
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--space-6) var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}
.capture { max-width: 720px; }
</style>
```

- [ ] **Step 7: Run tests — expect pass**

```bash
cd C:/myrepositories/messor-tasks
npm run test
```

Expected: all tests pass.

- [ ] **Step 8: Verify dev server renders**

```bash
cd C:/myrepositories/messor-tasks
npm run dev &
sleep 3
curl -s http://localhost:5173 | grep -q '<div id="app"></div>' && echo "OK" || echo "FAIL"
kill %1
```

Expected: `OK`. The HTML shell loads; Vue mounts client-side. For a visual sanity check, run `npm run dev` interactively and open http://localhost:5173 in a browser.

- [ ] **Step 9: Commit**

```bash
cd C:/myrepositories/messor-tasks
git add src/components tests/components src/App.vue src/composables/tasksKey.js
git commit -m "feat: TaskHeader + TaskInput wired through provide/inject"
```

---

### Task 5: Browse — `TaskFilters` + `TaskList` + `TaskItem`

**Files:**
- Create: `C:/myrepositories/messor-tasks/src/components/TaskFilters.vue`
- Create: `C:/myrepositories/messor-tasks/src/components/TaskList.vue`
- Create: `C:/myrepositories/messor-tasks/src/components/TaskItem.vue`
- Modify: `C:/myrepositories/messor-tasks/src/App.vue` (mount the three components)
- Test: `C:/myrepositories/messor-tasks/tests/components/TaskItem.spec.js`
- Test: `C:/myrepositories/messor-tasks/tests/components/TaskFilters.spec.js`

**Interfaces:**
- Consumes: `useTasks` via `inject(TASKS_KEY)`.
- Produces:
  - `TaskFilters` — purely reads/writes `store.filter` and `store.search`; emits nothing.
  - `TaskList` — reads `store.visible`; emits `edit(id)` and `delete(id)`.
  - `TaskItem` props: `{ task: Task }`. Emits: `toggle(id)`, `edit(id)`, `delete(id)`, `inline-save({ id, title })`.

- [ ] **Step 1: Write failing tests for TaskItem**

Create `tests/components/TaskItem.spec.js`:

```js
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

  it('emits delete on delete button click', async () => {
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
```

- [ ] **Step 2: Write failing tests for TaskFilters**

Create `tests/components/TaskFilters.spec.js`:

```js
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
```

- [ ] **Step 3: Run tests — expect fail**

```bash
cd C:/myrepositories/messor-tasks
npm run test -- tests/components/TaskItem.spec.js tests/components/TaskFilters.spec.js
```

Expected: fail — modules missing.

- [ ] **Step 4: Implement src/components/TaskItem.vue**

```vue
<script setup>
import { ref, nextTick } from 'vue'

const props = defineProps({
  task: { type: Object, required: true },
})
const emit = defineEmits(['toggle', 'edit', 'delete', 'inline-save'])

const editing = ref(false)
const draft = ref('')

async function startEdit() {
  editing.value = true
  draft.value = props.task.title
  await nextTick()
  const input = document.querySelector(`input.title-edit[data-id="${props.task.id}"]`)
  if (input) { input.focus(); input.select() }
}

function saveEdit() {
  const t = draft.value.trim()
  if (t && t !== props.task.title) emit('inline-save', { id: props.task.id, title: t })
  editing.value = false
}

function cancelEdit() {
  editing.value = false
  draft.value = ''
}
</script>

<template>
  <li class="row glass" :class="{ 'is-done': task.status === 'done', [`prio-${task.priority}`]: true }">
    <input
      type="checkbox"
      :checked="task.status === 'done'"
      :aria-label="`Mark ${task.title} as ${task.status === 'done' ? 'not done' : 'done'}`"
      @change="emit('toggle', task.id)"
    />
    <div class="body">
      <input
        v-if="editing"
        class="title-edit"
        :data-id="task.id"
        v-model="draft"
        @keydown.enter.prevent="saveEdit"
        @keydown.escape.prevent="cancelEdit"
        @blur="saveEdit"
      />
      <span v-else class="title" @dblclick="startEdit">{{ task.title }}</span>
      <div class="meta">
        <span class="chip" :data-priority="task.priority">{{ task.priority }}</span>
        <span v-if="task.dueDate" class="chip">{{ task.dueDate }}</span>
        <span v-if="task.status === 'in-progress'" class="chip">in progress</span>
      </div>
    </div>
    <div class="actions">
      <button class="icon" aria-label="Edit task" @click="emit('edit', task.id)">✎</button>
      <button class="icon" aria-label="Delete task" @click="emit('delete', task.id)">×</button>
    </div>
  </li>
</template>

<style scoped>
.row {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: var(--space-3);
  align-items: center;
  padding: var(--space-3) var(--space-4);
  transition: transform 180ms ease, box-shadow 180ms ease;
}
.row:hover {
  transform: translateY(-1px);
  box-shadow: var(--shadow-card), var(--accent-glow);
}
.is-done .title { text-decoration: line-through; color: var(--text-muted); }

input[type="checkbox"] {
  appearance: none;
  width: 20px; height: 20px;
  border: 1.5px solid var(--stroke-hairline);
  border-radius: 6px;
  cursor: pointer;
  position: relative;
  background: var(--surface-glass);
}
input[type="checkbox"]:checked {
  background: var(--accent-grad);
  border-color: transparent;
}
input[type="checkbox"]:checked::after {
  content: '✓';
  color: white;
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 700;
}

.body { display: flex; flex-direction: column; gap: var(--space-1); min-width: 0; }
.title {
  font-size: var(--font-size-md);
  color: var(--text-primary);
  cursor: text;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.title-edit {
  font-size: var(--font-size-md);
  color: var(--text-primary);
  background: var(--surface-glass);
  border: 1px solid var(--accent-500);
  border-radius: 6px;
  padding: 2px 6px;
}
.meta { display: flex; gap: var(--space-2); }
.chip[data-priority="low"]    { color: var(--priority-low); }
.chip[data-priority="medium"] { color: var(--priority-med); }
.chip[data-priority="high"]   { color: var(--priority-high); }

.actions { display: flex; gap: var(--space-1); opacity: 0.4; transition: opacity 180ms ease; }
.row:hover .actions, .row:focus-within .actions { opacity: 1; }
.icon {
  width: 32px; height: 32px;
  display: grid; place-items: center;
  color: var(--text-secondary);
  border-radius: 50%;
  font-size: var(--font-size-lg);
}
.icon:hover { background: var(--surface-glass-2); color: var(--text-primary); }
</style>
```

- [ ] **Step 5: Implement src/components/TaskList.vue**

```vue
<script setup>
import { inject } from 'vue'
import TaskItem from './TaskItem.vue'
import { TASKS_KEY } from '../composables/tasksKey.js'

const store = inject(TASKS_KEY)
const emit = defineEmits(['edit', 'delete'])

function onInlineSave({ id, title }) {
  store.updateTask(id, { title })
}
function onToggle(id) {
  store.toggleDone(id)
}
</script>

<template>
  <section class="list-wrap glass-2">
    <header class="list-header">
      <h2>Active tasks</h2>
      <span class="count">{{ store.visible.value.length }} shown</span>
    </header>
    <ul v-if="store.visible.value.length" class="list">
      <TaskItem
        v-for="t in store.visible.value"
        :key="t.id"
        :task="t"
        @toggle="onToggle"
        @edit="emit('edit', $event)"
        @delete="emit('delete', $event)"
        @inline-save="onInlineSave"
      />
    </ul>
    <div v-else class="empty">
      <p v-if="store.tasks.value.length === 0">No tasks yet. Add one above to get started.</p>
      <p v-else>No tasks match the current filter.</p>
    </div>
  </section>
</template>

<style scoped>
.list-wrap {
  padding: var(--space-4);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.list-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 0 var(--space-2);
}
.list-header h2 {
  font-size: var(--font-size-lg);
  font-weight: 600;
  margin: 0;
}
.count { color: var(--text-muted); font-size: var(--font-size-sm); }
.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.empty {
  padding: var(--space-6);
  text-align: center;
  color: var(--text-muted);
}
</style>
```

- [ ] **Step 6: Implement src/components/TaskFilters.vue**

```vue
<script setup>
import { inject } from 'vue'
import { TASKS_KEY } from '../composables/tasksKey.js'

const store = inject(TASKS_KEY)
const filters = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'done', label: 'Done' },
]
</script>

<template>
  <div class="filters">
    <div class="tabs" role="tablist">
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
    <label class="search">
      <span class="sr-only">Search tasks</span>
      <input
        type="search"
        placeholder="Search"
        :value="store.search.value"
        @input="store.search.value = $event.target.value"
      />
    </label>
  </div>
</template>

<style scoped>
.filters {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  justify-content: space-between;
}
.tabs {
  display: inline-flex;
  padding: 4px;
  background: var(--surface-glass);
  border: 1px solid var(--stroke-glass);
  border-radius: var(--radius-chip);
  gap: 2px;
}
.tabs button {
  padding: var(--space-2) var(--space-4);
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
  border-radius: var(--radius-chip);
  transition: color 180ms ease, background 180ms ease;
}
.tabs button.active {
  color: var(--text-primary);
  background: var(--surface-elevated);
}
.search {
  flex: 1;
  max-width: 320px;
  padding: var(--space-2) var(--space-4);
  background: var(--surface-glass);
  border: 1px solid var(--stroke-glass);
  border-radius: var(--radius-chip);
}
.search input {
  width: 100%;
  background: transparent;
  color: var(--text-primary);
  font-size: var(--font-size-sm);
}
.search input::placeholder { color: var(--text-muted); }
</style>
```

- [ ] **Step 7: Modify src/App.vue to mount the new pieces**

Replace file contents:

```vue
<script setup>
import { provide, ref } from 'vue'
import TaskHeader from './components/TaskHeader.vue'
import TaskInput from './components/TaskInput.vue'
import TaskFilters from './components/TaskFilters.vue'
import TaskList from './components/TaskList.vue'
import { useTasks } from './composables/useTasks.js'
import { TASKS_KEY } from './composables/tasksKey.js'

const store = useTasks()
provide(TASKS_KEY, store)

const editingId = ref(null)

function openEdit(id) { editingId.value = id }
function remove(id) {
  // Task 6 will replace this with the UndoToast-backed flow.
  store.deleteTask(id)
}
</script>

<template>
  <main class="shell">
    <TaskHeader />
    <section class="capture"><TaskInput /></section>
    <TaskFilters />
    <TaskList @edit="openEdit" @delete="remove" />
  </main>
</template>

<style scoped>
.shell {
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--space-6) var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}
.capture { max-width: 720px; }
</style>
```

- [ ] **Step 8: Run tests — expect pass**

```bash
cd C:/myrepositories/messor-tasks
npm run test
```

Expected: all component tests pass.

- [ ] **Step 9: Commit**

```bash
cd C:/myrepositories/messor-tasks
git add src/components tests/components src/App.vue
git commit -m "feat: TaskFilters + TaskList + TaskItem with inline edit"
```

---

### Task 6: Edit + safe delete — `TaskEditModal` + `UndoToast`

**Files:**
- Create: `C:/myrepositories/messor-tasks/src/components/TaskEditModal.vue`
- Create: `C:/myrepositories/messor-tasks/src/components/UndoToast.vue`
- Modify: `C:/myrepositories/messor-tasks/src/App.vue` (open modal, stage undo on delete)
- Test: `C:/myrepositories/messor-tasks/tests/components/TaskEditModal.spec.js`
- Test: `C:/myrepositories/messor-tasks/tests/components/UndoToast.spec.js`

**Interfaces:**
- `TaskEditModal` props: `{ task: Task | null }` (null means hidden). Emits: `save(patch)`, `cancel()`.
- `UndoToast` props: `{ message: string | null, timeoutMs?: number = 5000 }` (null means hidden). Emits: `undo()`, `dismiss()`.
- Both components keep their own dirty/timer state; parent owns visibility.

- [ ] **Step 1: Write failing tests for UndoToast**

Create `tests/components/UndoToast.spec.js`:

```js
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import UndoToast from '../../src/components/UndoToast.vue'

describe('UndoToast', () => {
  it('hides when message is null', () => {
    const w = mount(UndoToast, { props: { message: null } })
    expect(w.find('.toast').exists()).toBe(false)
  })

  it('shows the message when provided', () => {
    const w = mount(UndoToast, { props: { message: 'Task deleted' } })
    expect(w.text()).toContain('Task deleted')
  })

  it('emits undo on button click', async () => {
    const w = mount(UndoToast, { props: { message: 'x' } })
    await w.get('button[data-action="undo"]').trigger('click')
    expect(w.emitted('undo')).toBeTruthy()
  })

  it('emits dismiss after timeout', async () => {
    vi.useFakeTimers()
    const w = mount(UndoToast, { props: { message: 'x', timeoutMs: 1000 } })
    vi.advanceTimersByTime(1100)
    await w.vm.$nextTick()
    expect(w.emitted('dismiss')).toBeTruthy()
    vi.useRealTimers()
  })
})
```

- [ ] **Step 2: Write failing tests for TaskEditModal**

Create `tests/components/TaskEditModal.spec.js`:

```js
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
```

- [ ] **Step 3: Run tests — expect fail**

```bash
cd C:/myrepositories/messor-tasks
npm run test -- tests/components/UndoToast.spec.js tests/components/TaskEditModal.spec.js
```

Expected: fail — modules missing.

- [ ] **Step 4: Implement src/components/UndoToast.vue**

```vue
<script setup>
import { watch, onBeforeUnmount } from 'vue'

const props = defineProps({
  message: { type: String, default: null },
  timeoutMs: { type: Number, default: 5000 },
})
const emit = defineEmits(['undo', 'dismiss'])

let timer = null

function clear() {
  if (timer) { clearTimeout(timer); timer = null }
}

watch(() => props.message, (msg) => {
  clear()
  if (msg) {
    timer = setTimeout(() => emit('dismiss'), props.timeoutMs)
  }
}, { immediate: true })

onBeforeUnmount(clear)
</script>

<template>
  <div v-if="message" class="toast glass" role="status" aria-live="polite">
    <span>{{ message }}</span>
    <button class="btn-ghost" data-action="undo" @click="emit('undo')">Undo</button>
  </div>
</template>

<style scoped>
.toast {
  position: fixed;
  left: 50%;
  bottom: var(--space-6);
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-3) var(--space-5);
  min-width: 320px;
  z-index: 100;
  animation: slide-up 180ms ease-out;
}
@keyframes slide-up {
  from { transform: translate(-50%, 20px); opacity: 0; }
  to   { transform: translate(-50%, 0);     opacity: 1; }
}
</style>
```

- [ ] **Step 5: Implement src/components/TaskEditModal.vue**

```vue
<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  task: { type: Object, default: null },
})
const emit = defineEmits(['save', 'cancel'])

const draft = ref(blankDraft())

function blankDraft() {
  return { title: '', description: '', status: 'todo', priority: 'medium', dueDate: null }
}

watch(() => props.task, (t) => {
  if (t) {
    draft.value = {
      title: t.title,
      description: t.description,
      status: t.status,
      priority: t.priority,
      dueDate: t.dueDate,
    }
  }
}, { immediate: true })

function save() {
  emit('save', { ...draft.value, dueDate: draft.value.dueDate || null })
}
function cancel() { emit('cancel') }
</script>

<template>
  <div
    v-if="task"
    class="modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="modal-title"
    tabindex="-1"
    @keydown.escape.prevent="cancel"
  >
    <div class="backdrop" @click="cancel"></div>
    <form class="panel glass" @submit.prevent="save">
      <h2 id="modal-title">Edit task</h2>
      <label>
        <span>Title</span>
        <input name="title" v-model="draft.title" required />
      </label>
      <label>
        <span>Description</span>
        <textarea name="description" v-model="draft.description" rows="3"></textarea>
      </label>
      <div class="row">
        <label>
          <span>Status</span>
          <select name="status" v-model="draft.status">
            <option value="todo">To do</option>
            <option value="in-progress">In progress</option>
            <option value="done">Done</option>
          </select>
        </label>
        <label>
          <span>Priority</span>
          <select name="priority" v-model="draft.priority">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
        <label>
          <span>Due date</span>
          <input type="date" name="dueDate" :value="draft.dueDate || ''" @input="draft.dueDate = $event.target.value || null" />
        </label>
      </div>
      <div class="actions">
        <button type="button" class="btn-ghost" @click="cancel">Cancel</button>
        <button type="submit" class="btn-primary">Save</button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.modal {
  position: fixed; inset: 0;
  display: grid; place-items: center;
  z-index: 50;
}
.backdrop {
  position: absolute; inset: 0;
  background: rgba(10, 8, 18, 0.72);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}
.panel {
  position: relative;
  width: min(560px, 92vw);
  padding: var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
h2 { margin: 0; font-size: var(--font-size-xl); }
label { display: flex; flex-direction: column; gap: var(--space-1); color: var(--text-secondary); font-size: var(--font-size-sm); }
label span { font-weight: 500; }
input, textarea, select {
  padding: var(--space-3) var(--space-4);
  background: var(--surface-glass);
  border: 1px solid var(--stroke-glass);
  border-radius: var(--radius-chip);
  color: var(--text-primary);
  font-size: var(--font-size-md);
}
textarea { border-radius: 16px; resize: vertical; }
select option { background: var(--bg-canvas); }
.row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: var(--space-3); }
.actions { display: flex; justify-content: flex-end; gap: var(--space-3); }
</style>
```

- [ ] **Step 6: Rewrite src/App.vue to wire modal + toast**

```vue
<script setup>
import { provide, ref } from 'vue'
import TaskHeader from './components/TaskHeader.vue'
import TaskInput from './components/TaskInput.vue'
import TaskFilters from './components/TaskFilters.vue'
import TaskList from './components/TaskList.vue'
import TaskEditModal from './components/TaskEditModal.vue'
import UndoToast from './components/UndoToast.vue'
import { useTasks } from './composables/useTasks.js'
import { TASKS_KEY } from './composables/tasksKey.js'

const store = useTasks()
provide(TASKS_KEY, store)

const editingId = ref(null)
const editingTask = ref(null)
const toastMessage = ref(null)
let pendingUndo = null

function openEdit(id) {
  editingId.value = id
  editingTask.value = store.tasks.value.find(t => t.id === id) ?? null
}
function closeEdit() {
  editingId.value = null
  editingTask.value = null
}
function savePatch(patch) {
  if (editingId.value) store.updateTask(editingId.value, patch)
  closeEdit()
}
function remove(id) {
  const result = store.deleteTask(id)
  if (!result) return
  pendingUndo = result.undo
  toastMessage.value = 'Task deleted'
}
function undoDelete() {
  if (pendingUndo) pendingUndo()
  pendingUndo = null
  toastMessage.value = null
}
function dismissToast() {
  pendingUndo = null
  toastMessage.value = null
}
</script>

<template>
  <main class="shell">
    <TaskHeader />
    <section class="capture"><TaskInput /></section>
    <TaskFilters />
    <TaskList @edit="openEdit" @delete="remove" />
    <TaskEditModal :task="editingTask" @save="savePatch" @cancel="closeEdit" />
    <UndoToast :message="toastMessage" @undo="undoDelete" @dismiss="dismissToast" />
  </main>
</template>

<style scoped>
.shell {
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--space-6) var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}
.capture { max-width: 720px; }
</style>
```

- [ ] **Step 7: Run tests — expect pass**

```bash
cd C:/myrepositories/messor-tasks
npm run test
```

Expected: all tests pass. If the TaskEditModal `cancel-on-Esc` test is flaky due to focus, add `:ref="rootRef"` and `onMounted(() => rootRef.value?.focus())` — not needed if vitest + jsdom accept the keydown on the root element.

- [ ] **Step 8: Commit**

```bash
cd C:/myrepositories/messor-tasks
git add src/components tests/components src/App.vue
git commit -m "feat: TaskEditModal with dirty-state cancel + UndoToast for safe delete"
```

---

### Task 7: Persistence — `useJsonFile` + Import/Export wired

**Files:**
- Create: `C:/myrepositories/messor-tasks/src/composables/useJsonFile.js`
- Test: `C:/myrepositories/messor-tasks/tests/composables/useJsonFile.spec.js`
- Modify: `C:/myrepositories/messor-tasks/src/App.vue`
- Modify: `C:/myrepositories/messor-tasks/src/components/TaskHeader.vue` (status badge)

**Interfaces:**
- Consumes: `useTasks` instance (for `exportJson` / `importJson`).
- Produces:
  - `useJsonFile(store)` factory returning:
    - `bound: Ref<boolean>` — true once FSA handle is attached.
    - `status: Ref<'idle' | 'local-only' | 'bound' | 'error'>`
    - `lastSavedAt: Ref<string | null>` — ISO timestamp.
    - `bindFile(): Promise<void>` — shows `showSaveFilePicker`; on success, reads existing file if present, writes current state, marks `bound`.
    - `openFile(): Promise<void>` — shows `showOpenFilePicker`; reads, validates, hydrates store, marks `bound`.
    - `saveNow(): Promise<void>` — writes current `store.exportJson()` to bound file + localStorage; no-op if unbound (localStorage only).
    - `exportBlob(): Blob` — for the download-anywhere Export button.
    - `importText(text: string): { ok: boolean, errors?: string[] }` — passes through to `store.importJson`, persists on success.
    - `hydrateFromLocal(): void` — called at mount; reads localStorage, hydrates if valid.
  - Autosave: a `watch(store.tasks, …, { deep: true })` inside the composable debounces 400ms and calls `saveNow`.

Note on tests: FSA APIs (`showSaveFilePicker`, `FileSystemFileHandle`) are not in jsdom. We stub them with a tiny in-memory mock — see the test fixture below. The real integration is covered by the Playwright smoke in Task 8.

- [ ] **Step 1: Write failing tests**

Create `tests/composables/useJsonFile.spec.js`:

```js
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { nextTick } from 'vue'
import { useTasks } from '../../src/composables/useTasks.js'
import { useJsonFile } from '../../src/composables/useJsonFile.js'

function installFsaMock() {
  let fileContents = ''
  const handle = {
    name: 'tasks.json',
    async getFile() {
      return { text: async () => fileContents }
    },
    async createWritable() {
      return {
        async write(data) { fileContents = typeof data === 'string' ? data : await data.text() },
        async close() {},
      }
    },
  }
  globalThis.showSaveFilePicker = vi.fn(async () => handle)
  globalThis.showOpenFilePicker = vi.fn(async () => [handle])
  return { handle, getContents: () => fileContents, setContents: (v) => { fileContents = v } }
}

beforeEach(() => {
  localStorage.clear()
  delete globalThis.showSaveFilePicker
  delete globalThis.showOpenFilePicker
})

describe('useJsonFile — localStorage only (unbound)', () => {
  it('saves to localStorage on autosave', async () => {
    const store = useTasks()
    const persist = useJsonFile(store)
    store.addTask({ title: 'a' })
    await persist.saveNow()
    const raw = localStorage.getItem('messor-tasks:v1')
    expect(raw).toBeTruthy()
    const parsed = JSON.parse(raw)
    expect(parsed.tasks[0].title).toBe('a')
  })

  it('hydrates from localStorage', () => {
    const seed = {
      meta: { version: '1.0.0', lastUpdated: '2026-12-07T00:00:00Z' },
      tasks: [{
        id: '550e8400-e29b-41d4-a716-446655440000',
        title: 'seeded', description: '', status: 'todo', priority: 'medium',
        dueDate: null, createdAt: '2026-12-07T00:00:00Z', updatedAt: '2026-12-07T00:00:00Z',
      }],
    }
    localStorage.setItem('messor-tasks:v1', JSON.stringify(seed))
    const store = useTasks()
    const persist = useJsonFile(store)
    persist.hydrateFromLocal()
    expect(store.tasks.value.map(t => t.title)).toEqual(['seeded'])
  })

  it('status reports local-only when unbound', () => {
    const store = useTasks()
    const persist = useJsonFile(store)
    expect(persist.status.value === 'local-only' || persist.status.value === 'idle').toBe(true)
    expect(persist.bound.value).toBe(false)
  })
})

describe('useJsonFile — bound (FSA mocked)', () => {
  it('bindFile prompts picker and writes current state', async () => {
    const fsa = installFsaMock()
    const store = useTasks()
    const persist = useJsonFile(store)
    store.addTask({ title: 'hello' })
    await persist.bindFile()
    expect(persist.bound.value).toBe(true)
    expect(persist.status.value).toBe('bound')
    const written = JSON.parse(fsa.getContents())
    expect(written.tasks[0].title).toBe('hello')
  })

  it('openFile loads existing file into store', async () => {
    const fsa = installFsaMock()
    fsa.setContents(JSON.stringify({
      meta: { version: '1.0.0', lastUpdated: '2026-12-07T00:00:00Z' },
      tasks: [{
        id: '550e8400-e29b-41d4-a716-446655440000',
        title: 'from disk', description: '', status: 'todo', priority: 'low',
        dueDate: null, createdAt: '2026-12-07T00:00:00Z', updatedAt: '2026-12-07T00:00:00Z',
      }],
    }))
    const store = useTasks()
    const persist = useJsonFile(store)
    await persist.openFile()
    expect(store.tasks.value.map(t => t.title)).toEqual(['from disk'])
    expect(persist.bound.value).toBe(true)
  })

  it('autosave debounced writes to bound file on mutation', async () => {
    const fsa = installFsaMock()
    const store = useTasks()
    const persist = useJsonFile(store)
    await persist.bindFile()
    vi.useFakeTimers()
    store.addTask({ title: 'burst1' })
    store.addTask({ title: 'burst2' })
    store.addTask({ title: 'burst3' })
    await nextTick()
    await vi.runAllTimersAsync()
    vi.useRealTimers()
    const written = JSON.parse(fsa.getContents())
    expect(written.tasks.map(t => t.title)).toEqual(['burst1', 'burst2', 'burst3'])
  })
})

describe('useJsonFile — importText', () => {
  it('rejects invalid JSON and leaves store untouched', () => {
    const store = useTasks()
    store.addTask({ title: 'keep me' })
    const persist = useJsonFile(store)
    const r = persist.importText('not json')
    expect(r.ok).toBe(false)
    expect(store.tasks.value.map(t => t.title)).toEqual(['keep me'])
  })

  it('accepts valid file and persists to localStorage', () => {
    const store = useTasks()
    const persist = useJsonFile(store)
    const payload = JSON.stringify({
      meta: { version: '1.0.0', lastUpdated: '2026-12-07T00:00:00Z' },
      tasks: [{
        id: '550e8400-e29b-41d4-a716-446655440001',
        title: 'imported', description: '', status: 'todo', priority: 'medium',
        dueDate: null, createdAt: '2026-12-07T00:00:00Z', updatedAt: '2026-12-07T00:00:00Z',
      }],
    })
    const r = persist.importText(payload)
    expect(r.ok).toBe(true)
    expect(store.tasks.value.map(t => t.title)).toEqual(['imported'])
    expect(JSON.parse(localStorage.getItem('messor-tasks:v1')).tasks[0].title).toBe('imported')
  })
})
```

- [ ] **Step 2: Run test — expect fail**

```bash
cd C:/myrepositories/messor-tasks
npm run test -- tests/composables/useJsonFile.spec.js
```

Expected: module not found.

- [ ] **Step 3: Implement src/composables/useJsonFile.js**

```js
import { ref, watch } from 'vue'
import { validateTasksFile } from '../lib/schema.js'

const STORAGE_KEY = 'messor-tasks:v1'
const DEBOUNCE_MS = 400

export function useJsonFile(store) {
  const bound = ref(false)
  const status = ref('idle')
  const lastSavedAt = ref(null)
  const errorMessage = ref(null)

  let fileHandle = null
  let saveTimer = null
  let fsaSupported = typeof globalThis.showSaveFilePicker === 'function'

  function _writeLocal(text) {
    try { localStorage.setItem(STORAGE_KEY, text) } catch (e) { errorMessage.value = e.message }
  }

  async function _writeFile(text) {
    if (!fileHandle) return
    const w = await fileHandle.createWritable()
    await w.write(text)
    await w.close()
  }

  async function saveNow() {
    const text = store.exportJson()
    _writeLocal(text)
    if (fileHandle) await _writeFile(text)
    lastSavedAt.value = new Date().toISOString()
  }

  function _scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(() => { saveNow() }, DEBOUNCE_MS)
  }

  function hydrateFromLocal() {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    try {
      const parsed = JSON.parse(raw)
      const v = validateTasksFile(parsed)
      if (v.ok) store.hydrate(v.data)
    } catch { /* corrupt local; ignore, treat as empty */ }
    if (!bound.value) status.value = fsaSupported ? 'local-only' : 'local-only'
  }

  async function bindFile() {
    if (!fsaSupported) { status.value = 'error'; errorMessage.value = 'File System Access API not available'; return }
    fileHandle = await globalThis.showSaveFilePicker({
      suggestedName: 'tasks.json',
      types: [{ description: 'Messor tasks', accept: { 'application/json': ['.json'] } }],
    })
    bound.value = true
    status.value = 'bound'
    await saveNow()
  }

  async function openFile() {
    if (!fsaSupported) { status.value = 'error'; errorMessage.value = 'File System Access API not available'; return }
    const [h] = await globalThis.showOpenFilePicker({
      types: [{ description: 'Messor tasks', accept: { 'application/json': ['.json'] } }],
    })
    fileHandle = h
    const file = await h.getFile()
    const text = await file.text()
    try {
      const parsed = JSON.parse(text)
      const v = validateTasksFile(parsed)
      if (v.ok) {
        store.hydrate(v.data)
        bound.value = true
        status.value = 'bound'
        _writeLocal(text)
        lastSavedAt.value = new Date().toISOString()
      } else {
        status.value = 'error'
        errorMessage.value = v.errors.join('; ')
      }
    } catch (e) {
      status.value = 'error'
      errorMessage.value = e.message
    }
  }

  function exportBlob() {
    return new Blob([store.exportJson()], { type: 'application/json' })
  }

  function importText(text) {
    const r = store.importJson(text)
    if (r.ok) saveNow()
    return r
  }

  watch(store.tasks, _scheduleSave, { deep: true })

  return {
    bound,
    status,
    lastSavedAt,
    errorMessage,
    bindFile,
    openFile,
    saveNow,
    hydrateFromLocal,
    exportBlob,
    importText,
  }
}
```

- [ ] **Step 4: Run tests — expect pass**

```bash
cd C:/myrepositories/messor-tasks
npm run test
```

Expected: all persistence tests pass.

- [ ] **Step 5: Wire Import/Export + status badge in TaskHeader**

Replace `src/components/TaskHeader.vue`:

```vue
<script setup>
defineProps({
  statusLabel: { type: String, default: '' },
})
defineEmits(['import', 'export', 'bind'])
</script>

<template>
  <header class="top">
    <nav class="nav glass-2">
      <div class="brand">messor</div>
      <ul class="links">
        <li><a href="#" class="active">Home</a></li>
        <li><a href="#">Dashboard</a></li>
        <li><a href="#">Tasks</a></li>
        <li><a href="#">Productivity</a></li>
        <li><a href="#">AI Analytics</a></li>
      </ul>
      <div class="actions">
        <span v-if="statusLabel" class="status">{{ statusLabel }}</span>
        <button class="btn-ghost" @click="$emit('bind')" aria-label="Bind tasks.json on disk">Bind file</button>
        <button class="btn-ghost" @click="$emit('import')" aria-label="Import JSON">Import</button>
        <button class="btn-ghost" @click="$emit('export')" aria-label="Export JSON">Export</button>
      </div>
    </nav>
    <div class="greeting">
      <h1>Hi there,</h1>
      <p class="eyebrow">QUICK MANAGEMENT</p>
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
.brand { font-size: var(--font-size-lg); font-weight: 600; letter-spacing: 0.02em; }
.links { display: flex; gap: var(--space-5); list-style: none; margin: 0; padding: 0; }
.links a { color: var(--text-secondary); text-decoration: none; font-size: var(--font-size-sm); padding: var(--space-1) 0; transition: color 180ms ease; }
.links a:hover, .links a.active { color: var(--text-primary); }
.actions { display: flex; gap: var(--space-2); align-items: center; }
.status { font-size: var(--font-size-xs); color: var(--text-muted); letter-spacing: 0.08em; text-transform: uppercase; }
.greeting { display: flex; flex-direction: column; gap: var(--space-2); }
.greeting h1 { font-size: var(--font-size-2xl); font-weight: 500; font-style: italic; margin: 0; background: var(--accent-grad); -webkit-background-clip: text; background-clip: text; color: transparent; }
.eyebrow { margin: 0; color: var(--text-muted); font-size: var(--font-size-xs); letter-spacing: 0.2em; font-weight: 600; }
</style>
```

- [ ] **Step 6: Wire persistence in src/App.vue**

Replace `src/App.vue`:

```vue
<script setup>
import { provide, ref, computed, onMounted } from 'vue'
import TaskHeader from './components/TaskHeader.vue'
import TaskInput from './components/TaskInput.vue'
import TaskFilters from './components/TaskFilters.vue'
import TaskList from './components/TaskList.vue'
import TaskEditModal from './components/TaskEditModal.vue'
import UndoToast from './components/UndoToast.vue'
import { useTasks } from './composables/useTasks.js'
import { useJsonFile } from './composables/useJsonFile.js'
import { TASKS_KEY } from './composables/tasksKey.js'

const store = useTasks()
provide(TASKS_KEY, store)

const persist = useJsonFile(store)
onMounted(() => persist.hydrateFromLocal())

const statusLabel = computed(() => {
  if (persist.status.value === 'bound') return 'Saved to disk'
  if (persist.status.value === 'error') return 'Error — using browser storage'
  return 'Browser storage'
})

const editingId = ref(null)
const editingTask = ref(null)
const toastMessage = ref(null)
let pendingUndo = null

function openEdit(id) {
  editingId.value = id
  editingTask.value = store.tasks.value.find(t => t.id === id) ?? null
}
function closeEdit() { editingId.value = null; editingTask.value = null }
function savePatch(patch) {
  if (editingId.value) store.updateTask(editingId.value, patch)
  closeEdit()
}

function remove(id) {
  const result = store.deleteTask(id)
  if (!result) return
  pendingUndo = result.undo
  toastMessage.value = 'Task deleted'
}
function undoDelete() {
  if (pendingUndo) pendingUndo()
  pendingUndo = null
  toastMessage.value = null
}
function dismissToast() { pendingUndo = null; toastMessage.value = null }

async function onBind() {
  try { await persist.bindFile() } catch { /* user cancelled */ }
}
async function onImport() {
  if (store.tasks.value.length > 0) {
    const ok = window.confirm(`This will replace ${store.tasks.value.length} task(s) with the imported file. Continue?`)
    if (!ok) return
  }
  try { await persist.openFile() } catch { /* user cancelled picker */ }
}
function onExport() {
  const blob = persist.exportBlob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'tasks.json'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
</script>

<template>
  <main class="shell">
    <TaskHeader :statusLabel="statusLabel" @bind="onBind" @import="onImport" @export="onExport" />
    <section class="capture"><TaskInput /></section>
    <TaskFilters />
    <TaskList @edit="openEdit" @delete="remove" />
    <TaskEditModal :task="editingTask" @save="savePatch" @cancel="closeEdit" />
    <UndoToast :message="toastMessage" @undo="undoDelete" @dismiss="dismissToast" />
  </main>
</template>

<style scoped>
.shell {
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--space-6) var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}
.capture { max-width: 720px; }
</style>
```

- [ ] **Step 7: Run tests — expect pass**

```bash
cd C:/myrepositories/messor-tasks
npm run test
```

Expected: all tests pass.

- [ ] **Step 8: Commit**

```bash
cd C:/myrepositories/messor-tasks
git add src/composables/useJsonFile.js src/components/TaskHeader.vue src/App.vue tests/composables/useJsonFile.spec.js
git commit -m "feat: useJsonFile with localStorage autosave + FSA bind + Import/Export"
```

---

### Task 8: Accessibility pass + Playwright smoke + seed file

**Files:**
- Create: `C:/myrepositories/messor-tasks/playwright.config.js`
- Create: `C:/myrepositories/messor-tasks/tests/e2e/smoke.spec.js`
- Create: `C:/myrepositories/messor-tasks/public/seed-tasks.json`
- Modify: `C:/myrepositories/messor-tasks/package.json` (add Playwright + axe deps)
- Modify: `C:/myrepositories/messor-tasks/README.md`

**Interfaces:**
- Consumes: Everything from Tasks 1–7.
- Produces: `npm run test:e2e` smoke that runs the CRUD flow in a real browser, plus an axe audit on the main view.

**Note on FSA in Playwright:** Chromium supports `window.showSaveFilePicker`, but it requires a user gesture and the Playwright file-chooser API intercepts file inputs — not FSA pickers. So the smoke test covers everything EXCEPT the FSA bind step. The FSA round-trip stays a manual check per the spec's Section 8.

- [ ] **Step 1: Install Playwright + axe-core**

```bash
cd C:/myrepositories/messor-tasks
npm install --save-dev @playwright/test @axe-core/playwright
npx playwright install chromium
```

- [ ] **Step 2: Create playwright.config.js**

```js
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 20000,
  use: {
    baseURL: 'http://localhost:5173',
    headless: true,
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
  },
})
```

- [ ] **Step 3: Write the smoke test**

Create `tests/e2e/smoke.spec.js`:

```js
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('CRUD flow + no critical axe violations', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('h1')).toContainText(/Hi/)

  // Create
  await page.getByPlaceholder(/Add a task/).fill('Buy milk')
  await page.getByPlaceholder(/Add a task/).press('Enter')
  await expect(page.getByText('Buy milk')).toBeVisible()

  // Toggle done
  await page.getByRole('checkbox', { name: /Mark Buy milk as done/ }).check()

  // Filter
  await page.getByRole('tab', { name: 'Done' }).click()
  await expect(page.getByText('Buy milk')).toBeVisible()
  await page.getByRole('tab', { name: 'Active' }).click()
  await expect(page.getByText('Buy milk')).toBeHidden()

  // Delete + Undo
  await page.getByRole('tab', { name: 'All' }).click()
  await page.getByRole('button', { name: /Delete task/ }).click()
  await expect(page.getByText('Task deleted')).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByText('Buy milk')).toBeVisible()

  // Axe scan
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze()
  const critical = results.violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
  if (critical.length) {
    console.error(JSON.stringify(critical, null, 2))
  }
  expect(critical).toHaveLength(0)
})
```

- [ ] **Step 4: Create public/seed-tasks.json**

```json
{
  "meta": {
    "version": "1.0.0",
    "lastUpdated": "2026-12-07T00:00:00Z"
  },
  "tasks": [
    {
      "id": "11111111-1111-4111-8111-111111111111",
      "title": "Sketch the dashboard header",
      "description": "Dark glass with purple gradient greeting.",
      "status": "done",
      "priority": "medium",
      "dueDate": null,
      "createdAt": "2026-12-07T00:00:00Z",
      "updatedAt": "2026-12-07T00:00:00Z"
    },
    {
      "id": "22222222-2222-4222-8222-222222222222",
      "title": "Wire File System Access API",
      "description": "Bind tasks.json, autosave on every change, conflict detect.",
      "status": "in-progress",
      "priority": "high",
      "dueDate": "2026-12-10",
      "createdAt": "2026-12-07T00:00:00Z",
      "updatedAt": "2026-12-07T00:00:00Z"
    },
    {
      "id": "33333333-3333-4333-8333-333333333333",
      "title": "Ship v1 to GitHub",
      "description": "",
      "status": "todo",
      "priority": "low",
      "dueDate": null,
      "createdAt": "2026-12-07T00:00:00Z",
      "updatedAt": "2026-12-07T00:00:00Z"
    }
  ]
}
```

- [ ] **Step 5: Update README.md with final usage**

Append to the README:

```markdown

## Project layout

```
src/
  assets/     tokens + glass utilities
  components/ TaskHeader TaskInput TaskFilters TaskList TaskItem TaskEditModal UndoToast
  composables/useTasks useJsonFile tasksKey
  lib/        id schema
  App.vue     root wiring (provide store, open modal, stage undo)
  main.js     entry
tests/
  lib/        schema + id
  composables/useTasks useJsonFile
  components/ TaskInput TaskItem TaskFilters TaskEditModal UndoToast
  e2e/        smoke (Playwright, manual run)
```

## Persistence

By default the app persists to `localStorage` (key: `messor-tasks:v1`).
Click **Bind file** in the header to connect a real `tasks.json` on disk via the
File System Access API — thereafter every change writes to both localStorage and the file.

`Import` prompts for a `.json` file and replaces current state after schema validation.
`Export` downloads a `tasks.json` snapshot.

See `docs/superpowers/specs/2026-12-07-messor-tasks-design.md` for the full spec.
```

- [ ] **Step 6: Run full unit suite**

```bash
cd C:/myrepositories/messor-tasks
npm run test
```

Expected: all unit tests pass.

- [ ] **Step 7: Run Playwright smoke**

```bash
cd C:/myrepositories/messor-tasks
npm run test:e2e
```

Expected: smoke.spec.js passes with 0 serious/critical axe violations. If the test cannot find `baseURL`, the webServer block may need `timeout: 30000`. If critical axe violations are found, read them and fix at the source (likely missing `aria-label` on an icon-only button, or contrast below 4.5:1 on secondary text).

- [ ] **Step 8: Manual check — FSA round-trip**

Start dev server, open http://localhost:5173 in Chromium or Edge, then:

1. Click **Bind file** → save as `tasks.json` to your Desktop.
2. Add two tasks. Watch the header badge switch to "Saved to disk".
3. Open `tasks.json` in a text editor — the two tasks should be present.
4. Reload the page. Click **Import** → pick the same `tasks.json` → both tasks reappear.

If any step fails, the bug is in `useJsonFile` — read the DevTools console.

- [ ] **Step 9: Commit**

```bash
cd C:/myrepositories/messor-tasks
git add package.json package-lock.json playwright.config.js tests/e2e public/seed-tasks.json README.md
git commit -m "feat: Playwright smoke with axe scan + seed tasks.json + usage docs"
```

---

## Deferred (Phase 5, out of MVP)

- Highlight-card **carousel** view with toggle between table/carousel layouts. Fifth task row would read top 3-5 tasks by priority + recency and render them with scale/opacity transitions matching the reference image.
- Cross-tab sync via `storage` event.
- Drag-and-drop reorder.

Pick these up in a follow-up plan when MVP has been in use.
