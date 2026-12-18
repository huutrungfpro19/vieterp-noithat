'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Building2,
  Camera,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Save,
  ShieldCheck,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  CandidateApiService,
  type PublicCandidateProfile,
} from '@/lib/candidateApiService';

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: 8,
  border: '1px solid #CBD5E1',
  fontSize: 13.5,
  color: '#0F172A',
  background: '#FFFFFF',
  outline: 'none',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  fontWeight: 600,
  color: '#334155',
  marginBottom: 5,
};

function compressImageToDataUrl(img: HTMLImageElement | HTMLVideoElement, maxDim = 480): string {
  const w = img instanceof HTMLVideoElement ? img.videoWidth : img.naturalWidth;
  const h = img instanceof HTMLVideoElement ? img.videoHeight : img.naturalHeight;
  if (!w || !h) return '';
  const scale = Math.min(1, maxDim / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82);
}

function CandidateSelfUpdateContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token')?.trim() || '';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<PublicCandidateProfile | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [birthYear, setBirthYear] = useState<number>(1996);
  const [address, setAddress] = useState('');
  const [expYears, setExpYears] = useState<number>(1);
  const [expectedSalary, setExpectedSalary] = useState<number>(14000000);
  const [notes, setNotes] = useState('');
  const [facePhoto, setFacePhoto] = useState<string | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    if (!token) {
      setError('Thiếu mã xác thực (token) trong đường dẫn. Vui lòng liên hệ Phòng Nhân sự.');
      setLoading(false);
      return;
    }
    let mounted = true;
    setLoading(true);
    setError(null);
    CandidateApiService.getByUpdateToken(token)
      .then((data) => {
        if (!mounted) return;
        setProfile(data);
        setFullName(data.fullName);
        setPhone(data.phone);
        setEmail(data.email);
        setBirthYear(data.birthYear);
        setAddress(data.address);
        setExpYears(data.expYears);
        setExpectedSalary(data.expectedSalary);
        setNotes(data.notes);
        setFacePhoto(data.facePhoto);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : 'Không thể tải thông tin hồ sơ.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [token]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handleOpenCamera = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Trình duyệt không hỗ trợ mở camera. Vui lòng dùng nút Tải ảnh lên.', 'error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => undefined);
        }
      }, 60);
    } catch {
      showToast('Không thể truy cập camera. Vui lòng cấp quyền hoặc chọn Tải ảnh lên.', 'error');
    }
  };

  const handleCapturePhoto = () => {
    if (!videoRef.current) return;
    const dataUrl = compressImageToDataUrl(videoRef.current, 480);
    if (!dataUrl) {
      showToast('Chưa sẵn sàng khung hình camera, vui lòng thử lại.', 'error');
      return;
    }
    setFacePhoto(dataUrl);
    stopCamera();
    showToast('Đã chụp ảnh khuôn mặt thành công.');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { uploadHeavyFile } = await import('@/lib/fileStorageService');
      const meta = await uploadHeavyFile(file, {
        module: 'hrm',
        entityType: 'candidate_photo',
        entityId: token || 'candidate',
        folder: 'HRM_CANDIDATES',
      });
      setFacePhoto(meta.fileUrl);
      showToast(
        meta.storageProvider === 'gdrive'
          ? 'Đã tải ảnh khuôn mặt lên Google Drive.'
          : 'Đã tải ảnh khuôn mặt lên.',
      );
      return;
    } catch {
      // Fallback to compressed dataUrl if upload endpoint unavailable
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const dataUrl = compressImageToDataUrl(img, 480);
        if (dataUrl) {
          setFacePhoto(dataUrl);
          showToast('Đã tải ảnh khuôn mặt lên.');
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) {
      showToast('Vui lòng nhập đầy đủ Họ tên và Số điện thoại.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await CandidateApiService.submitSelfUpdate(token, {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        birthYear: Number(birthYear) || 1996,
        address: address.trim(),
        expYears: Number(expYears) || 0,
        expectedSalary: Number(expectedSalary) || 0,
        notes: notes.trim(),
        facePhoto,
      });
      setSubmittedAt(res.profileUpdatedAt);
      showToast('Đã lưu và gửi cập nhật hồ sơ thành công!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi cập nhật hồ sơ.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#F8FAFC',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        color: '#0F172A',
        paddingBottom: 48,
      }}
    >
      {/* Toast */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 22,
            right: 22,
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 16px',
            borderRadius: 10,
            background: toast.type === 'error' ? '#991B1B' : '#065F46',
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: 500,
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
          }}
        >
          <CheckCircle2 size={16} />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Minimal Company Header */}
      <header
        style={{
          background: '#0F172A',
          color: '#FFFFFF',
          padding: '16px 20px',
          borderBottom: '3px solid #4F46E5',
        }}
      >
        <div
          style={{
            maxWidth: 760,
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: '#4F46E5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Building2 size={20} color="#FFFFFF" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.02em' }}>
                CÔNG TY TNHH XD NỘI THẤT SĨ TẤN
              </div>
              <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 2 }}>
                Cổng Tự Cập Nhật Hồ Sơ &amp; Hình Ảnh Ứng Viên
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 10px',
              borderRadius: 999,
              background: 'rgba(16, 185, 129, 0.15)',
              color: '#34D399',
              fontSize: 11.5,
              fontWeight: 600,
            }}
          >
            <ShieldCheck size={14} />
            <span>Liên kết bảo mật riêng</span>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 760, margin: '24px auto 0', padding: '0 16px' }}>
        {loading && (
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: 14,
              border: '1px solid #E2E8F0',
              padding: 48,
              textAlign: 'center',
              color: '#64748B',
            }}
          >
            <Loader2 size={28} style={{ margin: '0 auto 10px', color: '#4F46E5' }} />
            <div style={{ fontSize: 14, fontWeight: 500 }}>Đang tải hồ sơ cá nhân...</div>
          </div>
        )}

        {!loading && error && (
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: 14,
              border: '1px solid #FECACA',
              padding: 36,
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 16, fontWeight: 700, color: '#B91C1C' }}>
              Không thể mở liên kết cập nhật
            </div>
            <p style={{ marginTop: 8, fontSize: 13.5, color: '#475569' }}>{error}</p>
          </div>
        )}

        {!loading && !error && profile && submittedAt && (
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: 14,
              border: '1px solid #A7F3D0',
              padding: 36,
              textAlign: 'center',
              boxShadow: '0 4px 20px rgba(15, 23, 42, 0.05)',
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: '#ECFDF5',
                color: '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 14px',
              }}
            >
              <CheckCircle2 size={30} />
            </div>
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700, color: '#0F172A' }}>
              Cập nhật hồ sơ thành công!
            </h2>
            <p style={{ marginTop: 8, fontSize: 13.5, color: '#475569', lineHeight: 1.6 }}>
              Cảm ơn Anh/Chị <strong>{fullName}</strong> đã hoàn tất cập nhật thông tin cá nhân và
              ảnh khuôn mặt cho vị trí <strong>{profile.position}</strong>. Phòng Nhân sự Công ty
              Nội thất Sĩ Tấn đã nhận được dữ liệu.
            </p>
            <div style={{ marginTop: 18 }}>
              <button
                type="button"
                onClick={() => setSubmittedAt(null)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '9px 16px',
                  borderRadius: 8,
                  border: '1px solid #CBD5E1',
                  background: '#FFFFFF',
                  color: '#334155',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <RefreshCw size={14} /> Chỉnh sửa lại thông tin
              </button>
            </div>
          </div>
        )}

        {!loading && !error && profile && !submittedAt && (
          <form
            onSubmit={handleSubmit}
            style={{
              background: '#FFFFFF',
              borderRadius: 14,
              border: '1px solid #E2E8F0',
              boxShadow: '0 4px 20px rgba(15, 23, 42, 0.05)',
              overflow: 'hidden',
            }}
          >
            {/* Banner */}
            <div
              style={{
                padding: '16px 22px',
                background: '#EEF2FF',
                borderBottom: '1px solid #C7D2FE',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#4338CA' }}>
                  MÃ HỒ SƠ: {profile.candCode}
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', marginTop: 2 }}>
                  Vị trí ứng tuyển: {profile.position}
                </div>
              </div>
              {profile.profileUpdatedAt && (
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    background: '#ECFDF5',
                    border: '1px solid #A7F3D0',
                    color: '#047857',
                    fontSize: 11.5,
                    fontWeight: 600,
                  }}
                >
                  Đã cập nhật lần gần nhất
                </span>
              )}
            </div>

            <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 22 }}>
              {/* Face Photo Section */}
              <div
                style={{
                  padding: 18,
                  borderRadius: 12,
                  border: '1px solid #E2E8F0',
                  background: '#F8FAFC',
                }}
              >
                <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0F172A', marginBottom: 4 }}>
                  1. Cập nhật khuôn mặt hiện tại
                </div>
                <div style={{ fontSize: 12, color: '#64748B', marginBottom: 14 }}>
                  Vui lòng chụp ảnh chân dung rõ mặt (không đeo khẩu trang/kính râm) để đối chiếu
                  khi phỏng vấn &amp; nhận việc.
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: 18,
                  }}
                >
                  <div
                    style={{
                      width: 112,
                      height: 112,
                      borderRadius: 14,
                      border: '2px dashed #CBD5E1',
                      background: '#FFFFFF',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {facePhoto ? (
                      <img
                        src={facePhoto}
                        alt="Ảnh khuôn mặt ứng viên"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <User size={40} color="#94A3B8" />
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      <button
                        type="button"
                        onClick={handleOpenCamera}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '8px 14px',
                          borderRadius: 8,
                          border: 'none',
                          background: '#4F46E5',
                          color: '#FFFFFF',
                          fontSize: 12.5,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <Camera size={15} /> Chụp khuôn mặt
                      </button>

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '8px 14px',
                          borderRadius: 8,
                          border: '1px solid #CBD5E1',
                          background: '#FFFFFF',
                          color: '#334155',
                          fontSize: 12.5,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <Upload size={15} /> Tải ảnh lên
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        capture="user"
                        onChange={handleFileUpload}
                        style={{ display: 'none' }}
                      />
                    </div>
                    <div style={{ fontSize: 11.5, color: '#64748B' }}>
                      Hỗ trợ camera trực tiếp trên điện thoại / laptop hoặc chọn ảnh JPG/PNG.
                    </div>
                  </div>
                </div>

                {cameraOpen && (
                  <div
                    style={{
                      marginTop: 14,
                      padding: 14,
                      borderRadius: 10,
                      background: '#0F172A',
                      color: '#FFFFFF',
                      textAlign: 'center',
                    }}
                  >
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      style={{
                        width: '100%',
                        maxWidth: 360,
                        borderRadius: 8,
                        background: '#000',
                      }}
                    />
                    <div
                      style={{
                        marginTop: 10,
                        display: 'flex',
                        justifyContent: 'center',
                        gap: 10,
                      }}
                    >
                      <button
                        type="button"
                        onClick={handleCapturePhoto}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '8px 16px',
                          borderRadius: 8,
                          border: 'none',
                          background: '#10B981',
                          color: '#FFFFFF',
                          fontSize: 13,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <Camera size={15} /> Chụp ảnh ngay
                      </button>
                      <button
                        type="button"
                        onClick={stopCamera}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '8px 14px',
                          borderRadius: 8,
                          border: '1px solid #475569',
                          background: 'transparent',
                          color: '#E2E8F0',
                          fontSize: 13,
                          fontWeight: 500,
                          cursor: 'pointer',
                        }}
                      >
                        <X size={15} /> Đóng camera
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Personal Info Form */}
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0F172A', marginBottom: 12 }}>
                  2. Thông tin cá nhân &amp; Kinh nghiệm
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: 14,
                  }}
                >
                  <div>
                    <label style={labelStyle}>Họ và tên *</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>Số điện thoại / Zalo *</label>
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>Năm sinh</label>
                    <input
                      type="number"
                      min={1960}
                      max={2010}
                      value={birthYear}
                      onChange={(e) => setBirthYear(Number(e.target.value))}
                      style={inputStyle}
                    />
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={labelStyle}>Khu vực cư trú hiện tại</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>Số năm kinh nghiệm</label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={expYears}
                      onChange={(e) => setExpYears(Number(e.target.value))}
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>Mức lương mong muốn (VNĐ/tháng)</label>
                    <input
                      type="number"
                      min={0}
                      step={500000}
                      value={expectedSalary}
                      onChange={(e) => setExpectedSalary(Number(e.target.value))}
                      style={inputStyle}
                    />
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={labelStyle}>Kỹ năng chuyên môn &amp; Ghi chú thêm</label>
                    <textarea
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="VD: Thành thạo AutoCAD, CNC Nesting, có thể đi công trình..."
                      style={{ ...inputStyle, resize: 'vertical' }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Submit Bar */}
            <div
              style={{
                padding: '16px 22px',
                background: '#F8FAFC',
                borderTop: '1px solid #E2E8F0',
                display: 'flex',
                justifyContent: 'flex-end',
              }}
            >
              <button
                type="submit"
                disabled={submitting}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '10px 22px',
                  borderRadius: 9,
                  border: 'none',
                  background: '#4F46E5',
                  color: '#FFFFFF',
                  fontSize: 13.5,
                  fontWeight: 700,
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  opacity: submitting ? 0.65 : 1,
                }}
              >
                <Save size={16} />
                <span>{submitting ? 'Đang lưu...' : 'Lưu & Gửi cập nhật hồ sơ'}</span>
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}

export default function CandidateUpdatePage() {
  return (
    <Suspense
      fallback={
        <div style={{ padding: 48, textAlign: 'center', fontFamily: 'Inter, sans-serif' }}>
          Đang tải cổng cập nhật hồ sơ...
        </div>
      }
    >
      <CandidateSelfUpdateContent />
    </Suspense>
  );
}
