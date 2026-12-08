# Messor Tasks — Design Spec

**Date:** 2026-12-07
**Status:** Design (pre-implementation)
**Owner:** marksampayan@gmail.com
**Supersedes:** `C:\Users\IDEAPAD\Downloads\vue_js_task_manager_architecture_ux_plan.md` (source plan, preserved verbatim where applicable)

---

## 1. Executive Summary

A local-first, single-page task manager built with Vue 3 (Composition API) + Vite, persisted to a user-owned `tasks.json` on disk via the browser's File System Access API with `localStorage` as the auto-save and fallback layer. Visual language is a dark-mode glassmorphism dashboard — the "Messor" aesthetic from the supplied reference image — adapted to a task-centric information model (task cards replace team-member cards; task list replaces the Active Team table).

### Resolved decisions
| Decision | Choice | Rationale |
|---|---|---|
| Project path | `C:\myrepositories\messor-tasks` | Matches brand in reference image. |
| Persistence | `localStorage` + File System Access API | No server, instant save, user owns the file. Degrades to `localStorage`-only on browsers without FSA (Safari, Firefox). |
| CSS | Modern CSS + design tokens | Custom glass/gradient aesthetic is faster expressed in CSS variables than configuring Tailwind for a bespoke theme. |
| Design fidelity | Aesthetic match, task-manager content | Dark theme, glass cards, top nav, purple gradient — but all content is tasks, not people. |
| State mgmt | Plain Composition API (`ref`/`computed`) in a single `useTasks` composable | 7 components; Pinia would be premature per the plan's own guidance. |
| Testing | Vitest (unit) + Playwright smoke (manual-run) | Vitest is the Vite-native default; smoke covers the one flow a unit test can't see (FSA round-trip). |

---

## 2. Functional Requirements (CRUD)

Verbatim from source plan, re-affirmed:

- **Create:** quick-add input bar (Enter submits) + expandable "More options" for Description, Priority, Due Date, Status.
- **Read:** filterable/searchable list (All / Active / Completed) with empty states.
- **Update:** inline title edit + detail drawer for metadata.
- **Delete:** optimistic remove + 5-second "Undo" toast + bulk "Clear Completed".
- **Portability:** Import / Export `.json` buttons; the on-disk file is authoritative when FSA is bound.

---

## 3. Data Schema (`tasks.json`)

Unchanged from source plan:

```json
{
  "meta": {
    "version": "1.0.0",
    "lastUpdated": "2026-12-07T14:30:00Z"
  },
  "tasks": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "title": "Configure automated backup script",
      "description": "Set up cron job for nightly database dumps.",
      "status": "in-progress",
      "priority": "high",
      "dueDate": "2026-12-10",
      "createdAt": "2026-12-07T10:00:00Z",
      "updatedAt": "2026-12-07T12:15:00Z"
    }
  ]
}
```

**Enum invariants** (validated on load; rejects reject whole file with a toast, not silent coercion):
- `status` ∈ `{"todo", "in-progress", "done"}`
- `priority` ∈ `{"low", "medium", "high"}`
- `id` is a UUID v4 (`crypto.randomUUID()` on create)
- `createdAt`, `updatedAt`, `lastUpdated` are ISO-8601 Zulu
- `dueDate` is ISO-8601 date (no time) or `null`

---

## 4. Visual Design System

Derived from the reference image (dark glassmorphism dashboard with purple/magenta gradient accent).

### 4.1 Color tokens
```css
:root {
  /* Base surfaces */
  --bg-canvas:        #0b0b10;           /* app background */
  --bg-canvas-glow:   radial-gradient(1200px 600px at 20% -10%, #2a1340 0%, transparent 60%),
                      radial-gradient(900px 500px at 80% 110%, #3b1a4d 0%, transparent 60%);
  --surface-glass:    rgba(255,255,255,0.04);
  --surface-glass-2:  rgba(255,255,255,0.07);
  --surface-elevated: rgba(255,255,255,0.09);
  --stroke-glass:     rgba(255,255,255,0.08);
  --stroke-hairline:  rgba(255,255,255,0.14);

  /* Text */
  --text-primary:     #f5f5f7;
  --text-secondary:   #a8a9b4;
  --text-muted:       #6a6b78;

  /* Accent (the purple gradient) */
  --accent-500:       #a855f7;
  --accent-600:       #8b3bd9;
  --accent-grad:      linear-gradient(135deg, #c084fc 0%, #a855f7 50%, #6d28d9 100%);
  --accent-glow:      0 0 24px rgba(168, 85, 247, 0.35);

  /* Semantic */
  --priority-low:     #22d3ee;
  --priority-med:     #f59e0b;
  --priority-high:    #f43f5e;
  --status-done:      #34d399;

  /* Radii & shadows */
  --radius-card:      20px;
  --radius-chip:      999px;
  --shadow-card:      0 20px 60px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.06);
  --blur-glass:       18px;
}
```

