import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type CandidateStage =
  | 'screening'
  | 'testing'
  | 'evaluated'
  | 'offer'
  | 'hired'
  | 'rejected';

export type EmailTemplateType = 'invite' | 'pass' | 'reject';

export interface CandidateEmailLog {
  date: string;
  templateType: EmailTemplateType;
  subject: string;
}

export interface CandidateRecord {
  id: string;
  candCode: string;
  fullName: string;
  phone: string;
  email: string;
  birthYear: number;
  address: string;
  planCode: string;
  position: string;
  dept: string;
  source: string;
  expYears: number;
  expectedSalary: number;
  interviewDate: string;
  skillScore: number | null;
  reviewer: string;
  stage: CandidateStage;
  convertedToEmp: boolean;
  emailLogs: CandidateEmailLog[];
  notes: string;
  updateToken: string;
  facePhoto: string | null;
  profileUpdatedAt: string | null;
}

export interface PublicCandidateProfile {
  candCode: string;
  fullName: string;
  phone: string;
  email: string;
  birthYear: number;
  address: string;
  position: string;
  expYears: number;
  expectedSalary: number;
  notes: string;
  facePhoto: string | null;
  profileUpdatedAt: string | null;
}

export interface SelfUpdatePayload {
  fullName: string;
  phone: string;
  email: string;
  birthYear: number;
  address: string;
  expYears: number;
  expectedSalary: number;
  notes: string;
  facePhoto?: string | null;
}

export function generateUpdateToken(candCode?: string): string {
  const clean = (candCode || 'UV').replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 8);
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const rand = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `${clean}-${rand}`;
}

