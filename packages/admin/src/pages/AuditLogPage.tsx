import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { History } from 'lucide-react';
import api from '../lib/api';
import { AdminCard } from '../components/ui/AdminCard';
import { StatusBadge, type BadgeTone } from '../components/ui/StatusBadge';
import { Pagination } from '../components/ui/Pagination';
import { displayUser, formatDateTime, getErrorMessage } from '../lib/format';
import type { ApiResponse, AuditLog, AuditTargetType } from '../types';

const ACTION_LABELS: Record<string, string> = {
  'user.suspend': 'Suspended user',
  'user.reinstate': 'Reinstated user',
  'user.role_change': 'Changed user role',
  'activity.cancel': 'Cancelled activity',
  'activity.restore': 'Restored activity',
  'activity.complete': 'Completed activity',
  'category.create': 'Created category',
  'category.update': 'Updated category',
  'category.toggle': 'Toggled category',
  'category.delete': 'Deleted category',
  'report.review': 'Reviewed report',
  'report.resolve': 'Resolved report',
  'report.dismiss': 'Dismissed report',
};

const actionTone = (action: string): BadgeTone => {
  if (action.endsWith('.delete') || action.endsWith('.suspend') || action.endsWith('.cancel') || action.endsWith('.dismiss')) {
    return 'red';
  }
  if (action.endsWith('.create') || action.endsWith('.resolve') || action.endsWith('.reinstate')) {
    return 'green';
  }
  if (action.endsWith('.role_change')) return 'blue';
  return 'slate';
};

const targetTone = (type: AuditTargetType): BadgeTone => {
  switch (type) {
    case 'user':
      return 'blue';
    case 'activity':
      return 'green';
    case 'category':
      return 'amber';
    case 'report':
      return 'red';
    default:
      return 'slate';
  }
};

const summarizeMetadata = (metadata?: Record<string, unknown>): string => {
  if (!metadata) return '';
  const parts = Object.entries(metadata)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : String(value)}`);
  return parts.join(' · ');
};

const targetTypeOptions: Array<{ value: 'all' | AuditTargetType; label: string }> = [
  { value: 'all', label: 'All targets' },
  { value: 'user', label: 'Users' },
  { value: 'activity', label: 'Activities' },
  { value: 'category', label: 'Categories' },
  { value: 'report', label: 'Reports' },
];

export const AuditLogPage = () => {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('all');
  const [targetType, setTargetType] = useState<'all' | AuditTargetType>('all');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-audit-logs', page, action, targetType],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<AuditLog[]>>('/admin/audit-logs', {
        params: {
          page,
          limit: 20,
          action: action === 'all' ? undefined : action,
          targetType: targetType === 'all' ? undefined : targetType,
        },
      });
      return { logs: data.data, meta: data.meta };
    },
  });

  const actionOptions = [
    { value: 'all', label: 'All actions' },
    ...Object.entries(ACTION_LABELS).map(([value, label]) => ({ value, label })),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Audit Log</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {data?.meta?.total ?? 0} recorded admin actions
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

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={action}
          onChange={(event) => {
            setAction(event.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          {actionOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          value={targetType}
          onChange={(event) => {
            setTargetType(event.target.value as 'all' | AuditTargetType);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          {targetTypeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <AdminCard className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-6 py-4 font-medium">When</th>
                <th className="px-6 py-4 font-medium">Admin</th>
                <th className="px-6 py-4 font-medium">Action</th>
                <th className="px-6 py-4 font-medium">Target</th>
                <th className="px-6 py-4 font-medium">Details</th>
                <th className="px-6 py-4 font-medium">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {isLoading && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-sm text-slate-500">
                    Loading audit log…
                  </td>
                </tr>
              )}
              {isError && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-sm text-red-600">
                    {getErrorMessage(error, 'Unable to load the audit log.')}
                  </td>
                </tr>
              )}
              {!isLoading && !isError && data?.logs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-sm text-slate-500">
                    <span className="inline-flex items-center gap-2">
                      <History size={16} /> No admin actions recorded yet.
                    </span>
                  </td>
                </tr>
              )}

              {data?.logs.map((log) => {
                const details = summarizeMetadata(log.metadata);
                return (
                  <tr key={log._id} className="text-sm align-top">
                    <td className="whitespace-nowrap px-6 py-4 text-slate-500 dark:text-slate-400">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-slate-900 dark:text-white">
                        {displayUser(log.actor)}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {log.actorEmail ||
                          (typeof log.actor === 'object' ? log.actor.email : '')}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge
                        label={ACTION_LABELS[log.action] || log.action}
                        tone={actionTone(log.action)}
                      />
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge label={log.targetType} tone={targetTone(log.targetType)} />
                      {log.targetLabel && (
                        <p className="mt-1 max-w-[200px] truncate text-xs text-slate-500 dark:text-slate-400">
                          {log.targetLabel}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500 dark:text-slate-400">
                      {details || '—'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 font-mono text-xs text-slate-400">
                      {log.ip || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-6 pb-4">
          <Pagination
            meta={data?.meta}
            isLoading={isLoading}
            onPageChange={(next) => setPage(next)}
          />
        </div>
      </AdminCard>
    </div>
  );
};
