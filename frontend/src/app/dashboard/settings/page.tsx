import { SettingsView } from '@/features/settings';

export const metadata = {
  title: 'إعدادات المنظومة والمركز | بَيَان',
  description: 'إدارة وتخصيص إعدادات وسياسات مركز تحفيظ القرآن الكريم',
};

export default function SettingsPage() {
  return <SettingsView />;
}