export function buildCandidateUpdateUrl(updateToken: string): string {
  const path = `/candidate-update?token=${encodeURIComponent(updateToken)}`;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${path}`;
  }
  return path;
}

export const CANDIDATE_KANBAN_STAGES: CandidateStage[] = [
  'screening',
  'testing',
  'evaluated',
  'offer',
  'hired',
];

export const CANDIDATE_STAGE_META: Record<
  CandidateStage,
  { label: string; shortLabel: string; bg: string; text: string; border: string }
> = {
  screening: { label: '1. Sàng lọc CV', shortLabel: 'Sàng lọc CV', bg: '#F1F5F9', text: '#475569', border: '#CBD5E1' },
  testing: { label: '2. Hẹn PV / Test nghề', shortLabel: 'PV / Test nghề', bg: '#FFFBEB', text: '#B45309', border: '#FDE68A' },
  evaluated: { label: '3. Đã chấm đạt', shortLabel: 'Đã chấm đạt', bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
  offer: { label: '4. Đã gửi Offer', shortLabel: 'Đã gửi Offer', bg: '#F5F3FF', text: '#6D28D9', border: '#DDD6FE' },
  hired: { label: '5. Nhận việc (Chuyển NV)', shortLabel: 'Nhận việc', bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
  rejected: { label: 'Không đạt / Từ chối', shortLabel: 'Không đạt', bg: '#FEF2F2', text: '#B91C1C', border: '#FECACA' },
};

export const MOCK_CANDIDATES: CandidateRecord[] = [
  {
    id: 'CAND-01',
    candCode: 'UV-2026/01',
    fullName: 'Nguyễn Thảo Vy',
    phone: '0939445566',
    email: 'vy.nt@gmail.com',
    birthYear: 1999,
    address: 'Quận 12, TP.HCM',
    planCode: 'KHTD-2026/12-A',
    position: 'Kiến trúc sư 3D / BOQ Nội thất',
    dept: 'Phòng Thiết Kế',
    source: 'Facebook Nhóm thợ',
    expYears: 2,
    expectedSalary: 14000000,
    interviewDate: '2026-12-02 09:00',
    skillScore: 8.5,
    reviewer: 'Trần Thu Hà',
    stage: 'hired',
    convertedToEmp: true,
    emailLogs: [],
    notes: 'Dựng 3DMax nhanh, bóc tách BOQ tủ bếp chuẩn.',
    updateToken: 'UV202601-7A9C',
    facePhoto: null,
    profileUpdatedAt: null,
  },
  {
    id: 'CAND-02',
    candCode: 'UV-2026/02',
    fullName: 'Lê Minh Khôi',
    phone: '0918223344',
    email: 'khoi.lm@gmail.com',
    birthYear: 1995,
    address: 'Hóc Môn, TP.HCM',
    planCode: 'KHTD-2026/12-B',
    position: 'Thợ lắp đặt nội thất Công trình',
    dept: 'Thi công Công trình',
    source: 'TopCV',
    expYears: 4,
    expectedSalary: 15000000,
    interviewDate: '2026-12-14 14:00',
    skillScore: null,
    reviewer: 'Phạm Quốc Huy',
    stage: 'testing',
    convertedToEmp: false,
    emailLogs: [],
    notes: 'Có thẻ ATLĐ Nhóm 3, hẹn test lắp đặt tại xưởng.',
    updateToken: 'UV202602-9F4A',
    facePhoto: null,
    profileUpdatedAt: null,
  },
  {
    id: 'CAND-03',
    candCode: 'UV-2026/03',
    fullName: 'Phạm Văn Thành',
    phone: '0907665544',
    email: 'thanh.pv@gmail.com',
    birthYear: 1993,
    address: 'Củ Chi, TP.HCM',
    planCode: 'KHTD-2026/12-C',
    position: 'Thợ mộc CNC & Ván công nghiệp',
    dept: 'Xưởng Sản Xuất',
    source: 'Giới thiệu nội bộ',
    expYears: 5,
    expectedSalary: 16500000,
    interviewDate: '',
    skillScore: null,
    reviewer: 'Lê Hoàng Nam',
    stage: 'screening',
    convertedToEmp: false,
    emailLogs: [],
    notes: 'Biết vận hành máy CNC Nesting & dán cạnh tự động.',
    updateToken: 'UV202603-4B2E',
    facePhoto: null,
    profileUpdatedAt: null,
  },
  {
    id: 'CAND-04',
    candCode: 'UV-2026/04',
    fullName: 'Trần Quốc Trung',
    phone: '0908556677',
    email: 'trung.tq@gmail.com',
    birthYear: 1994,
    address: 'Bình Thạnh, TP.HCM',
    planCode: 'KHTD-2026/12-A',
    position: 'Kiến trúc sư 3D / BOQ Nội thất',
    dept: 'Phòng Thiết Kế',
    source: 'TopCV',
    expYears: 4,
    expectedSalary: 18000000,
    interviewDate: '2026-12-09 10:00',
    skillScore: 8.8,
    reviewer: 'Trần Thu Hà',
    stage: 'evaluated',
    convertedToEmp: false,
    emailLogs: [
      {
        date: '2026-12-07 15:20',
        templateType: 'invite',
        subject: 'Thư mời Phỏng vấn & Test tay nghề - Công ty Nội thất Sĩ Tấn',
      },
    ],
    notes: 'Test dựng phối cảnh phòng khách + bếp đạt 8.8/10.',
    updateToken: 'UV202604-8D1F',
    facePhoto: null,
    profileUpdatedAt: null,
  },
  {
    id: 'CAND-05',
    candCode: 'UV-2026/05',
    fullName: 'Nguyễn Văn Bình',
    phone: '0977112233',
    email: 'binh.nv@gmail.com',
    birthYear: 1992,
    address: 'Củ Chi, TP.HCM',
    planCode: 'KHTD-2026/12-B',
    position: 'Thợ lắp đặt nội thất Công trình',
    dept: 'Thi công Công trình',
    source: 'Chợ Tốt',
    expYears: 6,
    expectedSalary: 15500000,
    interviewDate: '2026-12-08 08:30',
    skillScore: 9.0,
    reviewer: 'Phạm Quốc Huy',
    stage: 'offer',
    convertedToEmp: false,
    emailLogs: [
      {
        date: '2026-12-09 11:00',
        templateType: 'pass',
        subject: 'Thông báo Trúng tuyển & Mời nhận việc - Công ty Nội thất Sĩ Tấn',
      },
    ],
    notes: 'Tay nghề lắp đặt tủ áo, cánh kính rất tốt, đã gửi Offer.',
    updateToken: 'UV202605-3C6E',
    facePhoto: null,
    profileUpdatedAt: null,
  },
];

export function buildEmailTemplate(
  c: CandidateRecord,
  type: EmailTemplateType,
): { subject: string; body: string } {
  if (type === 'invite') {
    return {
      subject: `Thư mời Phỏng vấn & Test tay nghề (${c.position}) - Công ty Nội thất Sĩ Tấn`,
      body: `Kính gửi Anh/Chị ${c.fullName},\n\nCông ty TNHH XD Nội thất Sĩ Tấn trân trọng mời Anh/Chị tham dự buổi Phỏng vấn & Test tay nghề cho vị trí: ${c.position}.\n\n- Thời gian: ${c.interviewDate || '09:00 ngày làm việc gần nhất'}\n- Địa điểm: Xưởng Sản Xuất & Văn phòng Sĩ Tấn, Khu vực Cầu vượt Củ Chi, TP.HCM\n- Người tiếp đón & Đánh giá: ${c.reviewer || 'Ban Tuyển Dụng'}\n\nVui lòng phản hồi email hoặc liên hệ Zalo Phòng Nhân sự để xác nhận lịch.\nTrân trọng!`,
    };
  }
  if (type === 'pass') {
    return {
      subject: `Thông báo Trúng tuyển & Mời nhận việc (${c.position}) - Công ty Nội thất Sĩ Tấn`,
      body: `Chúc mừng Anh/Chị ${c.fullName},\n\nAnh/Chị đã vượt qua vòng Phỏng vấn & Test tay nghề vị trí ${c.position} tại Công ty TNHH XD Nội thất Sĩ Tấn.\n\n- Mức thu nhập đề xuất: ${c.expectedSalary.toLocaleString('vi-VN')} đ/tháng (cộng phụ cấp & thưởng KPI/khoán)\n- Hồ sơ cần chuẩn bị khi nhận việc: CCCD công chứng, Sơ yếu lý lịch, Giấy khám sức khỏe, STK ngân hàng.\n\nHân hạnh chào đón Anh/Chị gia nhập đội ngũ Sĩ Tấn!`,
    };
  }
  return {
    subject: `Thư cảm ơn tham gia ứng tuyển (${c.position}) - Công ty Nội thất Sĩ Tấn`,
    body: `Kính gửi Anh/Chị ${c.fullName},\n\nCảm ơn Anh/Chị đã dành thời gian tham gia ứng tuyển vị trí ${c.position} tại Công ty TNHH XD Nội thất Sĩ Tấn.\n\nHiện tại hồ sơ của Anh/Chị chưa hoàn toàn phù hợp với tiêu chí đợt này. Chúng tôi xin phép lưu thông tin để liên hệ khi có vị trí phù hợp hơn.\n\nChúc Anh/Chị nhiều sức khỏe và thành công!`,
  };
}

export function parseCvTextRegex(rawText: string): {
  fullName?: string;
  phone?: string;
  email?: string;
  birthYear?: number;
  expYears?: number;
  address?: string;
  notes?: string;
} {
  const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = rawText.match(/(?:0|\+84)[0-9\s.-]{8,12}[0-9]/);
  const yearMatch = rawText.match(/\b(19[7-9][0-9]|200[0-6])\b/);
  const expMatch = rawText.match(/(\d{1,2})\s*(?:\+?\s*)?(?:năm|nam|years?)\s*(?:kinh nghiệm|exp)?/i);

  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 2);

  let fullName: string | undefined;
  const nameLabel = rawText.match(/(?:Họ và tên|Họ tên|Full name|Ứng viên)\s*[:\-]\s*([^\n\r]+)/i);
  if (nameLabel) {
    fullName = nameLabel[1].trim();
  } else if (lines[0] && lines[0].length <= 45 && !lines[0].includes('@')) {
    fullName = lines[0].replace(/^CV[\s\-:]*/i, '').trim();
  }

  const addrMatch = rawText.match(/(?:Địa chỉ|Khu vực|Address)\s*[:\-]\s*([^\n\r]+)/i);
  const skillsFound: string[] = [];
  ['AutoCAD', '3DMax', 'SketchUp', 'CNC', 'Nesting', 'Sơn PU', 'Shopdrawing', 'BOQ', 'ATLĐ'].forEach((kw) => {
    if (rawText.toLowerCase().includes(kw.toLowerCase())) skillsFound.push(kw);
  });

  return {
    fullName,
    phone: phoneMatch ? phoneMatch[0].replace(/[\s.-]/g, '') : undefined,
    email: emailMatch ? emailMatch[0] : undefined,
    birthYear: yearMatch ? Number(yearMatch[1]) : undefined,
    expYears: expMatch ? Number(expMatch[1]) : undefined,
    address: addrMatch ? addrMatch[1].trim() : undefined,
    notes: skillsFound.length > 0 ? `Kỹ năng trích xuất từ CV: ${skillsFound.join(', ')}` : undefined,
  };
}

function mapStageFromDb(raw: string): CandidateStage {
  const u = (raw || '').toLowerCase();
  if (u === 'screening' || u === 'new' || u === 'screened') return 'screening';
  if (u === 'testing' || u === 'interview') return 'testing';
  if (u === 'evaluated') return 'evaluated';
  if (u === 'offer') return 'offer';
  if (u === 'hired') return 'hired';
  if (u === 'rejected') return 'rejected';
  return 'screening';
}

export class CandidateApiService {
  private suiteAction?: SuiteActionFn;
  private specData?: HrSpecData;

  constructor(opts?: { suiteAction?: SuiteActionFn; specData?: HrSpecData }) {
    this.suiteAction = opts?.suiteAction;
    this.specData = opts?.specData;
  }

  async list(): Promise<CandidateRecord[]> {
    if (USE_MOCK_DATA) {
      return [...MOCK_CANDIDATES];
    }
    const rows = (this.specData?.recCandidates || []) as Array<Record<string, unknown>>;
    if (rows.length === 0) return [...MOCK_CANDIDATES];

    return rows.map((r) => ({
      id: String(r.candidate_id || ''),
      candCode: String(r.cand_code || r.candidate_id || ''),
      fullName: String(r.full_name || ''),
      phone: String(r.phone || ''),
      email: String(r.email || ''),
      birthYear: Number(r.birth_year ?? 1996),
      address: String(r.address || 'Củ Chi, TP.HCM'),
      planCode: String(r.plan_code || 'KHTD-2026/12-A'),
      position: String(r.position_title || 'Nhân viên'),
      dept: String(r.dept || 'Phòng Thiết Kế'),
      source: String(r.source || 'Facebook Nhóm thợ'),
      expYears: Number(r.exp_years ?? 1),
      expectedSalary: Number(r.expected_salary ?? 14000000),
      interviewDate: String(r.interview_date || ''),
      skillScore: r.skill_score !== null && r.skill_score !== undefined ? Number(r.skill_score) : null,
      reviewer: String(r.reviewer || 'Trưởng bộ phận'),
      stage: mapStageFromDb(String(r.stage || 'screening')),
      convertedToEmp: Boolean(r.converted_to_emp),
      emailLogs: Array.isArray(r.email_logs) ? (r.email_logs as CandidateEmailLog[]) : [],
      notes: String(r.notes || ''),
      updateToken: String(
        r.update_token || generateUpdateToken(String(r.cand_code || r.candidate_id || 'UV')),
      ),
      facePhoto: r.face_photo ? String(r.face_photo) : null,
      profileUpdatedAt: r.profile_updated_at ? String(r.profile_updated_at) : null,
    }));
  }

  async create(payload: Omit<CandidateRecord, 'id'>) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'CREATE_CANDIDATE', ...payload }, `Đã tiếp nhận ứng viên ${payload.fullName}`);
  }

  async update(id: string, payload: Partial<CandidateRecord>) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'UPDATE_CANDIDATE', candidateId: id, ...payload }, `Đã cập nhật hồ sơ ${payload.fullName || id}`);
  }

  async destroy(id: string, name?: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'DELETE_CANDIDATE', candidateId: id }, `Đã xóa hồ sơ ${name || id}`);
  }

  async saveEvaluation(id: string, data: { skillScore: number; notes: string }) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction(
      { action: 'SAVE_CANDIDATE_EVALUATION', candidateId: id, skillScore: data.skillScore, notes: data.notes },
      `Đã lưu điểm test tay nghề (${data.skillScore}/10)`,
    );
  }

  async sendEmail(
    id: string,
    payload: { to: string; templateType: EmailTemplateType; subject: string; body: string },
  ) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction(
      { action: 'SEND_CANDIDATE_EMAIL', candidateId: id, ...payload },
      `Đã gửi email tới ${payload.to}`,
    );
  }

  async convertToEmployee(c: CandidateRecord) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction(
      {
        action: 'CONVERT_CANDIDATE_TO_EMPLOYEE',
        candidateId: c.id,
        fullName: c.fullName,
        phone: c.phone,
        email: c.email,
        expectedSalary: c.expectedSalary,
        facePhoto: c.facePhoto,
      },
      `Đã chuyển ${c.fullName} sang Hồ sơ Nhân viên (Thử việc)`,
    );
  }

  static async getByUpdateToken(token: string): Promise<PublicCandidateProfile> {
    if (USE_MOCK_DATA) {
      const found = MOCK_CANDIDATES.find((c) => c.updateToken === token);
      if (!found) {
        throw new Error('Đường dẫn cập nhật không hợp lệ hoặc không tồn tại.');
      }
      return {
        candCode: found.candCode,
        fullName: found.fullName,
        phone: found.phone,
        email: found.email,
        birthYear: found.birthYear,
        address: found.address,
        position: found.position,
        expYears: found.expYears,
        expectedSalary: found.expectedSalary,
        notes: found.notes,
        facePhoto: found.facePhoto,
        profileUpdatedAt: found.profileUpdatedAt,
      };
    }

    const res = await fetch(
      `/api/v1/public/candidate-update?token=${encodeURIComponent(token)}`,
      { cache: 'no-store' },
    );
    const json = (await res.json()) as { candidate?: PublicCandidateProfile; error?: string };
    if (!res.ok || !json.candidate) {
      throw new Error(json.error || 'Không tìm thấy hồ sơ ứng viên.');
    }
    return json.candidate;
  }

  static async submitSelfUpdate(
    token: string,
    payload: SelfUpdatePayload,
  ): Promise<{ profileUpdatedAt: string }> {
    if (USE_MOCK_DATA) {
      const idx = MOCK_CANDIDATES.findIndex((c) => c.updateToken === token);
      if (idx === -1) {
        throw new Error('Đường dẫn cập nhật không hợp lệ.');
      }
      const now = new Date().toISOString();
      MOCK_CANDIDATES[idx] = {
        ...MOCK_CANDIDATES[idx],
        ...payload,
        facePhoto: payload.facePhoto ?? MOCK_CANDIDATES[idx].facePhoto,
        profileUpdatedAt: now,
      };
      return { profileUpdatedAt: now };
    }

    const res = await fetch('/api/v1/public/candidate-update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, ...payload }),
    });
    const json = (await res.json()) as { ok?: boolean; profileUpdatedAt?: string; error?: string };
    if (!res.ok || !json.ok) {
      throw new Error(json.error || 'Không thể lưu cập nhật hồ sơ.');
    }
    return { profileUpdatedAt: json.profileUpdatedAt || new Date().toISOString() };
  }
}
