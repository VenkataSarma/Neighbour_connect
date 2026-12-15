import React, { useEffect, useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import type { StackScreenProps } from '@react-navigation/stack';
import { Camera, LocateFixed, MapPin } from 'lucide-react-native';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Chip } from '../components/ui/Controls';
import { Input } from '../components/ui/Input';
import { LocationSearch } from '../components/ui/LocationSearch';
import { Screen } from '../components/ui/Screen';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { ErrorState, LoadingState } from '../components/ui/States';
import {
  useMyProfile,
  useUpdateLocation,
  useUpdateProfile,
  useUpdateProfilePhoto,
} from '../hooks/useProfile';
import { getErrorMessage } from '../lib/errors';
import { splitList, toDateInput } from '../lib/format';
import { getCurrentLocation } from '../lib/location';
import { pickImage } from '../lib/media';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../store/authStore';
import type { Profile, UserProfile } from '../types';

type Props = StackScreenProps<RootStackParamList, 'EditProfile'>;

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const TIMES = ['morning', 'afternoon', 'evening', 'night'];

const DEFAULT_AVAILABILITY: Record<string, boolean> = {
  monday: false,
  tuesday: false,
  wednesday: false,
  thursday: false,
  friday: false,
  saturday: false,
  sunday: false,
  morning: false,
  afternoon: false,
  evening: true,
  night: false,
};

const VISIBILITY_OPTIONS: { value: UserProfile['profileVisibility']; label: string; hint: string }[] =
  [
    { value: 'public', label: 'Public', hint: 'Anyone can view your full profile.' },
    { value: 'connections', label: 'Connections', hint: 'Only your connections see your details.' },
    { value: 'private', label: 'Private', hint: 'Only you can see your full profile.' },
  ];

interface FormState {
  fullName: string;
  username: string;
  bio: string;
  occupation: string;
  dateOfBirth: string;
  city: string;
  locality: string;
  longitude: string;
  latitude: string;
  interests: string;
  hobbies: string;
  skills: string;
  languages: string;
  preferredCategories: string;
  isDiscoverable: boolean;
  profileVisibility: UserProfile['profileVisibility'];
  availability: Record<string, boolean>;
}

const buildForm = (profile: Profile): FormState => ({
  fullName: profile.user?.fullName ?? '',
  username: profile.user?.username ?? '',
  bio: profile.bio ?? '',
  occupation: profile.occupation ?? '',
  dateOfBirth: toDateInput(profile.dateOfBirth),
  city: profile.city ?? '',
  locality: profile.locality ?? '',
  longitude: String(profile.location?.coordinates?.[0] ?? 78.4867),
  latitude: String(profile.location?.coordinates?.[1] ?? 17.385),
  interests: (profile.interests ?? []).join(', '),
  hobbies: (profile.hobbies ?? []).join(', '),
  skills: (profile.skills ?? []).join(', '),
  languages: (profile.languages ?? []).join(', '),
  preferredCategories: (profile.preferredCategories ?? []).join(', '),
  isDiscoverable: profile.isDiscoverable ?? true,
  profileVisibility: profile.profileVisibility ?? 'public',
  availability: { ...DEFAULT_AVAILABILITY, ...(profile.availability ?? {}) },
});

const ToggleRow = ({
  title,
  description,
  value,
  onValueChange,
}: {
  title: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) => (
  <View className="flex-row items-center justify-between py-3 border-b border-slate-100 last:border-0">
    <View className="flex-1 pr-3">
      <Text className="text-sm font-semibold text-slate-900">{title}</Text>
      {description ? <Text className="text-xs text-slate-500 mt-0.5">{description}</Text> : null}
    </View>
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: '#cbd5e1', true: '#7dd3fc' }}
      thumbColor={value ? '#0284c7' : '#f1f5f9'}
    />
  </View>
);

