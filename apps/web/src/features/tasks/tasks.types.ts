// ERP-ST • Quản lý Công việc (Trello-style) — Domain Types

export type TaskViewMode = 'board' | 'table' | 'calendar' | 'timeline' | 'dashboard';

export interface TaskBoard {
  id: string;
  name: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
}

export interface TaskList {
  id: string;
  boardId: string;
  title: string;
  sortOrder: number;
  isDoneList: boolean;
}

export interface TaskLabel {
  id: string;
  name: string;
  bgColor: string;
  textColor: string;
  dotColor: string;
}

export interface TaskChecklistItem {
  id: string;
  taskId: string;
  content: string;
  isDone: boolean;
  assigneeId: string; // employees.emp_id
  dueDate: string; // YYYY-MM-DD
  sortOrder: number;
}

export interface TaskAttachment {
  id: string;
  taskId: string;
  fileName: string;
  fileUrl: string;
  storageProvider?: 'gdrive' | 'supabase_storage' | 'inline_fallback' | 'link';
  createdBy: string;
  createdAt: string;
}

export interface TaskComment {
  id: string;
  taskId: string;
  authorId: string; // emp_id or 'SYSTEM'
  authorName: string;
  content: string;
  type: 'comment' | 'system_log';
  createdAt: string;
}

export interface TaskItem {
  id: string;
  boardId: string;
  listId: string;
  title: string;
  description: string;
  projectCode: string;
  department: string;
  points: number; // 1..10
  startDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  isCompleted: boolean;
  sortOrder: number;
  lastActivityAt: string; // ISO
  labelIds: string[];
  assigneeIds: string[];
  checklists: TaskChecklistItem[];
  attachments: TaskAttachment[];
  comments: TaskComment[];
}

export interface TaskInboxItem {
  id: string;
  userId: string;
  content: string;
  createdAt: string;
  isConverted: boolean;
}

export type AutomationRuleKey =
  | 'auto_checklist_on_todo'
  | 'auto_complete_on_done'
  | 'auto_log_moves';

export interface TaskAutomationRule {
  id: string;
  boardId: string;
  ruleKey: AutomationRuleKey;
  isEnabled: boolean;
}

export interface TasksDb {
  boards: TaskBoard[];
  lists: TaskList[];
  labels: TaskLabel[];
  tasks: TaskItem[];
  inbox: TaskInboxItem[];
  rules: TaskAutomationRule[];
}

export interface TaskEmployee {
  id: string;
  name: string;
  dept?: string;
}

export const AUTOMATION_LABELS: Record<AutomationRuleKey, { title: string; desc: string }> = {
  auto_checklist_on_todo: {
    title: 'Tự chèn checklist khi vào "Cần làm"',
    desc: 'Khi tạo thẻ mới vào cột Cần làm, tự thêm 2 mục: Kiểm tra yêu cầu & Xác nhận hoàn thiện.',
  },
  auto_complete_on_done: {
    title: 'Tự hoàn tất khi kéo sang "Hoàn thành"',
    desc: 'Khi chuyển thẻ vào cột Hoàn thành (isDoneList), tự đánh dấu xong thẻ và toàn bộ checklist.',
  },
  auto_log_moves: {
    title: 'Tự ghi nhật ký khi chuyển cột',
    desc: 'Mỗi lần đổi cột/trạng thái thẻ, tự ghi 1 dòng system_log vào bình luận thẻ.',
  },
};
