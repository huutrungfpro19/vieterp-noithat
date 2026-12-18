// ERP-ST • Task Manager Service Layer (Trello-style + Butler Automation)
import type { AutomationRuleKey, TaskItem, TasksDb } from './tasks.types';
import { MOCK_TASKS_DB } from './tasksMockData';

export const USE_MOCK_DATA = false;
const STORAGE_KEY = 'erp_st_tasks_v1';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

export function uid(prefix = 'tsk'): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export async function loadTasksDb(): Promise<TasksDb> {
  if (!USE_MOCK_DATA) {
    const res = await fetch('/api/v1/tasks', { cache: 'no-store' });
    if (!res.ok) throw new Error('Không tải được dữ liệu Quản lý công việc');
    return (await res.json()).data as TasksDb;
  }
  if (typeof window === 'undefined') return clone(MOCK_TASKS_DB);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as TasksDb;
  } catch {
    /* ignore */
  }
  return clone(MOCK_TASKS_DB);
}

export async function saveTasksDb(db: TasksDb): Promise<void> {
  if (!USE_MOCK_DATA) {
    await fetch('/api/v1/tasks', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(db),
    });
    return;
  }
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }
}

export function isRuleEnabled(db: TasksDb, boardId: string, ruleKey: AutomationRuleKey): boolean {
  const found = db.rules.find((r) => r.boardId === boardId && r.ruleKey === ruleKey);
  return found ? found.isEnabled : true;
}

/** Áp dụng Butler Automation khi di chuyển thẻ sang cột mới */
export function moveTaskWithButler(
  db: TasksDb,
  taskId: string,
  targetListId: string,
  actorName: string,
): TasksDb {
  const task = db.tasks.find((t) => t.id === taskId);
  const targetList = db.lists.find((l) => l.id === targetListId);
  if (!task || !targetList) return db;
  const fromList = db.lists.find((l) => l.id === task.listId);
  const nowIso = new Date().toISOString();

  const shouldAutoComplete =
    targetList.isDoneList && isRuleEnabled(db, task.boardId, 'auto_complete_on_done');
  const shouldLog =
    task.listId !== targetListId && isRuleEnabled(db, task.boardId, 'auto_log_moves');

  const updatedTask: TaskItem = {
    ...task,
    listId: targetListId,
    lastActivityAt: nowIso,
    isCompleted: shouldAutoComplete ? true : task.isCompleted,
    checklists: shouldAutoComplete
      ? task.checklists.map((c) => ({ ...c, isDone: true }))
      : task.checklists,
    comments: shouldLog
      ? [
          ...task.comments,
          {
            id: uid('cmt'),
            taskId: task.id,
            authorId: 'SYSTEM',
            authorName: 'Butler',
            content: `${actorName} đã chuyển thẻ từ "${fromList?.title ?? '—'}" sang "${targetList.title}"`,
            type: 'system_log',
            createdAt: nowIso,
          },
        ]
      : task.comments,
  };

  return {
    ...db,
    tasks: db.tasks.map((t) => (t.id === taskId ? updatedTask : t)),
  };
}
