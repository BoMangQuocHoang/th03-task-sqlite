import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PRIORITIES } from '../db/tasksDb';

export default function TaskRow({ task, onToggle, onEdit, onDelete }) {
  const done = Boolean(task.completed);
  const priorityInfo = PRIORITIES.find((p) => p.key === task.priority) || PRIORITIES[0];

  return (
    <View style={[styles.row, done && styles.rowDone]}>
      <Pressable
        style={[styles.checkbox, done && styles.checkboxDone]}
        onPress={() => onToggle(task)}
        hitSlop={8}
      >
        <Text style={styles.checkText}>{done ? '✓' : ''}</Text>
      </Pressable>

      <View style={styles.info}>
        <Text style={[styles.title, done && styles.titleDone]}>{task.title}</Text>
        <View style={styles.metaRow}>
          <View style={[styles.priorityPill, { backgroundColor: priorityInfo.bg }]}>
            <Text style={[styles.priorityText, { color: priorityInfo.color }]}>
              {priorityInfo.label}
            </Text>
          </View>
          <Text style={styles.meta}>{task.created_at}</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable style={styles.editBtn} onPress={() => onEdit(task)}>
          <Text style={styles.editText}>Sửa</Text>
        </Pressable>
        <Pressable style={styles.delBtn} onPress={() => onDelete(task)}>
          <Text style={styles.delText}>Xóa</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    gap: 10,
  },
  rowDone: {
    backgroundColor: '#f9fafb',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#9ca3af',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  checkboxDone: {
    backgroundColor: '#16a34a',
    borderColor: '#16a34a',
  },
  checkText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
  info: { flex: 1 },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    lineHeight: 21,
  },
  titleDone: {
    textDecorationLine: 'line-through',
    color: '#9ca3af',
    fontWeight: '500',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  priorityPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: '600',
  },
  meta: {
    fontSize: 11,
    color: '#9ca3af',
  },
  actions: {
    flexDirection: 'row',
    gap: 6,
  },
  editBtn: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  editText: { color: '#1d4ed8', fontSize: 12, fontWeight: '600' },
  delBtn: {
    backgroundColor: '#fef2f2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  delText: { color: '#dc2626', fontSize: 12, fontWeight: '600' },
});
