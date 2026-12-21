'use client';

import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Edit3,
  MapPin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';

interface Props {
  specData: HrSpecData | null;
  onSuiteAction?: SuiteActionFn;
}

interface BusinessTripRecord {
  trip_id: string;
  emp_id: string;
  full_name: string;
  dept_name: string;
  project_name: string;
  location: string;
  start_date: string;
  end_date: string;
  status: string;
  note: string;
}

function fmtDmy(iso?: string): string {
  if (!iso) return '—';
  const m = String(iso).slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso);
}

const STATUS_META: Record<string, { label: string; bg: string; color: string }> = {
  APPROVED: { label: 'Đã duyệt', bg: '#ECFDF5', color: '#047857' },
  PENDING: { label: 'Chờ duyệt', bg: '#FFFBEB', color: '#B45309' },
  REJECTED: { label: 'Từ chối', bg: '#FEF2F2', color: '#B91C1C' },
};

export default function BusinessTripsMasterModule({ specData, onSuiteAction }: Props) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BusinessTripRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [fEmpId, setFEmpId] = useState('');
  const [fProjectName, setFProjectName] = useState('');
  const [fLocation, setFLocation] = useState('');
  const [fStartDate, setFStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [fEndDate, setFEndDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [fStatus, setFStatus] = useState('APPROVED');
  const [fNote, setFNote] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const departments = useMemo(
    () => (specData?.departments as Array<Record<string, unknown>> | undefined) ?? [],
    [specData],
  );

  const employees = useMemo(() => {
    const raw = ((specData?.employees as Array<Record<string, unknown>> | undefined) ?? []).filter(
      (e) => String(e.status || '').toUpperCase() !== 'RESIGNED',
    );
    return raw.map((e) => {
      const dept = departments.find((d) => String(d.dept_id) === String(e.dept_id || ''));
      return {
        empId: String(e.emp_id || ''),
        fullName: String(e.full_name || ''),
        deptName: String(dept?.dept_name || e.dept_id || ''),
      };
    });
  }, [specData, departments]);

  const trips = useMemo<BusinessTripRecord[]>(() => {
    const raw =
      ((specData as unknown as { businessTrips?: Array<Record<string, unknown>> })?.businessTrips) ?? [];
    return raw.map((r) => ({
      trip_id: String(r.trip_id || ''),
      emp_id: String(r.emp_id || ''),
      full_name: String(r.full_name || ''),
      dept_name: String(r.dept_name || ''),
      project_name: String(r.project_name || ''),
      location: String(r.location || ''),
      start_date: String(r.start_date || '').slice(0, 10),
      end_date: String(r.end_date || '').slice(0, 10),
      status: String(r.status || 'APPROVED'),
      note: String(r.note || ''),
    }));
  }, [specData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trips.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (!q) return true;
      return `${t.trip_id} ${t.emp_id} ${t.full_name} ${t.dept_name} ${t.project_name} ${t.location}`
        .toLowerCase()
        .includes(q);
    });
  }, [trips, search, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    setFEmpId(employees[0]?.empId || '');
    setFProjectName('');
    setFLocation('');
    const today = new Date().toISOString().slice(0, 10);
    setFStartDate(today);
    setFEndDate(today);
    setFStatus('APPROVED');
    setFNote('');
    setModalOpen(true);
  };

  const openEdit = (t: BusinessTripRecord) => {
    setEditing(t);
    setFEmpId(t.emp_id);
    setFProjectName(t.project_name);
    setFLocation(t.location);
    setFStartDate(t.start_date);
    setFEndDate(t.end_date || t.start_date);
    setFStatus(t.status);
    setFNote(t.note);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSuiteAction || !fEmpId || !fProjectName.trim()) return;
    const emp = employees.find((x) => x.empId === fEmpId);
    setSaving(true);
    try {
      if (editing) {
        await onSuiteAction(
          {
            action: 'UPDATE_BUSINESS_TRIP',
            tripId: editing.trip_id,
            empId: fEmpId,
            fullName: emp?.fullName || editing.full_name,
            deptName: emp?.deptName || editing.dept_name,
            projectName: fProjectName.trim(),
            location: fLocation.trim(),
            startDate: fStartDate,
            endDate: fEndDate || fStartDate,
            status: fStatus,
            note: fNote.trim(),
          },
          `Đã cập nhật lịch công tác ${editing.trip_id}`,
        );
      } else {
        await onSuiteAction(
          {
            action: 'CREATE_BUSINESS_TRIP',
            empId: fEmpId,
            fullName: emp?.fullName || '',
            deptName: emp?.deptName || '',
            projectName: fProjectName.trim(),
            location: fLocation.trim(),
            startDate: fStartDate,
            endDate: fEndDate || fStartDate,
            status: fStatus,
            note: fNote.trim(),
          },
          `Đã tạo lịch công tác cho ${emp?.fullName || fEmpId}`,
        );
      }
      setModalOpen(false);
      showToast(editing ? 'Đã cập nhật lịch công tác' : 'Đã thêm lịch công tác mới');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (t: BusinessTripRecord) => {
    if (!onSuiteAction) return;
    await onSuiteAction(
      { action: 'DELETE_BUSINESS_TRIP', tripId: t.trip_id },
      `Đã xóa lịch công tác ${t.trip_id}`,
    );
    showToast(`Đã xóa lịch công tác ${t.trip_id}`);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        height: 'calc(100vh - 104px)',
        minHeight: 520,
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {toast && (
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
            background: '#065F46',
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: 500,
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
          }}
        >
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div
        className="panel"
        style={{
          flexShrink: 0,
          padding: '12px 16px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: '#ECFDF5',
              color: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MapPin size={19} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0F172A' }}>
              3.14 Lịch công tác (Công trình / Hiện trường)
            </h1>
            <div style={{ fontSize: 12, color: '#64748B', marginTop: 1 }}>
              Dữ liệu lịch công tác được tổng hợp tự động sang mục <b>NV ĐI CÔNG TÁC</b> tại 3.13 Điểm danh hằng ngày
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <div style={{ position: 'relative', width: 200 }}>
            <Search
              size={13}
              style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm NV, công trình, địa chỉ..."
              style={{
                width: '100%',
                height: 30,
                padding: '0 24px 0 28px',
                borderRadius: 7,
                border: '1px solid #CBD5E1',
                fontSize: 12,
                outline: 'none',
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                style={{
                  position: 'absolute',
                  right: 6,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  color: '#94A3B8',
                  display: 'flex',
                }}
              >
                <X size={12} />
              </button>
            )}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ height: 30, padding: '0 8px', borderRadius: 7, border: '1px solid #CBD5E1', fontSize: 12 }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="APPROVED">Đã duyệt</option>
            <option value="PENDING">Chờ duyệt</option>
            <option value="REJECTED">Từ chối</option>
          </select>

          <button type="button" onClick={openAdd} className="btn btn-primary btn-sm">
            <Plus size={13} /> Tạo lịch công tác
          </button>
        </div>
      </div>

      {/* Table */}
      <div
        className="panel"
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
          <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead style={{ position: 'sticky', top: 0, zIndex: 2, background: '#F8FAFC' }}>
              <tr>
                <th style={{ textAlign: 'left', padding: '10px 12px' }}>Mã CT</th>
                <th style={{ textAlign: 'left', padding: '10px 12px' }}>Nhân viên</th>
                <th style={{ textAlign: 'left', padding: '10px 12px' }}>Bộ phận</th>
                <th style={{ textAlign: 'left', padding: '10px 12px' }}>Tên công trình / Nội dung</th>
                <th style={{ textAlign: 'left', padding: '10px 12px' }}>Địa chỉ</th>
                <th style={{ textAlign: 'left', padding: '10px 12px' }}>Thời gian</th>
                <th style={{ textAlign: 'left', padding: '10px 12px' }}>Trạng thái</th>
                <th style={{ textAlign: 'right', padding: '10px 12px' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => {
                const st = STATUS_META[t.status] || STATUS_META.APPROVED;
                return (
                  <tr key={t.trip_id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '9px 12px', fontFamily: 'monospace', fontWeight: 700, color: '#4F46E5' }}>
                      {t.trip_id}
                    </td>
                    <td style={{ padding: '9px 12px' }}>
                      <div style={{ fontWeight: 600, color: '#0F172A' }}>{t.full_name}</div>
                      <div style={{ fontSize: 11, color: '#64748B', fontFamily: 'monospace' }}>{t.emp_id}</div>
                    </td>
                    <td style={{ padding: '9px 12px', color: '#475569' }}>{t.dept_name || '—'}</td>
                    <td style={{ padding: '9px 12px', fontWeight: 600, color: '#0F172A' }}>{t.project_name}</td>
                    <td style={{ padding: '9px 12px', color: '#475569' }}>{t.location || '—'}</td>
                    <td style={{ padding: '9px 12px', whiteSpace: 'nowrap' }}>
                      {fmtDmy(t.start_date)} → {fmtDmy(t.end_date || t.start_date)}
                    </td>
                    <td style={{ padding: '9px 12px' }}>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 600,
                          background: st.bg,
                          color: st.color,
                        }}
                      >
                        {st.label}
                      </span>
                    </td>
                    <td style={{ padding: '9px 12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        onClick={() => openEdit(t)}
                        className="btn btn-secondary btn-sm"
                        style={{ marginRight: 6 }}
                      >
                        <Edit3 size={12} /> Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(t)}
                        className="btn btn-secondary btn-sm"
                        style={{ color: '#DC2626' }}
                      >
                        <Trash2 size={12} /> Xóa
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ padding: 36, textAlign: 'center', color: '#64748B' }}>
                    <Briefcase size={24} style={{ margin: '0 auto 8px', opacity: 0.4 }} />
                    <div>Chưa có lịch công tác nào. Bấm <b>Tạo lịch công tác</b> để thêm mới.</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1100,
            background: 'rgba(15, 23, 42, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <form
            onSubmit={handleSave}
            style={{
              width: '100%',
              maxWidth: 480,
              background: '#FFFFFF',
              borderRadius: 14,
              padding: 18,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
                {editing ? `Cập nhật lịch công tác (${editing.trip_id})` : 'Tạo lịch công tác mới'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <X size={16} />
              </button>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Nhân viên *</label>
              <select
                value={fEmpId}
                onChange={(e) => setFEmpId(e.target.value)}
                className="input"
                required
              >
                {employees.map((emp) => (
                  <option key={emp.empId} value={emp.empId}>
                    {emp.empId} — {emp.fullName} ({emp.deptName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Tên công trình / Nội dung công tác *
              </label>
              <input
                type="text"
                value={fProjectName}
                onChange={(e) => setFProjectName(e.target.value)}
                className="input"
                placeholder="VD: Biệt thự Thảo Điền Q2..."
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Địa chỉ</label>
              <input
                type="text"
                value={fLocation}
                onChange={(e) => setFLocation(e.target.value)}
                className="input"
                placeholder="VD: 12 Nguyễn Văn Hưởng, TP. Thủ Đức..."
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Từ ngày *</label>
                <input
                  type="date"
                  value={fStartDate}
                  onChange={(e) => setFStartDate(e.target.value)}
                  className="input"
                  required
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Đến ngày *</label>
                <input
                  type="date"
                  value={fEndDate}
                  onChange={(e) => setFEndDate(e.target.value)}
                  className="input"
                  required
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Trạng thái</label>
              <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} className="input">
                <option value="APPROVED">Đã duyệt</option>
                <option value="PENDING">Chờ duyệt</option>
                <option value="REJECTED">Từ chối</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Ghi chú</label>
              <input
                type="text"
                value={fNote}
                onChange={(e) => setFNote(e.target.value)}
                className="input"
                placeholder="Ghi chú thêm..."
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
              <button type="button" onClick={() => setModalOpen(false)} className="btn btn-secondary btn-sm">
                Hủy
              </button>
              <button type="submit" disabled={saving} className="btn btn-primary btn-sm">
                {saving ? 'Đang lưu...' : 'Lưu lịch công tác'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
