import type { ReactNode } from 'react';

interface AdminCardProps {
  children: ReactNode;
  className?: string;
}

export const AdminCard = ({ children, className = '' }: AdminCardProps) => (
  <div
    className={`rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 ${className}`}
  >
    {children}
  </div>
);
