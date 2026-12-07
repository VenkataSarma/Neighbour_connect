import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import type { StackScreenProps } from '@react-navigation/stack';
import { ImagePlus, RefreshCw, X } from 'lucide-react-native';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Chip } from '../components/ui/Controls';
import { Input } from '../components/ui/Input';
import { Screen } from '../components/ui/Screen';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { ErrorState, LoadingState } from '../components/ui/States';
import { useActivity, useCategories, useCreateActivity, useUpdateActivity } from '../hooks/useActivities';
import { resolveAssetUrl } from '../lib/api';
import { getErrorMessage } from '../lib/errors';
import { toDateInput } from '../lib/format';
import { appendImageToFormData, pickImage, type PickedImage } from '../lib/media';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../store/authStore';
import type { Activity } from '../types';

type CreateProps = StackScreenProps<RootStackParamList, 'CreateActivity'>;
type EditProps = StackScreenProps<RootStackParamList, 'EditActivity'>;

const PARTICIPATION_OPTIONS: { value: Activity['participationType']; label: string; hint: string }[] = [
  { value: 'open', label: 'Open', hint: 'Anyone can join instantly.' },
  { value: 'approval', label: 'Approval', hint: 'You approve every join request.' },
  { value: 'invite', label: 'Invite only', hint: 'People join only when invited.' },
];

const VISIBILITY_OPTIONS: { value: Activity['visibility']; label: string }[] = [
  { value: 'public', label: 'Public' },
  { value: 'restricted', label: 'Restricted' },
];

interface FormState {
  title: string;
  description: string;
  category: string;
  subcategory: string;
  date: string;
  startTime: string;
  endTime: string;
  city: string;
  locality: string;
  venue: string;
  meetingPoint: string;
  additionalInfo: string;
  maxParticipants: string;
  participationType: Activity['participationType'];
  visibility: Activity['visibility'];
  tags: string;
}

const emptyForm: FormState = {
  title: '',
  description: '',
  category: '',
  subcategory: '',
  date: '',
  startTime: '',
  endTime: '',
  city: '',
  locality: '',
  venue: '',
  meetingPoint: '',
  additionalInfo: '',
  maxParticipants: '5',
  participationType: 'open',
  visibility: 'public',
  tags: '',
};

const buildForm = (activity: Activity): FormState => ({
  title: activity.title ?? '',
  description: activity.description ?? '',
  category:
    typeof activity.category === 'object' ? activity.category._id : activity.category ?? '',
  subcategory: activity.subcategory ?? '',
  date: toDateInput(activity.date),
  startTime: activity.startTime ?? '',
  endTime: activity.endTime ?? '',
  city: activity.city ?? '',
  locality: activity.locality ?? '',
  venue: activity.venue ?? '',
  meetingPoint: activity.meetingPoint ?? '',
  additionalInfo: activity.additionalInfo ?? '',
  maxParticipants: String(activity.maxParticipants ?? 5),
  participationType: activity.participationType ?? 'open',
  visibility: activity.visibility ?? 'public',
  tags: (activity.tags ?? []).join(', '),
});

