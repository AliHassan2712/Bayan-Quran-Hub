import { Metadata } from 'next';
import { LeaderboardView } from '@/features/leaderboard';

export const metadata: Metadata = {
  title: 'لوحة الشرف وفرسان القرآن | منصة بَيَان',
  description: 'لوحة شرف أوائل الطلاب والطالبات المتميزين في حفظ وإتقان القرآن الكريم والمواظبة على الحضور',
};

export default function LeaderboardPage() {
  return <LeaderboardView />;
}
