'use client';

import React, { useState } from 'react';
import { Calendar, FilePlus2, Lightbulb, Plus, X } from 'lucide-react';
import styles from '../mobile.module.css';
import type { LeaveRequestItem, ProposalItem, RequestStatus } from '../types';

interface Props {
  leaves: LeaveRequestItem[];
  proposals: ProposalItem[];
  onAddLeave: (item: Omit<LeaveRequestItem, 'id' | 'status' | 'approverName' | 'createdAt'>) => void;
  onAddProposal: (item: Omit<ProposalItem, 'id' | 'status' | 'approverName' | 'createdAt'>) => void;
}

const STATUS_BADGE: Record<RequestStatus, { label: string; cls: string }> = {
  pending: { label: 'Chờ duyệt', cls: styles.badgeWarning },
  approved: { label: 'Đã duyệt', cls: styles.badgeSuccess },
  rejected: { label: 'Từ chối', cls: styles.badgeDanger },
};

function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

export default function RequestsTab({ leaves, proposals, onAddLeave, onAddProposal }: Props) {
  const [subTab, setSubTab] = useState<'leaves' | 'proposals'>('leaves');
  const [openModal, setOpenModal] = useState(false);

  // Leave form state
  const [leaveType, setLeaveType] = useState<LeaveRequestItem['type']>('Nghỉ phép năm');
  const [fromDate, setFromDate] = useState('2026-12-23');
  const [toDate, setToDate] = useState('2026-12-23');
  const [days, setDays] = useState('1');
  const [leaveReason, setLeaveReason] = useState('');

  // Proposal form state
  const [propCategory, setPropCategory] = useState<ProposalItem['category']>('Tạm ứng');
  const [propTitle, setPropTitle] = useState('');
  const [propAmount, setPropAmount] = useState('');
  const [propDesc, setPropDesc] = useState('');

  const submitLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveReason.trim()) return;
    onAddLeave({
      type: leaveType,
      fromDate,
      toDate,
      days: Math.max(0.25, Number(days) || 1),
      reason: leaveReason.trim(),
    });
    setLeaveReason('');
    setOpenModal(false);
  };

  const submitProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!propTitle.trim() || !propDesc.trim()) return;
    onAddProposal({
      category: propCategory,
      title: propTitle.trim(),
      amount: Math.max(0, Number(propAmount.replace(/\D/g, '')) || 0),
      description: propDesc.trim(),
    });
    setPropTitle('');
    setPropAmount('');
    setPropDesc('');
    setOpenModal(false);
  };

  return (
    <>
      <div className={styles.segmentWrap}>
        <button
          type="button"
          className={`${styles.segmentBtn} ${subTab === 'leaves' ? styles.segmentActive : ''}`}
          onClick={() => setSubTab('leaves')}
        >
          Đơn xin phép ({leaves.length})
        </button>
        <button
          type="button"
          className={`${styles.segmentBtn} ${subTab === 'proposals' ? styles.segmentActive : ''}`}
          onClick={() => setSubTab('proposals')}
        >
          Đề xuất ({proposals.length})
        </button>
      </div>

      <div className={styles.fabRow}>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#475569' }}>
          {subTab === 'leaves' ? 'Danh sách đơn xin phép' : 'Danh sách đề xuất đã gửi'}
        </span>
        <button type="button" className={styles.addBtn} onClick={() => setOpenModal(true)}>
          <Plus size={16} />
          {subTab === 'leaves' ? 'Tạo đơn phép' : 'Tạo đề xuất'}
        </button>
      </div>

      {subTab === 'leaves' ? (
        <div className={styles.list}>
          {leaves.map((lv) => {
            const st = STATUS_BADGE[lv.status];
            return (
              <div key={lv.id} className={styles.listItem}>
                <div className={styles.rowBetween}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <FilePlus2 size={15} color="#4f46e5" /> {lv.type}
                  </span>
                  <span className={`${styles.badge} ${st.cls}`}>{st.label}</span>
                </div>
                <div style={{ fontSize: 12.5, color: '#334155', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={13} color="#64748b" />
                  <span>
                    {lv.fromDate} → {lv.toDate} ({lv.days} ngày)
                  </span>
                </div>
                <div style={{ fontSize: 12.5, color: '#475569' }}>{lv.reason}</div>
                <div className={styles.rowBetween} style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                  <span>Mã: {lv.id}</span>
                  <span>Người duyệt: {lv.approverName}</span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className={styles.list}>
          {proposals.map((pr) => {
            const st = STATUS_BADGE[pr.status];
            return (
              <div key={pr.id} className={styles.listItem}>
                <div className={styles.rowBetween}>
                  <span className={`${styles.badge} ${styles.badgeInfo}`}>{pr.category}</span>
                  <span className={`${styles.badge} ${st.cls}`}>{st.label}</span>
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                  <Lightbulb size={15} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{pr.title}</span>
                </div>
                {pr.amount > 0 && (
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#4f46e5' }}>
                    {formatVnd(pr.amount)}
                  </div>
                )}
                <div style={{ fontSize: 12.5, color: '#475569' }}>{pr.description}</div>
                <div className={styles.rowBetween} style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                  <span>Mã: {pr.id}</span>
                  <span>Người duyệt: {pr.approverName}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {openModal && (
        <div className={styles.modalBackdrop} onClick={() => setOpenModal(false)}>
          <div className={styles.modalSheet} onClick={(e) => e.stopPropagation()}>
            <div className={styles.sheetHandle} />
            <div className={styles.rowBetween} style={{ marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                {subTab === 'leaves' ? 'Tạo đơn xin phép mới' : 'Tạo đề xuất mới'}
              </h3>
              <button
                type="button"
                onClick={() => setOpenModal(false)}
                style={{ border: 'none', background: '#f1f5f9', borderRadius: 999, padding: 6, cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>

            {subTab === 'leaves' ? (
              <form onSubmit={submitLeave}>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>Loại đơn</label>
                  <select
                    className={styles.select}
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value as LeaveRequestItem['type'])}
                  >
                    <option value="Nghỉ phép năm">Nghỉ phép năm</option>
                    <option value="Nghỉ ốm">Nghỉ ốm</option>
                    <option value="Đi muộn / Về sớm">Đi muộn / Về sớm</option>
                    <option value="Công tác">Công tác</option>
                    <option value="Nghỉ không lương">Nghỉ không lương</option>
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel}>Từ ngày</label>
                    <input
                      type="date"
                      className={`${styles.input} ${styles.inputPlain}`}
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel}>Đến ngày</label>
                    <input
                      type="date"
                      className={`${styles.input} ${styles.inputPlain}`}
                      value={toDate}
                      onChange={(e) => setToDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>Số ngày nghỉ</label>
                  <input
                    type="number"
                    step="0.25"
                    min="0.25"
                    className={`${styles.input} ${styles.inputPlain}`}
                    value={days}
                    onChange={(e) => setDays(e.target.value)}
                    required
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>Lý do chi tiết</label>
                  <textarea
                    rows={3}
                    className={styles.textarea}
                    placeholder="Nhập lý do xin nghỉ / đi muộn..."
                    value={leaveReason}
                    onChange={(e) => setLeaveReason(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className={styles.primaryBtn}>
                  Gửi đơn xin phép
                </button>
              </form>
            ) : (
              <form onSubmit={submitProposal}>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>Nhóm đề xuất</label>
                  <select
                    className={styles.select}
                    value={propCategory}
                    onChange={(e) => setPropCategory(e.target.value as ProposalItem['category'])}
                  >
                    <option value="Tạm ứng">Tạm ứng</option>
                    <option value="Thanh toán chi phí">Thanh toán chi phí</option>
                    <option value="Mua sắm thiết bị">Mua sắm thiết bị</option>
                    <option value="Đề xuất tăng ca">Đề xuất tăng ca</option>
                    <option value="Đề xuất khác">Đề xuất khác</option>
                  </select>
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>Tiêu đề đề xuất</label>
                  <input
                    type="text"
                    className={`${styles.input} ${styles.inputPlain}`}
                    placeholder="vd: Tạm ứng vật tư công trình..."
                    value={propTitle}
                    onChange={(e) => setPropTitle(e.target.value)}
                    required
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>Số tiền dự kiến (VNĐ — bỏ trống nếu không có)</label>
                  <input
                    type="number"
                    min="0"
                    className={`${styles.input} ${styles.inputPlain}`}
                    placeholder="vd: 2000000"
                    value={propAmount}
                    onChange={(e) => setPropAmount(e.target.value)}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>Nội dung chi tiết</label>
                  <textarea
                    rows={3}
                    className={styles.textarea}
                    placeholder="Mô tả mục đích, hạng mục, thời gian cần..."
                    value={propDesc}
                    onChange={(e) => setPropDesc(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className={styles.primaryBtn}>
                  Gửi đề xuất
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
