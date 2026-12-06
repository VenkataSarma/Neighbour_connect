import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import { AdminCard } from '../components/ui/AdminCard';
import { StatusBadge, statusTone } from '../components/ui/StatusBadge';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { Pagination } from '../components/ui/Pagination';
import { displayUser, formatDateTime, getErrorMessage } from '../lib/format';
import type { ApiResponse, PaginationMeta, Report, ReportStatus } from '../types';

type ResolutionAction = {
  report: Report;
  status: Extract<ReportStatus, 'reviewed' | 'resolved' | 'dismissed'>;
} | null;

const statusFilters: Array<{ value: 'all' | ReportStatus; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'reviewed', label: 'Reviewed' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'dismissed', label: 'Dismissed' },
];

export const ReportsPage = () => {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'all' | ReportStatus>('pending');
  const [page, setPage] = useState(1);
  const [action, setAction] = useState<ResolutionAction>(null);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    setPage(1);
  }, [filter]);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-reports', filter, page],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Report[]>>('/reports', {
        params: {
          page,
          limit: 10,
          ...(filter === 'all' ? {} : { status: filter }),
        },
      });
      return { reports: data.data, meta: data.meta as PaginationMeta | undefined };
    },
  });

  const resolve = useMutation({
    mutationFn: async ({
      reportId,
      status,
      resolution,
    }: {
      reportId: string;
      status: ReportStatus;
      resolution: string;
    }) => {
      await api.put(`/reports/${reportId}/resolve`, { status, resolution });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      setAction(null);
      setActionError('');
    },
    onError: (err) => setActionError(getErrorMessage(err, 'Unable to update report.')),
  });

  const closeAction = () => {
    setAction(null);
    setActionError('');
  };

  const targetLabel = (report: Report) => {
    if (report.reportedUser) return `User · ${displayUser(report.reportedUser)}`;
    if (report.reportedActivity)
      return `Activity · ${report.reportedActivity.title || 'Untitled'}`;
    return 'Unknown target';
  };

  const actionCopy: Record<
    Extract<ReportStatus, 'reviewed' | 'resolved' | 'dismissed'>,
    { title: string; confirm: string; tone: 'danger' | 'primary' }
  > = {
    reviewed: { title: 'Mark as reviewed?', confirm: 'Mark reviewed', tone: 'primary' },
    resolved: { title: 'Resolve report?', confirm: 'Resolve', tone: 'primary' },
    dismissed: { title: 'Dismiss report?', confirm: 'Dismiss', tone: 'danger' },
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Reports Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Review user and activity reports raised by the community
          </p>
        </div>
        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value as 'all' | ReportStatus)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          {statusFilters.map((option) => (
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

      <div className="space-y-3">
        {isLoading && (
          <AdminCard>
            <p className="text-sm text-slate-500">Loading reports…</p>
          </AdminCard>
        )}

        {isError && (
          <AdminCard>
            <p className="text-sm text-red-600">
              {getErrorMessage(error, 'Unable to load reports.')}
            </p>
          </AdminCard>
        )}

        {!isLoading && !isError && data?.reports.length === 0 && (
          <AdminCard>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No reports in this view.
            </p>
          </AdminCard>
        )}

        {data?.reports.map((report) => (
          <AdminCard key={report._id}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge label={report.status} tone={statusTone(report.status)} />
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {report.reason}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {targetLabel(report)}
                </p>
                {report.description && (
                  <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
                    {report.description}
                  </p>
                )}
                <p className="mt-2 text-xs text-slate-400">
                  Reported by {displayUser(report.reporter)} ·{' '}
                  {formatDateTime(report.createdAt)}
                </p>
                {report.resolution && (
                  <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                    Resolution: {report.resolution}
                    {report.resolvedBy ? ` — ${displayUser(report.resolvedBy)}` : ''}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setAction({ report, status: 'reviewed' })}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Mark reviewed
                </button>
                <button
                  type="button"
                  onClick={() => setAction({ report, status: 'resolved' })}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Resolve
                </button>
                <button
                  type="button"
                  onClick={() => setAction({ report, status: 'dismissed' })}
                  className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </AdminCard>
        ))}
      </div>

      <AdminCard className="py-3">
        <Pagination
          meta={data?.meta}
          isLoading={isLoading}
          onPageChange={(next) => setPage(next)}
        />
      </AdminCard>

      {action && (
        <ConfirmModal
          open
          title={actionCopy[action.status].title}
          description={`Report: ${action.report.reason}`}
          confirmLabel={actionCopy[action.status].confirm}
          tone={actionCopy[action.status].tone}
          requireReason={action.status === 'resolved'}
          reasonLabel="Resolution note"
          reasonPlaceholder="Describe what action was taken"
          isSubmitting={resolve.isPending}
          onConfirm={(resolution) =>
            resolve.mutate({
              reportId: action.report._id,
              status: action.status,
              resolution: resolution || actionCopy[action.status].confirm,
            })
          }
          onCancel={closeAction}
        />
      )}
    </div>
  );
};
