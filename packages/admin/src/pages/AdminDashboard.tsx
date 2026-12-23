import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Users,
  Activity,
  AlertCircle,
  CheckCircle,
  UserPlus,
  Ban,
  Mail,
} from 'lucide-react';
import api from '../lib/api';
import { AdminCard } from '../components/ui/AdminCard';
import { StatusBadge, statusTone } from '../components/ui/StatusBadge';
import { formatRelative, getErrorMessage, displayUser } from '../lib/format';
import type { ApiResponse, DashboardStats } from '../types';

const StatCard = ({
  label,
  value,
  icon: Icon,
  tone,
  hint,
}: {
  label: string;
  value: number | string;
  icon: typeof Users;
  tone: string;
  hint?: string;
}) => (
  <AdminCard className="flex items-center gap-4">
    <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${tone}`}>
      <Icon size={22} />
    </div>
    <div>
      <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
      <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
      {hint && <p className="text-xs text-slate-400">{hint}</p>}
    </div>
  </AdminCard>
);

export const AdminDashboard = () => {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<DashboardStats>>('/admin/stats');
      return data.data;
    },
  });

  if (isLoading) {
    return <p className="text-slate-500 dark:text-slate-400">Loading dashboard…</p>;
  }

  if (isError || !data) {
    return (
      <AdminCard>
        <p className="text-sm text-red-600 dark:text-red-400">
          {getErrorMessage(error, 'Unable to load dashboard stats.')}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-4 rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-600"
        >
          Retry
        </button>
      </AdminCard>
    );
  }

  const { totals, recentUsers } = data;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Live platform overview from MongoDB
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Users"
          value={totals.totalUsers}
          icon={Users}
          tone="bg-sky-100 text-sky-600 dark:bg-sky-900/30 dark:text-sky-400"
          hint={`${totals.activeUsers} active · ${totals.suspendedUsers} suspended`}
        />
        <StatCard
          label="Active Activities"
          value={totals.activeActivities}
          icon={Activity}
          tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400"
          hint={`${totals.totalActivities} total · ${totals.cancelledActivities} cancelled`}
        />
        <StatCard
          label="Pending Reports"
          value={totals.pendingReports}
          icon={AlertCircle}
          tone="bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400"
          hint="Awaiting moderation"
        />
        <StatCard
          label="Resolved Reports"
          value={totals.resolvedReports}
          icon={CheckCircle}
          tone="bg-sky-100 text-sky-600 dark:bg-sky-900/30 dark:text-sky-400"
          hint="All time"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="New Users (7 days)"
          value={totals.newUsersLast7Days}
          icon={UserPlus}
          tone="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400"
        />
        <StatCard
          label="Suspended Users"
          value={totals.suspendedUsers}
          icon={Ban}
          tone="bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400"
        />
        <Link to="/admin/contact-messages" className="block">
          <StatCard
            label="Pending Contact Messages"
            value={totals.pendingContactMessages}
            icon={Mail}
            tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400"
            hint="Review contact form submissions"
          />
        </Link>
      </div>

      <AdminCard>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Newest Users
          </h2>
          <Link
            to="/admin/users"
            className="text-sm font-medium text-sky-600 hover:underline dark:text-sky-400"
          >
            View all users
          </Link>
        </div>

        {recentUsers.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No users yet.</p>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-800">
            {recentUsers.map((user) => {
              const status = !user.isActive
                ? 'inactive'
                : user.isSuspended
                  ? 'suspended'
                  : 'active';
              return (
                <li key={user.email} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      {displayUser(user)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge label={user.role} tone={statusTone(user.role)} />
                    <StatusBadge label={status} tone={statusTone(status)} />
                    <span className="text-xs text-slate-400">
                      {formatRelative(user.createdAt)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </AdminCard>
    </div>
  );
};
