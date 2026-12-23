import type { Metadata, Viewport } from 'next';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#4f46e5',
};

export const metadata: Metadata = {
  title: 'Next9ERP Mobile — Chấm công & Nhân sự',
  description: 'Ứng dụng di động nội bộ: Chấm công GPS, Bảng công, Đơn xin phép, Đề xuất và Phiếu lương.',
  manifest: '/m-manifest.json',
  appleWebApp: {
    capable: true,
    title: 'Next9ERP',
    statusBarStyle: 'default',
  },
  icons: {
    icon: '/m-icon-192.png',
    apple: '/m-icon-192.png',
  },
};

export default function MobileLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
