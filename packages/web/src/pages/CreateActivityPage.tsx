import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ImagePlus, RefreshCw, X } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import {
  useActivity,
  useCategories,
  useCreateActivity,
  useUpdateActivity,
} from '../hooks/useActivities';
import { getErrorMessage } from '../hooks/useProfile';
import { resolveAssetUrl } from '../lib/api';
import { useAuth } from '../store/authStore';
import type { Activity } from '../types';

const activitySchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  category: z.string().min(1, 'Category is required'),
  subcategory: z.string().optional(),
  date: z.string().min(1, 'Date is required'),
  startTime: z.string().min(1, 'Start time is required'),
  city: z.string().min(1, 'City is required'),
  locality: z.string().min(1, 'Locality is required'),
  maxParticipants: z.number().min(2, 'Minimum 2 participants required'),
  participationType: z.enum(['open', 'approval', 'invite']),
});

type ActivityFormData = z.infer<typeof activitySchema>;

const selectClass =
  'w-full px-4 py-2.5 bg-[var(--card)] border border-[var(--border)] rounded-lg text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]';

/** Shared form for creating an activity and for an organizer editing one. */
export const CreateActivityPage = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const isEditMode = !!id;
  const createMutation = useCreateActivity();
  const updateMutation = useUpdateActivity();
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: activityData, isLoading: activityLoading } = useActivity(id ?? '');
  const activity = activityData?.data as Activity | undefined;
  const organizerId = (activity?.organizer as any)?._id ?? activity?.organizer;
  const isOrganizer = !isEditMode || !!organizerId && organizerId === user?._id;

  const {
    data: categories = [],
    isLoading: categoriesLoading,
    isError: categoriesError,
    refetch: refetchCategories,
  } = useCategories();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ActivityFormData>({
    resolver: zodResolver(activitySchema),
    defaultValues: {
      participationType: 'open',
      maxParticipants: 5,
      subcategory: '',
    },
  });

  const selectedCategoryId = watch('category');
  const selectedCategory = categories.find((category) => category._id === selectedCategoryId);
  const knownCategoryRef = useRef<string | undefined>(undefined);

  // Prefill the form when editing an existing activity.
  useEffect(() => {
    if (!isEditMode || !activity) return;
    const categoryId =
      typeof activity.category === 'object' ? activity.category._id : activity.category;
    knownCategoryRef.current = categoryId;
    reset({
      title: activity.title,
      description: activity.description,
      category: categoryId ?? '',
      subcategory: activity.subcategory ?? '',
      date: activity.date ? new Date(activity.date).toISOString().slice(0, 10) : '',
      startTime: activity.startTime,
      city: activity.city,
      locality: activity.locality,
      maxParticipants: activity.maxParticipants,
      participationType: activity.participationType,
    });
  }, [activity, isEditMode, reset]);

  // Only clear the subcategory when the user actually changes category.
  useEffect(() => {
    if (knownCategoryRef.current === selectedCategoryId) return;
    knownCategoryRef.current = selectedCategoryId;
    setValue('subcategory', '');
  }, [selectedCategoryId, setValue]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setImageFile(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  };

  const onSubmit = (data: ActivityFormData) => {
    setError(null);
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        formData.append(key, String(value));
      }
    });
    if (imageFile) formData.append('image', imageFile);

    if (isEditMode && id) {
      updateMutation.mutate(
        { id, data: formData },
        {
          onSuccess: () => navigate(`/activities/${id}`),
          onError: (mutationError) =>
            setError(getErrorMessage(mutationError, 'Could not update the activity.')),
        }
      );
      return;
    }

    createMutation.mutate(formData, {
      onSuccess: () => navigate('/activities'),
      onError: (mutationError) =>
        setError(getErrorMessage(mutationError, 'Could not create the activity.')),
    });
  };

  if (isEditMode && activityLoading) {
    return (
      <div className="max-w-3xl mx-auto animate-pulse space-y-4">
        <div className="h-8 w-48 rounded bg-[var(--border)]" />
        <div className="h-96 rounded-lg bg-[var(--border)]" />
      </div>
    );
  }

  if (isEditMode && !activity) {
    return (
      <div className="max-w-3xl mx-auto text-center py-16 space-y-4">
        <h1 className="text-2xl font-bold text-[var(--text)]">Activity not found</h1>
        <p className="text-[var(--text-secondary)]">This activity may have been removed.</p>
        <Button variant="outline" leftIcon={<ArrowLeft size={16} />} onClick={() => navigate(-1)}>
          Go back
        </Button>
      </div>
    );
  }

  if (!isOrganizer) {
    return (
      <div className="max-w-3xl mx-auto text-center py-16 space-y-4">
        <h1 className="text-2xl font-bold text-[var(--text)]">Not allowed</h1>
        <p className="text-[var(--text-secondary)]">Only the organizer can edit this activity.</p>
        <Button variant="outline" leftIcon={<ArrowLeft size={16} />} onClick={() => navigate(-1)}>
          Go back
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[var(--text)]">
          {isEditMode ? 'Edit Activity' : 'Create Activity'}
        </h1>
        <p className="text-[var(--text-secondary)] mt-2">
          {isEditMode
            ? 'Update the details of your activity.'
            : "Share what you'd like to do and find people to join you"}
        </p>
      </div>

      <Card padding="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {error && (
            <div className="rounded-lg border border-red-300 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-sm text-red-700 dark:text-red-400">
              {error}
            </div>
          )}

          <Input
            label="Activity Title"
            placeholder="e.g., Morning Run in Jubilee Hills"
            error={errors.title?.message}
            {...register('title')}
          />

          <div>
            <label className="block text-sm font-medium text-[var(--text)] mb-1.5">
              Description
            </label>
            <textarea
              className="w-full px-4 py-2.5 bg-[var(--card)] border border-[var(--border)] rounded-lg text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent resize-none"
              rows={4}
              placeholder="Tell people what your activity is about..."
              {...register('description')}
            />
            {errors.description && (
              <p className="mt-1.5 text-sm text-[var(--error)]">{errors.description.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text)] mb-1.5">
              Category
            </label>
            <select className={selectClass} {...register('category')}>
              <option value="">
                {categoriesLoading ? 'Loading categories…' : 'Select a category'}
              </option>
              {categories.map((category) => (
                <option key={category._id} value={category._id}>
                  {category.name}
                </option>
              ))}
            </select>
            {categoriesError && (
              <div className="mt-1.5 flex items-center gap-2 text-sm text-[var(--error)]">
                <span>Couldn't load categories.</span>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 underline hover:no-underline"
                  onClick={() => refetchCategories()}
                >
                  <RefreshCw size={14} /> Retry
                </button>
              </div>
            )}
            {errors.category && !categoriesError && (
              <p className="mt-1.5 text-sm text-[var(--error)]">{errors.category.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text)] mb-1.5">
              Subcategory (optional)
            </label>
            <select className={selectClass} {...register('subcategory')} disabled={!selectedCategory}>
              <option value="">
                {selectedCategory ? 'Select a subcategory' : 'Choose a category first'}
              </option>
              {(selectedCategory?.subcategories ?? []).map((subcategory) => (
                <option key={subcategory.slug} value={subcategory.slug}>
                  {subcategory.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text)] mb-1.5">
              Activity Image (optional)
            </label>
            <div className="flex flex-wrap items-center gap-4">
              <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--accent)] transition-colors">
                <ImagePlus size={18} />
                {imageFile ? 'Change image' : 'Choose image'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleImageChange}
                />
              </label>
              {(previewUrl || (isEditMode && activity?.image)) && (
                <div className="relative">
                  <img
                    src={previewUrl ?? resolveAssetUrl(activity?.image)}
                    alt="Activity preview"
                    className="h-20 w-32 rounded-lg object-cover"
                  />
                  {previewUrl && (
                    <button
                      type="button"
                      aria-label="Remove image"
                      onClick={() => { setImageFile(null); setPreviewUrl(null); }}
                      className="absolute -right-2 -top-2 rounded-full border border-[var(--border)] bg-[var(--card)] p-1 text-[var(--text-secondary)] hover:text-[var(--text)]"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              )}
              <span className="text-xs text-[var(--text-secondary)]">
                JPEG, PNG or WebP · max 5MB · stored in MongoDB
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Date"
              type="date"
              error={errors.date?.message}
              {...register('date')}
            />
            <Input
              label="Start Time"
              type="time"
              error={errors.startTime?.message}
              {...register('startTime')}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="City"
              placeholder="e.g., Hyderabad"
              error={errors.city?.message}
              {...register('city')}
            />
            <Input
              label="Locality"
              placeholder="e.g., Banjara Hills"
              error={errors.locality?.message}
              {...register('locality')}
            />
          </div>

          <Input
            label="Maximum Participants"
            type="number"
            min="2"
            error={errors.maxParticipants?.message}
            {...register('maxParticipants', { valueAsNumber: true })}
          />

          <div>
            <label className="block text-sm font-medium text-[var(--text)] mb-1.5">
              Participation Type
            </label>
            <select className={selectClass} {...register('participationType')}>
              <option value="open">Open - Anyone can join</option>
              <option value="approval">Approval Required</option>
              <option value="invite">Invite Only</option>
            </select>
          </div>

          <div className="flex gap-4">
            <Button
              type="submit"
              fullWidth
              loading={createMutation.isPending || updateMutation.isPending}
            >
              {isEditMode ? 'Save Changes' : 'Create Activity'}
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate(-1)}>
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};
