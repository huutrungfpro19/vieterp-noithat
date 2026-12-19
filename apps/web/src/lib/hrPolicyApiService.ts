import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type PolicyTabKey = 'recruitment' | 'criteria' | 'scales' | 'reward_penalty';

export interface RecruitmentConditionRecord {
  id: string;
  code: string;
  name: string;
  group: string;
  deptId?: string;
  positionId?: string;
  qualId?: string;
  level: 'Bắt buộc' | 'Ưu tiên';
  value: string;
  note: string;
}

export interface EvaluationCriteriaRecord {
  id: string;
  code: string;
  name: string;
  group: 'Kết quả công việc' | 'Kỷ luật lao động' | 'An toàn & 5S' | 'Năng lực chuyên môn' | 'Thái độ & Phối hợp';
  weight: number;
  value: string;
  note: string;
}

export interface EvaluationScaleRecord {
  id: string;
  code: string;
  name: string;
  minScore: number;
  maxScore: number;
  kpiFactor: number;
  value: string;
  note: string;
}

export interface RewardPenaltyRuleRecord {
  id: string;
  code: string;
  name: string;
  type: 'reward' | 'penalty';
  group:
    | 'Chuyên cần'
    | 'Sáng kiến & SX'
    | 'Công trình'
    | 'Thi đua Quý'
    | 'An toàn & 5S'
    | 'Chất lượng SX'
    | 'PCCC Nghiêm trọng'
    | 'Kỷ luật nặng';
  value: string;
  note: string;
}

export const MOCK_RECRUITMENT_CONDITIONS: RecruitmentConditionRecord[] = [
  {
    id: 'RC-01',
    code: 'TD-01',
    name: 'Độ tuổi & Sức khỏe lao động',
    group: 'Toàn công ty',
    level: 'Bắt buộc',
    value: '18 – 45 tuổi, đủ sức khỏe',
    note: 'Có giấy khám sức khỏe theo Thông tư 14/BYT còn hiệu lực trong 6 tháng.',
  },
  {
    id: 'RC-02',
    code: 'TD-02',
    name: 'Kinh nghiệm vận hành CNC / Cưa bàn trượt',
    group: 'Xưởng sản xuất',
    level: 'Bắt buộc',
    value: '>= 1 năm thực tế',
    note: 'Bắt buộc test tay nghề trực tiếp trên máy CNC Nesting hoặc cưa bàn trượt tại xưởng.',
  },
  {
    id: 'RC-03',
    code: 'TD-03',
    name: 'Tay nghề Sơn PU / Chà nhám nội thất',
    group: 'Xưởng sản xuất',
    level: 'Bắt buộc',
    value: '>= 2 năm kinh nghiệm',
    note: 'Test pha màu, bắn sơn lót/bóng mờ và xử lý bề mặt gỗ tự nhiên & MDF chống ẩm.',
  },
  {
    id: 'RC-04',
    code: 'TD-04',
    name: 'Trình độ & Phần mềm Thiết kế / Kỹ thuật',
    group: 'Văn phòng',
    level: 'Bắt buộc',
    value: 'CĐ/ĐH + AutoCAD / 3DMax / SketchUp',
    note: 'Kiểm tra bài test bóc tách bản vẽ kỹ thuật hoặc dựng phối cảnh nội thất trong 60 phút.',
  },
  {
    id: 'RC-05',
    code: 'TD-05',
    name: 'Thẻ An toàn lao động nhóm 3',
    group: 'Công trình',
    level: 'Bắt buộc',
    value: 'Còn hiệu lực (ATLĐ Nhóm 3)',
    note: 'Bắt buộc đối với thợ lắp đặt, giám sát thi công công trình cao tầng và sử dụng thiết bị điện.',
  },
  {
    id: 'RC-06',
    code: 'TD-06',
    name: 'Hồ sơ nhân thân & Cam kết nội quy',
    group: 'Toàn công ty',
    level: 'Bắt buộc',
    value: 'Nộp đủ trong 7 ngày đầu',
    note: 'CCCD gắn chip công chứng, Sơ yếu lý lịch, STK ngân hàng và cam kết bảo mật bản vẽ.',
  },
  {
    id: 'RC-07',
    code: 'TD-07',
    name: 'Sẵn sàng đi công trình tỉnh / tăng ca',
    group: 'Công trình',
    level: 'Ưu tiên',
    value: 'Linh hoạt tăng ca & lưu trú',
    note: 'Ưu tiên ứng viên có thể đi công tác lắp đặt ngoại tỉnh khi có dự án gấp.',
  },
];

