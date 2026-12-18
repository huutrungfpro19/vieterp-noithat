'use client';

import React, { useState } from 'react';
import { Building2, Clock, Database, Lock, Plus, Users } from 'lucide-react';
import { formatVND } from '@erp/shared';
import FormModal from './FormModal';
import DynamicOrgChart from './DynamicOrgChart';
import DepartmentsMasterModule from './DepartmentsMasterModule';
import PositionsMasterModule from './PositionsMasterModule';
import SalaryScalesMasterModule from './SalaryScalesMasterModule';
import ContractTypesMasterModule from './ContractTypesMasterModule';
import QualificationsMasterModule from './QualificationsMasterModule';
import AttendanceMappingsMasterModule from './AttendanceMappingsMasterModule';
import WorkShiftsMasterModule from './WorkShiftsMasterModule';
import AttendanceRulesMasterModule from './AttendanceRulesMasterModule';
import AttendanceDevicesMasterModule from './AttendanceDevicesMasterModule';
import AttendanceTypesMasterModule from './AttendanceTypesMasterModule';
import DayTypesMasterModule from './DayTypesMasterModule';
import IncomeTypesMasterModule from './IncomeTypesMasterModule';
import HrPoliciesMasterModule from './HrPoliciesMasterModule';
import type { HrSpecData, HrSubKey } from './HrSuiteModule';

interface CatalogConfig {
  sub: HrSubKey;
  category: string;
  title: string;
  codeLabel: string;
  nameLabel: string;
  metaLabel: string;
  metaPlaceholder: string;
}

const CATALOG_CONFIGS: CatalogConfig[] = [
  { sub: '06_thang_luong', category: 'salary_grade', title: '6.4 Danh mục Thang lương', codeLabel: 'Mã bậc', nameLabel: 'Tên bậc lương', metaLabel: 'Khung lương', metaPlaceholder: 'VD: 15.000.000 - 25.000.000 đ' },
  { sub: '06_loai_hop_dong', category: 'contract_type', title: '6.5 Danh mục Hợp đồng', codeLabel: 'Mã loại HĐ', nameLabel: 'Tên loại hợp đồng', metaLabel: 'Thời hạn chuẩn', metaPlaceholder: 'VD: 12 tháng' },
  { sub: '06_trinh_do', category: 'education_level', title: '6.6 Danh mục Trình độ', codeLabel: 'Mã trình độ', nameLabel: 'Tên trình độ', metaLabel: 'Cấp bậc', metaPlaceholder: 'VD: Cấp 4' },
  { sub: '06_chuyen_mon', category: 'specialization', title: '6.7 Danh mục Chuyên môn', codeLabel: 'Mã chuyên môn', nameLabel: 'Tên chuyên ngành', metaLabel: 'Khối áp dụng', metaPlaceholder: 'VD: Khối Thiết kế' },
  { sub: '06_nv_cham_cong', category: 'emp_attendance', title: '6.8 Danh mục Nhân viên chấm công', codeLabel: 'Mã NV', nameLabel: 'Họ tên & Mã máy chấm công', metaLabel: 'Mã BioTime', metaPlaceholder: 'VD: BioTime #1005' },
  { sub: '06_di_tre_ve_som', category: 'late_early_rule', title: '6.10 Quy định Đi trễ / Về sớm', codeLabel: 'Mã quy định', nameLabel: 'Mức vi phạm', metaLabel: 'Hình thức xử lý', metaPlaceholder: 'VD: -0.25 công' },
  { sub: '06_may_cham_cong', category: 'att_device', title: '6.11 Danh mục Máy chấm công', codeLabel: 'Mã thiết bị', nameLabel: 'Tên máy & Vị trí lắp đặt', metaLabel: 'Serial / IP', metaPlaceholder: 'VD: SN: ZK990123' },
  { sub: '06_loai_cham_cong', category: 'att_type', title: '6.12 Danh mục Loại chấm công', codeLabel: 'Mã nguồn', nameLabel: 'Tên loại chấm công', metaLabel: 'Phương thức', metaPlaceholder: 'VD: Tự động BioTime' },
  { sub: '06_loai_ngay_cong', category: 'workday_type', title: '6.13 Danh mục Loại ngày công', codeLabel: 'Ký hiệu', nameLabel: 'Tên loại ngày công', metaLabel: 'Hệ số tính công', metaPlaceholder: 'VD: Hệ số 1.5' },
  { sub: '06_loai_thu_nhap', category: 'income_type', title: '6.14 Danh mục Loại thu nhập', codeLabel: 'Mã khoản', nameLabel: 'Tên khoản thu nhập / phụ cấp', metaLabel: 'Tính thuế TNCN', metaPlaceholder: 'VD: Miễn thuế TNCN' },
  { sub: '06_dieu_kien_td', category: 'rec_condition', title: '6.15 Danh mục Điều kiện tuyển dụng', codeLabel: 'Mã điều kiện', nameLabel: 'Nội dung điều kiện', metaLabel: 'Mức độ', metaPlaceholder: 'VD: Bắt buộc / Ưu tiên' },
  { sub: '06_tieu_chi_dg', category: 'eval_criteria', title: '6.16 Tiêu chí đánh giá', codeLabel: 'Mã tiêu chí', nameLabel: 'Tên tiêu chí đánh giá', metaLabel: 'Trọng số', metaPlaceholder: 'VD: Trọng số 30%' },
  { sub: '06_tham_so_dg', category: 'eval_param', title: '6.17 Tham số đánh giá', codeLabel: 'Mã xếp loại', nameLabel: 'Mức điểm & Xếp loại', metaLabel: 'Hệ số thưởng', metaPlaceholder: 'VD: Hệ số 1.2' },
  { sub: '06_thuong_phat', category: 'reward_penalty', title: '6.18 Quy định Thưởng phạt', codeLabel: 'Mã quy định', nameLabel: 'Tên khoản thưởng / phạt', metaLabel: 'Mức áp dụng', metaPlaceholder: 'VD: +500.000 đ/tháng' },
];

