import { useCallback, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import TaskInput from '../components/TaskInput';
import TaskFilters from '../components/TaskFilters';
import TaskList from '../components/TaskList';
import TaskEditModal from '../components/TaskEditModal';
import NotificationBar from '../components/NotificationBar';
import { useTasks } from '../hooks/useTasks';
import { useSupabaseSync } from '../hooks/useSupabaseSync';
import { theme } from '../theme';

export default function HomeScreen() {
  const store = useTasks();
  const [notifications, setNotifications] = useState([]);
  const undoMap = useRef(new Map());
  const notifSeq = useRef(0);

  const notify = useCallback((opts) => {
    const id = `n-${++notifSeq.current}`;
    setNotifications(prev => [...prev, { id, ...opts }]);
    if (opts.undo) undoMap.current.set(id, opts.undo);
    return id;
  }, []);

  const dismissNotification = useCallback((id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
    undoMap.current.delete(id);
  }, []);

  const undoNotification = useCallback((id) => {
    const undo = undoMap.current.get(id);
    if (undo) undo();
    dismissNotification(id);
  }, [dismissNotification]);

  const onSyncError = useCallback((step, msg) => {
    notify({ message: `Sync failed (${step}): ${msg}`, kind: 'error', timeoutMs: 6000 });
  }, [notify]);

  const sync = useSupabaseSync(store, { onError: onSyncError });

  const [editingId, setEditingId] = useState(null);
  const editingTask = useMemo(
    () => (editingId ? store.tasks.find(t => t.id === editingId) : null),
    [editingId, store.tasks],
  );

  const onAdd = (fields) => {
    sync.addTask(fields);
  };

  const onEdit = (id) => setEditingId(id);
  const onSavePatch = (patch) => {
    if (editingId) {
      sync.updateTask(editingId, patch);
      notify({ message: 'Task updated', kind: 'info' });
    }
    setEditingId(null);
  };

  const onDelete = (id) => {
    const result = sync.deleteTask(id);
    if (!result) return;
    notify({
      message: 'Task deleted',
      kind: 'info',
      timeoutMs: 5000,
      undoLabel: 'Undo',
      undo: result.undo,
    });
  };

  const statusLabel =
    sync.status === 'auth'    ? 'Signing in…' :
    sync.status === 'loading' ? 'Loading tasks…' :
    sync.status === 'ready'   ? 'Synced' :
    sync.status === 'error'   ? 'Offline — using cache' : '';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Text style={styles.brand}>Taskflow</Text>
            {!!statusLabel && <Text style={styles.status}>{statusLabel}</Text>}
          </View>
          <Text style={styles.title}>My Tasks</Text>
          <TaskInput onAdd={onAdd} />
          <TaskFilters
            filter={store.filter} setFilter={store.setFilter}
            search={store.search} setSearch={store.setSearch}
            sort={store.sort} setSort={store.setSort}
          />
          <TaskList
            tasks={store.visible}
            totalCount={store.tasks.length}
            onToggle={sync.toggleDone}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        </ScrollView>
        <TaskEditModal
          task={editingTask}
          onSave={onSavePatch}
          onCancel={() => setEditingId(null)}
        />
        <NotificationBar
          notifications={notifications}
          onDismiss={dismissNotification}
          onUndo={undoNotification}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.bg },
  flex: { flex: 1 },
  scroll: { padding: theme.space.s4, gap: theme.space.s4 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { fontSize: theme.font.lg, fontWeight: '700', color: theme.colors.textPrimary, letterSpacing: -0.5 },
  status: { fontSize: theme.font.xs, color: theme.colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 },
  title: { fontSize: theme.font.xxl, fontWeight: '700', color: theme.colors.textPrimary, letterSpacing: -0.5 },
});