export const MOCK_EVALUATION_CRITERIA: EvaluationCriteriaRecord[] = [
  {
    id: 'EC-01',
    code: 'TC-01',
    name: 'Tiến độ & Chất lượng hoàn thành',
    group: 'Kết quả công việc',
    weight: 35,
    value: '35% trọng số',
    note: 'Đo bằng tỷ lệ hoàn thành đúng hạn bản vẽ, sản phẩm xưởng hoặc hạng mục công trình không lỗi nghiệm thu.',
  },
  {
    id: 'EC-02',
    code: 'TC-02',
    name: 'Năng suất & Kiểm soát hao hụt vật tư',
    group: 'Kết quả công việc',
    weight: 20,
    value: '20% trọng số',
    note: 'Tối ưu cắt ván MDF/gỗ tự nhiên, hạn chế phôi lỗi, đạt định mức sản lượng tổ/cá nhân.',
  },
  {
    id: 'EC-03',
    code: 'TC-03',
    name: 'Kỷ luật lao động & Giờ giấc chấm công',
    group: 'Kỷ luật lao động',
    weight: 15,
    value: '15% trọng số',
    note: 'Chấp hành giờ vào ca, không đi trễ/về sớm vượt dung sai, không nghỉ không phép (KP).',
  },
  {
    id: 'EC-04',
    code: 'TC-04',
    name: 'Tuân thủ An toàn lao động & 5S',
    group: 'An toàn & 5S',
    weight: 10,
    value: '10% trọng số',
    note: 'Đeo đầy đủ bảo hộ (kính, khẩu trang sơn, giày), vệ sinh máy móc & khu vực làm việc cuối ca.',
  },
  {
    id: 'EC-05',
    code: 'TC-05',
    name: 'Năng lực chuyên môn & Học hỏi',
    group: 'Năng lực chuyên môn',
    weight: 10,
    value: '10% trọng số',
    note: 'Chủ động cập nhật kỹ thuật mới, đọc hiểu bản vẽ shopdrawing và xử lý tình huống phát sinh.',
  },
  {
    id: 'EC-06',
    code: 'TC-06',
    name: 'Thái độ & Phối hợp liên bộ phận',
    group: 'Thái độ & Phối hợp',
    weight: 10,
    value: '10% trọng số',
    note: 'Phối hợp nhịp nhàng giữa Thiết kế – Xưởng – Công trình – Kho vận, hỗ trợ đồng nghiệp.',
  },
];

export const MOCK_EVALUATION_SCALES: EvaluationScaleRecord[] = [
  {
    id: 'ES-01',
    code: 'HẠNG S',
    name: 'Xuất sắc vượt trội',
    minScore: 90,
    maxScore: 100,
    kpiFactor: 1.3,
    value: '90–100đ • Hệ số 1.3x',
    note: 'Hoàn thành vượt mức tất cả KPI, có sáng kiến cải tiến hoặc đóng góp doanh thu/tiến độ đặc biệt.',
  },
  {
    id: 'ES-02',
    code: 'HẠNG A',
    name: 'Hoàn thành tốt nhiệm vụ',
    minScore: 80,
    maxScore: 89,
    kpiFactor: 1.1,
    value: '80–89đ • Hệ số 1.1x',
    note: 'Đạt và vượt tiến độ chất lượng, kỷ luật tốt, được Quản đốc/Trưởng phòng đề xuất thưởng khuyến khích.',
  },
  {
    id: 'ES-03',
    code: 'HẠNG B',
    name: 'Đạt yêu cầu chuẩn',
    minScore: 65,
    maxScore: 79,
    kpiFactor: 1.0,
    value: '65–79đ • Hệ số 1.0x',
    note: 'Đáp ứng đầy đủ tiêu chuẩn công việc và định mức giao khoán; hưởng 100% quỹ thưởng KPI.',
  },
  {
    id: 'ES-04',
    code: 'HẠNG C',
    name: 'Cần cải thiện',
    minScore: 50,
    maxScore: 64,
    kpiFactor: 0.5,
    value: '50–64đ • Hệ số 0.5x',
    note: 'Còn tồn tại trễ hạn hoặc lỗi kỹ thuật nhẹ; hưởng 50% thưởng KPI và cần kèm cặp 1 tháng.',
  },
  {
    id: 'ES-05',
    code: 'HẠNG D',
    name: 'Không đạt yêu cầu',
    minScore: 0,
    maxScore: 49,
    kpiFactor: 0.0,
    value: '< 50đ • Hệ số 0.0x',
    note: 'Không hưởng thưởng KPI tháng; lập biên bản cảnh báo và xem xét điều chuyển hoặc chấm dứt HĐ.',
  },
];