interface Props {
  activeSub: HrSubKey;
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

export default function HrCatalogsModule({ activeSub, specData, onSuiteAction }: Props) {
  const [modalOpen, setModalOpen] = useState<null | 'catalog' | 'dept' | 'pos' | 'shift'>(null);
  const [catForm, setCatForm] = useState({ code: '', name: '', metaValue: '', description: '' });
  const [deptForm, setDeptForm] = useState({ deptId: '', companyId: 'COMP_01', deptName: '', managerEmpId: 'NV001' });
  const [posForm, setPosForm] = useState({ positionId: '', positionName: '', jobLevel: 2, vppMonthlyQuota: 300000 });
  const [shiftForm, setShiftForm] = useState({ shiftId: '', shiftName: '', startTime: '08:00:00', endTime: '17:30:00', breakMinutes: 90, standardWorkDay: 1 });

  const empName = (id: string) => specData.employees.find((e) => e.emp_id === id)?.full_name ?? id;
  const matchedCfg = CATALOG_CONFIGS.find((c) => c.sub === activeSub);

  if (activeSub === '06_so_do_to_chuc') {
    return <DynamicOrgChart specData={specData} onSuiteAction={onSuiteAction} />;
  }

  if (activeSub === '06_bo_phan') {
    return <DepartmentsMasterModule specData={specData} onSuiteAction={onSuiteAction} />;
  }

  if (activeSub === '06_chuc_vu') {
    return <PositionsMasterModule specData={specData} onSuiteAction={onSuiteAction} />;
  }

  if (activeSub === '06_thang_luong') {
    return <SalaryScalesMasterModule specData={specData} onSuiteAction={onSuiteAction} />;
  }

  if (activeSub === '06_loai_hop_dong') {
    return <ContractTypesMasterModule specData={specData} onSuiteAction={onSuiteAction} />;
  }

  if (activeSub === '06_trinh_do') {
    return <QualificationsMasterModule specData={specData} onSuiteAction={onSuiteAction} />;
  }

  if (activeSub === '06_nv_cham_cong') {
    return <AttendanceMappingsMasterModule specData={specData} onSuiteAction={onSuiteAction} />;
  }

  if (activeSub === '06_ca_lam_viec') {
    return <WorkShiftsMasterModule specData={specData} onSuiteAction={onSuiteAction} />;
  }

  if (activeSub === '06_di_tre_ve_som') {
    return <AttendanceRulesMasterModule specData={specData} onSuiteAction={onSuiteAction} />;
  }

  if (activeSub === '06_may_cham_cong') {
    return <AttendanceDevicesMasterModule specData={specData} onSuiteAction={onSuiteAction} />;
  }

  if (activeSub === '06_loai_cham_cong') {
    return <AttendanceTypesMasterModule specData={specData} onSuiteAction={onSuiteAction} />;
  }

  if (activeSub === '06_loai_ngay_cong') {
    return <DayTypesMasterModule specData={specData} onSuiteAction={onSuiteAction} />;
  }

  if (activeSub === '06_loai_thu_nhap') {
    return <IncomeTypesMasterModule specData={specData} onSuiteAction={onSuiteAction} />;
  }

  if (
    activeSub === '06_dieu_kien_td' ||
    activeSub === '06_tieu_chi_dg' ||
    activeSub === '06_tham_so_dg' ||
    activeSub === '06_thuong_phat'
  ) {
    return <HrPoliciesMasterModule activeSub={activeSub} specData={specData} onSuiteAction={onSuiteAction} />;
  }

  if (activeSub === '06_thue_bh' || activeSub === '06_danh_muc') {
    return (
      <div className="grid-2">
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Pháp nhân Công ty &amp; Xưởng (`sys_companies`)</h2>
            <Building2 size={16} color="var(--odoo-plum)" />
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Mã</th>
                  <th>Tên Công ty / Chi nhánh</th>
                  <th>Mã số thuế</th>
                </tr>
              </thead>
              <tbody>
                {specData.companies.map((c) => (
                  <tr key={c.company_id}>
                    <td className="mono">{c.company_id}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.company_name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.address}</div>
                    </td>
                    <td className="mono">{c.tax_code}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">6.19 Tham số Thuế TNCN &amp; Bảo hiểm</h2>
            <Lock size={16} color="var(--odoo-teal)" />
          </div>
          <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {specData.taxRates && (
              <>
                <div className="checkin-meta-row">
                  <span>Lương tối thiểu vùng:</span>
                  <strong>{formatVND(Number(specData.taxRates.region_min_wage))}</strong>
                </div>
                <div className="checkin-meta-row">
                  <span>Tỷ lệ NLĐ đóng (BHXH / BHYT / BHTN):</span>
                  <strong>
                    {(Number(specData.taxRates.emp_bhxh_rate) * 100).toFixed(1)}% /{' '}
                    {(Number(specData.taxRates.emp_bhyt_rate) * 100).toFixed(1)}% /{' '}
                    {(Number(specData.taxRates.emp_bhtn_rate) * 100).toFixed(1)}% (Tổng 10.5%)
                  </strong>
                </div>
                <div className="checkin-meta-row">
                  <span>Giảm trừ gia cảnh bản thân:</span>
                  <strong>{formatVND(Number(specData.taxRates.personal_deduction))}</strong>
                </div>
                <div className="checkin-meta-row" style={{ borderBottom: 'none' }}>
                  <span>Giảm trừ người phụ thuộc:</span>
                  <strong>{formatVND(Number(specData.taxRates.dependent_deduction))} / người</strong>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Generic HR Master Catalog view (6.4 -> 6.9, 6.11 -> 6.19)
  const items = matchedCfg ? specData.masterCatalogs.filter((m) => m.category === matchedCfg.category) : [];

  return (
    <>
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Database size={15} style={{ marginRight: 6, verticalAlign: 'text-bottom' }} />
            {matchedCfg?.title ?? 'Danh mục hệ thống'} ({items.length})
          </h2>
          {matchedCfg && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setModalOpen('catalog')}>
              <Plus size={14} /> Thêm mới
            </button>
          )}
        </div>
        <div className="table-wrap">
          <table className="erp-table">
            <thead>
              <tr>
                <th>{matchedCfg?.codeLabel ?? 'Mã'}</th>
                <th>{matchedCfg?.nameLabel ?? 'Tên'}</th>
                <th>{matchedCfg?.metaLabel ?? 'Tham số'}</th>
                <th>Mô tả / Quy định chi tiết</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.catalog_id}>
                  <td className="mono" style={{ fontWeight: 700 }}>{item.code}</td>
                  <td style={{ fontWeight: 600 }}>{item.name}</td>
                  <td>
                    {item.meta_value ? <span className="badge badge-info">{item.meta_value}</span> : '—'}
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{item.description || '—'}</td>
                  <td>
                    <button
                      type="button"
                      className={`badge ${item.is_active ? 'badge-success' : 'badge-danger'}`}
                      style={{ border: 'none', cursor: 'pointer' }}
                      onClick={() =>
                        onSuiteAction(
                          { action: 'TOGGLE_MASTER_CATALOG', catalogId: item.catalog_id, isActive: !item.is_active },
                          `Đã ${!item.is_active ? 'kích hoạt' : 'ngưng dùng'} mục ${item.name}.`,
                        )
                      }
                    >
                      {item.is_active ? 'Đang áp dụng' : 'Ngưng dùng'}
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>
                    Chưa có dữ liệu danh mục này. Bấm <strong>Thêm mới</strong> để khởi tạo.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {matchedCfg && (
        <FormModal open={modalOpen === 'catalog'} title={`Thêm ${matchedCfg.title}`} onClose={() => setModalOpen(null)}>
          <form
            className="form-grid"
            style={{ gridTemplateColumns: '1fr' }}
            onSubmit={async (e) => {
              e.preventDefault();
              await onSuiteAction(
                { action: 'CREATE_MASTER_CATALOG', category: matchedCfg.category, ...catForm },
                `Đã thêm mới ${catForm.name}.`,
              );
              setCatForm({ code: '', name: '', metaValue: '', description: '' });
              setModalOpen(null);
            }}
          >
            <div className="field">
              <label>{matchedCfg.codeLabel}</label>
              <input
                className="input"
                placeholder="VD: MA_MOI (để trống nếu tự sinh)"
                value={catForm.code}
                onChange={(e) => setCatForm({ ...catForm, code: e.target.value })}
              />
            </div>
            <div className="field">
              <label>{matchedCfg.nameLabel}</label>
              <input
                className="input"
                value={catForm.name}
                onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>{matchedCfg.metaLabel}</label>
              <input
                className="input"
                placeholder={matchedCfg.metaPlaceholder}
                value={catForm.metaValue}
                onChange={(e) => setCatForm({ ...catForm, metaValue: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Mô tả / Ghi chú</label>
              <input
                className="input"
                value={catForm.description}
                onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
              />
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(null)}>Hủy</button>
              <button type="submit" className="btn btn-primary">Lưu danh mục</button>
            </div>
          </form>
        </FormModal>
      )}
    </>
  );
}
