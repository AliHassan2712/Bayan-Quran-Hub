'use client';

import React from 'react';
import { UserRole } from '@/shared';

interface DemoAccount {
  name: string;
  role: string;
  email: string;
  pass: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  { name: 'المدير العام', role: 'Admin', email: 'admin@bayan.com', pass: 'Admin@123456' },
  { name: 'المشرف التعليمي', role: 'Supervisor', email: 'supervisor@bayan.com', pass: 'Bayan@123456' },
  { name: 'المدرس / المحفّظ', role: 'Teacher', email: 'teacher@bayan.com', pass: 'Bayan@123456' },
  { name: 'الطالب', role: 'Student', email: 'student@bayan.com', pass: 'Bayan@123456' },
  { name: 'ولي الأمر', role: 'Parent', email: 'parent@bayan.com', pass: 'Bayan@123456' },
  { name: 'المسجل', role: 'Registrar', email: 'registrar@bayan.com', pass: 'Bayan@123456' },
];

interface DemoAccountsBarProps {
  onSelect: (email: string, pass: string) => void;
}

export const DemoAccountsBar: React.FC<DemoAccountsBarProps> = ({ onSelect }) => {
  return (
    <div className="bg-bayan-card/90 backdrop-blur-sm rounded-2xl border border-bayan-gold-500/25 p-4 shadow-subtle text-right">
      <div className="mb-2.5">
        <span className="text-xs font-bold text-bayan-olive-950">
          حسابات تجريبية للمعاينة والمناقشة الأكاديمية:
        </span>
        <span className="text-[10px] text-slate-500 block">
          انقر على أي دور لتعبئة الحساب مباشرة
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        {DEMO_ACCOUNTS.map((acc) => (
          <button
            key={acc.email}
            type="button"
            onClick={() => onSelect(acc.email, acc.pass)}
            className="text-right p-2.5 rounded-xl border border-slate-200/90 hover:border-bayan-olive-600 hover:bg-bayan-olive-50/60 transition-all group"
          >
            <div className="font-bold text-slate-800 group-hover:text-bayan-olive-900 transition-colors">
              {acc.name}
            </div>
            <div className="text-[10px] text-slate-500 font-mono" dir="ltr">
              {acc.email}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
