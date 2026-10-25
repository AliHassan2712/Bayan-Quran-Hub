import { Metadata } from 'next';
import { FinanceView } from '@/features/finance';

export const metadata: Metadata = {
  title: 'مالية المسجد ورعاية الحلقات | منصة بَيَان',
  description: 'إدارة التبرعات والدعم وميزانيات الحلقات وسندات القبض في مجمع حلقات القرآن بالمسجد',
};

export default function FinancePage() {
  return <FinanceView />;
}
