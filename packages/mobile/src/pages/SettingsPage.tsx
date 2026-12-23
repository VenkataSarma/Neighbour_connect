import React, { useEffect, useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import type { StackScreenProps } from '@react-navigation/stack';
import {
  Bell,
  Check,
  ChevronRight,
  KeyRound,
  LocateFixed,
  Lock,
  LogOut,
  MapPin,
  Shield,
  Info,
  Trash2,
  UserRound,
} from 'lucide-react-native';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Chip } from '../components/ui/Controls';
import { Input } from '../components/ui/Input';
import { Screen } from '../components/ui/Screen';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { SocialLinksRow } from '../components/ui/SocialLinks';
import { useMyProfile, useUpdateLocation, useUpdatePrivacy } from '../hooks/useProfile';
import {
  useAccountDetails,
  useChangePassword,
  useDeleteAccount,
  useUpdatePreferences,
} from '../hooks/useSettings';
import { confirmAction } from '../lib/dialog';
import { getErrorMessage } from '../lib/errors';
import { formatDate } from '../lib/format';
import { getCurrentLocation } from '../lib/location';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../store/authStore';
import type { UserPreferences, UserProfile } from '../types';

type Props = StackScreenProps<RootStackParamList, 'Settings'>;

const VISIBILITY_OPTIONS: {
  value: UserProfile['profileVisibility'];
  label: string;
}[] = [
  { value: 'public', label: 'Public — anyone' },
  { value: 'connections', label: 'Connections only' },
  { value: 'private', label: 'Private — only me' },
];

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

