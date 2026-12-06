import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Power } from 'lucide-react';
import api from '../lib/api';
import { AdminCard } from '../components/ui/AdminCard';
import { StatusBadge, statusTone } from '../components/ui/StatusBadge';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { getErrorMessage } from '../lib/format';
import type { AdminCategory, ApiResponse } from '../types';

interface CategoryFormState {
  name: string;
  slug: string;
  description: string;
  icon: string;
  sortOrder: number;
}

const emptyForm: CategoryFormState = {
  name: '',
  slug: '',
  description: '',
  icon: 'Tag',
  sortOrder: 0,
};

const slugify = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const CategoryManagementPage = () => {
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [form, setForm] = useState<CategoryFormState>(emptyForm);
  const [slugTouched, setSlugTouched] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AdminCategory | null>(null);
  const [deleteError, setDeleteError] = useState('');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<AdminCategory[]>>('/admin/categories');
      return data.data;
    },
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
  };

  const createMutation = useMutation({
    mutationFn: async (payload: CategoryFormState) => {
      await api.post('/categories', payload);
    },
    onSuccess: () => {
      invalidate();
      closeForm();
    },
    onError: (err) => setFormError(getErrorMessage(err, 'Unable to create category.')),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: CategoryFormState }) => {
      await api.put(`/categories/${id}`, payload);
    },
    onSuccess: () => {
      invalidate();
      closeForm();
    },
    onError: (err) => setFormError(getErrorMessage(err, 'Unable to update category.')),
  });

  const toggleMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.patch(`/categories/${id}/toggle`);
    },
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/categories/${id}`);
    },
    onSuccess: () => {
      invalidate();
      setDeleteTarget(null);
      setDeleteError('');
    },
    onError: (err) => setDeleteError(getErrorMessage(err, 'Unable to delete category.')),
  });

  useEffect(() => {
    if (!formOpen) {
      setForm(emptyForm);
      setEditing(null);
      setSlugTouched(false);
      setFormError('');
    }
  }, [formOpen]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(true);
  };

  const openEdit = (category: AdminCategory) => {
    setEditing(category);
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description || '',
      icon: category.icon,
      sortOrder: category.sortOrder,
    });
    setSlugTouched(true);
    setFormOpen(true);
  };

  const closeForm = () => setFormOpen(false);

  const submitForm = () => {
    setFormError('');
    if (!form.name.trim() || !form.slug.trim()) {
      setFormError('Name and slug are required.');
      return;
    }
    if (editing) {
      updateMutation.mutate({ id: editing._id, payload: form });
    } else {
      createMutation.mutate(form);
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Categories</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {data?.length ?? 0} categories · manage what organisers can create
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-600"
        >
          <Plus size={16} /> Add Category
        </button>
      </div>

      {isLoading && (
        <AdminCard>
          <p className="text-sm text-slate-500">Loading categories…</p>
        </AdminCard>
      )}

      {isError && (
        <AdminCard>
          <p className="text-sm text-red-600">
            {getErrorMessage(error, 'Unable to load categories.')}
          </p>
        </AdminCard>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data?.map((category) => (
          <AdminCard key={category._id} className="flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">
                    {category.name}
                  </h3>
                  <p className="text-xs text-slate-400">{category.slug}</p>
                </div>
                <StatusBadge
                  label={category.isActive ? 'active' : 'inactive'}
                  tone={statusTone(category.isActive ? 'active' : 'inactive')}
                />
              </div>
              {category.description && (
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  {category.description}
                </p>
              )}
              <p className="mt-3 text-xs text-slate-400">
                {category.activityCount} activities · {category.subcategories.length}{' '}
                subcategories
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => toggleMutation.mutate(category._id)}
                disabled={toggleMutation.isPending}
                className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 disabled:opacity-50 dark:text-slate-400 dark:hover:text-white"
              >
                <Power size={14} /> {category.isActive ? 'Deactivate' : 'Activate'}
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(category)}
                  className="rounded-lg border border-slate-300 p-1.5 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                  title="Edit"
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(category)}
                  disabled={category.activityCount > 0}
                  className="rounded-lg border border-slate-300 p-1.5 text-red-500 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:hover:bg-red-900/20"
                  title={
                    category.activityCount > 0
                      ? 'Cannot delete a category that has activities — deactivate it instead'
                      : 'Delete'
                  }
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </AdminCard>
        ))}
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              {editing ? 'Edit category' : 'Add category'}
            </h3>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Name
                </label>
                <input
                  value={form.name}
                  onChange={(event) => {
                    const name = event.target.value;
                    setForm((prev) => ({
                      ...prev,
                      name,
                      slug: slugTouched ? prev.slug : slugify(name),
                    }));
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Slug
                </label>
                <input
                  value={form.slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    setForm((prev) => ({ ...prev, slug: event.target.value }));
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, description: event.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Icon
                  </label>
                  <input
                    value={form.icon}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, icon: event.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Sort order
                  </label>
                  <input
                    type="number"
                    value={form.sortOrder}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        sortOrder: Number(event.target.value) || 0,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              {formError && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                  {formError}
                </p>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeForm}
                disabled={isSaving}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitForm}
                disabled={isSaving}
                className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-600 disabled:opacity-60"
              >
                {isSaving ? 'Saving…' : editing ? 'Save changes' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <ConfirmModal
          open
          title="Delete category?"
          description={
            deleteTarget.activityCount > 0
              ? `"${deleteTarget.name}" has ${deleteTarget.activityCount} activities and cannot be deleted. Deactivate it instead.`
              : `"${deleteTarget.name}" will be permanently removed.`
          }
          confirmLabel="Delete"
          tone="danger"
          isSubmitting={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
          onCancel={() => {
            setDeleteTarget(null);
            setDeleteError('');
          }}
        />
      )}

      {deleteError && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
          {deleteError}
        </p>
      )}
    </div>
  );
};
