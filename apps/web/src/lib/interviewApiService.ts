import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type InterviewRoundType = 'skill_test' | 'hr_interview' | 'director_final' | 'online';
export type InterviewStatus = 'scheduled' | 'confirmed' | 'completed' | 'no_show';
export type InterviewRecommendation = 'pending' | 'pass_offer' | 'next_round' | 'hold' | 'fail';

export interface InterviewRecord {
  id: string;
  intCode: string;
  candidateId?: string;
  candCode: string;
  candName: string;
  position: string;
  roundType: InterviewRoundType;
  date: string;
  timeSlot: string;
  location: string;
  interviewer: string;
  status: InterviewStatus;
  scores: [number, number, number, number];
  overallScore: number | null;
  recommendation: InterviewRecommendation;
  questionsAndNotes: string;
}

export const INTERVIEW_CRITERIA = [
  '1. Tay nghề / Chuyên môn thực tế',
  '2. Đọc bản vẽ & Xử lý tình huống',
  '3. Thái độ & Ý thức an toàn (PCCC)',
  '4. Phù hợp thu nhập & Thời gian',
] as const;

export const ROUND_META: Record<
  InterviewRoundType,
  { label: string; short: string; badgeClass: string }
> = {
  skill_test: {
    label: 'Test tay nghề tại xưởng',
    short: 'Test tay nghề',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  hr_interview: {
    label: 'Phỏng vấn HR & Văn hóa',
    short: 'PV HR',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  director_final: {
    label: 'Phỏng vấn Giám đốc (Vòng cuối)',
    short: 'PV Giám đốc',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  online: {
    label: 'Phỏng vấn Online',
    short: 'PV Online',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

export const INTERVIEW_STATUS_META: Record<
  InterviewStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  scheduled: {
    label: 'Đã xếp lịch',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-500',
  },
  confirmed: {
    label: 'UV đã xác nhận',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dotClass: 'bg-indigo-500',
  },
  completed: {
    label: 'Đã hoàn thành PV',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  no_show: {
    label: 'Vắng / Hủy lịch',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
  },
};

export const RECOMMENDATION_META: Record<
  InterviewRecommendation,
  { label: string; badgeClass: string }
> = {
  pending: {
    label: 'Chưa kết luận',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
  },
  pass_offer: {
    label: 'Đạt — Đề xuất Offer',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  next_round: {
    label: 'Đạt — Chuyển vòng tiếp theo',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  hold: {
    label: 'Cân nhắc / Dự phòng',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  fail: {
    label: 'Không đạt',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

export const MOCK_INTERVIEWS: InterviewRecord[] = [
  {
    id: 'INT-01',
    intCode: 'PV-2026/01',
    candCode: 'UV-2026/01',
    candName: 'Nguyễn Minh Quân',
    position: 'Thợ mộc CNC & Ván công nghiệp',
    roundType: 'skill_test',
    date: '2026-12-12',
    timeSlot: '09:00 - 11:00',
    location: 'Xưởng SX Củ Chi',
    interviewer: 'Trần Văn Hùng (Quản đốc)',
    status: 'completed',
    scores: [8.5, 8.0, 9.0, 8.5],
    overallScore: 8.5,
    recommendation: 'pass_offer',
    questionsAndNotes:
      '• Hỏi: Kinh nghiệm vận hành máy CNC 1325 & xuất file cắt tối ưu ván MDF?\n  Đáp: Đã chạy máy CNC Router 4 năm, thành thạo Aspire & bóc tách file nesting.\n• Thực hành: Đọc bản vẽ tủ bếp chữ L, cắt ghép mộng âm chính xác, dung sai < 0.5mm.\n• Ý thức an toàn: Tuân thủ mang kính bảo hộ, vệ sinh mùn cưa và kiểm tra đầu hút bụi trước khi vận hành.',
  },
  {
    id: 'INT-02',
    intCode: 'PV-2026/02',
    candCode: 'UV-2026/02',
    candName: 'Lê Hoàng Phúc',
    position: 'Thợ sơn PU & Hoàn thiện',
    roundType: 'skill_test',
    date: '2026-12-14',
    timeSlot: '14:00 - 15:30',
    location: 'Buồng sơn — Xưởng Củ Chi',
    interviewer: 'Phạm Quốc Bảo (Tổ trưởng Sơn)',
    status: 'confirmed',
    scores: [0, 0, 0, 0],
    overallScore: null,
    recommendation: 'pending',
    questionsAndNotes:
      'Chuẩn bị bài test:\n1. Pha tỷ lệ sơn lót PU 2K và xử lý bề mặt veneer sồi tránh ố mốc.\n2. Kiểm tra kỹ thuật phun bóng mờ 50% không chảy giọt trên cạnh đứng.\n3. Kiểm tra quy trình mang mặt nạ phòng độc & an toàn PCCC buồng sơn.',
  },
  {
    id: 'INT-03',
    intCode: 'PV-2026/03',
    candCode: 'UV-2026/03',
    candName: 'Trần Thị Mỹ Duyên',
    position: 'Nhân viên Sales Admin & Báo giá',
    roundType: 'director_final',
    date: '2026-12-15',
    timeSlot: '10:00 - 11:00',
    location: 'Văn phòng Củ Chi',
    interviewer: 'Ong Hữu Trung (Giám đốc)',
    status: 'scheduled',
    scores: [0, 0, 0, 0],
    overallScore: null,
    recommendation: 'pending',
    questionsAndNotes:
      'Vòng cuối với Giám đốc:\n- Đánh giá khả năng bóc tách khối lượng sơ bộ từ bản vẽ 2D/3D để lập bảng báo giá nhanh.\n- Thỏa thuận mức lương chính thức, phụ cấp và KPI doanh số hỗ trợ.',
  },
  {
    id: 'INT-04',
    intCode: 'PV-2026/04',
    candCode: 'UV-2026/04',
    candName: 'Võ Thanh Tùng',
    position: 'Thợ lắp đặt công trình',
    roundType: 'hr_interview',
    date: '2026-12-10',
    timeSlot: '15:30 - 16:30',
    location: 'Google Meet',
    interviewer: 'Nguyễn Lan Anh (HR) & Võ Hoàng Nam',
    status: 'completed',
    scores: [6.5, 6.0, 7.5, 6.0],
    overallScore: 6.5,
    recommendation: 'hold',
    questionsAndNotes:
      '• Kinh nghiệm lắp đặt tủ áo, vách lam tại công trình chung cư 2 năm.\n• Hạn chế: Chưa quen đọc bản vẽ chi tiết thi công phức tạp, cần có thợ chính đi kèm.\n• Kết luận: Đưa vào danh sách dự phòng khi thiếu nhân lực thời vụ công trình.',
  },
];

export function getSampleQuestionsForPosition(position: string): string {
  const lower = (position || '').toLowerCase();
  if (lower.includes('cnc') || lower.includes('mộc')) {
    return [
      '1. Quy trình kiểm tra dao cắt, hút bụi và xuất file nesting từ bản vẽ kỹ thuật trước khi chạy máy CNC?',
      '2. Cách xử lý tình huống ván MDF bị cong vênh nhẹ hoặc lệch kích thước phủ bì khi lắp ráp?',
      '3. Quy tắc an toàn lao động & PCCC bắt buộc khi vận hành máy cưa bàn trượt / CNC trong xưởng gỗ?',
    ].join('\n');
  }
  if (lower.includes('sơn') || lower.includes('pu')) {
    return [
      '1. Tỷ lệ pha sơn lót, cứng và xăng thơm khi xử lý bề mặt gỗ tự nhiên / veneer trong điều kiện thời tiết ẩm?',
      '2. Cách khắc phục lỗi da cam, chảy sơn hoặc bọt khí trên bề mặt sơn PU bóng mờ?',
      '3. Quy trình kiểm tra thông gió, mặt nạ phòng độc và an toàn chống cháy nổ tại buồng sơn?',
    ].join('\n');
  }
  if (lower.includes('lắp đặt') || lower.includes('công trình')) {
    return [
      '1. Cách căn chỉnh bản lề giảm chấn, ray trượt hộp và xử lý tường/sàn không phẳng khi lắp tủ tại công trình?',
      '2. Quy trình bảo vệ sàn gỗ, thang máy chung cư và giữ vệ sinh 5S trong suốt quá trình thi công?',
      '3. Khi phát hiện thiếu phụ kiện hoặc sai kích thước so với thực tế công trình, bạn phối hợp xử lý với Xưởng như thế nào?',
    ].join('\n');
  }
  return [
    '1. Mô tả một công việc/dự án nội thất gần nhất bạn trực tiếp thực hiện và kết quả đạt được?',
    '2. Cách bạn kiểm tra chất lượng đầu ra để giảm sai sót phải sửa lại?',
    '3. Bạn hiểu thế nào về kỷ luật an toàn lao động, PCCC và khả năng tăng ca theo tiến độ dự án?',
  ].join('\n');
}

export function calcOverallScore(scores: [number, number, number, number]): number | null {
  const valid = scores.map((s) => Number(s) || 0);
  const sum = valid.reduce((a, b) => a + b, 0);
  if (sum <= 0) return null;
  return Math.round((sum / 4) * 10) / 10;
}

function normalizeScores(raw: unknown): [number, number, number, number] {
  if (Array.isArray(raw) && raw.length >= 4) {
    return [
      Number(raw[0]) || 0,
      Number(raw[1]) || 0,
      Number(raw[2]) || 0,
      Number(raw[3]) || 0,
    ];
  }
  return [0, 0, 0, 0];
}

function mapSupabaseInterview(row: Record<string, unknown>, idx: number): InterviewRecord {
  const scores = normalizeScores(row.scores);
  const computed = calcOverallScore(scores);
  const rawScore = row.score !== null && row.score !== undefined ? Number(row.score) : null;
  const overallScore = computed ?? (rawScore && rawScore > 0 ? rawScore : null);

  const rawDate =
    typeof row.interview_date === 'string' && row.interview_date
      ? row.interview_date.slice(0, 10)
      : typeof row.interview_time === 'string' && row.interview_time
      ? row.interview_time.slice(0, 10)
      : '2026-12-15';

  const statusVal = String(row.status || '').toLowerCase();
  const status: InterviewStatus =
    statusVal === 'confirmed' || statusVal === 'completed' || statusVal === 'no_show'
      ? (statusVal as InterviewStatus)
      : 'scheduled';

  const roundVal = String(row.round_type || '').toLowerCase();
  const roundType: InterviewRoundType =
    roundVal === 'hr_interview' || roundVal === 'director_final' || roundVal === 'online'
      ? (roundVal as InterviewRoundType)
      : 'skill_test';

  const recVal = String(row.recommendation || '').toLowerCase();
  const recommendation: InterviewRecommendation =
    recVal === 'pass_offer' || recVal === 'next_round' || recVal === 'hold' || recVal === 'fail'
      ? (recVal as InterviewRecommendation)
      : 'pending';

  return {
    id: String(row.interview_id || `INT-${idx + 1}`),
    intCode: String(row.int_code || `PV-2026/${String(idx + 1).padStart(2, '0')}`),
    candidateId: row.candidate_id ? String(row.candidate_id) : undefined,
    candCode: String(row.cand_code || row.candidate_id || ''),
    candName: String(row.cand_name || 'Ứng viên'),
    position: String(row.position_title || ''),
    roundType,
    date: rawDate,
    timeSlot: String(row.time_slot || '09:00 - 10:30'),
    location: String(row.location || 'Văn phòng Củ Chi'),
    interviewer: String(row.interviewer || 'Hội đồng PV'),
    status,
    scores,
    overallScore,
    recommendation,
    questionsAndNotes: String(row.questions_and_notes || row.feedback || ''),
  };
}

export class InterviewApiService {
  static list(specData?: HrSpecData | null): InterviewRecord[] {
    if (USE_MOCK_DATA) {
      return [...MOCK_INTERVIEWS];
    }
    const rows = (specData?.recInterviews as Array<Record<string, unknown>> | undefined) ?? [];
    if (!rows.length) return [];
    return rows.map((row, idx) => mapSupabaseInterview(row, idx));
  }

  static async create(
    payload: Omit<InterviewRecord, 'id' | 'overallScore'>,
    onSuiteAction?: SuiteActionFn
  ): Promise<InterviewRecord> {
    const overallScore = calcOverallScore(payload.scores);
    const created: InterviewRecord = {
      ...payload,
      id: `INT-${Date.now()}`,
      overallScore,
    };
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        {
          action: 'CREATE_INTERVIEW',
          intCode: payload.intCode,
          candidateId: payload.candidateId || null,
          candCode: payload.candCode,
          candName: payload.candName,
          position: payload.position,
          roundType: payload.roundType,
          date: payload.date,
          timeSlot: payload.timeSlot,
          location: payload.location,
          interviewer: payload.interviewer,
          status: payload.status,
          questionsAndNotes: payload.questionsAndNotes,
        },
        `Đã đặt lịch phỏng vấn ${payload.intCode}`
      );
    }
    return created;
  }

  static async update(
    id: string,
    payload: Partial<InterviewRecord>,
    onSuiteAction?: SuiteActionFn
  ): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        {
          action: 'UPDATE_INTERVIEW',
          interviewId: id,
          intCode: payload.intCode,
          candCode: payload.candCode,
          candName: payload.candName,
          position: payload.position,
          roundType: payload.roundType,
          date: payload.date,
          timeSlot: payload.timeSlot,
          location: payload.location,
          interviewer: payload.interviewer,
          status: payload.status,
          questionsAndNotes: payload.questionsAndNotes,
        },
        `Đã cập nhật lịch phỏng vấn ${payload.intCode || id}`
      );
    }
  }

  static async destroy(id: string, onSuiteAction?: SuiteActionFn): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        {
          action: 'DELETE_INTERVIEW',
          interviewId: id,
        },
        'Đã xóa lịch phỏng vấn'
      );
    }
  }

  static async saveMinutesAndResult(
    item: InterviewRecord,
    data: {
      scores: [number, number, number, number];
      overallScore: number | null;
      questionsAndNotes: string;
      recommendation: InterviewRecommendation;
    },
    onSuiteAction?: SuiteActionFn
  ): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        {
          action: 'SAVE_INTERVIEW_MINUTES',
          interviewId: item.id,
          candCode: item.candCode,
          scores: data.scores,
          overallScore: data.overallScore ?? 0,
          recommendation: data.recommendation,
          questionsAndNotes: data.questionsAndNotes,
        },
        `Đã lưu biên bản & chốt kết quả ${item.intCode}`
      );
    }
  }

  static async confirmSchedule(
    item: InterviewRecord,
    onSuiteAction?: SuiteActionFn
  ): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        {
          action: 'CONFIRM_INTERVIEW_SCHEDULE',
          interviewId: item.id,
        },
        `Ứng viên đã xác nhận lịch ${item.intCode}`
      );
    }
  }

  static async markNoShow(
    item: InterviewRecord,
    onSuiteAction?: SuiteActionFn
  ): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        {
          action: 'MARK_INTERVIEW_NO_SHOW',
          interviewId: item.id,
        },
        `Đã đánh dấu vắng / hủy lịch ${item.intCode}`
      );
    }
  }
}
