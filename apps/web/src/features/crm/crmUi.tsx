'use client';
// ERP-ST • CRM shared UI primitives (Header, KPI, Drawer, Modal, Kanban, Logo)
import React, { useRef, useState } from 'react';
import { Copy, Download, X } from 'lucide-react';
import type { Customer } from './crm.types';

export interface CrmCtx {
  toast: (msg: string, type?: 'success' | 'error') => void;
}

export function PageHeader({
  icon,
  color = '#454CF2',
  title,
  subtitle,
  search,
  onSearch,
  filters,
  actions,
  onExportCsv,
  onCopyJson,
}: {
  icon: React.ReactNode;
  color?: string;
  title: string;
  subtitle?: string;
  search?: string;
  onSearch?: (v: string) => void;
  filters?: React.ReactNode;
  actions?: React.ReactNode;
  onExportCsv?: () => void;
  onCopyJson?: () => void;
}) {
  return (
    <div className="panel" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 220 }}>
        <div style={{ width: 34, height: 34, borderRadius: 9, background: `${color}14`, color, display: 'grid', placeItems: 'center' }}>{icon}</div>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700 }}>{title}</div>
          {subtitle && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{subtitle}</div>}
        </div>
      </div>
      <div className="toolbar">
        {onSearch && (
          <input className="input" style={{ width: 220 }} placeholder="Tìm kiếm..." value={search ?? ''} onChange={(e) => onSearch(e.target.value)} />
        )}
        {filters}
        {onExportCsv && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={onExportCsv}>
            <Download size={14} /> Xuất CSV
          </button>
        )}
        {onCopyJson && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={onCopyJson}>
            <Copy size={14} /> Copy JSON
          </button>
        )}
        {actions}
      </div>
    </div>
  );
}

export function KpiGrid({ items }: { items: { label: string; value: string; sub?: string; color?: string; icon?: React.ReactNode }[] }) {
  return (
    <div className="kpi-grid">
      {items.map((k) => (
        <div key={k.label} className="kpi-card">
          <div className="kpi-header">
            <span>{k.label}</span>
            <span style={{ color: k.color ?? '#454CF2' }}>{k.icon}</span>
          </div>
          <div className="kpi-value" style={{ color: k.color ?? 'var(--text-primary)' }}>{k.value}</div>
          {k.sub && <div className="kpi-sub">{k.sub}</div>}
        </div>
      ))}
    </div>
  );
}

export function Drawer({ open, title, onClose, width = 560, children, footer }: { open: boolean; title: React.ReactNode; onClose: () => void; width?: number; children: React.ReactNode; footer?: React.ReactNode }) {
  const backdropDownRef = useRef(false);
  if (!open) return null;
  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 1000, display: 'flex', justifyContent: 'flex-end' }}
      onMouseDown={(e) => {
        backdropDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropDownRef.current && e.target === e.currentTarget) onClose();
        backdropDownRef.current = false;
      }}
    >
      <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: width, height: '100%', background: '#fff', display: 'flex', flexDirection: 'column', boxShadow: '-10px 0 30px rgba(15,23,42,0.15)' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{title}</div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Đóng"><X size={14} /></button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>{children}</div>
        {footer && <div style={{ padding: '12px 18px', borderTop: '1px solid var(--border-color)', display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>{footer}</div>}
      </div>
    </div>
  );
}

