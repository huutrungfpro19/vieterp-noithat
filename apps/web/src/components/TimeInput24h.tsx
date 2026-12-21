'use client';

import React, { useEffect, useState } from 'react';

interface TimeInput24hProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  style?: React.CSSProperties;
  placeholder?: string;
}

export function normalizeTime24h(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  let h = 0;
  let m = 0;
  if (digits.length <= 2) {
    h = Number(digits);
    m = 0;
  } else if (digits.length === 3) {
    h = Number(digits.slice(0, 1));
    m = Number(digits.slice(1, 3));
  } else {
    h = Number(digits.slice(0, 2));
    m = Number(digits.slice(2, 4));
  }
  if (Number.isNaN(h)) h = 0;
  if (Number.isNaN(m)) m = 0;
  h = Math.min(23, Math.max(0, h));
  m = Math.min(59, Math.max(0, m));
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export default function TimeInput24h({
  value,
  onChange,
  disabled,
  required,
  className = 'input mono',
  style,
  placeholder = 'HH:mm',
}: TimeInput24hProps) {
  const [draft, setDraft] = useState(value ? value.slice(0, 5) : '');

  useEffect(() => {
    setDraft(value ? value.slice(0, 5) : '');
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    // Allow typing digits and colon cleanly
    const cleaned = raw.replace(/[^\d:]/g, '').slice(0, 5);
    setDraft(cleaned);
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(cleaned)) {
      onChange(cleaned);
    } else if (cleaned === '') {
      onChange('');
    }
  };

  const handleBlur = () => {
    if (!draft.trim()) {
      onChange('');
      setDraft('');
      return;
    }
    const normalized = normalizeTime24h(draft);
    setDraft(normalized);
    onChange(normalized);
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      maxLength={5}
      className={className}
      style={{ fontVariantNumeric: 'tabular-nums', ...style }}
      value={draft}
      onChange={handleChange}
      onBlur={handleBlur}
      disabled={disabled}
      required={required}
      placeholder={placeholder}
      title="Định dạng 24 giờ (00:00 – 23:59)"
    />
  );
}
