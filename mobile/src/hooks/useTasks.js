import { useCallback, useMemo, useState } from 'react';
import { blankTask, validateTasksFile } from '../lib/schema';

const PRIORITY_RANK = { high: 3, medium: 2, low: 1 };

export function useTasks() {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('created-desc');

  const addTask = useCallback((fields) => {
    const title = (fields?.title ?? '').trim();
    if (!title) throw new Error('title is required');
    const t = blankTask({ ...fields, title });
    setTasks(prev => [...prev, t]);
    return t;
  }, []);

  const updateTask = useCallback((id, patch) => {
    let updated = null;
    setTasks(prev => prev.map(t => {
      if (t.id !== id) return t;
      updated = { ...t, ...patch, updatedAt: new Date().toISOString() };
      return updated;
    }));
    return updated;
  }, []);

  const toggleDone = useCallback((id) => {
    let updated = null;
    setTasks(prev => prev.map(t => {
      if (t.id !== id) return t;
      const next = t.status === 'done' ? 'todo' : 'done';
      updated = { ...t, status: next, updatedAt: new Date().toISOString() };
      return updated;
    }));
    return updated;
  }, []);

  const deleteTask = useCallback((id) => {
    let removed = null;
    let index = -1;
    setTasks(prev => {
      index = prev.findIndex(t => t.id === id);
      if (index === -1) return prev;
      removed = prev[index];
      return [...prev.slice(0, index), ...prev.slice(index + 1)];
    });
    if (!removed) return null;
    return {
      undo: () => setTasks(prev => [...prev.slice(0, index), removed, ...prev.slice(index)]),
    };
  }, []);

  const clearCompleted = useCallback(() => {
    let removed = [];
    setTasks(prev => {
      removed = [];
      const kept = prev.filter((t, i) => {
        if (t.status === 'done') { removed.push({ index: i, task: t }); return false; }
        return true;
      });
      return kept;
    });
    return {
      count: removed.length,
      undo: () => setTasks(prev => {
        const next = [...prev];
        for (const { index, task } of removed) next.splice(index, 0, task);
        return next;
      }),
    };
  }, []);

  const hydrate = useCallback((data) => setTasks(data.tasks.slice()), []);

  const importJson = useCallback((json) => {
    let parsed;
    try { parsed = JSON.parse(json); } catch (e) { return { ok: false, errors: [`invalid JSON: ${e.message}`] }; }
    const v = validateTasksFile(parsed);
    if (!v.ok) return v;
    hydrate(v.data);
    return { ok: true };
  }, [hydrate]);

  const exportJson = useCallback(() => JSON.stringify({
    meta: { version: '1.0.0', lastUpdated: new Date().toISOString() },
    tasks,
  }, null, 2), [tasks]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = tasks.filter(t => {
      if (filter === 'active' && t.status === 'done') return false;
      if (filter === 'done' && t.status !== 'done') return false;
      if (!q) return true;
      return t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q);
    });
    const sorted = filtered.slice();
    switch (sort) {
      case 'created-asc':
        sorted.sort((a, b) => a.createdAt.localeCompare(b.createdAt)); break;
      case 'due-asc':
        sorted.sort((a, b) => {
          if (a.dueDate === b.dueDate) return b.createdAt.localeCompare(a.createdAt);
          if (a.dueDate === null) return 1;
          if (b.dueDate === null) return -1;
          return a.dueDate.localeCompare(b.dueDate);
        }); break;
      case 'priority-desc':
        sorted.sort((a, b) => {
          const d = PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
          return d !== 0 ? d : b.createdAt.localeCompare(a.createdAt);
        }); break;
      default:
        sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return sorted;
  }, [tasks, filter, search, sort]);

  return {
    tasks, visible, filter, search, sort,
    setFilter, setSearch, setSort,
    addTask, updateTask, toggleDone, deleteTask, clearCompleted,
    hydrate, importJson, exportJson,
  };
}