export function Modal({ open, title, onClose, width = 560, children, footer }: { open: boolean; title: string; onClose: () => void; width?: number; children: React.ReactNode; footer?: React.ReactNode }) {
  const backdropDownRef = useRef(false);
  if (!open) return null;
  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 1000, display: 'grid', placeItems: 'center', padding: 16 }}
      onMouseDown={(e) => {
        backdropDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropDownRef.current && e.target === e.currentTarget) onClose();
        backdropDownRef.current = false;
      }}
    >
      <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: width, maxHeight: '92vh', background: '#fff', borderRadius: 14, display: 'flex', flexDirection: 'column', boxShadow: '0 20px 45px rgba(15,23,42,0.2)' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{title}</div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Đóng"><X size={14} /></button>
        </div>
        <div style={{ overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>{children}</div>
        {footer && <div style={{ padding: '12px 18px', borderTop: '1px solid var(--border-color)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>{footer}</div>}
      </div>
    </div>
  );
}

export function Field({ label, children, span }: { label: string; children: React.ReactNode; span?: boolean }) {
  return (
    <div className="field" style={span ? { gridColumn: '1 / -1' } : undefined}>
      <label>{label}</label>
      {children}
    </div>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#454CF2', borderBottom: '1px solid var(--border-color)', paddingBottom: 6 }}>{children}</div>;
}

export function Pill({ text, color, bg }: { text: string; color: string; bg?: string }) {
  return <span className="badge" style={{ color, background: bg ?? `${color}18` }}>{text}</span>;
}

export function ViewToggle<T extends string>({ value, options, onChange }: { value: T; options: { key: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div style={{ display: 'inline-flex', border: '1px solid var(--border-color)', borderRadius: 8, overflow: 'hidden' }}>
      {options.map((o) => (
        <button key={o.key} type="button" onClick={() => onChange(o.key)} className="btn btn-sm" style={{ borderRadius: 0, background: value === o.key ? '#454CF2' : '#fff', color: value === o.key ? '#fff' : 'var(--text-secondary)' }}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function CustomerLogo({ c, size = 34 }: { c?: Pick<Customer, 'logoUrl' | 'shortName' | 'name'>; size?: number }) {
  const [failed, setFailed] = useState(false);
  const initials = (c?.shortName || c?.name || '?').slice(0, 4).toUpperCase();
  if (c?.logoUrl && !failed) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={c.logoUrl} alt={c.name} onError={() => setFailed(true)} style={{ width: size, height: size, borderRadius: 8, objectFit: 'contain', border: '1px solid var(--border-color)', background: '#fff', flexShrink: 0 }} />;
  }
  return (
    <div style={{ width: size, height: size, borderRadius: 8, background: 'linear-gradient(135deg,#454CF2,#8b5cf6)', color: '#fff', display: 'grid', placeItems: 'center', fontSize: size * 0.3, fontWeight: 800, flexShrink: 0 }}>
      {initials}
    </div>
  );
}

/** Kanban tổng quát có kéo-thả HTML5 */
export function Kanban<T extends { id: string }>({
  columns,
  items,
  stageOf,
  onMove,
  renderCard,
}: {
  columns: { key: string; label: string; color: string }[];
  items: T[];
  stageOf: (t: T) => string;
  onMove: (id: string, stage: string) => void;
  renderCard: (t: T) => React.ReactNode;
}) {
  const [over, setOver] = useState<string | null>(null);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${columns.length}, minmax(220px, 1fr))`, gap: 12, overflowX: 'auto', paddingBottom: 6 }}>
      {columns.map((col) => {
        const list = items.filter((i) => stageOf(i) === col.key);
        return (
          <div
            key={col.key}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(col.key);
            }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(null);
              const id = e.dataTransfer.getData('text/plain');
              if (id) onMove(id, col.key);
            }}
            style={{ background: over === col.key ? '#eef2ff' : '#f8fafc', border: '1px solid var(--border-color)', borderTop: `3px solid ${col.color}`, borderRadius: 10, padding: 10, minHeight: 260, display: 'flex', flexDirection: 'column', gap: 8 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 700, color: col.color }}>
              <span>{col.label}</span>
              <span className="badge" style={{ background: `${col.color}18`, color: col.color }}>{list.length}</span>
            </div>
            {list.map((it) => (
              <div key={it.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', it.id)} style={{ background: '#fff', border: '1px solid var(--border-color)', borderRadius: 8, padding: 10, cursor: 'grab', boxShadow: 'var(--shadow-sm)' }}>
                {renderCard(it)}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export const gridForm: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 };
