'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, LogIn, LogOut, MapPin, ShieldCheck } from 'lucide-react';
import styles from '../mobile.module.css';
import type { DailyAttendanceRecord, MobileUser } from '../types';

interface Props {
  user: MobileUser;
  todayRecord?: DailyAttendanceRecord;
  monthRecords: DailyAttendanceRecord[];
  onCheckInOut: (coords?: { lat: number; lng: number }) => void;
}

export default function AttendanceTab({
  user,
  todayRecord,
  monthRecords,
  onCheckInOut,
}: Props) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [gpsStatus, setGpsStatus] = useState<string>('Văn phòng chính — Q. Bình Thạnh');
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeFormatted = now.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const dateFormatted = now.toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const hasCheckedIn = Boolean(todayRecord?.checkInTime);
  const hasCheckedOut = Boolean(todayRecord?.checkOutTime);

  const handlePressCheck = () => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = Number(pos.coords.latitude.toFixed(5));
          const lng = Number(pos.coords.longitude.toFixed(5));
          setGpsStatus(`GPS thực tế (${lat}, ${lng})`);
          setLocating(false);
          onCheckInOut({ lat, lng });
        },
        () => {
          setLocating(false);
          onCheckInOut();
        },
        { enableHighAccuracy: true, timeout: 4000 }
      );
    } else {
      onCheckInOut();
    }
  };

  const totalWorkUnits = monthRecords.reduce((sum, r) => sum + r.workUnit, 0);
  const lateCount = monthRecords.filter((r) => r.status === 'late').length;
  const leaveCount = monthRecords.filter((r) => r.status === 'leave').length;

  return (
    <>
      <div className={styles.heroCard}>
        <div className={styles.rowBetween}>
          <span style={{ fontSize: 12.5, opacity: 0.9 }}>
            Xin chào, <strong>{user.fullName}</strong>
          </span>
          <span
            style={{
              fontSize: 11,
              background: 'rgba(255,255,255,0.18)',
              padding: '3px 8px',
              borderRadius: 999,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <ShieldCheck size={12} /> Ca hành chính
          </span>
        </div>

        <div className={styles.clockBig}>{timeFormatted}</div>
        <div className={styles.dateSub} style={{ textTransform: 'capitalize' }}>
          {dateFormatted}
        </div>

        <div
          style={{
            marginTop: 12,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 12,
            opacity: 0.92,
          }}
        >
          <MapPin size={14} />
          <span>{todayRecord?.locationLabel || gpsStatus}</span>
        </div>

        {!hasCheckedOut ? (
          <button
            type="button"
            className={`${styles.checkBtn} ${hasCheckedIn ? styles.checkBtnOut : ''}`}
            onClick={handlePressCheck}
            disabled={locating}
          >
            {hasCheckedIn ? <LogOut size={18} /> : <LogIn size={18} />}
            {locating
              ? 'Đang lấy vị trí GPS...'
              : hasCheckedIn
                ? 'Chấm công RA (Check-out)'
                : 'Chấm công VÀO (Check-in)'}
          </button>
        ) : (
          <div
            style={{
              marginTop: 16,
              background: 'rgba(16, 185, 129, 0.22)',
              border: '1px solid rgba(255,255,255,0.35)',
              borderRadius: 14,
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              fontWeight: 600,
              fontSize: 14,
            }}
          >
            <CheckCircle2 size={18} />
            Đã hoàn thành chấm công hôm nay
          </div>
        )}
      </div>

      <div className={styles.card}>
        <div className={styles.cardTitleRow}>
          <h3 className={styles.cardTitle}>Trạng thái hôm nay</h3>
          <span className={`${styles.badge} ${hasCheckedIn ? styles.badgeSuccess : styles.badgeWarning}`}>
            {hasCheckedOut ? 'Đã hoàn tất' : hasCheckedIn ? 'Đang làm việc' : 'Chưa check-in'}
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div className={styles.statBox}>
            <div style={{ fontSize: 11.5, color: '#64748b', display: 'flex', justifyContent: 'center', gap: 4 }}>
              <Clock size={13} /> Giờ vào
            </div>
            <div className={styles.statVal} style={{ marginTop: 4 }}>
              {todayRecord?.checkInTime ?? '--:--'}
            </div>
          </div>
          <div className={styles.statBox}>
            <div style={{ fontSize: 11.5, color: '#64748b', display: 'flex', justifyContent: 'center', gap: 4 }}>
              <Clock size={13} /> Giờ ra
            </div>
            <div className={styles.statVal} style={{ marginTop: 4 }}>
              {todayRecord?.checkOutTime ?? '--:--'}
            </div>
          </div>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardTitleRow}>
          <h3 className={styles.cardTitle}>Tổng quan tháng này</h3>
        </div>
        <div className={styles.statsGrid}>
          <div className={styles.statBox}>
            <div className={styles.statVal} style={{ color: '#4f46e5' }}>
              {totalWorkUnits}
            </div>
            <div className={styles.statLbl}>Ngày công</div>
          </div>
          <div className={styles.statBox}>
            <div className={styles.statVal} style={{ color: '#d97706' }}>
              {lateCount}
            </div>
            <div className={styles.statLbl}>Đi muộn</div>
          </div>
          <div className={styles.statBox}>
            <div className={styles.statVal} style={{ color: '#059669' }}>
              {leaveCount}
            </div>
            <div className={styles.statLbl}>Nghỉ phép</div>
          </div>
        </div>
      </div>
    </>
  );
}
