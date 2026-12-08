import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, ensureAnonymousSession } from '../lib/supabase';
import { validateTasksFile } from '../lib/schema';

const CACHE_KEY = 'taskflow:v1';

function fromRow(r) {
  return {
    id: r.id,
    title: r.title,
    description: r.description ?? '',
    status: r.status,
    priority: r.priority,
    dueDate: r.due_date,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function toRow(t, userId) {
  return {
    id: t.id,
    user_id: userId,
    title: t.title,
    description: t.description ?? '',
    status: t.status,
    priority: t.priority,
    due_date: t.dueDate,
    created_at: t.createdAt,
    updated_at: t.updatedAt,
  };
}

/**
 * Wraps a useTasks store, syncing every mutation to Supabase and persisting
 * the latest snapshot in AsyncStorage for instant boot.
 */
export function useSupabaseSync(store, { onError } = {}) {
  const [status, setStatus] = useState('idle');
  const [userId, setUserId] = useState(null);
  const userIdRef = useRef(null);

  const reportError = useCallback((step, err) => {
    const msg = err?.message || String(err);
    setStatus('error');
    onError?.(step, msg);
  }, [onError]);

  const writeCache = useCallback(async () => {
    try { await AsyncStorage.setItem(CACHE_KEY, store.exportJson()); } catch { /* ignore */ }
  }, [store]);

  const init = useCallback(async () => {
    // 1. Instant boot from cache
    try {
      const raw = await AsyncStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const v = validateTasksFile(parsed);
        if (v.ok) store.hydrate(v.data);
      }
    } catch { /* corrupt cache; ignore */ }

    // 2. Anon auth
    setStatus('auth');
    let session;
    try { session = await ensureAnonymousSession(); }
    catch (e) { reportError('auth', e); return; }
    userIdRef.current = session.user.id;
    setUserId(session.user.id);

    // 3. Fetch from Supabase
    setStatus('loading');
    try {
      const { data, error } = await supabase
        .from('tasks')
        .select('id,title,description,status,priority,due_date,created_at,updated_at')
        .order('created_at', { ascending: false });
      if (error) throw error;
      store.hydrate({ tasks: data.map(fromRow) });
      writeCache();
      setStatus('ready');
    } catch (e) { reportError('fetch', e); }
  }, [store, reportError, writeCache]);

  // Wrap each mutation with a server round-trip + cache write.
  const addTask = useCallback((fields) => {
    const t = store.addTask(fields);
    writeCache();
    supabase.from('tasks').insert(toRow(t, userIdRef.current)).then(({ error }) => {
      if (error) reportError('insert', error);
    });
    return t;
  }, [store, writeCache, reportError]);

  const updateTask = useCallback((id, patch) => {
    const t = store.updateTask(id, patch);
    if (!t) return null;
    writeCache();
    const row = { updated_at: t.updatedAt };
    if ('title' in patch) row.title = t.title;
    if ('description' in patch) row.description = t.description;
    if ('status' in patch) row.status = t.status;
    if ('priority' in patch) row.priority = t.priority;
    if ('dueDate' in patch) row.due_date = t.dueDate;
    supabase.from('tasks').update(row).eq('id', id).then(({ error }) => {
      if (error) reportError('update', error);
    });
    return t;
  }, [store, writeCache, reportError]);

  const toggleDone = useCallback((id) => {
    const t = store.toggleDone(id);
    if (!t) return null;
    writeCache();
    supabase.from('tasks').update({ status: t.status, updated_at: t.updatedAt }).eq('id', id).then(({ error }) => {
      if (error) reportError('update', error);
    });
    return t;
  }, [store, writeCache, reportError]);

  const deleteTask = useCallback((id) => {
    const result = store.deleteTask(id);
    if (!result) return null;
    writeCache();
    const serverDelete = supabase.from('tasks').delete().eq('id', id).then(({ error }) => {
      if (error) reportError('delete', error);
    });
    const origUndo = result.undo;
    return {
      undo: () => {
        origUndo();
        writeCache();
        // find the restored task from store.tasks AFTER undo runs
        setTimeout(() => {
          const restored = store.tasks.find(t => t.id === id);
          if (restored) {
            serverDelete.finally(() => {
              supabase.from('tasks').insert(toRow(restored, userIdRef.current)).then(({ error }) => {
                if (error) reportError('undo-delete', error);
              });
            });
          }
        }, 0);
      },
    };
  }, [store, writeCache, reportError]);

  useEffect(() => { init(); /* once */ }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return { status, userId, addTask, updateTask, toggleDone, deleteTask };
}
