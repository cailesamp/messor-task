import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { theme } from '../theme';

const PRIORITIES = ['low', 'medium', 'high'];

function formatDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function TaskInput({ onAdd }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState(null); // 'YYYY-MM-DD' | null
  const [showPicker, setShowPicker] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const canSubmit = title.trim().length > 0;

  const submit = () => {
    if (!canSubmit) return;
    onAdd({ title: title.trim(), description, priority, dueDate });
    setTitle('');
    setDescription('');
    setPriority('medium');
    setDueDate(null);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2000);
  };

  return (
    <View style={styles.card}>
      <TextInput
        style={styles.title}
        placeholder="What needs doing?"
        placeholderTextColor={theme.colors.textMuted}
        value={title}
        onChangeText={setTitle}
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <TextInput
        style={styles.desc}
        placeholder="Description (optional)"
        placeholderTextColor={theme.colors.textMuted}
        value={description}
        onChangeText={setDescription}
        multiline
      />
      <View style={styles.row}>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>PRIORITY</Text>
          <View style={styles.pickerWrap}>
            <Picker
              selectedValue={priority}
              onValueChange={setPriority}
              style={styles.picker}
              dropdownIconColor={theme.colors.textSecondary}
              mode="dropdown"
            >
              {PRIORITIES.map(p => (
                <Picker.Item key={p} label={p[0].toUpperCase() + p.slice(1)} value={p} />
              ))}
            </Picker>
          </View>
        </View>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>DUE DATE</Text>
          <Pressable style={styles.dateBtn} onPress={() => setShowPicker(true)}>
            <Text style={dueDate ? styles.dateText : styles.datePlaceholder}>
              {dueDate ?? 'Pick a date'}
            </Text>
          </Pressable>
          {dueDate && (
            <Pressable onPress={() => setDueDate(null)}>
              <Text style={styles.dateClear}>Clear</Text>
            </Pressable>
          )}
        </View>
      </View>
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
      <View style={styles.footer}>
        {justSaved && <Text style={styles.saved}>TASK SAVED</Text>}
        <View style={styles.spacer} />
        <Pressable
          style={[styles.addBtn, !canSubmit && styles.addBtnDisabled]}
          onPress={submit}
          disabled={!canSubmit}
        >
          <Text style={styles.addBtnText}>+ Add</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.stroke,
    borderRadius: theme.radius.card,
    padding: theme.space.s4,
    gap: theme.space.s3,
  },
  title: {
    paddingHorizontal: theme.space.s4,
    paddingVertical: theme.space.s3,
    fontSize: theme.font.lg,
    fontWeight: '500',
    color: theme.colors.textPrimary,
    borderWidth: 1,
    borderColor: theme.colors.stroke,
    borderRadius: 8,
    backgroundColor: theme.colors.surface,
  },
  desc: {
    paddingHorizontal: theme.space.s4,
    paddingVertical: theme.space.s2,
    minHeight: 48,
    fontSize: theme.font.sm,
    color: theme.colors.textPrimary,
    borderWidth: 1,
    borderColor: theme.colors.stroke,
    borderRadius: 8,
    backgroundColor: theme.colors.surface,
    textAlignVertical: 'top',
  },
  row: { flexDirection: 'row', gap: theme.space.s3, alignItems: 'flex-end' },
  field: { flex: 1, gap: theme.space.s1 },
  fieldLabel: {
    fontSize: theme.font.xs,
    color: theme.colors.textSecondary,
    letterSpacing: 0.5,
    fontWeight: '600',
  },
  pickerWrap: {
    borderWidth: 1,
    borderColor: theme.colors.stroke,
    borderRadius: 6,
    backgroundColor: theme.colors.surface,
    overflow: 'hidden',
    ...(Platform.OS === 'android' ? {} : { height: 40, justifyContent: 'center' }),
  },
  picker: { color: theme.colors.textPrimary, ...(Platform.OS === 'ios' ? { height: 40 } : {}) },
  dateBtn: {
    paddingHorizontal: theme.space.s3,
    paddingVertical: theme.space.s2,
    borderWidth: 1,
    borderColor: theme.colors.stroke,
    borderRadius: 6,
    backgroundColor: theme.colors.surface,
    minHeight: 40,
    justifyContent: 'center',
  },
  dateText: { color: theme.colors.textPrimary, fontSize: theme.font.sm },
  datePlaceholder: { color: theme.colors.textMuted, fontSize: theme.font.sm },
  dateClear: { color: theme.colors.textMuted, fontSize: theme.font.xs, marginTop: 2 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: theme.space.s3 },
  spacer: { flex: 1 },
  saved: {
    fontSize: theme.font.xs,
    color: theme.colors.statusDone,
    letterSpacing: 1,
    fontWeight: '600',
  },
  addBtn: {
    paddingHorizontal: theme.space.s5,
    paddingVertical: theme.space.s2,
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.chip,
  },
  addBtnDisabled: { opacity: 0.45 },
  addBtnText: { color: '#fff', fontWeight: '600', fontSize: theme.font.sm },
});