export const SettingsPage = ({ navigation }: Props) => {
  const { user, updateUser, logout } = useAuth();
  const { data: account } = useAccountDetails();
  const { data: myProfile } = useMyProfile();

  const preferencesMutation = useUpdatePreferences();
  const privacyMutation = useUpdatePrivacy();
  const locationMutation = useUpdateLocation();
  const passwordMutation = useChangePassword();
  const deleteMutation = useDeleteAccount();

  const baseUser = account?.user ?? user;
  const profile = myProfile ?? user?.profile;

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [preferences, setPreferences] = useState<UserPreferences>({
    pushNotifications: true,
    emailDigests: false,
  });
  const [privacy, setPrivacy] = useState({
    isDiscoverable: true,
    profileVisibility: 'public' as UserProfile['profileVisibility'],
  });
  const [location, setLocation] = useState({
    city: '',
    locality: '',
    longitude: '78.4867',
    latitude: '17.385',
  });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [locating, setLocating] = useState(false);

  const pushEnabled = account?.user?.preferences?.pushNotifications;
  const digestEnabled = account?.user?.preferences?.emailDigests;

  useEffect(() => {
    if (typeof pushEnabled === 'boolean' && typeof digestEnabled === 'boolean') {
      setPreferences({ pushNotifications: pushEnabled, emailDigests: digestEnabled });
    }
  }, [pushEnabled, digestEnabled]);

  useEffect(() => {
    if (!profile) return;
    setPrivacy({
      isDiscoverable: profile.isDiscoverable ?? true,
      profileVisibility: profile.profileVisibility ?? 'public',
    });
    setLocation({
      city: profile.city ?? '',
      locality: profile.locality ?? '',
      longitude: String(profile.location?.coordinates?.[0] ?? 78.4867),
      latitude: String(profile.location?.coordinates?.[1] ?? 17.385),
    });
  }, [profile]);

  const syncProfile = (updated: UserProfile) => {
    if (!baseUser) return;
    updateUser({
      ...baseUser,
      profile: {
        ...(baseUser.profile ?? ({} as UserProfile)),
        ...updated,
        user: baseUser._id,
      } as UserProfile,
    });
  };

  const savePreferences = () => {
    setFeedback(null);
    preferencesMutation.mutate(preferences, {
      onSuccess: (updated) => {
        if (baseUser) updateUser({ ...baseUser, preferences: updated });
        setFeedback({ type: 'success', text: 'Notification preferences saved.' });
      },
      onError: (error) =>
        setFeedback({
          type: 'error',
          text: getErrorMessage(error, 'Could not save notification preferences.'),
        }),
    });
  };

  const savePrivacy = () => {
    setFeedback(null);
    privacyMutation.mutate(privacy, {
      onSuccess: (updated) => {
        syncProfile(updated);
        setFeedback({ type: 'success', text: 'Privacy settings saved.' });
      },
      onError: (error) =>
        setFeedback({ type: 'error', text: getErrorMessage(error, 'Could not save privacy settings.') }),
    });
  };

  const handleUseCurrentLocation = async () => {
    setFeedback(null);
    setLocating(true);
    try {
      const current = await getCurrentLocation();
      if (!current) {
        setFeedback({
          type: 'error',
          text: 'Location permission was denied. Enter your coordinates manually.',
        });
        return;
      }
      setLocation((existing) => ({
        ...existing,
        longitude: current.longitude.toFixed(6),
        latitude: current.latitude.toFixed(6),
      }));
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

  const saveLocation = () => {
    setFeedback(null);
    const longitude = Number(location.longitude);
    const latitude = Number(location.latitude);
    if (
      !location.city.trim() ||
      Number.isNaN(longitude) ||
      Number.isNaN(latitude) ||
      longitude < -180 ||
      longitude > 180 ||
      latitude < -90 ||
      latitude > 90
    ) {
      setFeedback({
        type: 'error',
        text: 'Enter a city and valid longitude (-180 to 180) and latitude (-90 to 90).',
      });
      return;
    }

    locationMutation.mutate(
      {
        coordinates: [longitude, latitude],
        city: location.city.trim(),
        locality: location.locality.trim(),
      },
      {
        onSuccess: (updated) => {
          syncProfile(updated);
          setFeedback({ type: 'success', text: 'Your local activity area was updated.' });
        },
        onError: (error) =>
          setFeedback({ type: 'error', text: getErrorMessage(error, 'Could not save your location.') }),
      }
    );
  };

  const changePassword = () => {
    setFeedback(null);
    if (!passwords.currentPassword) {
      setFeedback({ type: 'error', text: 'Enter your current password.' });
      return;
    }
    if (passwords.newPassword.length < 8) {
      setFeedback({ type: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setFeedback({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    passwordMutation.mutate(
      { currentPassword: passwords.currentPassword, newPassword: passwords.newPassword },
      {
        onSuccess: () => {
          setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
          setFeedback({ type: 'success', text: 'Password changed successfully.' });
        },
        onError: (error) =>
          setFeedback({ type: 'error', text: getErrorMessage(error, 'Could not change the password.') }),
      }
    );
  };

  const deleteAccount = async () => {
    const confirmed = await confirmAction(
      'Delete your account?',
      'This deactivates your account and signs you out. You will not be able to access your profile, activities or messages afterwards.',
      'Yes, delete my account',
      true
    );
    if (!confirmed) return;
    setFeedback(null);
    deleteMutation.mutate(undefined, {
      onSuccess: async () => {
        await logout();
      },
      onError: (error) =>
        setFeedback({ type: 'error', text: getErrorMessage(error, 'Could not delete the account.') }),
    });
  };

  const handleLogout = async () => {
    const confirmed = await confirmAction('Sign out?', 'You can sign back in any time.', 'Sign out');
    if (!confirmed) return;
    await logout();
  };

  return (
    <Screen scroll>
      <ScreenHeader title="Settings" subtitle="Account, privacy and how the app works" />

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

      <Card className="mb-4">
        <View className="flex-row items-center mb-2">
          <UserRound size={18} color="#0284c7" />
          <Text className="text-base font-bold text-slate-900 ml-2">Account</Text>
        </View>
        <View className="flex-row items-start mt-1">
          <Avatar
            src={profile?.profilePhoto}
            name={baseUser?.fullName}
            size="lg"
          />
          <View className="flex-1 ml-3">
            <View className="flex-row flex-wrap items-center">
              <Text className="text-lg font-bold text-slate-900 mr-2">
                {baseUser?.fullName ?? 'Your account'}
              </Text>
              <Badge variant="secondary">@{baseUser?.username ?? 'user'}</Badge>
            </View>
            <View className="flex-row flex-wrap items-center mt-1">
              {baseUser?.isEmailVerified ? (
                <Badge variant="success" className="mr-2">
                  <Check size={10} color="#047857" /> Verified email
                </Badge>
              ) : (
                <Badge variant="warning" className="mr-2">
                  Email not verified
                </Badge>
              )}
            </View>
            <Text className="text-sm text-slate-600 mt-1">{baseUser?.email}</Text>
            <Text className="text-xs text-slate-400 mt-0.5">
              Member since {formatDate(baseUser?.createdAt)}
            </Text>
          </View>
        </View>
        <Button
          title="Edit profile details"
          variant="outline"
          size="sm"
          onPress={() => navigation.navigate('EditProfile')}
          className="mt-3"
          fullWidth
        />
        {baseUser && !baseUser.isEmailVerified ? (
          <Button
            title="Verify your email"
            variant="ghost"
            size="sm"
            onPress={() => navigation.navigate('VerifyEmail')}
            className="mt-1"
            fullWidth
          />
        ) : null}
      </Card>

      <Card className="mb-4">
        <View className="flex-row items-center mb-1">
          <Bell size={18} color="#0284c7" />
          <Text className="text-base font-bold text-slate-900 ml-2">Notifications</Text>
        </View>
        <Text className="text-xs text-slate-500 mb-2">
          Decide which updates Sahavaas sends you.
        </Text>
        <ToggleRow
          title="Push notifications"
          description="Alerts about activities, messages and connection requests."
          value={preferences.pushNotifications}
          onValueChange={(value) => setPreferences({ ...preferences, pushNotifications: value })}
        />
        <ToggleRow
          title="Email digests"
          description="A weekly summary of what is happening in your neighbourhood."
          value={preferences.emailDigests}
          onValueChange={(value) => setPreferences({ ...preferences, emailDigests: value })}
        />
        <Button
          title="Save notification settings"
          size="sm"
          onPress={savePreferences}
          loading={preferencesMutation.isPending}
          className="mt-3"
          fullWidth
        />
      </Card>

      <Card className="mb-4">
        <View className="flex-row items-center mb-1">
          <Shield size={18} color="#0284c7" />
          <Text className="text-base font-bold text-slate-900 ml-2">Privacy</Text>
        </View>
        <Text className="text-xs text-slate-500 mb-2">
          Control who can find you and see your profile.
        </Text>
        <ToggleRow
          title="Discoverable in search"
          description="Let other people find you in Discover People."
          value={privacy.isDiscoverable}
          onValueChange={(value) => setPrivacy({ ...privacy, isDiscoverable: value })}
        />
        <Text className="text-sm font-semibold text-slate-700 mt-3 mb-2">Profile visibility</Text>
        <View className="flex-row flex-wrap">
          {VISIBILITY_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={privacy.profileVisibility === option.value}
              onPress={() => setPrivacy({ ...privacy, profileVisibility: option.value })}
            />
          ))}
        </View>
        <Button
          title="Save privacy settings"
          size="sm"
          onPress={savePrivacy}
          loading={privacyMutation.isPending}
          className="mt-1"
          fullWidth
        />
      </Card>

      <Card className="mb-4">
        <View className="flex-row items-center mb-1">
          <MapPin size={18} color="#0284c7" />
          <Text className="text-base font-bold text-slate-900 ml-2">Local activity area</Text>
        </View>
        <Text className="text-xs text-slate-500 mb-2">
          Used to rank nearby activities and people. This is shared with your profile location.
        </Text>
        <View className="flex-row -mx-1">
          <View className="flex-1 px-1">
            <Input
              label="City"
              value={location.city}
              onChangeText={(value) => setLocation({ ...location, city: value })}
              placeholder="Hyderabad"
            />
          </View>
          <View className="flex-1 px-1">
            <Input
              label="Locality"
              value={location.locality}
              onChangeText={(value) => setLocation({ ...location, locality: value })}
              placeholder="Banjara Hills"
            />
          </View>
        </View>
        <View className="flex-row -mx-1">
          <View className="flex-1 px-1">
            <Input
              label="Longitude"
              value={location.longitude}
              onChangeText={(value) => setLocation({ ...location, longitude: value })}
              keyboardType="numbers-and-punctuation"
              hint="-180 to 180"
            />
          </View>
          <View className="flex-1 px-1">
            <Input
              label="Latitude"
              value={location.latitude}
              onChangeText={(value) => setLocation({ ...location, latitude: value })}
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
          className="mb-2"
        />
        <Button
          title="Save location"
          size="sm"
          onPress={saveLocation}
          loading={locationMutation.isPending}
          fullWidth
        />
      </Card>

      <Card className="mb-4">
        <View className="flex-row items-center mb-1">
          <Lock size={18} color="#0284c7" />
          <Text className="text-base font-bold text-slate-900 ml-2">Security</Text>
        </View>
        <Text className="text-xs text-slate-500 mb-2">Keep your account protected.</Text>
        <View className="flex-row items-center mb-2">
          <KeyRound size={15} color="#475569" />
          <Text className="text-sm font-semibold text-slate-700 ml-2">Change password</Text>
        </View>
        <Input
          label="Current password"
          value={passwords.currentPassword}
          onChangeText={(value) => setPasswords({ ...passwords, currentPassword: value })}
          secureTextEntry
          autoCapitalize="none"
        />
        <Input
          label="New password"
          value={passwords.newPassword}
          onChangeText={(value) => setPasswords({ ...passwords, newPassword: value })}
          secureTextEntry
          autoCapitalize="none"
          hint="At least 8 characters"
        />
        <Input
          label="Confirm new password"
          value={passwords.confirmPassword}
          onChangeText={(value) => setPasswords({ ...passwords, confirmPassword: value })}
          secureTextEntry
          autoCapitalize="none"
        />
        <Text className="text-[11px] text-slate-500 mb-2">
          Changing your password signs out your other sessions.
        </Text>
        <Button
          title="Update password"
          size="sm"
          onPress={changePassword}
          loading={passwordMutation.isPending}
          fullWidth
        />
      </Card>

      <Card className="mb-4">
        <View className="flex-row items-center mb-1">
          <Info size={18} color="#0284c7" />
          <Text className="text-base font-bold text-slate-900 ml-2">
            Information &amp; Support
          </Text>
        </View>
        <Text className="text-xs text-slate-500 mb-3">
          Guidelines, help, careers, contact and blog
        </Text>
        {(
          [
            { label: 'Community Guidelines', screen: 'CommunityGuidelines' },
            { label: 'Help Center', screen: 'HelpCenter' },
            { label: 'Careers', screen: 'Careers' },
            { label: 'Contact Us', screen: 'Contact' },
            { label: 'Blog', screen: 'Blog' },
          ] as const
        ).map((item, index) => (
          <Pressable
            key={item.screen}
            onPress={() => navigation.navigate(item.screen)}
            className={`flex-row items-center justify-between py-3 ${
              index > 0 ? 'border-t border-slate-100' : ''
            }`}
          >
            <Text className="text-sm font-semibold text-slate-800">{item.label}</Text>
            <ChevronRight size={16} color="#94a3b8" />
          </Pressable>
        ))}
        <View className="border-t border-slate-100 pt-4 mt-1">
          <SocialLinksRow />
        </View>
      </Card>

      <Card className="mb-4 border-red-200">
        <View className="flex-row items-center mb-1">
          <Trash2 size={18} color="#dc2626" />
          <Text className="text-base font-bold text-slate-900 ml-2">Danger zone</Text>
        </View>
        <Text className="text-xs text-slate-500 mb-2">Actions here cannot be undone.</Text>
        <Text className="text-sm font-semibold text-slate-900">Delete account</Text>
        <Text className="text-xs text-slate-500 mt-0.5 mb-3">
          Deactivates your account and removes your access to Sahavaas.
        </Text>
        <Button
          title="Delete account"
          variant="danger"
          size="sm"
          onPress={() => void deleteAccount()}
          loading={deleteMutation.isPending}
          icon={<Trash2 size={15} color="#ffffff" />}
          fullWidth
        />
      </Card>

      <Button
        title="Sign out"
        variant="outline"
        onPress={() => void handleLogout()}
        icon={<LogOut size={16} color="#0f172a" />}
        fullWidth
      />

      <Pressable onPress={() => void handleLogout()} className="items-center mt-4 mb-8">
        <Text className="text-xs text-slate-400">
          Sahavaas · signed in as {baseUser?.email ?? 'your account'}
        </Text>
      </Pressable>
    </Screen>
  );
};
