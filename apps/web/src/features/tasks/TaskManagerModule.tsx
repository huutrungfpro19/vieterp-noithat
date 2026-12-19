'use client';
// ERP-ST • 5. Quản lý Công việc (Trello-style) — Board, Table, Calendar, Timeline, Dashboard + Butler + Inbox + Card Aging
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  Bot,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  Copy,
  Download,
  GanttChartSquare,
  Hourglass,
  Inbox,
  KanbanSquare,
  MessageSquare,
  Paperclip,
  PieChart,
  Plus,
  Table2,
  X,
} from 'lucide-react';
import { copyJson, exportCsv } from '@/features/crm/exportUtils';
import {
  AUTOMATION_LABELS,
  type AutomationRuleKey,
  type TaskEmployee,
  type TaskItem,
  type TasksDb,
  type TaskViewMode,
} from './tasks.types';
import { isRuleEnabled, loadTasksDb, moveTaskWithButler, saveTasksDb, uid } from './tasksApiService';
import { MOCK_TASKS_DB } from './tasksMockData';
import {
  dueBadgeInfo,
  TasksCalendarView,
  TasksDashboardView,
  TasksTableView,
  TasksTimelineView,
} from './TaskViews';
import TaskDetailModal from './TaskDetailModal';

interface Props {
  employees: TaskEmployee[];
  currentUserId?: string;
  currentUserName?: string;
}

const VIEW_TABS: { key: TaskViewMode; label: string; icon: React.ReactNode }[] = [
  { key: 'board', label: 'Bảng Kanban', icon: <KanbanSquare size={14} /> },
  { key: 'table', label: 'Danh sách', icon: <Table2 size={14} /> },
  { key: 'calendar', label: 'Lịch', icon: <Calendar size={14} /> },
  { key: 'timeline', label: 'Tiến độ', icon: <GanttChartSquare size={14} /> },
  { key: 'dashboard', label: 'Tổng quan', icon: <PieChart size={14} /> },
];

