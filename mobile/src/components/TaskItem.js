import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';

const PRIORITY_COLORS = {
  low: theme.colors.priorityLow,
  medium: theme.colors.priorityMed,
  high: theme.colors.priorityHigh,
};

export default function TaskItem({ task, onToggle, onEdit, onDelete }) {
  const done = task.status === 'done';
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        onPress={() => onToggle(task.id)}
        style={[styles.checkbox, done && styles.checkboxDone]}
        hitSlop={8}
      >
        {done && <Text style={styles.checkmark}>✓</Text>}
      </Pressable>
      <View style={styles.body}>
        <Text
          style={[styles.title, done && styles.titleDone]}
          numberOfLines={2}
        >
          {task.title}
        </Text>
        <View style={styles.meta}>
          <View style={[styles.chip, { borderColor: `${PRIORITY_COLORS[task.priority]}55` }]}>
            <Text style={[styles.chipText, { color: PRIORITY_COLORS[task.priority] }]}>
              {task.priority}
            </Text>
          </View>
          {task.dueDate && (
            <View style={styles.chip}>
              <Text style={styles.chipText}>{task.dueDate}</Text>
            </View>
          )}
          {task.status === 'in-progress' && (
            <View style={styles.chip}>
              <Text style={styles.chipText}>in progress</Text>
            </View>
          )}
        </View>
      </View>
      <View style={styles.actions}>
        <Pressable onPress={() => onEdit(task.id)} hitSlop={8} style={styles.actionBtn}>
          <Text style={styles.actionText}>Edit</Text>
        </Pressable>
        <Pressable onPress={() => onDelete(task.id)} hitSlop={8} style={styles.actionBtn}>
          <Text style={[styles.actionText, styles.actionDanger]}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s3,
    paddingHorizontal: theme.space.s4,
    paddingVertical: theme.space.s3,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.stroke,
  },
  checkbox: {
    width: 20, height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: theme.colors.strokeStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
  },
  checkboxDone: { backgroundColor: theme.colors.accent, borderColor: theme.colors.accentDark },
  checkmark: { color: '#fff', fontSize: 12, fontWeight: '700', lineHeight: 14 },
  body: { flex: 1, gap: 4 },
  title: {
    fontSize: theme.font.md,
    color: theme.colors.textPrimary,
  },
  titleDone: { textDecorationLine: 'line-through', color: theme.colors.textMuted },
  meta: { flexDirection: 'row', gap: theme.space.s2, flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: theme.space.s2,
    paddingVertical: 2,
    borderRadius: theme.radius.chip,
    borderWidth: 1,
    borderColor: theme.colors.stroke,
    backgroundColor: theme.colors.surface2,
  },
  chipText: { fontSize: theme.font.xs, color: theme.colors.textSecondary, fontWeight: '500' },
  actions: { flexDirection: 'row', gap: theme.space.s1 },
  actionBtn: { paddingHorizontal: theme.space.s2, paddingVertical: theme.space.s1, borderRadius: 6 },
  actionText: { fontSize: theme.font.sm, color: theme.colors.textSecondary, fontWeight: '500' },
  actionDanger: { color: theme.colors.danger },
});
