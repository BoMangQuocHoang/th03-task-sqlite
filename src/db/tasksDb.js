import { Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';

const MAX_TITLE_LENGTH = 120;
const WEB_STORAGE_KEY = 'th03_tasks_sqlite_web_fallback_v1';

export const PRIORITIES = [
  { key: 'normal', label: 'Thường', color: '#4b5563', bg: '#f3f4f6' },
  { key: 'important', label: 'Quan trọng', color: '#1d4ed8', bg: '#eff6ff' },
  { key: 'urgent', label: 'Gấp', color: '#b91c1c', bg: '#fef2f2' },
];

export function validateTaskTitle(title) {
  const clean = (title || '').trim();
  if (!clean) return { ok: false, error: 'Tên công việc không được để trống.' };
  if (clean.length > MAX_TITLE_LENGTH) {
    return { ok: false, error: `Tên công việc tối đa ${MAX_TITLE_LENGTH} ký tự.` };
  }
  return { ok: true, value: clean };
}

// --- Web fallback (chỉ dùng khi mở thử bằng trình duyệt web; Android/iOS dùng SQLite thật 100%) ---
function readWebTasks() {
  try {
    const raw = globalThis.localStorage?.getItem(WEB_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeWebTasks(rows) {
  try {
    globalThis.localStorage?.setItem(WEB_STORAGE_KEY, JSON.stringify(rows));
  } catch {
    // Ignore storage quota errors in private mode
  }
}

// --- Native expo-sqlite (Android / iOS) ---
let dbPromise = null;
let schemaReady = false;

async function ensureDb() {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('tasks.db').catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  const db = await dbPromise;
  if (!schemaReady) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        priority TEXT NOT NULL DEFAULT 'normal',
        completed INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
    `);
    // Nâng cấp an toàn nếu thiết bị đã có bảng tasks cũ chưa có cột priority
    try {
      await db.execAsync("ALTER TABLE tasks ADD COLUMN priority TEXT NOT NULL DEFAULT 'normal';");
    } catch {
      // Cột priority đã tồn tại
    }
    schemaReady = true;
  }
  return db;
}

export function isWebFallback() {
  return Platform.OS === 'web';
}

export async function initDb() {
  if (isWebFallback()) return;
  await ensureDb();
}

export async function loadTasks(keyword = '', statusFilter = 'all') {
  const q = (keyword || '').trim().toLowerCase();

  if (isWebFallback()) {
    return readWebTasks()
      .filter((t) => {
        if (statusFilter === 'active' && t.completed) return false;
        if (statusFilter === 'done' && !t.completed) return false;
        if (q && !t.title.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.id - a.id);
  }

  const db = await ensureDb();
  const conditions = [];
  const params = [];

  if (q) {
    conditions.push('LOWER(title) LIKE ?');
    params.push(`%${q}%`);
  }
  if (statusFilter === 'active') {
    conditions.push('completed = 0');
  } else if (statusFilter === 'done') {
    conditions.push('completed = 1');
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return db.getAllAsync(
    `SELECT id, title, priority, completed, created_at FROM tasks ${whereClause} ORDER BY id DESC`,
    params
  );
}

export async function insertTask(title, priority = 'normal') {
  const check = validateTaskTitle(title);
  if (!check.ok) throw new Error(check.error);

  const safePriority = PRIORITIES.some((p) => p.key === priority) ? priority : 'normal';
  const createdAt = new Date().toLocaleString('vi-VN');

  if (isWebFallback()) {
    const rows = readWebTasks();
    if (rows.some((r) => r.title.toLowerCase() === check.value.toLowerCase())) {
      throw new Error('Công việc này đã tồn tại trong danh sách.');
    }
    const nextId = rows.reduce((max, r) => Math.max(max, r.id), 0) + 1;
    writeWebTasks([
      { id: nextId, title: check.value, priority: safePriority, completed: 0, created_at: createdAt },
      ...rows,
    ]);
    return;
  }

  const db = await ensureDb();
  const duplicate = await db.getFirstAsync(
    'SELECT id FROM tasks WHERE LOWER(title) = LOWER(?) LIMIT 1',
    [check.value]
  );
  if (duplicate) {
    throw new Error('Công việc này đã tồn tại trong danh sách.');
  }

  await db.runAsync(
    'INSERT INTO tasks (title, priority, completed, created_at) VALUES (?, ?, 0, ?)',
    [check.value, safePriority, createdAt]
  );
}

export async function updateTask(id, title, priority = 'normal') {
  const check = validateTaskTitle(title);
  if (!check.ok) throw new Error(check.error);

  const safePriority = PRIORITIES.some((p) => p.key === priority) ? priority : 'normal';

  if (isWebFallback()) {
    const rows = readWebTasks();
    if (rows.some((r) => r.id !== id && r.title.toLowerCase() === check.value.toLowerCase())) {
      throw new Error('Đã có công việc khác trùng tên này.');
    }
    writeWebTasks(
      rows.map((r) => (r.id === id ? { ...r, title: check.value, priority: safePriority } : r))
    );
    return;
  }

  const db = await ensureDb();
  const duplicate = await db.getFirstAsync(
    'SELECT id FROM tasks WHERE LOWER(title) = LOWER(?) AND id != ? LIMIT 1',
    [check.value, id]
  );
  if (duplicate) {
    throw new Error('Đã có công việc khác trùng tên này.');
  }

  await db.runAsync('UPDATE tasks SET title = ?, priority = ? WHERE id = ?', [
    check.value,
    safePriority,
    id,
  ]);
}

export async function toggleTaskCompleted(id, currentCompleted) {
  const next = currentCompleted ? 0 : 1;

  if (isWebFallback()) {
    const rows = readWebTasks();
    writeWebTasks(rows.map((r) => (r.id === id ? { ...r, completed: next } : r)));
    return;
  }

  const db = await ensureDb();
  await db.runAsync('UPDATE tasks SET completed = ? WHERE id = ?', [next, id]);
}

export async function deleteTask(id) {
  if (isWebFallback()) {
    const rows = readWebTasks();
    writeWebTasks(rows.filter((r) => r.id !== id));
    return;
  }

  const db = await ensureDb();
  await db.runAsync('DELETE FROM tasks WHERE id = ?', [id]);
}
