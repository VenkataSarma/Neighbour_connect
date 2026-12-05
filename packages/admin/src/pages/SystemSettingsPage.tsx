import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Database, Server, LogOut } from 'lucide-react';
import { API_BASE_URL } from '../lib/api';
import { useAuth } from '../store/authStore';
import { AdminCard } from '../components/ui/AdminCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { formatDate } from '../lib/format';

const HEALTH_URL = `${API_BASE_URL.replace(/\/api\/v1\/?$/, '')}/health`;

export const SystemSettingsPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const { data: health, isLoading: healthLoading } = useQuery({
    queryKey: ['system-health'],
    queryFn: async () => {
      const response = await fetch(HEALTH_URL);
      if (!response.ok) throw new Error('Health check failed');
      return (await response.json()) as { status: string; timestamp: string };
    },
    refetchInterval: 30_000,
    retry: 0,
  });

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">System Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Environment and account information for this admin session
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AdminCard>
          <div className="mb-4 flex items-center gap-2">
            <ShieldCheck size={18} className="text-sky-500" />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Signed-in Admin
            </h2>
          </div>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500 dark:text-slate-400">Name</dt>
              <dd className="font-medium text-slate-900 dark:text-white">
                {user?.fullName || user?.username || '—'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500 dark:text-slate-400">Email</dt>
              <dd className="font-medium text-slate-900 dark:text-white">{user?.email}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500 dark:text-slate-400">Role</dt>
              <dd>
                <StatusBadge label={user?.role || 'user'} tone="green" />
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500 dark:text-slate-400">Email verified</dt>
              <dd className="font-medium text-slate-900 dark:text-white">
                {user?.isEmailVerified ? 'Yes' : 'No'}
              </dd>
            </div>
          </dl>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-5 flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            <LogOut size={16} /> Sign out of admin
          </button>
        </AdminCard>

        <AdminCard>
          <div className="mb-4 flex items-center gap-2">
            <Server size={18} className="text-emerald-500" />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              API & Environment
            </h2>
          </div>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="shrink-0 text-slate-500 dark:text-slate-400">API base URL</dt>
              <dd className="truncate font-mono text-xs text-slate-900 dark:text-slate-200">
                {API_BASE_URL}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500 dark:text-slate-400">Build mode</dt>
              <dd className="font-medium text-slate-900 dark:text-white">
                {import.meta.env.MODE}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500 dark:text-slate-400">API health</dt>
              <dd>
                {healthLoading ? (
                  <StatusBadge label="checking" tone="amber" />
                ) : health?.status === 'ok' ? (
                  <StatusBadge label="healthy" tone="green" />
                ) : (
                  <StatusBadge label="unreachable" tone="red" />
                )}
              </dd>
            </div>
            {health?.timestamp && (
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Last check</dt>
                <dd className="font-medium text-slate-900 dark:text-white">
                  {formatDate(health.timestamp)}
                </dd>
              </div>
            )}
          </dl>
        </AdminCard>
      </div>

      <AdminCard>
        <div className="mb-3 flex items-center gap-2">
          <Database size={18} className="text-sky-500" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Data & Security Notes
          </h2>
        </div>
        <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
          <li className="flex gap-2">
            <span className="text-sky-500">•</span>
            All user, profile, photo and activity-image data is stored in MongoDB; no
            external media storage is used.
          </li>
          <li className="flex gap-2">
            <span className="text-sky-500">•</span>
            Suspending a user or changing a role immediately revokes their sessions, so
            the change takes effect on every device.
          </li>
          <li className="flex gap-2">
            <span className="text-sky-500">•</span>
            Guard rails prevent an admin from suspending or demoting themselves, and from
            removing the last active admin.
          </li>
          <li className="flex gap-2">
            <span className="text-sky-500">•</span>
            Destructive platform operations (dropping data, rotating secrets) are
            intentionally not exposed in this UI; they are done deliberately via the
            backend scripts.
          </li>
        </ul>
      </AdminCard>
    </div>
  );
};
