'use client';
// ERP-ST • 4 chế độ xem bổ sung cho Quản lý Công việc: Table, Calendar, Timeline (21 ngày), Dashboard (Chart.js)
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import { ArrowUpDown, Calendar, CheckCircle2, ChevronLeft, ChevronRight, Clock, ListChecks } from 'lucide-react';
import type { TaskEmployee, TaskItem, TaskLabel, TaskList } from './tasks.types';

function ChartBox({ config, height = 250 }: { config: ConstructorParameters<typeof Chart>[1]; height?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const chart = new Chart(ref.current, config);
    return () => chart.destroy();
  }, [config]);
  return (
    <div style={{ position: 'relative', height }}>
      <canvas ref={ref} />
    </div>
  );
}

export function dueBadgeInfo(dueDate: string, isCompleted: boolean): { text: string; color: string; bg: string } {
  if (!dueDate) return { text: 'Không hạn', color: '#64748b', bg: '#f1f5f9' };
  if (isCompleted) return { text: `${dueDate} • Xong`, color: '#059669', bg: '#ecfdf5' };
  const today = new Date().toISOString().slice(0, 10);
  if (dueDate < today) return { text: `${dueDate} • Quá hạn`, color: '#dc2626', bg: '#fef2f2' };
  if (dueDate === today) return { text: `${dueDate} • Hôm nay`, color: '#d97706', bg: '#fffbeb' };
  const diff = Math.round((new Date(dueDate).getTime() - new Date(today).getTime()) / 86_400_000);
  if (diff <= 2) return { text: `${dueDate} • Sắp hạn`, color: '#d97706', bg: '#fffbeb' };
  return { text: dueDate, color: '#475569', bg: '#f1f5f9' };
}

