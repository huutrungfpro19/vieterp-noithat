'use client';

import React, { useMemo, useState } from 'react';
import { Bell, BookOpen, CalendarDays, Mail, Phone, Search, Users } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import TaskManagerModule from '@/features/tasks/TaskManagerModule';
import MobileLocationConfigPanel from '@/components/MobileLocationConfigPanel';

export type SharedSubKey =
  | 'shared_thong_bao'
  | 'shared_danh_ba'
  | 'shared_lich_chung'
  | 'shared_quy_dinh'
  | 'shared_cong_viec'
  | 'shared_cau_hinh_vi_tri';

interface Props {
  activeSub: SharedSubKey;
  specData: HrSpecData;
  onSuiteAction?: SuiteActionFn;
  currentUserId?: string;
  currentUserName?: string;
}

const ANNOUNCEMENTS = [
  {
    id: 'TB-01',
    title: 'Lịch chốt công & tính lương tháng 12/2026',
    date: '16/12/2026',
    dept: 'Phòng Nhân sự - C&B',
    content: 'Các tổ trưởng xưởng và trưởng bộ phận hoàn tất duyệt đơn nghỉ phép, tăng ca (3.9) và khóa công tháng (4.2) trước ngày 25/12/2026.',
  },
  {
    id: 'TB-02',
    title: 'Kiểm tra an toàn PCCC & Vệ sinh 5S cuối năm tại Xưởng Củ Chi',
    date: '15/12/2026',
    dept: 'Ban Giám đốc & Quản đốc Xưởng',
    content: 'Đề nghị toàn thể thợ vận hành CNC, tổ Mộc và tổ Sơn tuân thủ mang bảo hộ lao động đầy đủ và kiểm tra thiết bị điện cuối ca.',
  },
  {
    id: 'TB-03',
    title: 'Triển khai Cổng nội bộ ERP-ST (Nhân sự & CRM Bán hàng)',
    date: '12/12/2026',
    dept: 'Phòng IT & ERP',
    content: 'Hệ thống đã kích hoạt phân hệ Nhân sự, Đào tạo, Đánh giá, Phân quyền RBAC và CRM - Bán hàng. Liên hệ IT (ext. 101) nếu cần hỗ trợ tài khoản.',
  },
];

export default function SharedModule({ activeSub, specData, onSuiteAction, currentUserId, currentUserName }: Props) {
  const [search, setSearch] = useState('');

  const deptName = (id: string) => specData.departments.find((d) => d.dept_id === id)?.dept_name ?? id;
  const posName = (id: string) => specData.positions.find((p) => p.position_id === id)?.position_name ?? id;

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return specData.employees.filter(
      (e) =>
        !q ||
        `${e.emp_id} ${e.full_name} ${e.phone} ${e.email} ${deptName(e.dept_id)} ${posName(e.position_id)}`
          .toLowerCase()
          .includes(q),
    );
  }, [specData.employees, specData.departments, specData.positions, search]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* 1. THONG BAO & BANG TIN */}
      {activeSub === 'shared_thong_bao' && (
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Bell size={18} color="#10b981" /> 1. Thông báo &amp; Bảng tin Nội bộ Sĩ Tấn
            </h2>
            <span className="badge badge-success">{ANNOUNCEMENTS.length} thông báo mới</span>
          </div>
          <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {ANNOUNCEMENTS.map((a) => (
              <div
                key={a.id}
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: '1px solid #e2e8f0',
                  background: '#f8fafc',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontWeight: 700, fontSize: 14.5, color: '#0f172a' }}>{a.title}</span>
                  <span className="badge badge-info">{a.date}</span>
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#059669', marginBottom: 6 }}>{a.dept}</div>
                <div style={{ fontSize: 13, color: '#334155', lineHeight: 1.5 }}>{a.content}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. DANH BA NOI BO */}
      {activeSub === 'shared_danh_ba' && (
        <div className="panel">
          <div className="panel-header" style={{ flexWrap: 'wrap', gap: 10 }}>
            <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={18} color="#10b981" /> 2. Danh bạ Nhân sự Nội bộ
            </h2>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên, SĐT, bộ phận..."
                style={{ padding: '6px 10px 6px 28px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}
              />
            </div>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Mã NV</th>
                  <th>Họ và tên</th>
                  <th>Bộ phận</th>
                  <th>Chức danh</th>
                  <th>Số điện thoại</th>
                  <th>Email công ty</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((e) => (
                  <tr key={e.emp_id}>
                    <td className="mono">{e.emp_id}</td>
                    <td style={{ fontWeight: 600 }}>{e.full_name}</td>
                    <td>{deptName(e.dept_id)}</td>
                    <td><span className="badge badge-info">{posName(e.position_id)}</span></td>
                    <td className="mono">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Phone size={12} color="#10b981" /> {e.phone || '—'}
                      </span>
                    </td>
                    <td className="mono">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Mail size={12} color="#454CF2" /> {e.email || '—'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. LICH CONG TAC CHUNG */}
      {activeSub === 'shared_lich_chung' && (
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <CalendarDays size={18} color="#10b981" /> 3. Lịch Công tác &amp; Sự kiện Công ty
            </h2>
            <span className="badge badge-info">{specData.recInterviews.length} lịch phỏng vấn</span>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Mã lịch</th>
                  <th>Nội dung</th>
                  <th>Thời gian</th>
                  <th>Kết quả / Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {specData.recInterviews.map((iv) => (
                  <tr key={iv.interview_id}>
                    <td className="mono">{iv.interview_id}</td>
                    <td style={{ fontWeight: 600 }}>Phỏng vấn ứng viên ({iv.candidate_id})</td>
                    <td className="mono">{iv.interview_time}</td>
                    <td>{iv.feedback || iv.result}</td>
                  </tr>
                ))}
                {specData.recInterviews.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      Chưa có lịch công tác mới.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. QUY DINH & TAI LIEU CHUNG */}
      {activeSub === 'shared_quy_dinh' && (
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BookOpen size={18} color="#10b981" /> 4. Quy định &amp; Tài liệu Nội bộ
            </h2>
            <span className="badge badge-info">{(specData.attendanceRules ?? []).length} quy định</span>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Mã quy định</th>
                  <th>Tên quy định / Nội quy</th>
                  <th>Nhóm áp dụng</th>
                  <th>Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {(specData.attendanceRules ?? []).map((r) => (
                  <tr key={r.rule_id}>
                    <td className="mono">{r.code}</td>
                    <td style={{ fontWeight: 600 }}>{r.name}</td>
                    <td><span className="badge badge-info">{r.apply_group}</span></td>
                    <td>{r.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. QUAN LY CONG VIEC (TRELLO-STYLE) */}
      {activeSub === 'shared_cong_viec' && (
        <TaskManagerModule
          employees={specData.employees.map((e) => ({ id: e.emp_id, name: e.full_name }))}
          currentUserId={currentUserId}
          currentUserName={currentUserName}
        />
      )}

      {/* 6. CAU HINH VI TRI CHAM CONG */}
      {activeSub === 'shared_cau_hinh_vi_tri' && (
        <MobileLocationConfigPanel specData={specData} onSuiteAction={onSuiteAction} />
      )}
    </div>
  );
}
