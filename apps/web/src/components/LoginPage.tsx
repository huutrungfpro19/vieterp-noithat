'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Home,
  LogIn,
  Mail,
  MessageCircle,
  Paperclip,
  Send,
  X,
} from 'lucide-react';

export const USE_MOCK_DATA = false;

interface LoginPageProps {
  loginEmail: string;
  setLoginEmail: (val: string) => void;
  loginPassword: string;
  setLoginPassword: (val: string) => void;
  loginLoading: boolean;
  rememberMe: boolean;
  setRememberMe: (val: boolean) => void;
  toast: { type: 'success' | 'error'; text: string } | null;
  onLogin: (e: React.FormEvent, overrideEmail?: string) => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
}

const I18N = {
  vi: {
    brandSub: 'XD Nội thất · ERP-ST',
    title: 'Đăng nhập tài khoản',
    subtitle: 'Vui lòng sử dụng tài khoản nội bộ được cấp bởi phòng Nhân sự / IT.',
    emailLabel: 'Email công ty hoặc Mã số nhân viên',
    emailPlaceholder: 'nv001@noithat-erp.vn hoặc NV001',
    passwordLabel: 'Mật khẩu',
    forgotLink: 'Quên mật khẩu?',
    remember: 'Ghi nhớ đăng nhập',
    submitBtn: 'ĐĂNG NHẬP',
    submittingBtn: 'ĐANG ĐĂNG NHẬP...',
    forgotTitle: 'Khôi phục mật khẩu',
    forgotSub: 'Nhập email công ty để gửi yêu cầu cấp lại mật khẩu tới bộ phận HR / IT.',
    forgotSubmit: 'GỬI YÊU CẦU KHÔI PHỤC',
    backToLogin: 'Quay lại đăng nhập',
    badgeText: 'Cổng nội bộ ERP-ST · Sĩ Tấn',
    chatTitle: 'Trợ lý ERP-ST · Sĩ Tấn',
    chatSubtitle: 'Hỗ trợ đăng nhập & Nhân sự',
    chatGreeting: 'Xin chào! Tôi là trợ lý ảo ERP-ST. Bạn cần hỗ trợ gì về tài khoản nội bộ Sĩ Tấn?',
    chatPlaceholder: 'Nhập câu hỏi hỗ trợ...',
  },
  en: {
    brandSub: 'Interior Construction · ERP-ST',
    title: 'Account Sign In',
    subtitle: 'Please sign in with the internal account issued by HR / IT.',
    emailLabel: 'Company Email or Employee ID',
    emailPlaceholder: 'nv001@noithat-erp.vn or NV001',
    passwordLabel: 'Password',
    forgotLink: 'Forgot password?',
    remember: 'Remember me',
    submitBtn: 'SIGN IN',
    submittingBtn: 'SIGNING IN...',
    forgotTitle: 'Reset Password',
    forgotSub: 'Enter your company email to request a password reset from HR / IT.',
    forgotSubmit: 'SEND RESET REQUEST',
    backToLogin: 'Back to Sign In',
    badgeText: 'ERP-ST Internal Portal · Sĩ Tấn',
    chatTitle: 'ERP-ST Assistant · Sĩ Tấn',
    chatSubtitle: 'Login & HR Support',
    chatGreeting: 'Hello! I am the ERP-ST assistant. How can I help with your Sĩ Tấn internal account?',
    chatPlaceholder: 'Type your message...',
  },
};

