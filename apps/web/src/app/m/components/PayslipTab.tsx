'use client';

import React, { useState } from 'react';
import { Banknote, Eye, EyeOff, Wallet } from 'lucide-react';
import styles from '../mobile.module.css';
import { SEED_PAYSLIPS } from '../storage';

function formatVnd(amount: number, masked: boolean): string {
  if (masked) return '•••••••• ₫';
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

export default function PayslipTab() {
  const [selectedId, setSelectedId] = useState(SEED_PAYSLIPS[0].id);
  const [masked, setMasked] = useState(false);

  const current = SEED_PAYSLIPS.find((p) => p.id === selectedId) ?? SEED_PAYSLIPS[0];
  const gross = current.baseSalary + current.allowance + current.overtimePay + current.bonus;
  const totalDeduct = current.insuranceDeduction + current.taxDeduction + current.otherDeduction;

  return (
    <>
      <div className={styles.card}>
        <div className={styles.cardTitleRow}>
          <h3 className={styles.cardTitle} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Wallet size={16} color="#4f46e5" /> Chọn kỳ lương
          </h3>
          <button
            type="button"
            onClick={() => setMasked((v) => !v)}
            style={{
              border: 'none',
              background: '#f1f5f9',
              borderRadius: 999,
              padding: '5px 10px',
              fontSize: 11.5,
              fontWeight: 600,
              color: '#334155',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              cursor: 'pointer',
            }}
          >
            {masked ? <Eye size={13} /> : <EyeOff size={13} />}
            {masked ? 'Hiện số' : 'Ẩn số'}
          </button>
        </div>

        <select
          className={styles.select}
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
        >
          {SEED_PAYSLIPS.map((ps) => (
            <option key={ps.id} value={ps.id}>
              {ps.monthLabel}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.heroCard}>
        <div className={styles.rowBetween}>
          <span style={{ fontSize: 12.5, opacity: 0.9, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Banknote size={15} /> Thực nhận (Net)
          </span>
          <span
            style={{
              fontSize: 11,
              background: current.status === 'paid' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(255,255,255,0.2)',
              padding: '3px 9px',
              borderRadius: 999,
              fontWeight: 600,
            }}
          >
            {current.paidDate}
          </span>
        </div>

        <div className={styles.clockBig} style={{ fontSize: 28, marginTop: 8 }}>
          {formatVnd(current.netSalary, masked)}
        </div>

        <div style={{ fontSize: 12, opacity: 0.88, marginTop: 6 }}>
          Ngày công thực tế: <strong>{current.actualWorkDays}</strong> / {current.standardWorkDays} công chuẩn
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardTitleRow}>
          <h3 className={styles.cardTitle}>Chi tiết thu nhập (+)</h3>
          <strong style={{ fontSize: 13, color: '#059669' }}>{formatVnd(gross, masked)}</strong>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: 13 }}>
          <div className={styles.rowBetween}>
            <span style={{ color: '#475569' }}>Lương cơ bản</span>
            <strong>{formatVnd(current.baseSalary, masked)}</strong>
          </div>
          <div className={styles.rowBetween}>
            <span style={{ color: '#475569' }}>Phụ cấp (ăn trưa, xăng xe, ĐT)</span>
            <strong>{formatVnd(current.allowance, masked)}</strong>
          </div>
          <div className={styles.rowBetween}>
            <span style={{ color: '#475569' }}>Lương tăng ca (OT)</span>
            <strong>{formatVnd(current.overtimePay, masked)}</strong>
          </div>
          <div className={styles.rowBetween}>
            <span style={{ color: '#475569' }}>Thưởng KPI / Dự án</span>
            <strong>{formatVnd(current.bonus, masked)}</strong>
          </div>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardTitleRow}>
          <h3 className={styles.cardTitle}>Các khoản khấu trừ (-)</h3>
          <strong style={{ fontSize: 13, color: '#dc2626' }}>-{formatVnd(totalDeduct, masked)}</strong>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: 13 }}>
          <div className={styles.rowBetween}>
            <span style={{ color: '#475569' }}>BHXH, BHYT, BHTN (10.5%)</span>
            <strong>{formatVnd(current.insuranceDeduction, masked)}</strong>
          </div>
          <div className={styles.rowBetween}>
            <span style={{ color: '#475569' }}>Thuế TNCN tạm tính</span>
            <strong>{formatVnd(current.taxDeduction, masked)}</strong>
          </div>
          <div className={styles.rowBetween}>
            <span style={{ color: '#475569' }}>Khấu trừ khác</span>
            <strong>{formatVnd(current.otherDeduction, masked)}</strong>
          </div>
        </div>
      </div>
    </>
  );
}
