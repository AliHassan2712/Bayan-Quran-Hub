import { StudentPinLoginView } from '@/features/auth';

export const metadata = {
  title: 'دخول الطلاب بالرمز السريع | بَيَان',
  description: 'تسجيل دخول طلاب حلقات تحفيظ القرآن الكريم بالرمز السريع PIN',
};

export default function StudentLoginPage() {
  return <StudentPinLoginView />;
}
