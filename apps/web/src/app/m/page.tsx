'use client';

import React, { useEffect, useState } from 'react';
import { CalendarDays, Clock, FileText, UserCircle2, Wallet } from 'lucide-react';
import styles from './mobile.module.css';
import MobileLogin from './components/MobileLogin';
import AttendanceTab from './components/AttendanceTab';
import DailyLogTab from './components/DailyLogTab';
import RequestsTab from './components/RequestsTab';
import PayslipTab from './components/PayslipTab';
import ProfileTab from './components/ProfileTab';
import {
  getAttendanceRecords,
  getLeaveRequests,
  getProposals,
  getSavedSession,
  getTodayAttendance,
  getTodayDateStr,
  saveAttendanceRecords,
  saveLeaveRequests,
  saveProposals,
  saveSession,
} from './storage';
import type {
  DailyAttendanceRecord,
  LeaveRequestItem,
  MobileUser,
  ProposalItem,
} from './types';

type TabKey = 'attendance' | 'daily' | 'requests' | 'payslip' | 'profile';

const TAB_TITLES: Record<TabKey, string> = {
  attendance: 'Chấm công',
  daily: 'Bảng công hàng ngày',
  requests: 'Đơn từ & Đề xuất',
  payslip: 'Phiếu lương',
  profile: 'Tài khoản',
};

