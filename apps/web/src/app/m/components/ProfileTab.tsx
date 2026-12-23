'use client';

import React from 'react';
import { Building2, LogOut, Mail, Phone, RotateCcw, Smartphone, UserCheck } from 'lucide-react';
import styles from '../mobile.module.css';
import type { MobileUser } from '../types';

interface Props {
  user: MobileUser;
  onResetDemoData: () => void;
  onLogout: () => void;
}

export default function ProfileTab({ user, onResetDemoData, onLogout }: Props) {
  const initials = user.fullName
    .split(' ')
    .slice(-2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <>
      <div className={styles.card} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 18,
            background: 'linear-gradient(135deg, #4f46e5, #3730a3)',
            color: '#fff',
            fontWeight: 700,
            fontSize: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {initials}
        </div>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: '#0f172a' }}>{user.fullName}</div>
          <div style={{ fontSize: 12.5, color: '#4f46e5', fontWeight: 600 }}>
            {user.positionTitle}
          </div>
          <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
            Mã NV: {user.employeeCode} • Vai trò: {user.roleCode}
          </div>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardTitleRow}>
          <h3 className={styles.cardTitle}>Thông tin nhân sự</h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#334155' }}>
            <Building2 size={15} color="#64748b" />
            <span>{user.departmentName}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#334155' }}>
            <Mail size={15} color="#64748b" />
            <span>{user.email}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#334155' }}>
            <Phone size={15} color="#64748b" />
            <span>{user.phone}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#059669' }}>
            <UserCheck size={15} />
            <span>Chế độ Test nội bộ (Không ghi đè DB ERP)</span>
          </div>
        </div>
      </div>

      <div className={styles.iosTip} style={{ marginTop: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 4 }}>
          <Smartphone size={15} /> Hướng dẫn cài icon ra iPhone
        </div>
        Mở bằng <strong>Safari</strong> → bấm nút <strong>Chia sẻ (Share)</strong> → chọn{' '}
        <strong>Thêm vào màn hình chính</strong>. App sẽ chạy toàn màn hình giống ứng dụng App Store.
      </div>

      <button
        type="button"
        className={styles.secondaryBtn}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
        onClick={onResetDemoData}
      >
        <RotateCcw size={16} /> Đặt lại dữ liệu test mặc định
      </button>

      <button type="button" className={styles.dangerBtn} onClick={onLogout}>
        <LogOut size={16} /> Đăng xuất
      </button>
    </>
  );
}
