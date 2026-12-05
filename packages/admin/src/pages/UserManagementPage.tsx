import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../store/authStore';
import { AdminCard } from '../components/ui/AdminCard';
import { StatusBadge, statusTone } from '../components/ui/StatusBadge';
import { Pagination } from '../components/ui/Pagination';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { displayUser, formatDate, getErrorMessage } from '../lib/format';
import type {
  AdminRole,
  AdminUserRow,
  ApiResponse,
  PaginationMeta,
  UserStatusFilter,
} from '../types';

interface UsersResponse {
  users: AdminUserRow[];
  meta?: PaginationMeta;
}

type PendingAction =
  | { type: 'suspend'; user: AdminUserRow }
  | { type: 'reinstate'; user: AdminUserRow }
  | { type: 'role'; user: AdminUserRow; role: AdminRole }
  | null;

export const UserManagementPage = () => {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [role, setRole] = useState<'all' | AdminRole>('all');
  const [status, setStatus] = useState<UserStatusFilter>('all');
  const [page, setPage] = useState(1);
  const [action, setAction] = useState<PendingAction>(null);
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
  }, [role, status]);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-users', page, debouncedSearch, role, status],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<AdminUserRow[]>>('/admin/users', {
        params: {
          page,
          limit: 10,
          search: debouncedSearch || undefined,
          role: role === 'all' ? undefined : role,
          status: status === 'all' ? undefined : status,
        },
      });
      return { users: data.data, meta: data.meta } as UsersResponse;
    },
  });

  const mutation = useMutation({
    mutationFn: async ({
      userId,
      isSuspended,
      reason,
    }: {
      userId: string;
      isSuspended: boolean;
      reason?: string;
    }) => {
      await api.patch(`/admin/users/${userId}/status`, { isSuspended, reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      closeAction();
    },
    onError: (err) => setActionError(getErrorMessage(err, 'Action failed.')),
  });

  const roleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: AdminRole }) => {
      await api.patch(`/admin/users/${userId}/role`, { role });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      closeAction();
    },
    onError: (err) => setActionError(getErrorMessage(err, 'Action failed.')),
  });

  const closeAction = () => {
    setAction(null);
    setActionError('');
  };

  const isSelf = (user: AdminUserRow) => user._id === currentUser?._id;

  const statusLabel = (user: AdminUserRow) =>
    !user.isActive ? 'inactive' : user.isSuspended ? 'suspended' : 'active';

  const modal = useMemo(() => {
    if (!action) return null;

    if (action.type === 'role') {
      const demoting = action.role === 'user';
      return (
        <ConfirmModal
          open
          title={demoting ? 'Remove admin access?' : 'Grant admin access?'}
          description={`${displayUser(action.user)} will be ${
            demoting ? 'demoted to a regular user' : 'promoted to administrator'
          }. Their sessions will be revoked and they must sign in again.`}
          confirmLabel={demoting ? 'Demote' : 'Promote'}
          tone={demoting ? 'danger' : 'primary'}
          isSubmitting={roleMutation.isPending}
          onConfirm={() =>
            roleMutation.mutate({ userId: action.user._id, role: action.role })
          }
          onCancel={closeAction}
        />
      );
    }

    const suspending = action.type === 'suspend';
    return (
      <ConfirmModal
        open
        title={suspending ? 'Suspend user?' : 'Reinstate user?'}
        description={
          suspending
            ? `${displayUser(action.user)} will be signed out and blocked from logging in.`
            : `${displayUser(action.user)} will regain access.`
        }
        confirmLabel={suspending ? 'Suspend' : 'Reinstate'}
        tone={suspending ? 'danger' : 'primary'}
        requireReason={suspending}
        reasonLabel="Suspension reason"
        isSubmitting={mutation.isPending}
        onConfirm={(reason) =>
          mutation.mutate({
            userId: action.user._id,
            isSuspended: suspending,
            reason: suspending ? reason : undefined,
          })
        }
        onCancel={closeAction}
      />
    );
  }, [action, mutation.isPending, roleMutation.isPending, currentUser?._id]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            User Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {data?.meta?.total ?? 0} users
          </p>
        </div>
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
            placeholder="Search name, email or username"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <select
          value={role}
          onChange={(event) => setRole(event.target.value as 'all' | AdminRole)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value="all">All roles</option>
          <option value="user">Users</option>
          <option value="admin">Admins</option>
        </select>

        <select
          value={status}
          onChange={(event) => setStatus(event.target.value as UserStatusFilter)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="inactive">Inactive</option>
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
                <th className="px-6 py-4 font-medium">User</th>
                <th className="px-6 py-4 font-medium">Role</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Joined</th>
                <th className="px-6 py-4 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {isLoading && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-sm text-slate-500">
                    Loading users…
                  </td>
                </tr>
              )}

              {isError && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-sm text-red-600">
                    {getErrorMessage(error, 'Unable to load users.')}
                  </td>
                </tr>
              )}

              {!isLoading && !isError && data?.users.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-sm text-slate-500">
                    No users match your filters.
                  </td>
                </tr>
              )}

              {data?.users.map((user) => {
                const label = statusLabel(user);
                return (
                  <tr key={user._id} className="text-sm">
                    <td className="px-6 py-4">
                      <p className="font-medium text-slate-900 dark:text-white">
                        {displayUser(user)}
                        {isSelf(user) && (
                          <span className="ml-2 text-xs text-sky-600 dark:text-sky-400">
                            (you)
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {user.email}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge label={user.role} tone={statusTone(user.role)} />
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge label={label} tone={statusTone(label)} />
                      {user.isSuspended && user.suspendedReason && (
                        <p className="mt-1 max-w-[200px] text-xs text-slate-400">
                          {user.suspendedReason}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={isSelf(user)}
                          onClick={() =>
                            setAction({
                              type: user.isSuspended ? 'reinstate' : 'suspend',
                              user,
                            })
                          }
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          {user.isSuspended ? 'Reinstate' : 'Suspend'}
                        </button>
                        <button
                          type="button"
                          disabled={isSelf(user)}
                          onClick={() =>
                            setAction({
                              type: 'role',
                              user,
                              role: user.role === 'admin' ? 'user' : 'admin',
                            })
                          }
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          {user.role === 'admin' ? 'Demote' : 'Make admin'}
                        </button>
                      </div>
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

      {modal}
    </div>
  );
};