export default function MobileAppPage() {
  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState<MobileUser | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('attendance');
  const [attendance, setAttendance] = useState<DailyAttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequestItem[]>([]);
  const [proposals, setProposals] = useState<ProposalItem[]>([]);
  const [toast, setToast] = useState<string>('');

  useEffect(() => {
    setUser(getSavedSession());
    setAttendance(getAttendanceRecords());
    setLeaves(getLeaveRequests());
    setProposals(getProposals());
    setHydrated(true);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const handleLoginSuccess = (loggedUser: MobileUser) => {
    saveSession(loggedUser);
    setUser(loggedUser);
    setActiveTab('attendance');
  };

  const handleLogout = () => {
    saveSession(null);
    setUser(null);
  };

  const handleCheckInOut = (coords?: { lat: number; lng: number }) => {
    const today = getTodayDateStr();
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const existing = attendance.find((r) => r.date === today);

    let updated: DailyAttendanceRecord[];
    if (!existing) {
      const isLate = now.getHours() > 8 || (now.getHours() === 8 && now.getMinutes() > 30);
      const newRec: DailyAttendanceRecord = {
        id: `att-${today}`,
        date: today,
        checkInTime: hhmm,
        checkOutTime: null,
        locationLabel: coords
          ? `GPS (${coords.lat}, ${coords.lng})`
          : 'Văn phòng chính — Q. Bình Thạnh',
        coordinates: coords,
        workHours: 0,
        workUnit: 0.5,
        status: isLate ? 'late' : 'on_time',
        note: isLate ? 'Check-in sau 08:30' : undefined,
      };
      updated = [newRec, ...attendance];
      showToast(`Đã chấm công VÀO lúc ${hhmm}`);
    } else if (!existing.checkOutTime) {
      updated = attendance.map((r) =>
        r.date === today
          ? {
              ...r,
              checkOutTime: hhmm,
              workHours: 8.0,
              workUnit: 1,
            }
          : r
      );
      showToast(`Đã chấm công RA lúc ${hhmm}`);
    } else {
      return;
    }

    setAttendance(updated);
    saveAttendanceRecords(updated);
  };

  const handleAddLeave = (
    item: Omit<LeaveRequestItem, 'id' | 'status' | 'approverName' | 'createdAt'>
  ) => {
    const now = new Date();
    const newItem: LeaveRequestItem = {
      ...item,
      id: `LV-${Math.floor(110 + Math.random() * 880)}`,
      status: 'pending',
      approverName: 'Trần Thị Lan Anh',
      createdAt: now.toLocaleString('vi-VN'),
    };
    const updated = [newItem, ...leaves];
    setLeaves(updated);
    saveLeaveRequests(updated);
    showToast('Đã gửi đơn xin phép thành công!');
  };

  const handleAddProposal = (
    item: Omit<ProposalItem, 'id' | 'status' | 'approverName' | 'createdAt'>
  ) => {
    const now = new Date();
    const newItem: ProposalItem = {
      ...item,
      id: `DX-${Math.floor(220 + Math.random() * 770)}`,
      status: 'pending',
      approverName: 'Đặng Quốc Bảo',
      createdAt: now.toLocaleString('vi-VN'),
    };
    const updated = [newItem, ...proposals];
    setProposals(updated);
    saveProposals(updated);
    showToast('Đã gửi đề xuất thành công!');
  };

  const handleResetDemoData = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('vieterp_mobile_v1_attendance');
      window.localStorage.removeItem('vieterp_mobile_v1_leaves');
      window.localStorage.removeItem('vieterp_mobile_v1_proposals');
    }
    setAttendance(getAttendanceRecords());
    setLeaves(getLeaveRequests());
    setProposals(getProposals());
    showToast('Đã khôi phục dữ liệu test mặc định.');
  };

  if (!hydrated) {
    return (
      <div className={styles.shell} style={{ alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ color: '#64748b', fontSize: 13 }}>Đang tải Next9ERP Mobile...</span>
      </div>
    );
  }

  if (!user) {
    return <MobileLogin onSuccess={handleLoginSuccess} />;
  }

  const initials = user.fullName
    .split(' ')
    .slice(-2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const todayRecord = getTodayAttendance(attendance);

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.headerTitle}>{TAB_TITLES[activeTab]}</h1>
          <p className={styles.headerSub}>{user.departmentName}</p>
        </div>
        <button
          type="button"
          className={styles.avatarBadge}
          onClick={() => setActiveTab('profile')}
          aria-label="Hồ sơ cá nhân"
        >
          {initials}
        </button>
      </header>

      {toast && (
        <div
          style={{
            position: 'fixed',
            top: 'calc(env(safe-area-inset-top, 12px) + 64px)',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 60,
            background: '#0f172a',
            color: '#ffffff',
            padding: '9px 16px',
            borderRadius: 999,
            fontSize: 12.5,
            fontWeight: 600,
            boxShadow: '0 8px 20px rgba(15, 23, 42, 0.25)',
            whiteSpace: 'nowrap',
          }}
        >
          {toast}
        </div>
      )}

      <main className={styles.content}>
        {activeTab === 'attendance' && (
          <AttendanceTab
            user={user}
            todayRecord={todayRecord}
            monthRecords={attendance}
            onCheckInOut={handleCheckInOut}
          />
        )}
        {activeTab === 'daily' && <DailyLogTab records={attendance} />}
        {activeTab === 'requests' && (
          <RequestsTab
            leaves={leaves}
            proposals={proposals}
            onAddLeave={handleAddLeave}
            onAddProposal={handleAddProposal}
          />
        )}
        {activeTab === 'payslip' && <PayslipTab />}
        {activeTab === 'profile' && (
          <ProfileTab
            user={user}
            onResetDemoData={handleResetDemoData}
            onLogout={handleLogout}
          />
        )}
      </main>

      <nav className={styles.tabBar} aria-label="Điều hướng chính">
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'attendance' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('attendance')}
        >
          <Clock size={20} />
          <span>Chấm công</span>
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'daily' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('daily')}
        >
          <CalendarDays size={20} />
          <span>Bảng công</span>
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'requests' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('requests')}
        >
          <FileText size={20} />
          <span>Đơn &amp; Đề xuất</span>
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'payslip' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('payslip')}
        >
          <Wallet size={20} />
          <span>Phiếu lương</span>
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'profile' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          <UserCircle2 size={20} />
          <span>Cá nhân</span>
        </button>
      </nav>
    </div>
  );
}