export const MOCK_REWARD_PENALTY_RULES: RewardPenaltyRuleRecord[] = [
  {
    id: 'RP-01',
    code: 'KT-01',
    name: 'Thưởng chuyên cần đủ công tháng',
    type: 'reward',
    group: 'Chuyên cần',
    value: '+500.000 đ/tháng',
    note: 'Đi làm đủ ngày công chuẩn, không nghỉ không phép (KP) và không vi phạm đi trễ quá quota.',
  },
  {
    id: 'RP-02',
    code: 'KT-02',
    name: 'Thưởng sáng kiến & Tiết kiệm vật tư',
    type: 'reward',
    group: 'Sáng kiến & SX',
    value: '+500.000 – 2.000.000 đ',
    note: 'Áp dụng cho giải pháp tối ưu sơ đồ cắt ván, giảm hao hụt sơn/keo hoặc rút ngắn thời gian gia công.',
  },
  {
    id: 'RP-03',
    code: 'KT-03',
    name: 'Thưởng công trình vượt tiến độ 0 lỗi',
    type: 'reward',
    group: 'Công trình',
    value: '+1.000.000 đ/dự án',
    note: 'Bàn giao công trình đúng hoặc trước hạn cam kết với khách hàng, biên bản nghiệm thu 0 lỗi kỹ thuật.',
  },
  {
    id: 'RP-04',
    code: 'KT-04',
    name: 'Cá nhân / Tổ sản xuất xuất sắc Quý',
    type: 'reward',
    group: 'Thi đua Quý',
    value: '+2.000.000 đ + Bằng khen',
    note: 'Bình xét hàng quý dựa trên điểm đánh giá Hạng S liên tiếp và tỷ lệ đúng hạn đơn hàng.',
  },
  {
    id: 'RP-05',
    code: 'KL-01',
    name: 'Vi phạm nội quy 5S / Bảo hộ ATLĐ',
    type: 'penalty',
    group: 'An toàn & 5S',
    value: '-100.000 đ/lần',
    note: 'Không đeo bảo hộ tại xưởng/công trình hoặc không thu dọn khu vực làm việc khi kết thúc ca.',
  },
  {
    id: 'RP-06',
    code: 'KL-02',
    name: 'Làm hỏng phôi / Cắt sai kích thước',
    type: 'penalty',
    group: 'Chất lượng SX',
    value: 'Bồi thường 30–50% VT (≤ 30% lương)',
    note: 'Khấu trừ phần thiệt hại vật tư do lỗi chủ quan; tổng mức khấu trừ không vượt quá 30% lương tháng theo Luật LĐ.',
  },
  {
    id: 'RP-07',
    code: 'KL-03',
    name: 'Hút thuốc trong Xưởng Mộc / Khu Sơn PU',
    type: 'penalty',
    group: 'PCCC Nghiêm trọng',
    value: '-500.000 đ + Cảnh cáo',
    note: 'Vi phạm quy định phòng cháy chữa cháy tại khu vực dễ cháy nổ (bụi gỗ, dung môi sơn).',
  },
  {
    id: 'RP-08',
    code: 'KL-04',
    name: 'Sử dụng máy móc / Vật tư cho việc riêng',
    type: 'penalty',
    group: 'Kỷ luật nặng',
    value: 'Sa thải + Bồi thường 100%',
    note: 'Tự ý gia công hàng ngoài hoặc mang vật tư công ty ra ngoài không có phiếu xuất kho hợp lệ.',
  },
];

export class HrPolicyApiService {
  private suiteAction?: SuiteActionFn;
  private specData?: HrSpecData;

  constructor(opts?: { suiteAction?: SuiteActionFn; specData?: HrSpecData }) {
    this.suiteAction = opts?.suiteAction;
    this.specData = opts?.specData;
  }

