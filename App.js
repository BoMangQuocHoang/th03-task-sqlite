import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Keyboard,
  Platform,
  Pressable,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  PRIORITIES,
  deleteTask,
  initDb,
  insertTask,
  isWebFallback,
  loadTasks,
  toggleTaskCompleted,
  updateTask,
} from './src/db/tasksDb';
import TaskRow from './src/components/TaskRow';

const STATUS_TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'active', label: 'Đang làm' },
  { key: 'done', label: 'Đã xong' },
];

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [allCount, setAllCount] = useState({ total: 0, done: 0 });
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('normal');
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2200);
  };

  const refresh = useCallback(async (keyword, filterKey) => {
    try {
      const [visibleRows, allRows] = await Promise.all([
        loadTasks(keyword, filterKey),
        loadTasks('', 'all'),
      ]);
      setTasks(visibleRows);
      setAllCount({
        total: allRows.length,
        done: allRows.filter((r) => Boolean(r.completed)).length,
      });
    } catch (err) {
      setError('Lỗi đọc SQLite: ' + (err?.message || 'Không xác định'));
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await initDb();
        await refresh('', 'all');
      } catch (err) {
        setError('Không thể khởi tạo SQLite: ' + (err?.message || 'Không xác định'));
      }
    })();
  }, [refresh]);

  const handleSearch = async (text) => {
    setSearch(text);
    await refresh(text, statusFilter);
  };

  const handleFilterChange = async (key) => {
    setStatusFilter(key);
    await refresh(search, key);
  };

  const handleSubmit = async () => {
    if (saving) return;
    setError('');
    setSaving(true);
    try {
      if (editingId != null) {
        await updateTask(editingId, title, priority);
        setEditingId(null);
        showNotice('Đã cập nhật công việc vào SQLite.');
      } else {
        await insertTask(title, priority);
        showNotice('Đã lưu công việc mới vào SQLite.');
      }
      setTitle('');
      setPriority('normal');
      Keyboard.dismiss();
      await refresh(search, statusFilter);
    } catch (err) {
      setError(err?.message || 'Thao tác lưu SQLite thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (task) => {
    setError('');
    try {
      await toggleTaskCompleted(task.id, task.completed);
      await refresh(search, statusFilter);
    } catch (err) {
      setError('Không thể cập nhật trạng thái: ' + (err?.message || 'Không xác định'));
    }
  };

  const handleEdit = (task) => {
    setEditingId(task.id);
    setTitle(task.title);
    setPriority(task.priority || 'normal');
    setError('');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setTitle('');
    setPriority('normal');
    setError('');
  };

  const performDelete = async (task) => {
    try {
      await deleteTask(task.id);
      if (editingId === task.id) handleCancelEdit();
      showNotice('Đã xóa công việc.');
      await refresh(search, statusFilter);
    } catch (err) {
      setError('Không thể xóa công việc: ' + (err?.message || 'Không xác định'));
    }
  };

  const handleDelete = (task) => {
    if (Platform.OS === 'web') {
      if (globalThis.confirm(`Bạn có chắc muốn xóa "${task.title}"?`)) {
        performDelete(task);
      }
      return;
    }
    Alert.alert('Xóa công việc', `Bạn có chắc muốn xóa "${task.title}"?`, [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => performDelete(task) },
    ]);
  };

  const progress = allCount.total > 0 ? Math.round((allCount.done / allCount.total) * 100) : 0;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.heading}>Sổ tay Công việc</Text>
          <Text style={styles.subtitle}>
            Hoàn thành {allCount.done}/{allCount.total} ({progress}%) ·{' '}
            {isWebFallback() ? 'Web preview' : 'SQLite cục bộ'}
          </Text>
        </View>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress}%` }]} />
      </View>

      <View style={styles.composerCard}>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={(text) => {
              setTitle(text);
              if (error) setError('');
            }}
            placeholder={editingId != null ? 'Sửa tên công việc...' : 'Nhập công việc cần làm...'}
            placeholderTextColor="#9ca3af"
            maxLength={120}
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
          />
          <Pressable
            style={[styles.submitBtn, saving && styles.btnDisabled]}
            onPress={handleSubmit}
            disabled={saving}
          >
            <Text style={styles.submitText}>
              {saving ? '...' : editingId != null ? 'Lưu' : '+ Thêm'}
            </Text>
          </Pressable>
          {editingId != null && (
            <Pressable style={styles.cancelBtn} onPress={handleCancelEdit}>
              <Text style={styles.cancelText}>Hủy</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.priorityRow}>
          <Text style={styles.priorityLabel}>Mức độ:</Text>
          {PRIORITIES.map((p) => {
            const active = priority === p.key;
            return (
              <Pressable
                key={p.key}
                onPress={() => setPriority(p.key)}
                style={[styles.prioChip, active && styles.prioChipActive]}
              >
                <Text style={[styles.prioChipText, active && styles.prioChipTextActive]}>
                  {p.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {error ? <Text style={styles.errorBanner}>{error}</Text> : null}
        {notice ? <Text style={styles.noticeBanner}>{notice}</Text> : null}
      </View>

      <View style={styles.searchWrap}>
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={handleSearch}
          placeholder="Tìm kiếm công việc trong SQLite..."
          placeholderTextColor="#9ca3af"
        />
        {search.length > 0 && (
          <Pressable onPress={() => handleSearch('')} style={styles.clearBtn}>
            <Text style={styles.clearText}>✕</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.tabsRow}>
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => handleFilterChange(tab.key)}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={tasks}
        keyExtractor={(item) => String(item.id)}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <TaskRow
            task={item}
            onToggle={handleToggle}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        )}
        contentContainerStyle={tasks.length === 0 ? styles.emptyContainer : styles.list}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              {search.trim() ? 'Không tìm thấy công việc phù hợp' : 'Chưa có công việc nào'}
            </Text>
            <Text style={styles.emptyDesc}>
              {search.trim()
                ? 'Thử nhập từ khóa khác hoặc xóa ô tìm kiếm.'
                : 'Nhập tên công việc ở trên và bấm "+ Thêm" để lưu vào SQLite.'}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? (RNStatusBar.currentHeight || 24) + 12 : 56,
  },
  header: {
    marginBottom: 8,
  },
  headerLeft: {},
  heading: { fontSize: 22, fontWeight: '700', color: '#111827' },
  subtitle: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  progressTrack: {
    height: 6,
    backgroundColor: '#e5e7eb',
    borderRadius: 999,
    marginBottom: 12,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#2563eb',
    borderRadius: 999,
  },
  composerCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 10,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
  },
  submitBtn: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 10,
  },
  btnDisabled: { opacity: 0.55 },
  submitText: { color: '#ffffff', fontWeight: '600', fontSize: 14 },
  cancelBtn: {
    backgroundColor: '#e5e7eb',
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderRadius: 10,
  },
  cancelText: { color: '#111827', fontWeight: '600', fontSize: 13 },
  priorityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  priorityLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginRight: 2,
  },
  prioChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
  },
  prioChipActive: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  prioChipText: { fontSize: 12, fontWeight: '600', color: '#4b5563' },
  prioChipTextActive: { color: '#ffffff' },
  errorBanner: {
    marginTop: 8,
    color: '#dc2626',
    fontSize: 13,
  },
  noticeBanner: {
    marginTop: 8,
    color: '#16a34a',
    fontSize: 13,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#d1d5db',
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 9,
    fontSize: 14,
    color: '#111827',
  },
  clearBtn: { padding: 4 },
  clearText: { fontSize: 13, color: '#6b7280', fontWeight: '600' },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: '#e5e7eb',
    borderRadius: 10,
    padding: 3,
    gap: 4,
    marginBottom: 12,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: '#ffffff' },
  tabText: { fontSize: 12.5, fontWeight: '600', color: '#4b5563' },
  tabTextActive: { color: '#111827' },
  list: { paddingBottom: 24 },
  emptyContainer: { flexGrow: 1, justifyContent: 'center' },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 13.5,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 19,
  },
});