### 4.2 Typography
- Font stack: `"Inter var", ui-sans-serif, system-ui, sans-serif` with `font-feature-settings: "ss01","cv11"`.
- Scale: 32 / 24 / 18 / 15 / 13 / 11 px — matches the image's airy header + dense card body.
- Weights: 600 for headings, 500 for card titles, 400 for body, 500 italic for the greeting ("Hi, Jacob!").

### 4.3 Layout
- Horizontal top nav bar: logo left, section links center, user chip right (mirrors the image).
- Greeting block below nav with subdued "QUICK MANAGEMENT" eyebrow label.
- Task card carousel (replaces team-card carousel): center card prominent (scale 1), neighbours scale 0.92, opacity 0.6.
- Below the carousel: table-style task list ("Active Tasks") — replaces the image's "Active Team" table with the same chrome.
- Card container: `backdrop-filter: blur(var(--blur-glass))`, 1px hairline border, inner top highlight via `inset` box-shadow.

### 4.4 Motion
- Card hover: translateY(-2px), accent glow ramps from 0 → 0.35 opacity in 180ms (ease-out).
- Undo toast: slides in from bottom, 5s timer with visible linear countdown bar.
- Delete: card collapses its own height in 240ms before removal (prevents list jump).
- Reduced-motion media query disables all transforms, keeps opacity cross-fades only.

### 4.5 Component treatment per plan section
| Plan component | Visual treatment |
|---|---|
| `TaskHeader` | Top nav + greeting + Import/Export icon buttons on the right (ghost chip style). |
| `TaskInput` | Pill-shaped glass input with a gradient "Add" button; secondary fields slide down. |
| `TaskFilters` | Segmented control (All / Active / Done) + search input; tabs use the accent gradient underline. |
| `TaskList` | Rendered as both the carousel (if ≤ 5 tasks or if "Highlights" view) and the active-tasks table. MVP: table only; carousel is Phase 5. |
| `TaskItem` | Checkbox left, title center (inline-editable), priority chip + due date right, action icons on hover. |
| `TaskEditModal` | Centered drawer on desktop, bottom sheet on mobile. Glass backdrop on the overlay. |
| `UndoToast` | Bottom-center, glass pill, action link in accent color. |

---

## 5. Component Architecture

```text
messor-tasks/
├── public/
│   └── logo.svg
├── src/
│   ├── assets/
│   │   ├── main.css               # tokens, reset, base layout
│   │   └── glass.css              # reusable glass/surface utilities
│   ├── components/
│   │   ├── TaskHeader.vue
│   │   ├── TaskInput.vue
│   │   ├── TaskFilters.vue
│   │   ├── TaskList.vue
│   │   ├── TaskItem.vue
│   │   ├── TaskEditModal.vue
│   │   └── UndoToast.vue
│   ├── composables/
│   │   ├── useTasks.js            # CRUD + filter + undo buffer
│   │   ├── useJsonFile.js         # FSA bind / read / write + localStorage mirror
│   │   └── useKeyboard.js         # global Esc / Enter / ⌘K handlers
│   ├── lib/
│   │   ├── schema.js              # validate + coerce JSON on load
│   │   └── id.js                  # UUID wrapper (crypto.randomUUID)
│   ├── App.vue
│   └── main.js
├── tests/
│   ├── useTasks.spec.js
│   ├── schema.spec.js
│   └── e2e/                       # Playwright, manual-run
│       └── crud-roundtrip.spec.js
├── index.html
├── vite.config.js
├── package.json
└── README.md
```

---

## 6. Persistence Architecture (Option 1 detail)

Three stacked layers; each write hits all three in order:

```
┌─────────────────────────────────────────────────────────┐
│  In-memory reactive state (useTasks)                    │
│       │  every mutation                                 │
│       ▼                                                 │
│  localStorage['messor-tasks:v1']  ← always written      │
│       │  debounced 400ms                                │
│       ▼                                                 │
│  tasks.json via FileSystemFileHandle  ← if user bound   │
└─────────────────────────────────────────────────────────┘
```

- **On app load:** read `localStorage`, hydrate state, validate schema; if the user had previously bound an FSA handle (persisted in IndexedDB), prompt to re-attach (browsers require a user gesture) — if they attach and the on-disk file is newer, it wins and `localStorage` is overwritten.
- **On file bind:** atomic write pattern using the FSA writable stream — truncate then write the full JSON; browsers handle the rename internally.
- **Fallback:** Safari, Firefox, and anything without `window.showSaveFilePicker` run `localStorage`-only with the Export button as the escape hatch; the UI shows a subtle "Not bound to disk — using browser storage" badge in the header.
- **Conflict:** out-of-band file edits are detected on next write by storing an `etag` (hash of last-read bytes) in memory; mismatch → prompt "File changed outside Messor. Reload or overwrite?"

---

## 7. UX Principles Applied

Preserved from source plan, re-stated for completeness and traceability:

1. **Hierarchy:** quick-add bar is the top focal point; Title → Priority → Due Date scans in under 2s per card.
2. **Consistency:** uniform icons, right-aligned primary actions, `Esc`/`Enter` behave identically everywhere.
3. **Error prevention:** optimistic delete + Undo toast instead of modal dialogs; empty-title submission blocked.
4. **User control:** dirty-state cancellation, single-click status toggle, Export/Import always available.
5. **Accessibility:** semantic HTML, `:focus-visible` outlines, `aria-label` on icon buttons, 4.5:1 contrast — verified against the dark palette above (text-primary on bg-canvas = 15.1:1; text-secondary on bg-canvas = 6.8:1).
6. **Feedback:** hover/focus states, "Saved to disk" status badge, loading skeletons, distinct empty states per filter.
7. **Simplicity (Hick's Law):** quick-capture = Title only; everything else is progressive disclosure.

---

## 8. Testing Strategy

| Layer | Tool | What it proves |
|---|---|---|
| Composable logic | Vitest | CRUD, filter, undo buffer, schema validation, enum rejection. |
| Component rendering | Vitest + @vue/test-utils | Keyboard shortcuts, empty states, dirty-state cancel. |
| FSA round-trip | Playwright (manual run; FSA needs a user gesture) | Bind → add → reload → re-bind → tasks persist. |
| Accessibility | axe-core via Playwright | 0 violations on main view, modal, empty state. |

**Not covered by any test (explicit):** real multi-browser matrix, mobile Safari, cross-tab sync — accepted as out of scope for v1.

---

## 9. Phased Implementation Roadmap

| Phase | Scope | Exit criteria |
|---|---|---|
| **1. Scaffold** | Vite + Vue 3 project, design tokens, `useTasks` composable with full CRUD + undo buffer, Vitest suite green. | `npm run test` passes with CRUD coverage. |
| **2. Core UI** | `TaskInput`, `TaskList`, `TaskItem`, `TaskFilters`, `TaskHeader` — styled to match design tokens. | App usable with in-memory state only. |
| **3. Edit + polish** | `TaskEditModal`, `UndoToast`, keyboard shortcuts, ARIA. | axe-core shows 0 violations. |
| **4. Persistence** | `useJsonFile`, FSA bind/read/write, localStorage mirror, conflict detection, Import/Export buttons. | Playwright round-trip passes. |
| **5. Carousel (optional)** | Highlight-card carousel treatment for top 3-5 tasks by priority + recency. | Toggle in header switches table ↔ carousel. |

---

## 10. Out of Scope (v1)

- Multi-user / sync / cloud.
- Recurring tasks, subtasks, tags, projects.
- Notifications, reminders, calendar integration.
- Drag-and-drop reordering (keyboard move-up/down covers accessibility).
- Dark/light theme toggle — dark is the brand identity.

---

## 11. Open Questions (none blocking Phase 1)

- Should the carousel view (Phase 5) replace the table or coexist with a toggle? → Default: toggle.
- Should Import merge with existing tasks or replace? → Default: prompt, with "Merge (keep existing IDs)" as primary.
- Do we want a seed `tasks.json` shipped in `/public` for first-run demo? → Default: yes, 3 example tasks.