export default function TaskManagerModule({
  employees,
  currentUserId = 'NV001',
  currentUserName = 'Trang Sĩ Tấn',
}: Props) {
  const [db, setDb] = useState<TasksDb>(MOCK_TASKS_DB);
  const [boardId, setBoardId] = useState<string>('brd_prod');
  const [view, setView] = useState<TaskViewMode>('board');
  const [search, setSearch] = useState('');
  const [labelFilter, setLabelFilter] = useState('ALL');
  const [memberFilter, setMemberFilter] = useState('ALL');
  const [agingEnabled, setAgingEnabled] = useState(true);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [inboxInput, setInboxInput] = useState('');
  const [butlerOpen, setButlerOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [newBoardOpen, setNewBoardOpen] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [newListTitle, setNewListTitle] = useState('');
  const [addingList, setAddingList] = useState(false);
  const [inlineListId, setInlineListId] = useState<string | null>(null);
  const [inlineTitle, setInlineTitle] = useState('');
  const [dragOverList, setDragOverList] = useState<string | null>(null);
  const [toastState, setToastState] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const [createTitle, setCreateTitle] = useState('');
  const [createListId, setCreateListId] = useState('');
  const [createProject, setCreateProject] = useState('');
  const [createDept, setCreateDept] = useState('Xưởng Sản xuất');
  const [createDue, setCreateDue] = useState('');
  const [createLabelId, setCreateLabelId] = useState('lbl_med');

  const emps: TaskEmployee[] = useMemo(
    () =>
      employees.length > 0
        ? employees
        : [
            { id: 'NV001', name: 'Trang Sĩ Tấn' },
            { id: 'NV003', name: 'Trần Thu Hà' },
            { id: 'NV004', name: 'Lê Hoàng Nam' },
            { id: 'NV006', name: 'Nguyễn Minh Tuấn' },
            { id: 'NV007', name: 'Lê Thảo Vy' },
          ],
    [employees],
  );

  const toast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToastState({ msg, type });
    window.setTimeout(() => setToastState((c) => (c?.msg === msg ? null : c)), 3000);
  }, []);

  useEffect(() => {
    loadTasksDb()
      .then((data) => {
        setDb(data);
        if (data.boards[0]) setBoardId(data.boards[0].id);
      })
      .catch(() => toast('Không tải được dữ liệu công việc', 'error'));
  }, [toast]);

  const update = useCallback((fn: (d: TasksDb) => TasksDb) => {
    setDb((prev) => {
      const next = fn(prev);
      void saveTasksDb(next);
      return next;
    });
  }, []);

  const boardLists = useMemo(
    () => db.lists.filter((l) => l.boardId === boardId).sort((a, b) => a.sortOrder - b.sortOrder),
    [db.lists, boardId],
  );

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.tasks
      .filter((t) => t.boardId === boardId)
      .filter((t) => labelFilter === 'ALL' || t.labelIds.includes(labelFilter))
      .filter((t) => memberFilter === 'ALL' || t.assigneeIds.includes(memberFilter))
      .filter(
        (t) =>
          !q ||
          `${t.title} ${t.description} ${t.projectCode} ${t.department}`.toLowerCase().includes(q),
      )
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [db.tasks, boardId, labelFilter, memberFilter, search]);

  const createTask = (title: string, targetListId: string, extra?: Partial<TaskItem>) => {
    const list = boardLists.find((l) => l.id === targetListId) ?? boardLists[0];
    if (!list || !title.trim()) return;
    const nowIso = new Date().toISOString();
    const isTodo = list.title.toLowerCase().includes('cần làm') || list.title.toLowerCase().includes('to do');
    const taskId = uid('tsk');
    const autoCk =
      isTodo && isRuleEnabled(db, boardId, 'auto_checklist_on_todo')
        ? [
            { id: uid('ck'), taskId, content: 'Kiểm tra yêu cầu & bản vẽ/vật tư', isDone: false, assigneeId: currentUserId, dueDate: extra?.dueDate || '', sortOrder: 1 },
            { id: uid('ck'), taskId, content: 'Xác nhận hoàn thiện & bàn giao', isDone: false, assigneeId: currentUserId, dueDate: extra?.dueDate || '', sortOrder: 2 },
          ]
        : [];

    const newTask: TaskItem = {
      id: taskId,
      boardId,
      listId: list.id,
      title: title.trim(),
      description: extra?.description ?? '',
      projectCode: extra?.projectCode ?? '',
      department: extra?.department ?? 'Xưởng Sản xuất',
      points: extra?.points ?? 5,
      startDate: new Date().toISOString().slice(0, 10),
      dueDate: extra?.dueDate ?? '',
      isCompleted: list.isDoneList,
      sortOrder: db.tasks.filter((t) => t.listId === list.id).length + 1,
      lastActivityAt: nowIso,
      labelIds: extra?.labelIds ?? ['lbl_med'],
      assigneeIds: extra?.assigneeIds ?? [currentUserId],
      checklists: autoCk,
      attachments: [],
      comments: [],
    };
    update((d) => ({ ...d, tasks: [newTask, ...d.tasks] }));
    toast(`Đã tạo thẻ "${newTask.title}"`);
  };

  const sortColumnByDue = (listId: string) => {
    update((d) => {
      const inCol = d.tasks
        .filter((t) => t.listId === listId)
        .sort((a, b) => (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99'))
        .map((t, idx) => ({ ...t, sortOrder: idx + 1 }));
      const map = new Map(inCol.map((t) => [t.id, t]));
      return { ...d, tasks: d.tasks.map((t) => map.get(t.id) ?? t) };
    });
    toast('Đã sắp xếp cột theo hạn chót');
  };

  const addBoard = () => {
    if (!newBoardName.trim()) return;
    const bId = uid('brd');
    update((d) => ({
      ...d,
      boards: [...d.boards, { id: bId, name: newBoardName.trim(), description: '', sortOrder: d.boards.length + 1, isActive: true }],
      lists: [
        ...d.lists,
        { id: uid('lst'), boardId: bId, title: 'Cần làm (To Do)', sortOrder: 1, isDoneList: false },
        { id: uid('lst'), boardId: bId, title: 'Đang thực hiện', sortOrder: 2, isDoneList: false },
        { id: uid('lst'), boardId: bId, title: 'Hoàn thành', sortOrder: 3, isDoneList: true },
      ],
      rules: [
        ...d.rules,
        { id: uid('r'), boardId: bId, ruleKey: 'auto_checklist_on_todo', isEnabled: true },
        { id: uid('r'), boardId: bId, ruleKey: 'auto_complete_on_done', isEnabled: true },
        { id: uid('r'), boardId: bId, ruleKey: 'auto_log_moves', isEnabled: true },
      ],
    }));
    setBoardId(bId);
    setNewBoardName('');
    setNewBoardOpen(false);
    toast('Đã tạo bảng công việc mới');
  };

  const addColumn = () => {
    if (!newListTitle.trim()) return;
    update((d) => ({
      ...d,
      lists: [
        ...d.lists,
        { id: uid('lst'), boardId, title: newListTitle.trim(), sortOrder: boardLists.length + 1, isDoneList: false },
      ],
    }));
    setNewListTitle('');
    setAddingList(false);
    toast('Đã thêm cột mới');
  };

  const toggleRule = (ruleKey: AutomationRuleKey) => {
    update((d) => {
      const exists = d.rules.some((r) => r.boardId === boardId && r.ruleKey === ruleKey);
      if (!exists) {
        return { ...d, rules: [...d.rules, { id: uid('r'), boardId, ruleKey, isEnabled: false }] };
      }
      return {
        ...d,
        rules: d.rules.map((r) =>
          r.boardId === boardId && r.ruleKey === ruleKey ? { ...r, isEnabled: !r.isEnabled } : r,
        ),
      };
    });
  };

  const selectedTask = db.tasks.find((t) => t.id === selectedTaskId);
  const openInboxCount = db.inbox.filter((i) => !i.isConverted).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {toastState && (
        <div
          style={{
            position: 'fixed',
            bottom: 22,
            right: 22,
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 16px',
            borderRadius: 10,
            background: toastState.type === 'error' ? '#991B1B' : '#065F46',
            color: '#fff',
            fontSize: 13,
            fontWeight: 500,
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
          }}
        >
          {toastState.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toastState.msg}</span>
        </div>
      )}

      {/* Top Navigation & Board Controls */}
      <div className="panel" style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ width: 34, height: 34, borderRadius: 9, background: '#454CF218', color: '#454CF2', display: 'grid', placeItems: 'center' }}>
              <KanbanSquare size={18} />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700 }}>5. Quản lý Công việc (Trello-style)</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Kéo-thả Kanban • 5 chế độ xem • Butler Automation • Google Drive đính kèm</div>
            </div>
            <select className="select" style={{ fontWeight: 600 }} value={boardId} onChange={(e) => setBoardId(e.target.value)}>
              {db.boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setNewBoardOpen(true)}>
              <Plus size={13} /> Bảng mới
            </button>
          </div>

          <div className="toolbar">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setInboxOpen(true)}>
              <Inbox size={14} /> Inbox {openInboxCount > 0 && <span className="badge badge-info">{openInboxCount}</span>}
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setButlerOpen(true)}>
              <Bot size={14} color="#454CF2" /> Tự động hóa (Butler)
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{
                background: agingEnabled ? '#fffbeb' : 'var(--bg-subtle)',
                borderColor: agingEnabled ? '#f59e0b' : 'var(--border-color)',
                color: agingEnabled ? '#b45309' : 'var(--text-secondary)',
              }}
              onClick={() => setAgingEnabled(!agingEnabled)}
            >
              <Hourglass size={13} /> Card Aging {agingEnabled ? 'Bật' : 'Tắt'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                exportCsv('quan-ly-cong-viec', filteredTasks, [
                  { header: 'Tiêu đề', value: (t) => t.title },
                  { header: 'Cột', value: (t) => boardLists.find((l) => l.id === t.listId)?.title },
                  { header: 'Mã dự án', value: (t) => t.projectCode },
                  { header: 'Bộ phận', value: (t) => t.department },
                  { header: 'Hạn chót', value: (t) => t.dueDate },
                  { header: 'Hoàn thành', value: (t) => (t.isCompleted ? 'Xong' : 'Chưa') },
                ])
              }
            >
              <Download size={13} /> Xuất CSV
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={async () => toast((await copyJson(filteredTasks)) ? 'Đã copy JSON công việc' : 'Không copy được')}
            >
              <Copy size={13} /> Copy JSON
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setCreateListId(boardLists[1]?.id ?? boardLists[0]?.id ?? '');
                setCreateOpen(true);
              }}
            >
              <Plus size={14} /> Tạo việc
            </button>
          </div>
        </div>

        {/* 5 View Tabs + Search & Filters */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderTop: '1px solid var(--border-color)', paddingTop: 10 }}>
          <div style={{ display: 'inline-flex', border: '1px solid var(--border-color)', borderRadius: 8, overflow: 'hidden', flexWrap: 'wrap' }}>
            {VIEW_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className="btn btn-sm"
                style={{
                  borderRadius: 0,
                  background: view === tab.key ? '#454CF2' : '#fff',
                  color: view === tab.key ? '#fff' : 'var(--text-secondary)',
                }}
                onClick={() => setView(tab.key)}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          <div className="toolbar">
            <input
              className="input"
              style={{ width: 210, height: 32 }}
              placeholder="Tìm tiêu đề, mã dự án, bộ phận..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select className="select" style={{ height: 32 }} value={labelFilter} onChange={(e) => setLabelFilter(e.target.value)}>
              <option value="ALL">Tất cả nhãn</option>
              {db.labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            <select className="select" style={{ height: 32 }} value={memberFilter} onChange={(e) => setMemberFilter(e.target.value)}>
              <option value="ALL">Tất cả thành viên</option>
              {emps.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
            {(search || labelFilter !== 'ALL' || memberFilter !== 'ALL') && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setSearch('');
                  setLabelFilter('ALL');
                  setMemberFilter('ALL');
                }}
              >
                Xóa lọc
              </button>
            )}
          </div>
        </div>
      </div>

      {/* VIEW 1: KANBAN BOARD */}
      {view === 'board' && (
        <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 10, alignItems: 'flex-start', width: '100%' }}>
          {boardLists.map((list) => {
            const colTasks = filteredTasks.filter((t) => t.listId === list.id);
            return (
              <div
                key={list.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverList(list.id);
                }}
                onDragLeave={() => setDragOverList(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverList(null);
                  const tid = e.dataTransfer.getData('text/plain');
                  if (tid) {
                    update((d) => moveTaskWithButler(d, tid, list.id, currentUserName));
                    toast(`Đã chuyển sang "${list.title}"`);
                  }
                }}
                style={{
                  flex: '1 1 205px',
                  minWidth: 205,
                  background: dragOverList === list.id ? '#eef2ff' : '#f1f5f9',
                  border: '1px solid var(--border-color)',
                  borderTop: `3px solid ${list.isDoneList ? '#059669' : '#454CF2'}`,
                  borderRadius: 12,
                  padding: 10,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>
                    {list.title} <span className="badge badge-info">{colTasks.length}</span>
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm" style={{ height: 24, padding: '0 6px' }} title="Sắp xếp theo hạn chót" onClick={() => sortColumnByDue(list.id)}>
                    <ArrowUpDown size={11} />
                  </button>
                </div>

                {colTasks.map((t) => {
                  const ageDays = Math.floor((Date.now() - new Date(t.lastActivityAt).getTime()) / 86_400_000);
                  const isAged = agingEnabled && !t.isCompleted && ageDays > 7;
                  const due = dueBadgeInfo(t.dueDate, t.isCompleted);
                  const doneCk = t.checklists.filter((c) => c.isDone).length;
                  return (
                    <div
                      key={t.id}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', t.id)}
                      onClick={() => setSelectedTaskId(t.id)}
                      style={{
                        background: '#fff',
                        border: '1px solid var(--border-color)',
                        borderRadius: 10,
                        padding: 10,
                        cursor: 'pointer',
                        boxShadow: 'var(--shadow-sm)',
                        opacity: isAged ? 0.58 : 1,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {t.labelIds.map((lid) => {
                          const lb = db.labels.find((x) => x.id === lid);
                          return lb ? (
                            <span key={lid} className="badge" style={{ background: lb.bgColor, color: lb.textColor, fontSize: 10.5 }}>
                              {lb.name}
                            </span>
                          ) : null;
                        })}
                        {t.projectCode && <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)', marginLeft: 'auto' }}>{t.projectCode}</span>}
                      </div>

                      <div style={{ fontWeight: 600, fontSize: 13, textDecoration: t.isCompleted ? 'line-through' : 'none', color: t.isCompleted ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                        {t.title}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, fontSize: 11.5 }}>
                        <span className="badge" style={{ background: due.bg, color: due.color, fontSize: 10.5 }}>
                          <Clock size={10} style={{ marginRight: 3 }} /> {due.text}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)' }}>
                          {t.checklists.length > 0 && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}><CheckSquare size={11} /> {doneCk}/{t.checklists.length}</span>}
                          {t.attachments.length > 0 && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}><Paperclip size={11} /> {t.attachments.length}</span>}
                          {t.comments.length > 0 && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}><MessageSquare size={11} /> {t.comments.length}</span>}
                        </div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{isAged ? `⏳ ${ageDays} ngày chưa cập nhật` : t.department}</span>
                        <div style={{ display: 'flex', gap: 3 }}>
                          {t.assigneeIds.slice(0, 3).map((eid) => {
                            const emp = emps.find((x) => x.id === eid);
                            const initials = (emp?.name || eid).split(' ').pop()?.slice(0, 2).toUpperCase() ?? 'NV';
                            return (
                              <span key={eid} title={emp?.name ?? eid} style={{ width: 22, height: 22, borderRadius: 99, background: '#454CF2', color: '#fff', fontSize: 9.5, fontWeight: 700, display: 'grid', placeItems: 'center' }}>
                                {initials}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {inlineListId === list.id ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <input
                      className="input"
                      autoFocus
                      placeholder="Nhập tên công việc..."
                      value={inlineTitle}
                      onChange={(e) => setInlineTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && inlineTitle.trim()) {
                          createTask(inlineTitle, list.id);
                          setInlineTitle('');
                          setInlineListId(null);
                        }
                      }}
                    />
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          if (!inlineTitle.trim()) return;
                          createTask(inlineTitle, list.id);
                          setInlineTitle('');
                          setInlineListId(null);
                        }}
                      >
                        Thêm thẻ
                      </button>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setInlineListId(null)}>Hủy</button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ justifyContent: 'flex-start' }}
                    onClick={() => {
                      setInlineListId(list.id);
                      setInlineTitle('');
                    }}
                  >
                    <Plus size={13} /> Thêm thẻ nhanh
                  </button>
                )}
              </div>
            );
          })}

          {/* Add Column */}
          <div style={{ width: addingList ? 240 : 145, flexShrink: 0 }}>
            {addingList ? (
              <div className="panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <input className="input" autoFocus placeholder="Tên cột mới..." value={newListTitle} onChange={(e) => setNewListTitle(e.target.value)} />
                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={addColumn}>Lưu cột</button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAddingList(false)}>Hủy</button>
                </div>
              </div>
            ) : (
              <button type="button" className="btn btn-secondary" style={{ width: '100%' }} onClick={() => setAddingList(true)}>
                <Plus size={14} /> Thêm cột mới
              </button>
            )}
          </div>
        </div>
      )}

      {view === 'table' && <TasksTableView tasks={filteredTasks} lists={boardLists} labels={db.labels} emps={emps} onSelect={setSelectedTaskId} />}
      {view === 'calendar' && <TasksCalendarView tasks={filteredTasks} labels={db.labels} onSelect={setSelectedTaskId} />}
      {view === 'timeline' && <TasksTimelineView tasks={filteredTasks} labels={db.labels} onSelect={setSelectedTaskId} />}
      {view === 'dashboard' && <TasksDashboardView tasks={filteredTasks} lists={boardLists} labels={db.labels} emps={emps} />}

      {/* Card Detail Modal */}
      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          lists={boardLists}
          labels={db.labels}
          emps={emps}
          currentUserId={currentUserId}
          currentUserName={currentUserName}
          onClose={() => setSelectedTaskId(null)}
          onSave={(updated) => {
            update((d) => ({ ...d, tasks: d.tasks.map((t) => (t.id === updated.id ? updated : t)) }));
            toast('Đã lưu thay đổi công việc');
            setSelectedTaskId(null);
          }}
          onDelete={(tid) => {
            update((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== tid) }));
            toast('Đã xóa thẻ công việc');
            setSelectedTaskId(null);
          }}
          onButlerStart={(draft) => {
            const inProg = boardLists.find((l) => l.title.toLowerCase().includes('đang')) ?? boardLists[2] ?? boardLists[0];
            if (!inProg) return;
            const assigned = draft.assigneeIds.includes(currentUserId) ? draft.assigneeIds : [...draft.assigneeIds, currentUserId];
            update((d) => {
              const saved = { ...d, tasks: d.tasks.map((t) => (t.id === draft.id ? { ...draft, assigneeIds: assigned } : t)) };
              return moveTaskWithButler(saved, draft.id, inProg.id, currentUserName);
            });
            toast(`Butler: Đã chuyển sang "${inProg.title}" & gán bạn phụ trách`);
            setSelectedTaskId(null);
          }}
          onButlerFinish={(draft) => {
            const doneList = boardLists.find((l) => l.isDoneList) ?? boardLists[boardLists.length - 1];
            if (!doneList) return;
            update((d) => {
              const saved = {
                ...d,
                tasks: d.tasks.map((t) =>
                  t.id === draft.id
                    ? { ...draft, isCompleted: true, checklists: draft.checklists.map((c) => ({ ...c, isDone: true })) }
                    : t,
                ),
              };
              return moveTaskWithButler(saved, draft.id, doneList.id, currentUserName);
            });
            toast('Butler: Đã hoàn tất thẻ và toàn bộ checklist');
            setSelectedTaskId(null);
          }}
          toast={toast}
        />
      )}

      {/* Inbox Drawer */}
      {inboxOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 1000, display: 'flex', justifyContent: 'flex-end' }} onMouseDown={(e) => { if (e.target === e.currentTarget) setInboxOpen(false); }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 440, height: '100%', background: '#fff', display: 'flex', flexDirection: 'column', boxShadow: '-10px 0 30px rgba(15,23,42,0.15)' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <b style={{ fontSize: 15 }}>Inbox ghi nhận nhanh ({openInboxCount})</b>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setInboxOpen(false)}><X size={14} /></button>
            </div>
            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto', flex: 1 }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <input className="input" placeholder="Ghi nhanh đầu việc mới..." value={inboxInput} onChange={(e) => setInboxInput(e.target.value)} />
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    if (!inboxInput.trim()) return;
                    update((d) => ({ ...d, inbox: [{ id: uid('ibx'), userId: currentUserId, content: inboxInput.trim(), createdAt: new Date().toISOString(), isConverted: false }, ...d.inbox] }));
                    setInboxInput('');
                    toast('Đã lưu vào Inbox');
                  }}
                >
                  Lưu
                </button>
              </div>
              {db.inbox.filter((i) => !i.isConverted).map((item) => (
                <div key={item.id} style={{ padding: 10, border: '1px solid var(--border-color)', borderRadius: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{item.content}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{item.createdAt.slice(0, 10)}</span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        createTask(item.content, boardLists[0]?.id ?? '');
                        update((d) => ({ ...d, inbox: d.inbox.map((x) => (x.id === item.id ? { ...x, isConverted: true } : x)) }));
                      }}
                    >
                      Chuyển thành thẻ →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Butler Modal */}
      {butlerOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 1000, display: 'grid', placeItems: 'center', padding: 16 }} onMouseDown={(e) => { if (e.target === e.currentTarget) setButlerOpen(false); }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 520, background: '#fff', borderRadius: 14, padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <b style={{ fontSize: 15, display: 'flex', alignItems: 'center', gap: 6 }}><Bot size={17} color="#454CF2" /> Tự động hóa (Butler)</b>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setButlerOpen(false)}><X size={14} /></button>
            </div>
            {(Object.keys(AUTOMATION_LABELS) as AutomationRuleKey[]).map((key) => {
              const enabled = isRuleEnabled(db, boardId, key);
              return (
                <label key={key} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: 10, border: '1px solid var(--border-color)', borderRadius: 10, cursor: 'pointer', background: enabled ? '#eef2ff' : '#fff' }}>
                  <input type="checkbox" checked={enabled} onChange={() => toggleRule(key)} style={{ marginTop: 3 }} />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{AUTOMATION_LABELS[key].title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{AUTOMATION_LABELS[key].desc}</div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Create Task Modal */}
      {createOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 1000, display: 'grid', placeItems: 'center', padding: 16 }} onMouseDown={(e) => { if (e.target === e.currentTarget) setCreateOpen(false); }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 520, background: '#fff', borderRadius: 14, padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <b style={{ fontSize: 15 }}>Tạo công việc mới</b>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCreateOpen(false)}><X size={14} /></button>
            </div>
            <div className="field"><label>Tiêu đề công việc *</label><input className="input" value={createTitle} onChange={(e) => setCreateTitle(e.target.value)} /></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="field"><label>Cột</label><select className="select" value={createListId} onChange={(e) => setCreateListId(e.target.value)}>{boardLists.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</select></div>
              <div className="field"><label>Nhãn ưu tiên</label><select className="select" value={createLabelId} onChange={(e) => setCreateLabelId(e.target.value)}>{db.labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
              <div className="field"><label>Mã dự án / Lệnh SX</label><input className="input" placeholder="VD: CC1-26MTL" value={createProject} onChange={(e) => setCreateProject(e.target.value)} /></div>
              <div className="field"><label>Bộ phận</label><input className="input" value={createDept} onChange={(e) => setCreateDept(e.target.value)} /></div>
              <div className="field"><label>Hạn chót</label><input className="input" type="date" value={createDue} onChange={(e) => setCreateDue(e.target.value)} /></div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Hủy</button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  if (!createTitle.trim()) return toast('Nhập tiêu đề công việc', 'error');
                  createTask(createTitle, createListId, { projectCode: createProject, department: createDept, dueDate: createDue, labelIds: [createLabelId] });
                  setCreateTitle('');
                  setCreateProject('');
                  setCreateDue('');
                  setCreateOpen(false);
                }}
              >
                Tạo việc
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Board Modal */}
      {newBoardOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 1000, display: 'grid', placeItems: 'center', padding: 16 }} onMouseDown={(e) => { if (e.target === e.currentTarget) setNewBoardOpen(false); }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 420, background: '#fff', borderRadius: 14, padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <b style={{ fontSize: 15 }}>Tạo bảng công việc mới</b>
            <input className="input" placeholder="Tên bảng (vd: Thi công Công trình Q.2)" value={newBoardName} onChange={(e) => setNewBoardName(e.target.value)} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setNewBoardOpen(false)}>Hủy</button>
              <button type="button" className="btn btn-primary" onClick={addBoard}>Tạo bảng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
