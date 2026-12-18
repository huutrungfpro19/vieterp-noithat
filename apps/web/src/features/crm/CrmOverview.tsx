'use client';
// 01. Tổng quan Kinh doanh
import React, { useEffect, useMemo, useRef } from 'react';
import Chart from 'chart.js/auto';
import { BarChart3, Target, TrendingUp, Trophy, Wallet } from 'lucide-react';
import { PIPELINE_STAGES, PRIORITY_LABEL } from './crm.types';
import { copyJson, exportCsv, fmtTr, fmtVnd } from './exportUtils';
import { CustomerLogo, KpiGrid, PageHeader, Pill } from './crmUi';
import type { ScreenProps } from './screenProps';

function ChartBox({ config, height = 280 }: { config: ConstructorParameters<typeof Chart>[1]; height?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const chart = new Chart(ref.current, config);
    return () => chart.destroy();
  }, [config]);
  return (
    <div style={{ position: 'relative', height }}>
      <canvas ref={ref} />
    </div>
  );
}

export default function CrmOverview({ db, empName, toast, navigate }: ScreenProps) {
  const open = db.opportunities.filter((o) => o.stage !== 'WON');
  const pipelineValue = open.reduce((s, o) => s + o.value, 0);
  const won = db.opportunities.filter((o) => o.stage === 'WON');
  const cur = db.monthly[db.monthly.length - 1];
  const totalSigned = db.monthly.reduce((s, m) => s + m.signed, 0);
  const totalTarget = db.monthly.reduce((s, m) => s + m.target, 0);
  const receivable = db.contracts.reduce((s, c) => s + c.milestones.filter((m) => !m.paid).reduce((a, m) => a + (c.value * m.pct) / 100, 0), 0);

  const revenueConfig = useMemo(
    () => ({
      type: 'bar' as const,
      data: {
        labels: db.monthly.map((m) => `T${Number(m.month.slice(5))}/${m.month.slice(2, 4)}`),
        datasets: [
          { type: 'bar' as const, label: 'Doanh thu đã ký (tr)', data: db.monthly.map((m) => m.signed / 1e6), backgroundColor: '#454CF2', borderRadius: 6 },
          { type: 'line' as const, label: 'Mục tiêu (tr)', data: db.monthly.map((m) => m.target / 1e6), borderColor: '#d97706', backgroundColor: '#d97706', tension: 0.3 },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' as const } } },
    }),
    [db.monthly],
  );

  const funnelConfig = useMemo(
    () => ({
      type: 'bar' as const,
      data: {
        labels: PIPELINE_STAGES.map((s) => s.label),
        datasets: [
          {
            label: 'Giá trị (tr)',
            data: PIPELINE_STAGES.map((s) => db.opportunities.filter((o) => o.stage === s.key).reduce((a, o) => a + o.value, 0) / 1e6),
            backgroundColor: PIPELINE_STAGES.map((s) => s.color),
            borderRadius: 6,
          },
        ],
      },
      options: { indexAxis: 'y' as const, responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
    }),
    [db.opportunities],
  );

  const top = [...open].sort((a, b) => b.value - a.value).slice(0, 6);
  const cust = (id: string) => db.customers.find((c) => c.id === id);

  return (
    <>
      <PageHeader
        icon={<BarChart3 size={18} />}
        title="01. Tổng quan Kinh doanh"
        subtitle="Doanh thu ký kết, phễu Pipeline & cơ hội trọng điểm"
        onExportCsv={() => exportCsv('tong-quan-kinh-doanh', db.monthly, [
          { header: 'Tháng', value: (m) => m.month },
          { header: 'Mục tiêu', value: (m) => m.target },
          { header: 'Đã ký', value: (m) => m.signed },
        ])}
        onCopyJson={async () => toast((await copyJson({ monthly: db.monthly, top })) ? 'Đã copy JSON' : 'Không copy được', 'success')}
      />
      <KpiGrid
        items={[
          { label: 'Doanh thu ký tháng này', value: fmtTr(cur?.signed ?? 0), sub: `Mục tiêu ${fmtTr(cur?.target ?? 0)} • đạt ${cur ? Math.round((cur.signed / cur.target) * 100) : 0}%`, icon: <Wallet size={16} /> },
          { label: 'Lũy kế 6 tháng', value: fmtTr(totalSigned), sub: `Đạt ${Math.round((totalSigned / totalTarget) * 100)}% mục tiêu`, color: '#059669', icon: <TrendingUp size={16} /> },
          { label: 'Giá trị Pipeline mở', value: fmtTr(pipelineValue), sub: `${open.length} cơ hội đang theo`, color: '#8b5cf6', icon: <Target size={16} /> },
          { label: 'Công nợ phải thu', value: fmtTr(receivable), sub: `${won.length} cơ hội đã chốt`, color: '#d97706', icon: <Trophy size={16} /> },
        ]}
      />
      <div className="grid-2">
        <div className="panel">
          <div className="panel-header"><h3 className="panel-title">Doanh thu đã ký vs Mục tiêu (6 tháng)</h3></div>
          <div className="panel-body"><ChartBox config={revenueConfig} /></div>
        </div>
        <div className="panel">
          <div className="panel-header"><h3 className="panel-title">Phễu giá trị theo 6 giai đoạn Pipeline</h3></div>
          <div className="panel-body"><ChartBox config={funnelConfig} /></div>
        </div>
      </div>
      <div className="panel">
        <div className="panel-header">
          <h3 className="panel-title">Top cơ hội trọng điểm cần theo sát</h3>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('crm_pipeline')}>Mở Pipeline →</button>
        </div>
        <div className="table-wrap">
          <table className="erp-table">
            <thead><tr><th>Mã</th><th>Cơ hội</th><th>Khách hàng</th><th>Giai đoạn</th><th>Giá trị</th><th>Ưu tiên</th><th>Sales</th><th>Dự kiến chốt</th></tr></thead>
            <tbody>
              {top.map((o) => {
                const st = PIPELINE_STAGES.find((s) => s.key === o.stage)!;
                const c = cust(o.customerId);
                return (
                  <tr key={o.id}>
                    <td className="mono">{o.code}</td>
                    <td style={{ fontWeight: 600 }}>{o.name}</td>
                    <td><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><CustomerLogo c={c} size={26} />{c?.shortName}</div></td>
                    <td><Pill text={st.label} color={st.color} /></td>
                    <td style={{ fontWeight: 700 }}>{fmtVnd(o.value)}</td>
                    <td><Pill text={PRIORITY_LABEL[o.priority]} color={o.priority === 'HIGH' ? '#dc2626' : o.priority === 'MEDIUM' ? '#d97706' : '#64748b'} /></td>
                    <td>{empName(o.salesId)}</td>
                    <td>{o.expectedClose}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
