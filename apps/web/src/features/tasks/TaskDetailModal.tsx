'use client';
// ERP-ST • Modal chi tiết thẻ (Back of Card) + Butler Card Buttons + Google Drive Attachments
import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Link2,
  MessageSquare,
  Paperclip,
  Play,
  Plus,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { uploadHeavyFile } from '@/lib/fileStorageService';
import type {
  TaskAttachment,
  TaskChecklistItem,
  TaskEmployee,
  TaskItem,
  TaskLabel,
  TaskList,
} from './tasks.types';
import { uid } from './tasksApiService';

interface Props {
  task: TaskItem;
  lists: TaskList[];
  labels: TaskLabel[];
  emps: TaskEmployee[];
  currentUserId: string;
  currentUserName: string;
  onClose: () => void;
  onSave: (updated: TaskItem) => void;
  onDelete: (taskId: string) => void;
  onButlerStart: (task: TaskItem) => void;
  onButlerFinish: (task: TaskItem) => void;
  toast: (msg: string, type?: 'success' | 'error') => void;
}

export default function TaskDetailModal({
  task,
  lists,
  labels,
  emps,
  currentUserId,
  currentUserName,
  onClose,
  onSave,
  onDelete,
  onButlerStart,
  onButlerFinish,
  toast,
}: Props) {
  const [draft, setDraft] = useState<TaskItem>(() => JSON.parse(JSON.stringify(task)) as TaskItem);
  const [newCk, setNewCk] = useState('');
  const [newLinkName, setNewLinkName] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newComment, setNewComment] = useState('');
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const doneCk = draft.checklists.filter((c) => c.isDone).length;
  const pctCk = draft.checklists.length ? Math.round((doneCk / draft.checklists.length) * 100) : 0;

  const toggleLabel = (id: string) =>
    setDraft((d) => ({
      ...d,
      labelIds: d.labelIds.includes(id) ? d.labelIds.filter((x) => x !== id) : [...d.labelIds, id],
    }));

  const toggleEmp = (id: string) =>
    setDraft((d) => ({
      ...d,
      assigneeIds: d.assigneeIds.includes(id) ? d.assigneeIds.filter((x) => x !== id) : [...d.assigneeIds, id],
    }));

  const addChecklist = () => {
    if (!newCk.trim()) return;
    const item: TaskChecklistItem = {
      id: uid('ck'),
      taskId: draft.id,
      content: newCk.trim(),
      isDone: false,
      assigneeId: draft.assigneeIds[0] ?? emps[0]?.id ?? '',
      dueDate: draft.dueDate || '',
      sortOrder: draft.checklists.length + 1,
    };
    setDraft((d) => ({ ...d, checklists: [...d.checklists, item] }));
    setNewCk('');
  };

  const handleUploadFile = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const meta = await uploadHeavyFile(file, {
        module: 'tasks',
        entityType: 'task_attachment',
        entityId: draft.id,
        folder: 'TASKS',
        uploadedBy: currentUserName,
      });
      const att: TaskAttachment = {
        id: meta.id,
        taskId: draft.id,
        fileName: meta.fileName,
        fileUrl: meta.viewUrl || meta.fileUrl,
        storageProvider: meta.storageProvider,
        createdBy: currentUserId,
        createdAt: meta.createdAt,
      };
      setDraft((d) => ({ ...d, attachments: [att, ...d.attachments] }));
      toast(
        meta.storageProvider === 'gdrive'
          ? 'Đã tải tệp lên Google Drive & lưu metadata Supabase'
          : 'Đã đính kèm tệp vào thẻ',
      );
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi tải tệp lên', 'error');
    } finally {
      setUploading(false);
    }
  };

  const addLinkAttachment = () => {
    if (!newLinkUrl.trim()) return;
    const att: TaskAttachment = {
      id: uid('att'),
      taskId: draft.id,
      fileName: newLinkName.trim() || newLinkUrl.trim(),
      fileUrl: newLinkUrl.trim(),
      storageProvider: 'link',
      createdBy: currentUserId,
      createdAt: new Date().toISOString(),
    };
    setDraft((d) => ({ ...d, attachments: [att, ...d.attachments] }));
    setNewLinkName('');
    setNewLinkUrl('');
  };

  const addComment = () => {
    if (!newComment.trim()) return;
    setDraft((d) => ({
      ...d,
      comments: [
        ...d.comments,
        {
          id: uid('cmt'),
          taskId: d.id,
          authorId: currentUserId,
          authorName: currentUserName,
          content: newComment.trim(),
          type: 'comment',
          createdAt: new Date().toISOString(),
        },
      ],
    }));
    setNewComment('');
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 1050, display: 'grid', placeItems: 'center', padding: 16 }} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 920, maxHeight: '92vh', background: '#fff', borderRadius: 14, display: 'flex', flexDirection: 'column', boxShadow: '0 24px 54px rgba(15,23,42,0.25)' }}>
        {/* Header */}
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
            <input
              type="checkbox"
              checked={draft.isCompleted}
              onChange={(e) => setDraft({ ...draft, isCompleted: e.target.checked })}
              style={{ width: 18, height: 18, cursor: 'pointer' }}
              title="Đánh dấu hoàn thành"
            />
            <input
              className="input"
              style={{ fontWeight: 700, fontSize: 15 }}
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}><X size={14} /></button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'grid', gridTemplateColumns: 'minmax(0, 1.7fr) minmax(240px, 1fr)', gap: 18 }}>
          {/* Left column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
              <div className="field">
                <label>Cột trạng thái</label>
                <select className="select" value={draft.listId} onChange={(e) => setDraft({ ...draft, listId: e.target.value })}>
                  {lists.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Ngày bắt đầu</label>
                <input className="input" type="date" value={draft.startDate} onChange={(e) => setDraft({ ...draft, startDate: e.target.value })} />
              </div>
              <div className="field">
                <label>Hạn chót</label>
                <input className="input" type="date" value={draft.dueDate} onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })} />
              </div>
            </div>

            <div className="field">
              <label>Mô tả chi tiết</label>
              <textarea className="input" style={{ height: 80, padding: 10 }} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
            </div>

            {/* Checklist nâng cao */}
            <div style={{ border: '1px solid var(--border-color)', borderRadius: 10, padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <b style={{ fontSize: 13 }}>Checklist nâng cao ({doneCk}/{draft.checklists.length})</b>
                <span style={{ fontSize: 12, fontWeight: 700, color: pctCk === 100 ? '#059669' : '#454CF2' }}>{pctCk}%</span>
              </div>
              <div style={{ height: 6, background: '#e2e8f0', borderRadius: 99, overflow: 'hidden' }}>
                <div style={{ width: `${pctCk}%`, height: '100%', background: pctCk === 100 ? '#059669' : '#454CF2', transition: 'width 0.2s ease' }} />
              </div>
              {draft.checklists.map((ck) => (
                <div key={ck.id} style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', padding: '4px 0', borderBottom: '1px solid #f1f5f9' }}>
                  <input
                    type="checkbox"
                    checked={ck.isDone}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        checklists: d.checklists.map((x) => (x.id === ck.id ? { ...x, isDone: e.target.checked } : x)),
                      }))
                    }
                  />
                  <input
                    className="input"
                    style={{ flex: 1, minWidth: 160, height: 30, textDecoration: ck.isDone ? 'line-through' : 'none' }}
                    value={ck.content}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        checklists: d.checklists.map((x) => (x.id === ck.id ? { ...x, content: e.target.value } : x)),
                      }))
                    }
                  />
                  <select
                    className="select"
                    style={{ height: 30, width: 130 }}
                    value={ck.assigneeId}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        checklists: d.checklists.map((x) => (x.id === ck.id ? { ...x, assigneeId: e.target.value } : x)),
                      }))
                    }
                  >
                    <option value="">— Chọn NV —</option>
                    {emps.map((emp) => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
                  </select>
                  <input
                    className="input"
                    type="date"
                    style={{ height: 30, width: 126 }}
                    value={ck.dueDate}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        checklists: d.checklists.map((x) => (x.id === ck.id ? { ...x, dueDate: e.target.value } : x)),
                      }))
                    }
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ color: '#dc2626' }}
                    onClick={() => setDraft((d) => ({ ...d, checklists: d.checklists.filter((x) => x.id !== ck.id) }))}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
              <div style={{ display: 'flex', gap: 6 }}>
                <input className="input" style={{ height: 32 }} placeholder="Thêm đầu việc con..." value={newCk} onChange={(e) => setNewCk(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addChecklist())} />
                <button type="button" className="btn btn-secondary btn-sm" onClick={addChecklist}><Plus size={13} /> Thêm</button>
              </div>
            </div>

            {/* Đính kèm tệp Google Drive / Link */}
            <div style={{ border: '1px solid var(--border-color)', borderRadius: 10, padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <b style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}><Paperclip size={14} /> Đính kèm tệp (Google Drive) &amp; Link</b>
                <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                  <UploadCloud size={13} /> {uploading ? 'Đang tải...' : 'Tải tệp lên Drive'}
                  <input type="file" hidden disabled={uploading} onChange={(e) => { void handleUploadFile(e.target.files?.[0]); e.target.value = ''; }} />
                </label>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <input className="input" style={{ flex: 1, minWidth: 140, height: 30 }} placeholder="Tên hiển thị" value={newLinkName} onChange={(e) => setNewLinkName(e.target.value)} />
                <input className="input" style={{ flex: 1.5, minWidth: 180, height: 30 }} placeholder="Dán link Google Drive / URL..." value={newLinkUrl} onChange={(e) => setNewLinkUrl(e.target.value)} />
                <button type="button" className="btn btn-secondary btn-sm" onClick={addLinkAttachment}><Link2 size={12} /> Gắn link</button>
              </div>
              {draft.attachments.map((a) => (
                <div key={a.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '6px 10px', background: '#f8fafc', borderRadius: 8, fontSize: 12.5 }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.fileName}</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <a href={a.fileUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm"><ExternalLink size={12} /> Mở</a>
                    <button type="button" className="btn btn-secondary btn-sm" style={{ color: '#dc2626' }} onClick={() => setDraft((d) => ({ ...d, attachments: d.attachments.filter((x) => x.id !== a.id) }))}><Trash2 size={12} /></button>
                  </div>
                </div>
              ))}
            </div>

            {/* Bình luận & Nhật ký */}
            <div style={{ border: '1px solid var(--border-color)', borderRadius: 10, padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <b style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}><MessageSquare size={14} /> Bình luận &amp; Nhật ký tự động</b>
              <div style={{ display: 'flex', gap: 6 }}>
                <input className="input" style={{ height: 32 }} placeholder="Viết bình luận hoặc cập nhật tiến độ..." value={newComment} onChange={(e) => setNewComment(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addComment())} />
                <button type="button" className="btn btn-primary btn-sm" onClick={addComment}>Gửi</button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 170, overflowY: 'auto' }}>
                {draft.comments.map((c) => (
                  <div key={c.id} style={{ padding: '6px 10px', borderRadius: 8, background: c.type === 'system_log' ? '#f1f5f9' : '#eff6ff', fontSize: 12 }}>
                    <span style={{ fontWeight: 700 }}>{c.authorName}</span>{' '}
                    <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>{c.createdAt.slice(0, 16).replace('T', ' ')}</span>
                    <div style={{ marginTop: 2 }}>{c.content}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right column: Butler + Labels + Assignees + ERP Fields */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <b style={{ fontSize: 12, textTransform: 'uppercase', color: '#454CF2' }}>Butler Card Buttons</b>
              <button type="button" className="btn btn-secondary btn-sm" style={{ justifyContent: 'flex-start' }} onClick={() => onButlerStart(draft)}>
                <Play size={13} color="#454CF2" /> Bắt đầu (Sang Đang làm + Gán tôi)
              </button>
              <button type="button" className="btn btn-teal btn-sm" style={{ justifyContent: 'flex-start' }} onClick={() => onButlerFinish(draft)}>
                <CheckCircle2 size={13} /> Hoàn tất (Hoàn thành + Xong checklist)
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <b style={{ fontSize: 12.5 }}>Nhãn ưu tiên</b>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {labels.map((lb) => {
                  const active = draft.labelIds.includes(lb.id);
                  return (
                    <button
                      key={lb.id}
                      type="button"
                      onClick={() => toggleLabel(lb.id)}
                      className="badge"
                      style={{
                        cursor: 'pointer',
                        background: lb.bgColor,
                        color: lb.textColor,
                        border: active ? `1.5px solid ${lb.dotColor}` : '1px solid transparent',
                        opacity: active ? 1 : 0.55,
                      }}
                    >
                      {active ? '✓ ' : ''}{lb.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <b style={{ fontSize: 12.5 }}>Nhân viên phụ trách</b>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 150, overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: 8, padding: 8 }}>
                {emps.map((emp) => (
                  <label key={emp.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer' }}>
                    <input type="checkbox" checked={draft.assigneeIds.includes(emp.id)} onChange={() => toggleEmp(emp.id)} />
                    <span>{emp.id} • {emp.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div style={{ border: '1px solid var(--border-color)', borderRadius: 10, padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <b style={{ fontSize: 12, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Trường tùy chỉnh ERP</b>
              <div className="field"><label>Mã dự án / Lệnh SX</label><input className="input" value={draft.projectCode} onChange={(e) => setDraft({ ...draft, projectCode: e.target.value })} /></div>
              <div className="field"><label>Bộ phận</label><input className="input" value={draft.department} onChange={(e) => setDraft({ ...draft, department: e.target.value })} /></div>
              <div className="field"><label>Điểm độ khó (1–10)</label><input className="input" type="number" min={1} max={10} value={draft.points} onChange={(e) => setDraft({ ...draft, points: Math.min(10, Math.max(1, Number(e.target.value) || 1)) })} /></div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: '12px 18px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {!confirmDelete ? (
            <button type="button" className="btn btn-secondary btn-sm" style={{ color: '#dc2626' }} onClick={() => setConfirmDelete(true)}>
              <Trash2 size={13} /> Xóa thẻ
            </button>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12.5, color: '#dc2626', fontWeight: 600 }}>Xác nhận xóa thẻ này?</span>
              <button type="button" className="btn btn-sm" style={{ background: '#dc2626', color: '#fff' }} onClick={() => onDelete(draft.id)}>Xóa ngay</button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirmDelete(false)}>Hủy</button>
            </div>
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Đóng</button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onSave({ ...draft, lastActivityAt: new Date().toISOString() })}
            >
              Lưu thay đổi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
