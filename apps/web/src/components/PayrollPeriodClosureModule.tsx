'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, Copy, Download, Lock, RefreshCw, ShieldCheck, Unlock, XCircle } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { PayrollPeriodClosureRecord } from '@/lib/payrollClosureApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

export default function PayrollPeriodClosureModule({ specData, onSuiteAction }: Props) {
  const [periodMonth, setPeriodMonth] = useState('2026-12');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const closure = useMemo<PayrollPeriodClosureRecord | null>(() => {
    const raw = (specData.payrollPeriodClosures ?? []) as unknown as PayrollPeriodClosureRecord[];
    return raw.find((c) => String(c.period_month) === periodMonth) ?? null;
  }, [specData.payrollPeriodClosures, periodMonth]);

  const checklist = closure?.checklist_json ?? [];
  const passedCount = checklist.filter((c) => c.passed).length;
  const allPassed = checklist.length === 5 && passedCount === 5;

  const exportCsv = () => {
    const header = 'KyLuong,TrangThai,DieuKien,Dat,ChiTiet\n';
    const body = checklist
      .map((c) => `${periodMonth},${closure?.is_closed ? 'CLOSED' : 'OPEN'},"${c.label}",${c.passed},"${c.detail}"`)
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `4.5_chot_ky_luong_${periodMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Checklist chốt kỳ lương');
  };

  const copyJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(closure, null, 2));
    showToast('Đã copy JSON (NocoBase) vào clipboard');
  };

  return (
    <div className="panel">
      {toast && (
        <div style={{ position: 'fixed', bottom: 20, right: 20, zIndex: 9999, background: '#0f172a', color: '#fff', padding: '10px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600 }}>
          {toast}
        </div>
      )}

      <div className="panel-header" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={18} /> 4.5 Chốt kỳ tính lương (`payroll_period_closures`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Kiểm tra tự động 5 điều kiện khóa số liệu từ 3.4 → 4.2 trước khi chốt kỳ lương
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <input
            type="month"
            value={periodMonth}
            onChange={(e) => setPeriodMonth(e.target.value)}
            style={{ padding: '5px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}
          />
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onSuiteAction({ action: 'CHECK_PAYROLL_CLOSURE', periodMonth }, `Đã kiểm tra lại 5 điều kiện kỳ ${periodMonth}`)}
          >
            <RefreshCw size={14} /> Kiểm tra 5 điều kiện
          </button>
          {!closure?.is_closed ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={!allPassed}
              title={!allPassed ? 'Cần đạt đủ 5/5 điều kiện mới được chốt kỳ lương' : ''}
              onClick={() => onSuiteAction({ action: 'CLOSE_PAYROLL_PERIOD', periodMonth }, `Đã chốt & khóa kỳ lương ${periodMonth}`)}
            >
              <Lock size={14} /> Chốt &amp; Khóa kỳ lương ({passedCount}/5)
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onSuiteAction({ action: 'REOPEN_PAYROLL_PERIOD', periodMonth }, `Đã mở khóa kỳ lương ${periodMonth}`)}
            >
              <Unlock size={14} /> Mở khóa kỳ lương
            </button>
          )}
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}>
            <Download size={14} /> Xuất CSV
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}>
            <Copy size={14} /> Copy JSON
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, padding: '0 16px 14px' }}>
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>Kỳ tính lương</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{periodMonth}</div>
        </div>
        <div style={{ background: closure?.is_closed ? '#f0fdf4' : '#fefce8', border: `1px solid ${closure?.is_closed ? '#bbf7d0' : '#fef08a'}`, borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: closure?.is_closed ? '#166534' : '#854d0e' }}>Trạng thái kỳ</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: closure?.is_closed ? '#15803d' : '#a16207' }}>
            {closure?.is_closed ? 'ĐÃ CHỐT' : 'ĐANG MỞ'}
          </div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>Điều kiện đạt</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1d4ed8' }}>{passedCount} / 5</div>
        </div>
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>Người chốt gần nhất</div>
          <div style={{ fontSize: 15, fontWeight: 700 }}>{closure?.closed_by || 'Chưa chốt'}</div>
        </div>
      </div>

      <div style={{ padding: '0 16px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {checklist.map((c) => (
          <div
            key={c.key}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px 14px',
              borderRadius: 8,
              border: `1px solid ${c.passed ? '#bbf7d0' : '#fecaca'}`,
              background: c.passed ? '#f0fdf4' : '#fef2f2',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {c.passed ? <CheckCircle2 size={18} color="#16a34a" /> : <XCircle size={18} color="#dc2626" />}
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, color: '#0f172a' }}>{c.label}</div>
                <div style={{ fontSize: 12, color: '#475569' }}>{c.detail}</div>
              </div>
            </div>
            <span className={`badge ${c.passed ? 'badge-success' : 'badge-danger'}`}>
              {c.passed ? 'Đạt' : 'Chưa đạt'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