export default function LoginPage({
  loginEmail,
  setLoginEmail,
  loginPassword,
  setLoginPassword,
  loginLoading,
  rememberMe,
  setRememberMe,
  toast,
  onLogin,
  onNotify,
}: LoginPageProps) {
  const [lang, setLang] = useState<'vi' | 'en'>('vi');
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [forgotEmail, setForgotEmail] = useState(loginEmail);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: I18N.vi.chatGreeting,
    },
  ]);

  const t = I18N[lang];

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) {
      onNotify('error', 'Vui lòng nhập email công ty.');
      return;
    }
    onNotify(
      'success',
      `Hệ thống chưa bật SMTP tự động. Vui lòng liên hệ Phòng Nhân sự / IT để cấp lại mật khẩu cho ${forgotEmail}.`,
    );
    setMode('login');
  };

  const sendChatMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, sender: 'user', text: trimmed };
    let reply = 'Cảm ơn bạn đã liên hệ! Bộ phận IT & HR (ext. 101) sẽ phản hồi trong ít phút.';
    if (trimmed.toLowerCase().includes('mật khẩu') || trimmed.toLowerCase().includes('password')) {
      reply = 'Bạn có thể bấm "Quên mật khẩu?" ngay dưới ô mật khẩu hoặc liên hệ HR/IT nội bộ để được cấp lại.';
    } else if (trimmed.toLowerCase().includes('it') || trimmed.toLowerCase().includes('hr')) {
      reply = 'Hotline hỗ trợ nội bộ Sĩ Tấn: Phòng Nhân sự (ext. 102) · Phòng IT (ext. 101) · Email: it@noithatsitan.vn.';
    }
    const botMsg: ChatMessage = { id: `b-${Date.now() + 1}`, sender: 'bot', text: reply };
    setChatMessages((prev) => [...prev, userMsg, botMsg]);
    setChatInput('');
  };

  return (
    <div className="st-login-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;500;600;700;800&display=swap');
        .st-login-root {
          min-height: 100vh;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px 16px;
          font-family: 'Open Sans', system-ui, -apple-system, sans-serif;
          background: linear-gradient(135deg, #d8d6ff 0%, #ede9fe 35%, #fce7f3 72%, #fff4ee 100%);
          overflow-x: hidden;
        }
        .st-login-card {
          position: relative;
          z-index: 2;
          width: 100%;
          max-width: 1040px;
          background: #ffffff;
          border-radius: 28px;
          box-shadow: 0 24px 60px rgba(27, 30, 107, 0.14);
          overflow: hidden;
          display: grid;
          grid-template-columns: repeat(12, minmax(0, 1fr));
        }
        .st-login-left {
          grid-column: span 6 / span 6;
          padding: 40px 44px;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }
        .st-login-right {
          grid-column: span 6 / span 6;
          position: relative;
          min-height: 540px;
          background: linear-gradient(145deg, #454CF2 0%, #1B1E6B 100%);
          border-top-left-radius: 56% 78%;
          border-bottom-left-radius: 18% 45%;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .st-input {
          width: 100%;
          background: #F4F5F9;
          border: 1px solid #E2E8F0;
          border-radius: 10px;
          padding: 11px 14px;
          font-size: 14px;
          color: #0F172A;
          outline: none;
          transition: border-color 0.15s, box-shadow 0.15s;
        }
        .st-input:focus {
          border-color: #454CF2;
          box-shadow: 0 0 0 3px rgba(69, 76, 242, 0.15);
          background: #ffffff;
        }
        .st-btn-primary {
          width: 100%;
          background: #454CF2;
          color: #ffffff;
          border: none;
          border-radius: 10px;
          padding: 12px 16px;
          font-size: 14px;
          font-weight: 700;
          letter-spacing: 0.4px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          transition: background 0.15s, transform 0.1s;
        }
        .st-btn-primary:hover:not(:disabled) {
          background: #353CD8;
        }
        .st-btn-primary:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }
        @media (max-width: 1023px) {
          .st-login-card {
            max-width: 540px;
          }
          .st-login-left {
            grid-column: span 12 / span 12;
            order: 2;
            padding: 28px 24px;
          }
          .st-login-right {
            grid-column: span 12 / span 12;
            order: 1;
            min-height: 240px;
            border-top-left-radius: 0;
            border-bottom-left-radius: 0;
          }
        }
      `}</style>

      {/* Subtle dashed SVG curves background */}
      <svg
        aria-hidden="true"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', opacity: 0.35 }}
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="none"
      >
        <path d="M-80 180 C 260 60, 520 340, 880 140 C 1140 -10, 1340 160, 1520 90" stroke="#7C3AED" strokeWidth="1.5" strokeDasharray="8 8" />
        <path d="M-60 760 C 280 620, 620 880, 980 700 C 1220 580, 1380 720, 1540 650" stroke="#454CF2" strokeWidth="1.5" strokeDasharray="8 8" />
      </svg>

      {/* Top-right VI / EN Pill */}
      <div
        style={{
          position: 'fixed',
          top: 18,
          right: 20,
          zIndex: 30,
          background: 'rgba(255,255,255,0.88)',
          backdropFilter: 'blur(8px)',
          borderRadius: 999,
          padding: 4,
          display: 'inline-flex',
          gap: 2,
          boxShadow: '0 4px 14px rgba(15,23,42,0.08)',
          border: '1px solid rgba(255,255,255,0.9)',
        }}
      >
        <button
          type="button"
          onClick={() => setLang('vi')}
          style={{
            border: 'none',
            borderRadius: 999,
            padding: '5px 12px',
            fontSize: 12,
            fontWeight: 700,
            cursor: 'pointer',
            background: lang === 'vi' ? '#454CF2' : 'transparent',
            color: lang === 'vi' ? '#fff' : '#475569',
          }}
        >
          VI
        </button>
        <button
          type="button"
          onClick={() => setLang('en')}
          style={{
            border: 'none',
            borderRadius: 999,
            padding: '5px 12px',
            fontSize: 12,
            fontWeight: 700,
            cursor: 'pointer',
            background: lang === 'en' ? '#454CF2' : 'transparent',
            color: lang === 'en' ? '#fff' : '#475569',
          }}
        >
          EN
        </button>
      </div>

      {/* Main 2-column Login Card */}
      <div className="st-login-card">
        {/* Left: Form */}
        <div className="st-login-left">
          {/* Brand Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #454CF2 0%, #1B1E6B 100%)',
                display: 'grid',
                placeItems: 'center',
                color: '#fff',
                boxShadow: '0 6px 16px rgba(69, 76, 242, 0.3)',
              }}
            >
              <Home size={22} />
            </div>
            <div>
              <div style={{ fontSize: 19, fontWeight: 800, color: '#1B1E6B', letterSpacing: 0.6, lineHeight: 1.1 }}>
                SĨ TẤN
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#64748B', marginTop: 2 }}>
                {t.brandSub}
              </div>
            </div>
          </div>

          {toast && (
            <div
              className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}
              style={{ marginBottom: 14, borderRadius: 10 }}
            >
              {toast.text}
            </div>
          )}

          {mode === 'login' ? (
            <>
              <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: '#0F172A' }}>{t.title}</h1>
              <p style={{ margin: '6px 0 22px', fontSize: 13.5, color: '#64748B', lineHeight: 1.5 }}>
                {t.subtitle}
              </p>

              <form onSubmit={(e) => onLogin(e)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label htmlFor="login-email" style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                    {t.emailLabel}
                  </label>
                  <input
                    id="login-email"
                    type="text"
                    className="st-input"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder={t.emailPlaceholder}
                    required
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <label htmlFor="login-pass" style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>
                      {t.passwordLabel}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotEmail(loginEmail);
                        setMode('forgot');
                      }}
                      style={{ background: 'none', border: 'none', padding: 0, fontSize: 12.5, fontWeight: 600, color: '#454CF2', cursor: 'pointer' }}
                    >
                      {t.forgotLink}
                    </button>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="login-pass"
                      type={showPassword ? 'text' : 'password'}
                      className="st-input"
                      style={{ paddingRight: 40 }}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      aria-label="Toggle password visibility"
                      onClick={() => setShowPassword((prev) => !prev)}
                      style={{
                        position: 'absolute',
                        right: 10,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: '#64748B',
                        cursor: 'pointer',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#475569', cursor: 'pointer', userSelect: 'none' }}>
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    style={{ width: 16, height: 16, accentColor: '#454CF2' }}
                  />
                  {t.remember}
                </label>

                <button type="submit" className="st-btn-primary" disabled={loginLoading} style={{ marginTop: 4 }}>
                  <LogIn size={16} /> {loginLoading ? t.submittingBtn : t.submitBtn}
                </button>
              </form>
            </>
          ) : (
            <>
              <h1 style={{ margin: 0, fontSize: 23, fontWeight: 800, color: '#0F172A' }}>{t.forgotTitle}</h1>
              <p style={{ margin: '6px 0 22px', fontSize: 13.5, color: '#64748B', lineHeight: 1.5 }}>
                {t.forgotSub}
              </p>

              <form onSubmit={handleForgotSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label htmlFor="forgot-email" style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                    {t.emailLabel}
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
                    <input
                      id="forgot-email"
                      type="email"
                      className="st-input"
                      style={{ paddingLeft: 36 }}
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder={t.emailPlaceholder}
                      required
                    />
                  </div>
                </div>

                <button type="submit" className="st-btn-primary">
                  {t.forgotSubmit}
                </button>

                <button
                  type="button"
                  onClick={() => setMode('login')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#454CF2',
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    marginTop: 4,
                  }}
                >
                  <ArrowLeft size={14} /> {t.backToLogin}
                </button>
              </form>
            </>
          )}
        </div>

        {/* Right: 3D Interior Illustration */}
        <div className="st-login-right">
          <img
            src="/assets/login-house-3d.jpg"
            alt="Mô hình căn nhà nội thất 3D ERP-ST Sĩ Tấn"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
          <div
            style={{
              position: 'absolute',
              left: 20,
              bottom: 20,
              background: 'rgba(15, 23, 42, 0.45)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              borderRadius: 999,
              padding: '8px 14px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              color: '#ffffff',
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#2CDE69', boxShadow: '0 0 8px #2CDE69' }} />
            {t.badgeText}
          </div>
        </div>
      </div>

      {/* Floating Support Chatbot Widget (Bottom-Right) */}
      <div style={{ position: 'fixed', right: 20, bottom: 20, zIndex: 40 }}>
        {chatOpen ? (
          <div
            style={{
              width: 340,
              maxWidth: 'calc(100vw - 32px)',
              background: '#ffffff',
              borderRadius: 18,
              boxShadow: '0 20px 50px rgba(15, 23, 42, 0.22)',
              overflow: 'hidden',
              border: '1px solid #E2E8F0',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                background: '#454CF2',
                color: '#ffffff',
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <img
                  src="/assets/chatbot-robot.jpg"
                  alt="ERP-ST Bot"
                  style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', background: '#E2E3FB', border: '2px solid #fff' }}
                />
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>{t.chatTitle}</div>
                  <div style={{ fontSize: 11, opacity: 0.9, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#2CDE69' }} /> {t.chatSubtitle}
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close chat"
                onClick={() => setChatOpen(false)}
                style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: 4 }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: 12, height: 220, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, background: '#F8FAFC' }}>
              {chatMessages.map((m) => (
                <div
                  key={m.id}
                  style={{
                    alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '84%',
                    padding: '8px 12px',
                    borderRadius: 12,
                    fontSize: 12.5,
                    lineHeight: 1.45,
                    background: m.sender === 'user' ? '#454CF2' : '#EFF0F6',
                    color: m.sender === 'user' ? '#ffffff' : '#0F172A',
                  }}
                >
                  {m.text}
                </div>
              ))}
            </div>

            <div style={{ padding: '6px 10px', display: 'flex', flexWrap: 'wrap', gap: 6, borderTop: '1px solid #E2E8F0', background: '#fff' }}>
              {['Quên mật khẩu?', 'IT / HR Support'].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => sendChatMessage(chip)}
                  style={{
                    fontSize: 11.5,
                    fontWeight: 600,
                    padding: '4px 9px',
                    borderRadius: 999,
                    border: '1px solid #CBD5E1',
                    background: '#F4F5F9',
                    color: '#334155',
                    cursor: 'pointer',
                  }}
                >
                  {chip}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendChatMessage(chatInput);
              }}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 10px', borderTop: '1px solid #E2E8F0', background: '#fff' }}
            >
              <button
                type="button"
                aria-label="Attach file"
                onClick={() => onNotify('success', 'Tính năng đính kèm ảnh lỗi đang dùng qua Email IT nội bộ.')}
                style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer', padding: 4 }}
              >
                <Paperclip size={16} />
              </button>
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={t.chatPlaceholder}
                style={{ flex: 1, border: 'none', outline: 'none', fontSize: 13 }}
              />
              <button
                type="submit"
                aria-label="Send message"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  border: 'none',
                  background: '#454CF2',
                  color: '#fff',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
              >
                <Send size={14} />
              </button>
            </form>
          </div>
        ) : (
          <button
            type="button"
            aria-label="Open support chatbot"
            onClick={() => setChatOpen(true)}
            style={{
              position: 'relative',
              width: 60,
              height: 60,
              borderRadius: '50%',
              background: '#454CF2',
              border: '3px solid #ffffff',
              boxShadow: '0 10px 28px rgba(69, 76, 242, 0.38)',
              padding: 3,
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <img
              src="/assets/chatbot-robot.jpg"
              alt="Support Robot"
              style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', background: '#E2E3FB' }}
            />
            <span
              style={{
                position: 'absolute',
                right: 2,
                bottom: 2,
                width: 13,
                height: 13,
                borderRadius: '50%',
                background: '#2CDE69',
                border: '2px solid #ffffff',
              }}
            />
          </button>
        )}
      </div>
    </div>
  );
}
