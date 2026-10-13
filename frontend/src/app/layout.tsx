import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'مَنَصَّةُ بَيَان | لإدارة مراكز القرآن الكريم وتتبع الإتقان',
  description: 'المنصة الذكية المتكاملة لإدارة العملية التعليمية والإدارية في مراكز تحفيظ القرآن الكريم',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body className="antialiased min-h-screen flex flex-col bg-bayan-ivory text-slate-900">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
