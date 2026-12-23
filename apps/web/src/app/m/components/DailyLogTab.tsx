'use client';

import React, { useState } from 'react';
import { CalendarDays, Clock, MapPin } from 'lucide-react';
import styles from '../mobile.module.css';
import type { AttendanceStatus, DailyAttendanceRecord } from '../types';

interface Props {
  records: DailyAttendanceRecord[];
}

const STATUS_META: Record<AttendanceStatus, { label: string; cls: string }> = {
  on_time: { label: 'Đúng giờ', cls: styles.badgeSuccess },
  late: { label: 'Đi muộn', cls: styles.badgeWarning },
  early_leave: { label: 'Về sớm', cls: styles.badgeWarning },
  leave: { label: 'Nghỉ phép', cls: styles.badgeInfo },
  absent: { label: 'Vắng mặt', cls: styles.badgeDanger },
};

function formatDateVi(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  });
}

export default function DailyLogTab({ records }: Props) {
  const [filter, setFilter] = useState<'all' | 'on_time' | 'late' | 'leave'>('all');

  const filtered = records.filter((r) => (filter === 'all' ? true : r.status === filter));

  return (
    <>
      <div className={styles.card}>
        <div className={styles.cardTitleRow}>
          <h3 className={styles.cardTitle} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <CalendarDays size={16} color="#4f46e5" /> Chấm công hàng ngày
          </h3>
          <span style={{ fontSize: 12, color: '#64748b' }}>{filtered.length} ngày</span>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[
            { key: 'all', label: 'Tất cả' },
            { key: 'on_time', label: 'Đúng giờ' },
            { key: 'late', label: 'Đi muộn' },
            { key: 'leave', label: 'Nghỉ phép' },
          ].map((item) => {
            const active = filter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key as typeof filter)}
                style={{
                  border: active ? '1px solid #4f46e5' : '1px solid #e2e8f0',
                  background: active ? '#eef2ff' : '#f8fafc',
                  color: active ? '#4338ca' : '#475569',
                  borderRadius: 999,
                  padding: '6px 12px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.list}>
        {filtered.map((item) => {
          const meta = STATUS_META[item.status];
          return (
            <div key={item.id} className={styles.listItem}>
              <div className={styles.rowBetween}>
                <strong style={{ fontSize: 14, color: '#0f172a', textTransform: 'capitalize' }}>
                  {formatDateVi(item.date)}
                </strong>
                <span className={`${styles.badge} ${meta.cls}`}>{meta.label}</span>
              </div>

              <div className={styles.rowBetween} style={{ fontSize: 13, color: '#334155' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Clock size={13} color="#64748b" />
                  Vào: <strong>{item.checkInTime ?? '--:--'}</strong> • Ra:{' '}
                  <strong>{item.checkOutTime ?? '--:--'}</strong>
                </span>
                <span style={{ fontWeight: 700, color: '#4f46e5' }}>{item.workUnit} công</span>
              </div>

              <div style={{ fontSize: 11.5, color: '#64748b', display: 'flex', alignItems: 'center', gap: 5 }}>
                <MapPin size={12} />
                <span>{item.locationLabel}</span>
              </div>

              {item.note && (
                <div style={{ fontSize: 11.5, color: '#475569', background: '#f8fafc', padding: '5px 8px', borderRadius: 8 }}>
                  Ghi chú: {item.note}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