/* ==================== 2. TABLE VIEW ==================== */
export function TasksTableView({
  tasks,
  lists,
  labels,
  emps,
  onSelect,
}: {
  tasks: TaskItem[];
  lists: TaskList[];
  labels: TaskLabel[];
  emps: TaskEmployee[];
  onSelect: (id: string) => void;
}) {
  const [sortKey, setSortKey] = useState<'title' | 'dueDate' | 'points' | 'listId'>('dueDate');
  const [asc, setAsc] = useState(true);

  const toggleSort = (k: typeof sortKey) => {
    if (sortKey === k) setAsc(!asc);
    else {
      setSortKey(k);
      setAsc(true);
    }
  };

  const sorted = useMemo(() => {
    const arr = [...tasks];
    arr.sort((a, b) => {
      const va = a[sortKey] ?? '';
      const vb = b[sortKey] ?? '';
      const cmp = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb));
      return asc ? cmp : -cmp;
    });
    return arr;
  }, [tasks, sortKey, asc]);

  const empName = (id: string) => emps.find((e) => e.id === id)?.name ?? id;

  return (
    <div className="panel">
      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('title')}>
                Công việc <ArrowUpDown size={11} />
              </th>
              <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('listId')}>
                Trạng thái <ArrowUpDown size={11} />
              </th>
              <th>Nhãn</th>
              <th>Phụ trách</th>
              <th>Mã dự án</th>
              <th>Bắt đầu</th>
              <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('dueDate')}>
                Hạn chót <ArrowUpDown size={11} />
              </th>
              <th>Checklist</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((t) => {
              const list = lists.find((l) => l.id === t.listId);
              const done = t.checklists.filter((c) => c.isDone).length;
              const total = t.checklists.length;
              const pct = total ? Math.round((done / total) * 100) : t.isCompleted ? 100 : 0;
              const badge = dueBadgeInfo(t.dueDate, t.isCompleted);
              return (
                <tr key={t.id} style={{ cursor: 'pointer' }} onClick={() => onSelect(t.id)}>
                  <td>
                    <div style={{ fontWeight: 600, textDecoration: t.isCompleted ? 'line-through' : 'none', color: t.isCompleted ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                      {t.title}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{t.department || '—'} • {t.points} điểm</div>
                  </td>
                  <td>
                    <span className="badge" style={{ background: list?.isDoneList ? '#ecfdf5' : '#eff6ff', color: list?.isDoneList ? '#059669' : '#2563eb' }}>
                      {list?.title ?? '—'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {t.labelIds.map((lid) => {
                        const lb = labels.find((x) => x.id === lid);
                        return lb ? (
                          <span key={lid} className="badge" style={{ background: lb.bgColor, color: lb.textColor }}>
                            {lb.name}
                          </span>
                        ) : null;
                      })}
                    </div>
                  </td>
                  <td style={{ fontSize: 12.5 }}>{t.assigneeIds.map(empName).join(', ') || '—'}</td>
                  <td className="mono">{t.projectCode || '—'}</td>
                  <td style={{ fontSize: 12.5 }}>{t.startDate || '—'}</td>
                  <td>
                    <span className="badge" style={{ background: badge.bg, color: badge.color }}>{badge.text}</span>
                  </td>
                  <td style={{ minWidth: 130 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ flex: 1, height: 6, background: '#e2e8f0', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: pct === 100 ? '#059669' : '#454CF2' }} />
                      </div>
                      <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{total ? `${done}/${total}` : `${pct}%`}</span>
                    </div>
                  </td>
                </tr>
              );
            })}
            {sorted.length === 0 && (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                  Không có công việc phù hợp bộ lọc
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ==================== 3. CALENDAR VIEW ==================== */
export function TasksCalendarView({
  tasks,
  labels,
  onSelect,
}: {
  tasks: TaskItem[];
  labels: TaskLabel[];
  onSelect: (id: string) => void;
}) {
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDay = (new Date(year, month, 1).getDay() + 6) % 7; // Mon = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="panel">
      <div className="panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Calendar size={17} color="#454CF2" />
          <h3 className="panel-title">Tháng {month + 1}/{year}</h3>
        </div>
        <div className="toolbar">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCursor(new Date(year, month - 1, 1))}><ChevronLeft size={14} /> Trước</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => { const d = new Date(); setCursor(new Date(d.getFullYear(), d.getMonth(), 1)); }}>Hôm nay</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCursor(new Date(year, month + 1, 1))}>Sau <ChevronRight size={14} /></button>
        </div>
      </div>
      <div className="panel-body" style={{ padding: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 6 }}>
          {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
            <div key={d} style={{ textAlign: 'center', fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', paddingBottom: 4 }}>{d}</div>
          ))}
          {cells.map((day, idx) => {
            if (!day) return <div key={`empty_${idx}`} style={{ minHeight: 96, background: '#f8fafc', borderRadius: 8 }} />;
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dayTasks = tasks.filter((t) => t.dueDate === dateStr);
            const isToday = dateStr === todayStr;
            return (
              <div
                key={dateStr}
                style={{
                  minHeight: 96,
                  border: isToday ? '1.5px solid #454CF2' : '1px solid var(--border-color)',
                  background: isToday ? '#eef2ff' : '#fff',
                  borderRadius: 8,
                  padding: 6,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: isToday ? '#454CF2' : 'var(--text-secondary)' }}>{day}</div>
                {dayTasks.map((t) => {
                  const lb = labels.find((x) => x.id === t.labelIds[0]);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelect(t.id)}
                      style={{
                        border: 'none',
                        borderRadius: 5,
                        padding: '3px 6px',
                        textAlign: 'left',
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                        background: lb?.bgColor ?? '#eff6ff',
                        color: lb?.textColor ?? '#1e40af',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {t.isCompleted ? '✓ ' : ''}{t.title}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ==================== 4. TIMELINE VIEW (21 NGÀY) ==================== */
export function TasksTimelineView({
  tasks,
  labels,
  onSelect,
}: {
  tasks: TaskItem[];
  labels: TaskLabel[];
  onSelect: (id: string) => void;
}) {
  const days = useMemo(() => {
    const start = new Date();
    start.setDate(start.getDate() - 7);
    return Array.from({ length: 21 }, (_, i) => {
      const d = new Date(start.getTime() + i * 86_400_000);
      return d.toISOString().slice(0, 10);
    });
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const startMs = new Date(days[0]).getTime();
  const totalMs = 21 * 86_400_000;

  return (
    <div className="panel">
      <div className="panel-header">
        <h3 className="panel-title">Tiến độ Gantt (21 ngày quanh hôm nay)</h3>
        <span className="badge badge-info">Hôm nay: {today}</span>
      </div>
      <div className="table-wrap">
        <div style={{ minWidth: 920, padding: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 10, paddingBottom: 8, borderBottom: '1px solid var(--border-color)', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>
            <div>Công việc</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(21, 1fr)' }}>
              {days.map((d) => (
                <div key={d} style={{ textAlign: 'center', color: d === today ? '#dc2626' : undefined, fontWeight: d === today ? 800 : 600 }}>
                  {d.slice(8)}/{d.slice(5, 7)}
                </div>
              ))}
            </div>
          </div>
          {tasks.map((t) => {
            const s = new Date(t.startDate || t.dueDate || today).getTime();
            const e = new Date(t.dueDate || t.startDate || today).getTime() + 86_400_000;
            const left = Math.max(0, Math.min(96, ((s - startMs) / totalMs) * 100));
            const right = Math.max(left + 4, Math.min(100, ((e - startMs) / totalMs) * 100));
            const lb = labels.find((x) => x.id === t.labelIds[0]);
            const todayPct = ((new Date(today).getTime() - startMs) / totalMs) * 100;
            return (
              <div key={t.id} style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 10, alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                <button type="button" onClick={() => onSelect(t.id)} style={{ border: 'none', background: 'transparent', textAlign: 'left', cursor: 'pointer', fontSize: 12.5, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {t.title}
                </button>
                <div style={{ position: 'relative', height: 24, background: '#f8fafc', borderRadius: 6 }}>
                  <div style={{ position: 'absolute', left: `${todayPct}%`, top: 0, bottom: 0, width: 2, background: '#dc2626', opacity: 0.45 }} />
                  <button
                    type="button"
                    onClick={() => onSelect(t.id)}
                    style={{
                      position: 'absolute',
                      left: `${left}%`,
                      width: `${Math.max(right - left, 4)}%`,
                      top: 3,
                      bottom: 3,
                      border: 'none',
                      borderRadius: 5,
                      background: t.isCompleted ? '#059669' : lb?.dotColor ?? '#454CF2',
                      color: '#fff',
                      fontSize: 10.5,
                      fontWeight: 600,
                      padding: '0 6px',
                      cursor: 'pointer',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {t.projectCode || t.title}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ==================== 5. DASHBOARD VIEW ==================== */
export function TasksDashboardView({
  tasks,
  lists,
  labels,
  emps,
}: {
  tasks: TaskItem[];
  lists: TaskList[];
  labels: TaskLabel[];
  emps: TaskEmployee[];
}) {
  const today = new Date().toISOString().slice(0, 10);
  const doneCount = tasks.filter((t) => t.isCompleted).length;
  const overdueCount = tasks.filter((t) => !t.isCompleted && t.dueDate && t.dueDate < today).length;
  const inProgressCount = tasks.filter((t) => !t.isCompleted).length;
  const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

  const byListCfg = useMemo(
    () => ({
      type: 'bar' as const,
      data: {
        labels: lists.map((l) => l.title),
        datasets: [{ label: 'Số thẻ', data: lists.map((l) => tasks.filter((t) => t.listId === l.id).length), backgroundColor: '#454CF2', borderRadius: 6 }],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
    }),
    [lists, tasks],
  );

  const byLabelCfg = useMemo(
    () => ({
      type: 'doughnut' as const,
      data: {
        labels: labels.map((l) => l.name),
        datasets: [{ data: labels.map((l) => tasks.filter((t) => t.labelIds.includes(l.id)).length), backgroundColor: labels.map((l) => l.dotColor) }],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' as const } } },
    }),
    [labels, tasks],
  );

  const byMemberCfg = useMemo(() => {
    const activeEmps = emps.filter((e) => tasks.some((t) => t.assigneeIds.includes(e.id)));
    return {
      type: 'bar' as const,
      data: {
        labels: activeEmps.map((e) => e.name),
        datasets: [{ label: 'Đang phụ trách', data: activeEmps.map((e) => tasks.filter((t) => t.assigneeIds.includes(e.id)).length), backgroundColor: '#059669', borderRadius: 6 }],
      },
      options: { indexAxis: 'y' as const, responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
    };
  }, [emps, tasks]);

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card"><div className="kpi-header"><span>Tổng công việc</span><ListChecks size={16} color="#454CF2" /></div><div className="kpi-value">{tasks.length}</div><div className="kpi-sub">Trên bảng hiện tại</div></div>
        <div className="kpi-card"><div className="kpi-header"><span>Đang xử lý</span><Clock size={16} color="#d97706" /></div><div className="kpi-value" style={{ color: '#d97706' }}>{inProgressCount}</div><div className="kpi-sub">Chưa đánh dấu hoàn tất</div></div>
        <div className="kpi-card"><div className="kpi-header"><span>Quá hạn</span><Clock size={16} color="#dc2626" /></div><div className="kpi-value" style={{ color: '#dc2626' }}>{overdueCount}</div><div className="kpi-sub">Cần ưu tiên xử lý</div></div>
        <div className="kpi-card"><div className="kpi-header"><span>Tỷ lệ hoàn thành</span><CheckCircle2 size={16} color="#059669" /></div><div className="kpi-value" style={{ color: '#059669' }}>{pct}%</div><div className="kpi-sub">{doneCount}/{tasks.length} đầu việc</div></div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        <div className="panel"><div className="panel-header"><h3 className="panel-title">Số thẻ theo danh sách</h3></div><div className="panel-body"><ChartBox config={byListCfg} /></div></div>
        <div className="panel"><div className="panel-header"><h3 className="panel-title">Phân bổ theo nhãn</h3></div><div className="panel-body"><ChartBox config={byLabelCfg} /></div></div>
        <div className="panel"><div className="panel-header"><h3 className="panel-title">Khối lượng theo thành viên</h3></div><div className="panel-body"><ChartBox config={byMemberCfg} /></div></div>
      </div>
    </>
  );
}