const splitList = (value: string): string[] =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const ActivityForm = ({
  activityId,
  onDone,
}: {
  activityId?: string;
  onDone: () => void;
}) => {
  const { user } = useAuth();
  const isEdit = !!activityId;
  const activityQuery = useActivity(activityId);
  const andCategories = useCategories();
  const createMutation = useCreateActivity();
  const updateMutation = useUpdateActivity();

  const [form, setForm] = useState<FormState>(emptyForm);
  const [image, setImage] = useState<PickedImage | null>(null);
  const [prefilled, setPrefilled] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const activity = activityQuery.data?.data;
  const categories = andCategories.data ?? [];
  const selectedCategory = useMemo(
    () => categories.find((category) => category._id === form.category),
    [categories, form.category]
  );

  useEffect(() => {
    if (!isEdit || !activity || prefilled) return;
    setForm(buildForm(activity));
    setPrefilled(true);
  }, [activity, isEdit, prefilled]);

  const organizerId =
    activity && typeof activity.organizer === 'object' ? activity.organizer._id : undefined;
  const isOrganizer = !isEdit || (!!organizerId && organizerId === user?._id);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key as string]) return current;
      const next = { ...current };
      delete next[key as string];
      return next;
    });
  };

  const chooseImage = async () => {
    const picked = await pickImage([16, 9]);
    if (picked) setImage(picked);
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (form.title.trim().length < 3) next.title = 'Title must be at least 3 characters.';
    if (form.title.trim().length > 100) next.title = 'Title must be 100 characters or fewer.';
    if (form.description.trim().length < 10)
      next.description = 'Description must be at least 10 characters.';
    if (form.description.trim().length > 1000)
      next.description = 'Description must be 1000 characters or fewer.';
    if (!form.category) next.category = 'Choose a category.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) next.date = 'Use the format YYYY-MM-DD.';
    if (!/^\d{2}:\d{2}$/.test(form.startTime)) next.startTime = 'Use the format HH:MM.';
    if (form.endTime && !/^\d{2}:\d{2}$/.test(form.endTime))
      next.endTime = 'Use the format HH:MM.';
    if (!form.city.trim()) next.city = 'City is required.';
    if (!form.locality.trim()) next.locality = 'Locality is required.';
    const max = Number(form.maxParticipants);
    if (!Number.isInteger(max) || max < 2) next.maxParticipants = 'At least 2 participants.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = () => {
    setFeedback(null);
    if (!validate()) return;

    const payload = new FormData();
    const fields: Record<string, string> = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      date: form.date,
      startTime: form.startTime,
      city: form.city.trim(),
      locality: form.locality.trim(),
      maxParticipants: form.maxParticipants,
      participationType: form.participationType,
      visibility: form.visibility,
    };
    if (form.subcategory) fields.subcategory = form.subcategory;
    if (form.endTime) fields.endTime = form.endTime;
    if (form.venue.trim()) fields.venue = form.venue.trim();
    if (form.meetingPoint.trim()) fields.meetingPoint = form.meetingPoint.trim();
    if (form.additionalInfo.trim()) fields.additionalInfo = form.additionalInfo.trim();
    const tags = splitList(form.tags);
    tags.forEach((tag) => payload.append('tags', tag));

    Object.entries(fields).forEach(([key, value]) => payload.append(key, value));
    if (image) appendImageToFormData(payload, 'image', image);

    if (isEdit && activityId) {
      updateMutation.mutate(
        { id: activityId, data: payload },
        {
          onSuccess: onDone,
          onError: (error) =>
            setFeedback(getErrorMessage(error, 'Could not update the activity.')),
        }
      );
      return;
    }

    createMutation.mutate(payload, {
      onSuccess: onDone,
      onError: (error) => setFeedback(getErrorMessage(error, 'Could not create the activity.')),
    });
  };

  if (isEdit && activityQuery.isLoading) {
    return <LoadingState label="Loading activity…" />;
  }

  if (isEdit && (activityQuery.isError || !activity)) {
    return (
      <ErrorState
        message="This activity may have been removed or is unavailable."
        onRetry={() => void activityQuery.refetch()}
      />
    );
  }

  if (!isOrganizer) {
    return (
      <ErrorState message="Only the organizer can edit this activity." onRetry={onDone} />
    );
  }

  const busy = createMutation.isPending || updateMutation.isPending;
  const preview = image?.uri ?? (isEdit ? resolveAssetUrl(activity?.image) : undefined);

  return (
    <>
      {feedback ? (
        <View className="rounded-xl px-4 py-3 mb-4 border bg-red-50 border-red-200">
          <Text className="text-sm text-red-700">{feedback}</Text>
        </View>
      ) : null}

      <Card className="mb-4">
        <Input
          label="Activity title"
          placeholder="e.g., Morning run in Jubilee Hills"
          value={form.title}
          onChangeText={(value) => setField('title', value)}
          error={errors.title}
          maxLength={100}
        />
        <Input
          label="Description"
          placeholder="Tell people what your activity is about…"
          value={form.description}
          onChangeText={(value) => setField('description', value)}
          error={errors.description}
          multiline
          maxLength={1000}
        />

        <Text className="text-sm font-semibold text-slate-700 mb-1.5">Category</Text>
        {andCategories.isError ? (
          <View className="flex-row items-center mb-4">
            <Text className="text-sm text-red-500 mr-2">Could not load categories.</Text>
            <Pressable onPress={() => void andCategories.refetch()} className="flex-row items-center">
              <RefreshCw size={13} color="#0284c7" />
              <Text className="text-sm text-sky-600 ml-1">Retry</Text>
            </Pressable>
          </View>
        ) : (
          <View className="flex-row flex-wrap mb-2">
            {categories.map((category) => (
              <Chip
                key={category._id}
                label={category.name}
                selected={form.category === category._id}
                onPress={() => {
                  setField('category', category._id);
                  setField('subcategory', '');
                }}
              />
            ))}
          </View>
        )}
        {errors.category ? (
          <Text className="text-xs text-red-500 mb-3">{errors.category}</Text>
        ) : null}

        {selectedCategory?.subcategories?.length ? (
          <>
            <Text className="text-sm font-semibold text-slate-700 mb-1.5 mt-2">
              Subcategory (optional)
            </Text>
            <View className="flex-row flex-wrap mb-2">
              {selectedCategory.subcategories
                .filter((sub) => sub.isActive !== false)
                .map((sub) => (
                  <Chip
                    key={sub.slug}
                    label={sub.name}
                    selected={form.subcategory === sub.slug}
                    onPress={() =>
                      setField('subcategory', form.subcategory === sub.slug ? '' : sub.slug)
                    }
                  />
                ))}
            </View>
          </>
        ) : null}

        <Text className="text-sm font-semibold text-slate-700 mb-1.5 mt-2">
          Activity image (optional)
        </Text>
        <View className="flex-row items-center mb-4">
          <Pressable
            onPress={() => void chooseImage()}
            className="flex-row items-center px-4 py-2.5 rounded-xl border border-slate-200 bg-white"
          >
            <ImagePlus size={17} color="#475569" />
            <Text className="text-sm text-slate-600 ml-2">
              {image ? 'Change image' : 'Choose image'}
            </Text>
          </Pressable>
          {preview ? (
            <View className="ml-3">
              <Image source={{ uri: preview }} style={{ width: 96, height: 60, borderRadius: 8 }} />
              {image ? (
                <Pressable
                  onPress={() => setImage(null)}
                  hitSlop={6}
                  className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-white border border-slate-300 items-center justify-center"
                >
                  <X size={13} color="#475569" />
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
        <Text className="text-xs text-slate-500 mb-4">
          JPEG, PNG or WebP · max 5 MB · stored in MongoDB.
        </Text>

        <View className="flex-row -mx-1">
          <View className="flex-1 px-1">
            <Input
              label="Date"
              placeholder="YYYY-MM-DD"
              value={form.date}
              onChangeText={(value) => setField('date', value)}
              error={errors.date}
              keyboardType="numbers-and-punctuation"
            />
          </View>
          <View className="flex-1 px-1">
            <Input
              label="Start time"
              placeholder="HH:MM"
              value={form.startTime}
              onChangeText={(value) => setField('startTime', value)}
              error={errors.startTime}
              keyboardType="numbers-and-punctuation"
            />
          </View>
        </View>

        <Input
          label="End time (optional)"
          placeholder="HH:MM"
          value={form.endTime}
          onChangeText={(value) => setField('endTime', value)}
          error={errors.endTime}
          keyboardType="numbers-and-punctuation"
        />

        <View className="flex-row -mx-1">
          <View className="flex-1 px-1">
            <Input
              label="City"
              placeholder="e.g., Hyderabad"
              value={form.city}
              onChangeText={(value) => setField('city', value)}
              error={errors.city}
            />
          </View>
          <View className="flex-1 px-1">
            <Input
              label="Locality"
              placeholder="e.g., Banjara Hills"
              value={form.locality}
              onChangeText={(value) => setField('locality', value)}
              error={errors.locality}
            />
          </View>
        </View>

        <Input
          label="Venue (optional)"
          placeholder="Exact venue name"
          value={form.venue}
          onChangeText={(value) => setField('venue', value)}
        />
        <Input
          label="Meeting point (optional)"
          placeholder="Where should people gather?"
          value={form.meetingPoint}
          onChangeText={(value) => setField('meetingPoint', value)}
        />
        <Input
          label="Tags (optional)"
          placeholder="Comma separated, e.g. beginner, outdoors"
          value={form.tags}
          onChangeText={(value) => setField('tags', value)}
          hint="Separate tags with commas."
        />
        <Input
          label="Additional information (optional)"
          placeholder="Anything else participants should know?"
          value={form.additionalInfo}
          onChangeText={(value) => setField('additionalInfo', value)}
          multiline
          maxLength={500}
        />

        <Input
          label="Maximum participants"
          placeholder="5"
          value={form.maxParticipants}
          onChangeText={(value) => setField('maxParticipants', value.replace(/[^0-9]/g, ''))}
          error={errors.maxParticipants}
          keyboardType="number-pad"
        />

        <Text className="text-sm font-semibold text-slate-700 mb-1.5">Participation type</Text>
        <View className="flex-row flex-wrap mb-1">
          {PARTICIPATION_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={form.participationType === option.value}
              onPress={() => setField('participationType', option.value)}
            />
          ))}
        </View>
        <Text className="text-xs text-slate-500 mb-4">
          {PARTICIPATION_OPTIONS.find((option) => option.value === form.participationType)?.hint}
        </Text>

        <Text className="text-sm font-semibold text-slate-700 mb-1.5">Visibility</Text>
        <View className="flex-row flex-wrap mb-4">
          {VISIBILITY_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={form.visibility === option.value}
              onPress={() => setField('visibility', option.value)}
            />
          ))}
        </View>

        <Button
          title={isEdit ? 'Save changes' : 'Create activity'}
          onPress={handleSubmit}
          loading={busy}
          fullWidth
        />
        <Button
          title="Cancel"
          variant="ghost"
          onPress={onDone}
          disabled={busy}
          fullWidth
          className="mt-2"
        />
      </Card>
    </>
  );
};

export const CreateActivityPage = ({ navigation }: CreateProps) => {
  return (
    <Screen scroll>
      <ScreenHeader title="Create activity" subtitle="Bring your neighbourhood together" />
      <ActivityForm onDone={() => navigation.goBack()} />
    </Screen>
  );
};

export const EditActivityPage = ({ route, navigation }: EditProps) => {
  return (
    <Screen scroll>
      <ScreenHeader title="Edit activity" subtitle="Update the details of your activity" />
      <ActivityForm activityId={route.params.id} onDone={() => navigation.goBack()} />
    </Screen>
  );
};