  async listAll(): Promise<{
    recruitment: RecruitmentConditionRecord[];
    criteria: EvaluationCriteriaRecord[];
    scales: EvaluationScaleRecord[];
    rewardPenalty: RewardPenaltyRuleRecord[];
  }> {
    if (USE_MOCK_DATA) {
      return {
        recruitment: [...MOCK_RECRUITMENT_CONDITIONS],
        criteria: [...MOCK_EVALUATION_CRITERIA],
        scales: [...MOCK_EVALUATION_SCALES],
        rewardPenalty: [...MOCK_REWARD_PENALTY_RULES],
      };
    }

    const rcRows = this.specData?.recruitmentConditions || [];
    const ecRows = this.specData?.evaluationCriteria || [];
    const esRows = this.specData?.evaluationScales || [];
    const rpRows = this.specData?.rewardPenaltyRules || [];

    return {
      recruitment:
        rcRows.length > 0
          ? rcRows.map((r) => ({
              id: r.rc_id,
              code: r.code,
              name: r.name,
              group: r.grp || 'Tất cả bộ phận',
              deptId: r.dept_id || '',
              positionId: r.position_id || '',
              qualId: r.qual_id || '',
              level: (r.level as RecruitmentConditionRecord['level']) || 'Bắt buộc',
              value: r.val || '',
              note: r.note || '',
            }))
          : [...MOCK_RECRUITMENT_CONDITIONS],
      criteria:
        ecRows.length > 0
          ? ecRows.map((r) => ({
              id: r.ec_id,
              code: r.code,
              name: r.name,
              group: (r.grp as EvaluationCriteriaRecord['group']) || 'Kết quả công việc',
              weight: Number(r.weight ?? 10),
              value: r.val || `${Number(r.weight ?? 10)}% trọng số`,
              note: r.note || '',
            }))
          : [...MOCK_EVALUATION_CRITERIA],
      scales:
        esRows.length > 0
          ? esRows.map((r) => ({
              id: r.es_id,
              code: r.code,
              name: r.name,
              minScore: Number(r.min_score ?? 0),
              maxScore: Number(r.max_score ?? 100),
              kpiFactor: Number(r.kpi_factor ?? 1.0),
              value: r.val || '',
              note: r.note || '',
            }))
          : [...MOCK_EVALUATION_SCALES],
      rewardPenalty:
        rpRows.length > 0
          ? rpRows.map((r) => ({
              id: r.rp_id,
              code: r.code,
              name: r.name,
              type: (r.rule_type as 'reward' | 'penalty') || 'reward',
              group: (r.grp as RewardPenaltyRuleRecord['group']) || 'Chuyên cần',
              value: r.val || '',
              note: r.note || '',
            }))
          : [...MOCK_REWARD_PENALTY_RULES],
    };
  }

  // Recruitment Conditions
  async createCondition(payload: Omit<RecruitmentConditionRecord, 'id'>) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'CREATE_RECRUITMENT_CONDITION', ...payload }, `Đã thêm điều kiện ${payload.code}`);
  }
  async updateCondition(id: string, payload: Partial<Omit<RecruitmentConditionRecord, 'id'>>) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'UPDATE_RECRUITMENT_CONDITION', rcId: id, ...payload }, `Đã cập nhật điều kiện ${payload.code || id}`);
  }
  async removeCondition(id: string, label?: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'DELETE_RECRUITMENT_CONDITION', rcId: id }, `Đã xóa điều kiện ${label || id}`);
  }

  // Evaluation Criteria
  async createCriteria(payload: Omit<EvaluationCriteriaRecord, 'id'>) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'CREATE_EVALUATION_CRITERIA', ...payload }, `Đã thêm tiêu chí ${payload.code}`);
  }
  async updateCriteria(id: string, payload: Partial<Omit<EvaluationCriteriaRecord, 'id'>>) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'UPDATE_EVALUATION_CRITERIA', ecId: id, ...payload }, `Đã cập nhật tiêu chí ${payload.code || id}`);
  }
  async removeCriteria(id: string, label?: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'DELETE_EVALUATION_CRITERIA', ecId: id }, `Đã xóa tiêu chí ${label || id}`);
  }

  // Evaluation Scales
  async createScale(payload: Omit<EvaluationScaleRecord, 'id'>) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'CREATE_EVALUATION_SCALE', ...payload }, `Đã thêm xếp loại ${payload.code}`);
  }
  async updateScale(id: string, payload: Partial<Omit<EvaluationScaleRecord, 'id'>>) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'UPDATE_EVALUATION_SCALE', esId: id, ...payload }, `Đã cập nhật xếp loại ${payload.code || id}`);
  }
  async removeScale(id: string, label?: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'DELETE_EVALUATION_SCALE', esId: id }, `Đã xóa xếp loại ${label || id}`);
  }

  // Reward & Penalty Rules
  async createRule(payload: Omit<RewardPenaltyRuleRecord, 'id'>) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'CREATE_REWARD_PENALTY_RULE', ...payload }, `Đã thêm quy định ${payload.code}`);
  }
  async updateRule(id: string, payload: Partial<Omit<RewardPenaltyRuleRecord, 'id'>>) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'UPDATE_REWARD_PENALTY_RULE', rpId: id, ...payload }, `Đã cập nhật quy định ${payload.code || id}`);
  }
  async removeRule(id: string, label?: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'DELETE_REWARD_PENALTY_RULE', rpId: id }, `Đã xóa quy định ${label || id}`);
  }
}