export const EditProfilePage = ({ navigation }: Props) => {
  const { user, updateUser } = useAuth();
  const profileQuery = useMyProfile();
  const updateMutation = useUpdateProfile();
  const locationMutation = useUpdateLocation();
  const photoMutation = useUpdateProfilePhoto();

  const [form, setForm] = useState<FormState | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [locating, setLocating] = useState(false);

  const profile = profileQuery.data;

  useEffect(() => {
    if (profile && !form) setForm(buildForm(profile));
  }, [profile, form]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => (current ? { ...current, [key]: value } : current));

  const syncAuthUser = (updated: Profile) => {
    if (!user) return;
    updateUser({
      ...user,
      fullName: updated.user?.fullName ?? user.fullName,
      username: updated.user?.username ?? user.username,
      profile: {
        ...(user.profile ?? ({} as UserProfile)),
        ...updated,
        user: updated.user?._id ?? user._id,
      } as UserProfile,
    });
  };

  const handlePhoto = async () => {
    setFeedback(null);
    const picked = await pickImage([1, 1]);
    if (!picked) return;
    photoMutation.mutate(picked, {
      onSuccess: (result) => {
        if (user) {
          updateUser({
            ...user,
            profile: {
              ...(user.profile ?? ({} as UserProfile)),
              profilePhoto: result.profilePhoto,
            } as UserProfile,
          });
        }
        setFeedback({ type: 'success', text: 'Profile photo updated.' });
      },
      onError: (error) =>
        setFeedback({ type: 'error', text: getErrorMessage(error, 'Could not upload the photo.') }),
    });
  };

  const handleUseCurrentLocation = async () => {
    setFeedback(null);
    setLocating(true);
    try {
      const location = await getCurrentLocation();
      if (!location) {
        setFeedback({
          type: 'error',
          text: 'Location permission was denied. Enter your coordinates manually.',
        });
        return;
      }
      setField('longitude', location.longitude.toFixed(6));
      setField('latitude', location.latitude.toFixed(6));
      setFeedback({ type: 'success', text: 'Current coordinates captured.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: getErrorMessage(error, 'Could not read your location.'),
      });
    } finally {
      setLocating(false);
    }
  };

  const validate = (): string | null => {
    if (!form) return 'Nothing to save.';
    if (form.fullName.trim().length < 2) return 'Enter your full name.';
    if (!/^[a-z0-9_]{3,30}$/.test(form.username.trim().toLowerCase())) {
      return 'Username must be 3–30 characters: lowercase letters, numbers and underscores.';
    }
    if (form.dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(form.dateOfBirth)) {
      return 'Date of birth must use the format YYYY-MM-DD.';
    }
    if (!form.city.trim()) return 'City is required.';
    if (!form.locality.trim()) return 'Locality is required.';
    const longitude = Number(form.longitude);
    const latitude = Number(form.latitude);
    if (
      Number.isNaN(longitude) ||
      Number.isNaN(latitude) ||
      longitude < -180 ||
      longitude > 180 ||
      latitude < -90 ||
      latitude > 90
    ) {
      return 'Enter valid coordinates: longitude -180 to 180, latitude -90 to 90.';
    }
    return null;
  };

  const handleSave = () => {
    if (!form) return;
    setFeedback(null);
    const validationError = validate();
    if (validationError) {
      setFeedback({ type: 'error', text: validationError });
      return;
    }

    const coordinates: [number, number] = [Number(form.longitude), Number(form.latitude)];
    const city = form.city.trim();
    const locality = form.locality.trim();

    updateMutation.mutate(
      {
        fullName: form.fullName.trim(),
        username: form.username.trim().toLowerCase(),
        bio: form.bio.trim(),
        occupation: form.occupation.trim(),
        dateOfBirth: form.dateOfBirth || null,
        city,
        locality,
        interests: splitList(form.interests),
        hobbies: splitList(form.hobbies),
        skills: splitList(form.skills),
        languages: splitList(form.languages),
        preferredCategories: splitList(form.preferredCategories),
        availability: form.availability,
        isDiscoverable: form.isDiscoverable,
        profileVisibility: form.profileVisibility,
      },
      {
        onSuccess: (updated) => {
          syncAuthUser(updated);
          locationMutation.mutate(
            { coordinates, city, locality },
            {
              onSuccess: () => {
                navigation.goBack();
              },
              onError: () => {
                setFeedback({
                  type: 'success',
                  text: 'Profile saved, but the map coordinates could not be updated.',
                });
              },
            }
          );
        },
        onError: (error) =>
          setFeedback({ type: 'error', text: getErrorMessage(error, 'Could not save the profile.') }),
      }
    );
  };

  if (profileQuery.isLoading || !form) {
    return (
      <Screen>
        <ScreenHeader title="Edit profile" />
        <LoadingState label="Loading your profile…" />
      </Screen>
    );
  }

  if (profileQuery.isError || !profile) {
    return (
      <Screen>
        <ScreenHeader title="Edit profile" />
        <ErrorState
          message="We could not load your profile."
          onRetry={() => void profileQuery.refetch()}
        />
      </Screen>
    );
  }

  const busy =
    updateMutation.isPending || locationMutation.isPending || photoMutation.isPending;

  return (
    <Screen scroll keyboardShouldPersistTaps="handled">
      <ScreenHeader title="Edit profile" subtitle="Keep your neighbours up to date" />

      {feedback ? (
        <View
          className={`rounded-xl px-4 py-3 mb-3 border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200'
              : 'bg-red-50 border-red-200'
          }`}
        >
          <Text
            className={`text-sm ${
              feedback.type === 'success' ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {feedback.text}
          </Text>
        </View>
      ) : null}

      <Card className="mb-4 items-center">
        <View className="relative">
          <Avatar
            src={profile.profilePhoto}
            name={profile.user?.fullName ?? user?.fullName}
            size="xl"
          />
          <Pressable
            onPress={() => void handlePhoto()}
            disabled={photoMutation.isPending}
            className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-sky-500 border-2 border-white items-center justify-center"
          >
            <Camera size={14} color="#ffffff" />
          </Pressable>
        </View>
        <Text className="text-xs text-slate-500 mt-2">Tap the camera to update your photo</Text>
      </Card>

      <Card className="mb-4">
        <Text className="text-base font-bold text-slate-900 mb-3">About you</Text>
        <Input
          label="Full name"
          value={form.fullName}
          onChangeText={(value) => setField('fullName', value)}
          autoCapitalize="words"
        />
        <Input
          label="Username"
          value={form.username}
          onChangeText={(value) => setField('username', value)}
          autoCapitalize="none"
          autoCorrect={false}
          hint="3–30 characters: lowercase letters, numbers and underscores"
        />
        <Input
          label="Bio"
          value={form.bio}
          onChangeText={(value) => setField('bio', value)}
          placeholder="Tell your neighbours a little about yourself"
          multiline
          maxLength={500}
        />
        <Input
          label="Occupation"
          value={form.occupation}
          onChangeText={(value) => setField('occupation', value)}
          placeholder="e.g., Software engineer"
        />
        <Input
          label="Date of birth"
          value={form.dateOfBirth}
          onChangeText={(value) => setField('dateOfBirth', value)}
          placeholder="YYYY-MM-DD"
          keyboardType="numbers-and-punctuation"
          hint="Optional. Used to show your age range, never your exact birthday publicly."
        />
      </Card>

      <Card className="mb-4">
        <Text className="text-base font-bold text-slate-900 mb-3">Location</Text>
        <LocationSearch
          onSelect={(place) => {
            setField('city', place.city);
            setField('locality', place.locality);
            setField('longitude', place.coordinates[0].toFixed(6));
            setField('latitude', place.coordinates[1].toFixed(6));
          }}
        />
        <View className="flex-row -mx-1">
          <View className="flex-1 px-1">
            <Input
              label="City"
              value={form.city}
              onChangeText={(value) => setField('city', value)}
              placeholder="Hyderabad"
            />
          </View>
          <View className="flex-1 px-1">
            <Input
              label="Locality"
              value={form.locality}
              onChangeText={(value) => setField('locality', value)}
              placeholder="Banjara Hills"
            />
          </View>
        </View>
        <View className="flex-row -mx-1">
          <View className="flex-1 px-1">
            <Input
              label="Longitude"
              value={form.longitude}
              onChangeText={(value) => setField('longitude', value)}
              keyboardType="numbers-and-punctuation"
              hint="-180 to 180"
            />
          </View>
          <View className="flex-1 px-1">
            <Input
              label="Latitude"
              value={form.latitude}
              onChangeText={(value) => setField('latitude', value)}
              keyboardType="numbers-and-punctuation"
              hint="-90 to 90"
            />
          </View>
        </View>
        <Button
          title="Use my current location"
          variant="outline"
          size="sm"
          loading={locating}
          onPress={() => void handleUseCurrentLocation()}
          icon={<LocateFixed size={15} color="#0f172a" />}
          fullWidth
        />
        <View className="flex-row items-center mt-3">
          <MapPin size={13} color="#94a3b8" />
          <Text className="text-[11px] text-slate-500 ml-1.5 flex-1">
            Your approximate location helps rank nearby activities and people.
          </Text>
        </View>
      </Card>

      <Card className="mb-4">
        <Text className="text-base font-bold text-slate-900 mb-3">Interests & skills</Text>
        <Input
          label="Interests"
          value={form.interests}
          onChangeText={(value) => setField('interests', value)}
          placeholder="Running, Photography, Food"
          hint="Separate with commas"
        />
        <Input
          label="Hobbies"
          value={form.hobbies}
          onChangeText={(value) => setField('hobbies', value)}
          placeholder="Hiking, Cooking"
          hint="Separate with commas"
        />
        <Input
          label="Skills"
          value={form.skills}
          onChangeText={(value) => setField('skills', value)}
          placeholder="Coding, Design"
          hint="Separate with commas"
        />
        <Input
          label="Languages"
          value={form.languages}
          onChangeText={(value) => setField('languages', value)}
          placeholder="English, Telugu, Hindi"
          hint="Separate with commas"
        />
        <Input
          label="Preferred categories"
          value={form.preferredCategories}
          onChangeText={(value) => setField('preferredCategories', value)}
          placeholder="Sports, Outdoors, Social"
          hint="Separate with commas"
        />
      </Card>

      <Card className="mb-4">
        <Text className="text-base font-bold text-slate-900 mb-3">Availability</Text>
        <Text className="text-sm font-semibold text-slate-700 mb-2">Days</Text>
        <View className="flex-row flex-wrap mb-3">
          {DAYS.map((day) => (
            <Chip
              key={day}
              label={day.charAt(0).toUpperCase() + day.slice(1)}
              selected={!!form.availability[day]}
              onPress={() =>
                setField('availability', {
                  ...form.availability,
                  [day]: !form.availability[day],
                })
              }
            />
          ))}
        </View>
        <Text className="text-sm font-semibold text-slate-700 mb-2">Times</Text>
        <View className="flex-row flex-wrap">
          {TIMES.map((time) => (
            <Chip
              key={time}
              label={time.charAt(0).toUpperCase() + time.slice(1)}
              selected={!!form.availability[time]}
              onPress={() =>
                setField('availability', {
                  ...form.availability,
                  [time]: !form.availability[time],
                })
              }
            />
          ))}
        </View>
      </Card>

      <Card className="mb-4">
        <Text className="text-base font-bold text-slate-900 mb-3">Privacy</Text>
        <ToggleRow
          title="Discoverable in search"
          description="Let other people find you in Discover People."
          value={form.isDiscoverable}
          onValueChange={(value) => setField('isDiscoverable', value)}
        />
        <Text className="text-sm font-semibold text-slate-700 mt-3 mb-2">Profile visibility</Text>
        <View className="flex-row flex-wrap">
          {VISIBILITY_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={form.profileVisibility === option.value}
              onPress={() => setField('profileVisibility', option.value)}
            />
          ))}
        </View>
        <Text className="text-xs text-slate-500">
          {VISIBILITY_OPTIONS.find((option) => option.value === form.profileVisibility)?.hint}
        </Text>
      </Card>

      <Button title="Save profile" onPress={handleSave} loading={busy} fullWidth />
      <Button
        title="Cancel"
        variant="ghost"
        onPress={() => navigation.goBack()}
        disabled={busy}
        fullWidth
        className="mt-2"
      />
      <View className="h-6" />
    </Screen>
  );
};
