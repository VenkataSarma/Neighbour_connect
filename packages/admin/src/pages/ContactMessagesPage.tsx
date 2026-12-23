import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Mail, Search } from 'lucide-react';
import api from '../lib/api';
import { AdminCard } from '../components/ui/AdminCard';
import { StatusBadge, statusTone } from '../components/ui/StatusBadge';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { Pagination } from '../components/ui/Pagination';
import { displayUser, formatDateTime, getErrorMessage } from '../lib/format';
import type {
  ApiResponse,
  ContactMessage,
  ContactStatus,
  PaginationMeta,
} from '../types';

type ReviewAction = {
  message: ContactMessage;
  status: Extract<ContactStatus, 'reviewed' | 'resolved' | 'dismissed'>;
} | null;

const statusFilters: Array<{ value: 'all' | ContactStatus; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'reviewed', label: 'Reviewed' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'dismissed', label: 'Dismissed' },
];

export const ContactMessagesPage = () => {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'all' | ContactStatus>('pending');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [action, setAction] = useState<ReviewAction>(null);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    setPage(1);
  }, [filter, search]);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-contact-messages', filter, search, page],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ContactMessage[]>>(
        '/admin/contact-messages',
        {
          params: {
            page,
            limit: 10,
            ...(filter === 'all' ? {} : { status: filter }),
            ...(search ? { search } : {}),
          },
        }
      );
      return { messages: data.data, meta: data.meta as PaginationMeta | undefined };
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({
      messageId,
      status,
      resolution,
    }: {
      messageId: string;
      status: ContactStatus;
      resolution: string;
    }) => {
      await api.patch(`/admin/contact-messages/${messageId}/status`, {
        status,
        resolution,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-contact-messages'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      setAction(null);
      setActionError('');
    },
    onError: (err) => setActionError(getErrorMessage(err, 'Unable to update message.')),
  });

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearch(searchInput.trim());
  };

  const closeAction = () => {
    setAction(null);
    setActionError('');
  };

  const actionCopy: Record<
    Extract<ContactStatus, 'reviewed' | 'resolved' | 'dismissed'>,
    { title: string; confirm: string; tone: 'danger' | 'primary' }
  > = {
    reviewed: { title: 'Mark as reviewed?', confirm: 'Mark reviewed', tone: 'primary' },
    resolved: { title: 'Resolve message?', confirm: 'Resolve', tone: 'primary' },
    dismissed: { title: 'Dismiss message?', confirm: 'Dismiss', tone: 'danger' },
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Contact Messages
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Review messages submitted through the Contact page
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleSearch} className="flex items-center gap-2">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search name, email, message"
                className="w-56 rounded-lg border border-slate-300 bg-white py-2 pl-8 pr-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Search
            </button>
          </form>
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value as 'all' | ContactStatus)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {statusFilters.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {actionError && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
          {actionError}
        </p>
      )}

      <div className="space-y-3">
        {isLoading && (
          <AdminCard>
            <p className="text-sm text-slate-500">Loading contact messages…</p>
          </AdminCard>
        )}

        {isError && (
          <AdminCard>
            <p className="text-sm text-red-600">
              {getErrorMessage(error, 'Unable to load contact messages.')}
            </p>
          </AdminCard>
        )}

        {!isLoading && !isError && data?.messages.length === 0 && (
          <AdminCard>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No contact messages in this view.
            </p>
          </AdminCard>
        )}

        {data?.messages.map((message) => (
          <AdminCard key={message._id}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge label={message.status} tone={statusTone(message.status)} />
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {message.name}
                  </span>
                </div>
                <a
                  href={`mailto:${message.email}`}
                  className="mt-1 inline-flex items-center gap-1.5 text-sm text-sky-600 hover:underline dark:text-sky-400"
                >
                  <Mail size={14} />
                  {message.email}
                </a>
                <p className="mt-3 max-w-3xl whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-200">
                  {message.description}
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  Received {formatDateTime(message.createdAt)}
                </p>
                {message.resolution && (
                  <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                    Resolution: {message.resolution}
                    {message.resolvedBy ? ` — ${displayUser(message.resolvedBy)}` : ''}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setAction({ message, status: 'reviewed' })}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Mark reviewed
                </button>
                <button
                  type="button"
                  onClick={() => setAction({ message, status: 'resolved' })}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Resolve
                </button>
                <button
                  type="button"
                  onClick={() => setAction({ message, status: 'dismissed' })}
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
          description={`From: ${action.message.name} (${action.message.email})`}
          confirmLabel={actionCopy[action.status].confirm}
          tone={actionCopy[action.status].tone}
          requireReason
          reasonLabel="Resolution note"
          reasonPlaceholder="Describe what action was taken"
          isSubmitting={updateStatus.isPending}
          onConfirm={(resolution) =>
            updateStatus.mutate({
              messageId: action.message._id,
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
