import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { theme } from '../theme';

function formatDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function TaskEditModal({ task, onSave, onCancel }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('todo');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState(null);
  const [showPicker, setShowPicker] = useState(false);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
      setStatus(task.status);
      setPriority(task.priority);
      setDueDate(task.dueDate);
    }
  }, [task]);

  const save = () => {
    if (!title.trim()) return;
    onSave({ title: title.trim(), description, status, priority, dueDate });
  };

  return (
    <Modal visible={!!task} transparent animationType="fade" onRequestClose={onCancel}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={StyleSheet.absoluteFillObject} onPress={onCancel} />
        <View style={styles.panel}>
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <Text style={styles.heading}>Edit task</Text>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Title</Text>
              <TextInput
                style={styles.input}
                value={title}
                onChangeText={setTitle}
                placeholder="Title"
                placeholderTextColor={theme.colors.textMuted}
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Description</Text>
              <TextInput
                style={[styles.input, styles.multiline]}
                value={description}
                onChangeText={setDescription}
                multiline
              />
            </View>
            <View style={styles.row}>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Status</Text>
                <View style={styles.pickerWrap}>
                  <Picker selectedValue={status} onValueChange={setStatus} style={styles.picker} mode="dropdown">
                    <Picker.Item label="To do" value="todo" />
                    <Picker.Item label="In progress" value="in-progress" />
                    <Picker.Item label="Done" value="done" />
                  </Picker>
                </View>
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Priority</Text>
                <View style={styles.pickerWrap}>
                  <Picker selectedValue={priority} onValueChange={setPriority} style={styles.picker} mode="dropdown">
                    <Picker.Item label="Low" value="low" />
                    <Picker.Item label="Medium" value="medium" />
                    <Picker.Item label="High" value="high" />
                  </Picker>
                </View>
              </View>
            </View>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Due date</Text>
              <Pressable style={styles.input} onPress={() => setShowPicker(true)}>
                <Text style={dueDate ? styles.dateText : styles.datePlaceholder}>{dueDate ?? 'Pick a date'}</Text>
              </Pressable>
              {dueDate && (
                <Pressable onPress={() => setDueDate(null)}>
                  <Text style={styles.dateClear}>Clear</Text>
                </Pressable>
              )}
              {showPicker && (
                <DateTimePicker
                  value={dueDate ? new Date(dueDate) : new Date()}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'inline' : 'default'}
                  onChange={(e, d) => {
                    setShowPicker(Platform.OS === 'ios');
                    if (e.type === 'set' && d) setDueDate(formatDate(d));
                  }}
                />
              )}
            </View>
            <View style={styles.actions}>
              <Pressable style={styles.ghost} onPress={onCancel}>
                <Text style={styles.ghostText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.primary} onPress={save}>
                <Text style={styles.primaryText}>Save</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20,22,28,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.space.s5,
  },
  panel: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '90%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.card,
    borderWidth: 1,
    borderColor: theme.colors.stroke,
  },
  scroll: { padding: theme.space.s5, gap: theme.space.s4 },
  heading: { fontSize: theme.font.xl, fontWeight: '600', color: theme.colors.textPrimary },
  field: { gap: theme.space.s1, flex: 1 },
  fieldLabel: { fontSize: theme.font.sm, color: theme.colors.textSecondary, fontWeight: '500' },
  input: {
    paddingHorizontal: theme.space.s3,
    paddingVertical: theme.space.s2,
    borderWidth: 1,
    borderColor: theme.colors.stroke,
    borderRadius: 8,
    color: theme.colors.textPrimary,
    fontSize: theme.font.md,
    backgroundColor: theme.colors.surface,
    minHeight: 40,
    justifyContent: 'center',
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: theme.space.s3 },
  pickerWrap: {
    borderWidth: 1,
    borderColor: theme.colors.stroke,
    borderRadius: 8,
    backgroundColor: theme.colors.surface,
    overflow: 'hidden',
    ...(Platform.OS === 'android' ? {} : { height: 40, justifyContent: 'center' }),
  },
  picker: { color: theme.colors.textPrimary, ...(Platform.OS === 'ios' ? { height: 40 } : {}) },
  dateText: { color: theme.colors.textPrimary, fontSize: theme.font.md },
  datePlaceholder: { color: theme.colors.textMuted, fontSize: theme.font.md },
  dateClear: { color: theme.colors.textMuted, fontSize: theme.font.xs, marginTop: 2 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: theme.space.s3, marginTop: theme.space.s2 },
  ghost: {
    paddingHorizontal: theme.space.s4,
    paddingVertical: theme.space.s2,
    borderRadius: theme.radius.chip,
    borderWidth: 1,
    borderColor: theme.colors.stroke,
  },
  ghostText: { color: theme.colors.textSecondary, fontWeight: '500' },
  primary: {
    paddingHorizontal: theme.space.s5,
    paddingVertical: theme.space.s2,
    borderRadius: theme.radius.chip,
    backgroundColor: theme.colors.accent,
  },
  primaryText: { color: '#fff', fontWeight: '600' },
});
