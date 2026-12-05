import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import api from '../lib/api';
import { AdminCard } from '../components/ui/AdminCard';
import { StatusBadge, statusTone } from '../components/ui/StatusBadge';
import { Pagination } from '../components/ui/Pagination';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { displayUser, formatDate, getErrorMessage } from '../lib/format';
import type {
  AdminActivity,
  ActivityStatus,
  ApiResponse,
  PaginationMeta,
} from '../types';

type ModerationAction = {
  activity: AdminActivity;
  status: Extract<ActivityStatus, 'open' | 'cancelled' | 'completed'>;
} | null;

const statusOptions: Array<{ value: 'all' | ActivityStatus; label: string }> = [
  { value: 'all', label: 'All statuses' },
  { value: 'open', label: 'Open' },
  { value: 'full', label: 'Full' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'completed', label: 'Completed' },
  { value: 'expired', label: 'Expired' },
  { value: 'draft', label: 'Draft' },
];

export const ActivityModerationPage = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState<'all' | ActivityStatus>('all');
  const [page, setPage] = useState(1);
  const [action, setAction] = useState<ModerationAction>(null);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [status]);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-activities', page, debouncedSearch, status],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<AdminActivity[]>>('/admin/activities', {
        params: {
          page,
          limit: 10,
          search: debouncedSearch || undefined,
          status: status === 'all' ? undefined : status,
        },
      });
      return { activities: data.data, meta: data.meta as PaginationMeta | undefined };
    },
  });

  const moderate = useMutation({
    mutationFn: async ({
      id,
      status,
      reason,
    }: {
      id: string;
      status: ActivityStatus;
      reason?: string;
    }) => {
      await api.patch(`/admin/activities/${id}/status`, { status, reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-activities'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      setAction(null);
      setActionError('');
    },
    onError: (err) => setActionError(getErrorMessage(err, 'Unable to update activity.')),
  });

  const closeAction = () => {
    setAction(null);
    setActionError('');
  };

  const actionCopy = (target: NonNullable<ModerationAction>) => {
    switch (target.status) {
      case 'cancelled':
        return {
          title: 'Cancel activity?',
          description: `"${target.activity.title}" will be cancelled and all pending/accepted participants will be notified.`,
          confirm: 'Cancel activity',
          tone: 'danger' as const,
          requireReason: true,
        };
      case 'completed':
        return {
          title: 'Mark activity completed?',
          description: `"${target.activity.title}" will be marked completed.`,
          confirm: 'Mark completed',
          tone: 'primary' as const,
          requireReason: false,
        };
      default:
        return {
          title: 'Restore activity?',
          description: `"${target.activity.title}" will be set back to open.`,
          confirm: 'Restore',
          tone: 'primary' as const,
          requireReason: false,
        };
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Activity Moderation
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {data?.meta?.total ?? 0} activities · cancel, complete or restore events
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search title, city or locality"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value as 'all' | ActivityStatus)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          {statusOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {actionError && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
          {actionError}
        </p>
      )}

      <AdminCard className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-6 py-4 font-medium">Activity</th>
                <th className="px-6 py-4 font-medium">Organizer</th>
                <th className="px-6 py-4 font-medium">Date</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {isLoading && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-sm text-slate-500">
                    Loading activities…
                  </td>
                </tr>
              )}
              {isError && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-sm text-red-600">
                    {getErrorMessage(error, 'Unable to load activities.')}
                  </td>
                </tr>
              )}
              {!isLoading && !isError && data?.activities.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-sm text-slate-500">
                    No activities match your filters.
                  </td>
                </tr>
              )}

              {data?.activities.map((activity) => (
                <tr key={activity._id} className="text-sm">
                  <td className="px-6 py-4">
                    <p className="font-medium text-slate-900 dark:text-white">
                      {activity.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {activity.locality}, {activity.city} ·{' '}
                      {activity.currentParticipants}/{activity.maxParticipants} joined
                    </p>
                    {activity.cancelReason && activity.status === 'cancelled' && (
                      <p className="mt-1 text-xs text-red-500">{activity.cancelReason}</p>
                    )}
                  </td>
                  <td className="px-6 py-4 text-slate-600 dark:text-slate-300">
                    {displayUser(activity.organizer)}
                  </td>
                  <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                    {formatDate(activity.date)}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge
                      label={activity.status}
                      tone={statusTone(activity.status)}
                    />
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex justify-end gap-2">
                      {activity.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => setAction({ activity, status: 'cancelled' })}
                          className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                        >
                          Cancel
                        </button>
                      )}
                      {activity.status !== 'completed' && (
                        <button
                          type="button"
                          onClick={() => setAction({ activity, status: 'completed' })}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          Complete
                        </button>
                      )}
                      {activity.status === 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => setAction({ activity, status: 'open' })}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Restore
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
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

      {action &&
        (() => {
          const copy = actionCopy(action);
          return (
            <ConfirmModal
              open
              title={copy.title}
              description={copy.description}
              confirmLabel={copy.confirm}
              tone={copy.tone}
              requireReason={copy.requireReason}
              reasonLabel="Cancellation reason"
              isSubmitting={moderate.isPending}
              onConfirm={(reason) =>
                moderate.mutate({
                  id: action.activity._id,
                  status: action.status,
                  reason: reason || undefined,
                })
              }
              onCancel={closeAction}
            />
          );
        })()}
    </div>
  );
};
