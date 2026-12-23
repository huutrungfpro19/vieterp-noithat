'use client';

import React, { useState } from 'react';
import { Building2, Eye, EyeOff, Lock, LogIn, Smartphone, User } from 'lucide-react';
import styles from '../mobile.module.css';
import { DEMO_USERS } from '../storage';
import type { MobileUser } from '../types';

interface Props {
  onSuccess: (user: MobileUser) => void;
}

export default function MobileLogin({ onSuccess }: Props) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanId = identifier.trim().toLowerCase();
    if (!cleanId || !password.trim()) {
      setError('Vui lòng nhập Email / SĐT và mật khẩu.');
      return;
    }

    setLoading(true);
    try {
      // 1. Kiểm tra tài khoản demo test nhanh trước
      const matchedDemo = DEMO_USERS.find(
        (u) =>
          u.email.toLowerCase() === cleanId ||
          u.phone === cleanId ||
          u.employeeCode.toLowerCase() === cleanId
      );

      if (matchedDemo) {
        if (password !== matchedDemo.passwordHint) {
          setError('Mật khẩu chưa đúng (gợi ý tài khoản test: 123456).');
          setLoading(false);
          return;
        }
        const { passwordHint: _, ...user } = matchedDemo;
        onSuccess(user);
        return;
      }

      // 2. Đọc thử danh sách nhân sự từ ERP (chỉ GET, không ghi/sửa DB)
      const res = await fetch(`/api/v1/users?search=${encodeURIComponent(cleanId)}&pageSize=5`);
      if (res.ok) {
        const data = (await res.json()) as {
          items?: Array<{
            id: string;
            email: string;
            fullName: string;
            roleCode: string;
            departmentName: string;
            phone: string;
            isActive: boolean;
          }>;
        };
        const found = (data.items ?? []).find(
          (u) => u.email.toLowerCase() === cleanId || u.phone === cleanId
        );
        if (found) {
          if (!found.isActive) {
            setError('Tài khoản này đang bị tạm khóa trên hệ thống.');
            setLoading(false);
            return;
          }
          onSuccess({
            id: found.id,
            employeeCode: `NV-${found.id.slice(0, 4).toUpperCase()}`,
            fullName: found.fullName,
            email: found.email,
            phone: found.phone,
            departmentName: found.departmentName || 'Phòng ban ERP',
            roleCode: found.roleCode,
            positionTitle: found.roleCode === 'MANAGER' ? 'Quản lý' : 'Nhân viên',
          });
          return;
        }
      }

      setError('Không tìm thấy tài khoản. Bạn có thể chọn nhanh tài khoản test bên dưới.');
    } catch {
      setError('Không thể kết nối máy chủ. Hãy thử đăng nhập bằng tài khoản test bên dưới.');
    } finally {
      setLoading(false);
    }
  };

  const loginWithDemo = (demo: (typeof DEMO_USERS)[number]) => {
    const { passwordHint: _, ...user } = demo;
    onSuccess(user);
  };

  return (
    <div className={styles.shell}>
      <div className={styles.loginWrap}>
        <div>
          <div className={styles.brandBox}>
            <div className={styles.brandLogo}>
              <Building2 size={32} />
            </div>
            <h1 className={styles.brandTitle}>Next9ERP Mobile</h1>
            <p className={styles.brandSub}>Chấm công • Đơn từ • Đề xuất • Phiếu lương</p>
          </div>

          <form className={styles.loginCard} onSubmit={handleSubmit}>
            {error && <div className={styles.errorBox}>{error}</div>}

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>Email hoặc Số điện thoại</label>
              <div className={styles.inputWrap}>
                <User size={18} className={styles.inputIcon} />
                <input
                  type="text"
                  className={styles.input}
                  placeholder="vd: tuan.nguyen@next9erp.vn"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoCapitalize="none"
                  autoCorrect="off"
                />
              </div>
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>Mật khẩu</label>
              <div className={styles.inputWrap}>
                <Lock size={18} className={styles.inputIcon} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className={styles.input}
                  placeholder="Nhập mật khẩu (test: 123456)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className={styles.eyeBtn}
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Hiện/ẩn mật khẩu"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" className={styles.primaryBtn} disabled={loading}>
              <LogIn size={18} />
              {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>

            <div className={styles.demoDivider}>Hoặc vào nhanh để test giao diện</div>

            <div className={styles.demoList}>
              {DEMO_USERS.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  className={styles.demoBtn}
                  onClick={() => loginWithDemo(u)}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                      {u.fullName}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>
                      {u.positionTitle} • {u.employeeCode}
                    </div>
                  </div>
                  <span className={`${styles.badge} ${styles.badgeInfo}`}>Dùng thử</span>
                </button>
              ))}
            </div>
          </form>
        </div>

        <div className={styles.iosTip}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 4 }}>
            <Smartphone size={15} />
            Cài đặt lên màn hình chính iPhone
          </div>
          Mở trang này bằng <strong>Safari</strong> → bấm biểu tượng <strong>Chia sẻ (Share)</strong> ở
          cạnh dưới → chọn <strong>Thêm vào màn hình chính (Add to Home Screen)</strong> để chạy như app
          thật.
        </div>
      </div>
    </div>
  );
}
