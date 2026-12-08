import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';

const DOT_COLORS = {
  info: theme.colors.accent,
  warning: theme.colors.priorityMed,
  error: theme.colors.priorityHigh,
};

export default function NotificationBar({ notifications, onDismiss, onUndo }) {
  if (!notifications.length) return null;
  return (
    <View style={styles.bar} pointerEvents="box-none">
      {notifications.map(n => (
        <Toast key={n.id} notification={n} onDismiss={onDismiss} onUndo={onUndo} />
      ))}
    </View>
  );
}

function Toast({ notification: n, onDismiss, onUndo }) {
  const timerRef = useRef(null);
  useEffect(() => {
    const ms = n.timeoutMs ?? 3000;
    timerRef.current = setTimeout(() => onDismiss(n.id), ms);
    return () => clearTimeout(timerRef.current);
  }, [n.id, n.timeoutMs, onDismiss]);

  return (
    <View style={styles.toast}>
      <View style={[styles.dot, { backgroundColor: DOT_COLORS[n.kind] ?? DOT_COLORS.info }]} />
      <Text style={styles.msg}>{n.message}</Text>
      {n.undoLabel && (
        <Pressable onPress={() => onUndo(n.id)} style={styles.action} hitSlop={6}>
          <Text style={styles.actionText}>{n.undoLabel}</Text>
        </Pressable>
      )}
      <Pressable onPress={() => onDismiss(n.id)} style={styles.dismiss} hitSlop={6}>
        <Text style={styles.dismissText}>×</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    top: 0,
    right: 0,
    left: 0,
    padding: theme.space.s3,
    gap: theme.space.s2,
    zIndex: 200,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s3,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.stroke,
    borderRadius: theme.radius.card,
    paddingHorizontal: theme.space.s4,
    paddingVertical: theme.space.s3,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  msg: { flex: 1, color: theme.colors.textPrimary, fontSize: theme.font.sm, lineHeight: 18 },
  action: { paddingHorizontal: theme.space.s3, paddingVertical: theme.space.s1 },
  actionText: { color: theme.colors.accentDark, fontWeight: '600', fontSize: theme.font.sm },
  dismiss: { paddingHorizontal: theme.space.s2 },
  dismissText: { color: theme.colors.textMuted, fontSize: theme.font.lg, lineHeight: 20 },
});
