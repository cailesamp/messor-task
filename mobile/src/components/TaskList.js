import { FlatList, StyleSheet, Text, View } from 'react-native';
import TaskItem from './TaskItem';
import { theme } from '../theme';

export default function TaskList({ tasks, totalCount, onToggle, onEdit, onDelete }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={styles.title}>Active tasks</Text>
        <Text style={styles.count}>{tasks.length} shown</Text>
      </View>
      {tasks.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyText}>
            {totalCount === 0
              ? 'No tasks yet. Add one above to get started.'
              : 'No tasks match the current filter.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={tasks}
          keyExtractor={(t) => t.id}
          renderItem={({ item }) => (
            <TaskItem task={item} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />
          )}
          scrollEnabled={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.stroke,
    borderRadius: theme.radius.card,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    padding: theme.space.s4,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.stroke,
    backgroundColor: theme.colors.surface2,
  },
  title: { fontSize: theme.font.md, fontWeight: '600', color: theme.colors.textPrimary },
  count: { fontSize: theme.font.sm, color: theme.colors.textSecondary },
  empty: {
    padding: theme.space.s7,
    alignItems: 'center',
    gap: theme.space.s3,
  },
  emptyIcon: { fontSize: 36 },
  emptyText: { color: theme.colors.textSecondary, textAlign: 'center', maxWidth: 260 },
});
