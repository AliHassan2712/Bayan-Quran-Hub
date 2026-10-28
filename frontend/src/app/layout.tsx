import type { Metadata, Viewport } from 'next';
import { Cairo } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'مَنَصَّةُ بَيَان | لإدارة مراكز القرآن الكريم وتتبع الإتقان',
  description: 'المنصة الذكية المتكاملة لإدارة العملية التعليمية والإدارية في مراكز تحفيظ القرآن الكريم',
  applicationName: 'بَيَان',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'بَيَان',
  },
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: '#1C4B33',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <body className={`${cairo.className} antialiased min-h-screen flex flex-col bg-bayan-ivory text-slate-900`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
