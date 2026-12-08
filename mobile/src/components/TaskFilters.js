import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { theme } from '../theme';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'done', label: 'Done' },
];

const SORTS = [
  { key: 'created-desc', label: 'Newest first' },
  { key: 'created-asc', label: 'Oldest first' },
  { key: 'due-asc', label: 'Due date' },
  { key: 'priority-desc', label: 'Priority' },
];

export default function TaskFilters({ filter, setFilter, search, setSearch, sort, setSort }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.tabs}>
        {FILTERS.map(f => (
          <Pressable
            key={f.key}
            onPress={() => setFilter(f.key)}
            style={[styles.tab, filter === f.key && styles.tabActive]}
          >
            <Text style={[styles.tabText, filter === f.key && styles.tabTextActive]}>{f.label}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        style={styles.search}
        placeholder="Search tasks…"
        placeholderTextColor={theme.colors.textMuted}
        value={search}
        onChangeText={setSearch}
        clearButtonMode="while-editing"
      />
      <View style={styles.sortWrap}>
        <Picker
          selectedValue={sort}
          onValueChange={setSort}
          style={styles.sort}
          dropdownIconColor={theme.colors.textSecondary}
          mode="dropdown"
        >
          {SORTS.map(s => (
            <Picker.Item key={s.key} label={s.label} value={s.key} />
          ))}
        </Picker>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: theme.space.s2 },
  tabs: {
    flexDirection: 'row',
    padding: 3,
    backgroundColor: theme.colors.surface2,
    borderWidth: 1,
    borderColor: theme.colors.stroke,
    borderRadius: theme.radius.chip,
    alignSelf: 'flex-start',
  },
  tab: {
    paddingHorizontal: theme.space.s4,
    paddingVertical: theme.space.s2,
    borderRadius: theme.radius.chip,
  },
  tabActive: { backgroundColor: theme.colors.surface },
  tabText: { color: theme.colors.textSecondary, fontSize: theme.font.sm },
  tabTextActive: { color: theme.colors.textPrimary, fontWeight: '600' },
  search: {
    paddingHorizontal: theme.space.s4,
    paddingVertical: theme.space.s2,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.stroke,
    borderRadius: theme.radius.chip,
    color: theme.colors.textPrimary,
    fontSize: theme.font.sm,
  },
  sortWrap: {
    borderWidth: 1,
    borderColor: theme.colors.stroke,
    borderRadius: theme.radius.chip,
    backgroundColor: theme.colors.surface,
    overflow: 'hidden',
    ...(Platform.OS === 'android' ? {} : { height: 40, justifyContent: 'center' }),
  },
  sort: { color: theme.colors.textPrimary, ...(Platform.OS === 'ios' ? { height: 40 } : {}) },
});
