import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  Download,
  KeyRound,
  Lock,
  MapPin,
  Monitor,
  Moon,
  Shield,
  Smartphone,
  Sun,
  Trash2,
  UserRound,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Avatar } from '../components/ui/Avatar';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../store/authStore';
import { useTheme } from '../store/themeStore';
import { resolveAssetUrl } from '../lib/api';
import { getErrorMessage, useMyProfile, useUpdateLocation, useUpdatePrivacy } from '../hooks/useProfile';
import {
  useAccountDetails,
  useChangePassword,
  useDeleteAccount,
  useUpdatePreferences,
} from '../hooks/useSettings';
import type { UserPreferences, UserProfile } from '../types';

type ThemeChoice = 'light' | 'dark' | 'system';
type Feedback = { type: 'success' | 'error'; text: string };

const selectClass =
  'w-full px-4 py-2.5 bg-[var(--card)] border border-[var(--border)] rounded-lg text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]';

const formatDate = (value?: string): string => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
};

const Section = ({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}) => (
  <section className="space-y-4">
    <div>
      <div className="flex items-center gap-2 text-lg font-semibold text-[var(--text)]">
        {icon}
        <h2>{title}</h2>
      </div>
      <p className="text-sm text-[var(--text-secondary)] mt-1">{description}</p>
    </div>
    {children}
  </section>
);

const SettingRow = ({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4 border-b border-[var(--border)] last:border-0">
    <div>
      <p className="font-medium text-[var(--text)]">{title}</p>
      <p className="text-sm text-[var(--text-secondary)]">{description}</p>
    </div>
    <div className="shrink-0">{children}</div>
  </div>
);

export const SettingsPage = () => {
  const navigate = useNavigate();
  const { user, updateUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { data: account } = useAccountDetails();
  const { data: myProfile } = useMyProfile();

  const preferencesMutation = useUpdatePreferences();
  const privacyMutation = useUpdatePrivacy();
  const locationMutation = useUpdateLocation();
  const passwordMutation = useChangePassword();
  const deleteMutation = useDeleteAccount();

  const baseUser = account?.user ?? user;
  const profile = myProfile ?? user?.profile;
  const pushEnabled = account?.user?.preferences?.pushNotifications;
  const digestEnabled = account?.user?.preferences?.emailDigests;

  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [notifications, setNotifications] = useState<UserPreferences>({
    pushNotifications: true,
    emailDigests: false,
  });
  const [privacy, setPrivacy] = useState({
    isDiscoverable: true,
    profileVisibility: 'public' as UserProfile['profileVisibility'],
  });
  const [location, setLocation] = useState({ city: '', locality: '', longitude: '', latitude: '' });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (typeof pushEnabled === 'boolean' && typeof digestEnabled === 'boolean') {
      setNotifications({ pushNotifications: pushEnabled, emailDigests: digestEnabled });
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
      profile: { ...(baseUser.profile ?? ({} as UserProfile)), ...updated, user: baseUser._id },
    });
  };

  const savePreferences = () => {
    preferencesMutation.mutate(notifications, {
      onSuccess: (updated) => {
        if (baseUser) updateUser({ ...baseUser, preferences: updated });
        setFeedback({ type: 'success', text: 'Notification preferences saved.' });
      },
      onError: (error) =>
        setFeedback({ type: 'error', text: getErrorMessage(error, 'Could not save notification preferences.') }),
    });
  };

  const savePrivacy = () => {
    privacyMutation.mutate(privacy, {
      onSuccess: (updated) => {
        syncProfile(updated);
        setFeedback({ type: 'success', text: 'Privacy settings saved.' });
      },
      onError: (error) =>
        setFeedback({ type: 'error', text: getErrorMessage(error, 'Could not save privacy settings.') }),
    });
  };

  const saveLocation = () => {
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
      { coordinates: [longitude, latitude], city: location.city.trim(), locality: location.locality.trim() },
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

  const deleteAccount = () => {
    deleteMutation.mutate(undefined, {
      onSuccess: () => {
        setConfirmDelete(false);
        logout();
        navigate('/', { replace: true });
      },
      onError: (error) =>
        setFeedback({ type: 'error', text: getErrorMessage(error, 'Could not delete the account.') }),
    });
  };

  const themeOptions: { value: ThemeChoice; label: string; icon: ReactNode }[] = [
    { value: 'light', label: 'Light', icon: <Sun size={16} /> },
    { value: 'dark', label: 'Dark', icon: <Moon size={16} /> },
    { value: 'system', label: 'System', icon: <Monitor size={16} /> },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-10">
      <div>
        <h1 className="text-3xl font-bold text-[var(--text)]">Settings</h1>
        <p className="text-[var(--text-secondary)] mt-2">
          Manage your account, privacy and how Sahavaas works for you.
        </p>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-green-300 text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-900/20'
              : 'border-red-300 text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/20'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Account overview */}
      <Section
        icon={<UserRound size={20} />}
        title="Account"
        description="Your sign-in identity. Profile content is managed on your profile page."
      >
        <Card padding="lg">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            <Avatar
              size="lg"
              src={resolveAssetUrl(profile?.profilePhoto)}
              fallback={baseUser?.fullName}
            />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl font-semibold text-[var(--text)]">
                  {baseUser?.fullName ?? 'Your account'}
                </h3>
                <Badge variant="secondary">@{baseUser?.username ?? 'user'}</Badge>
                {baseUser?.isEmailVerified && (
                  <Badge variant="success"><Check size={12} className="mr-1" />Verified email</Badge>
                )}
              </div>
              <p className="text-[var(--text-secondary)] mt-1">{baseUser?.email}</p>
              <p className="text-sm text-[var(--text-secondary)] mt-1">
                Member since {formatDate(baseUser?.createdAt)}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/profile/${baseUser?._id ?? ''}`)}
            >
              Edit profile details
            </Button>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-5 pt-4 border-t border-[var(--border)]">
            Your photo, bio, interests, availability and activities are edited from your profile page.
          </p>
        </Card>
      </Section>

      {/* Appearance */}
      <Section
        icon={<Monitor size={20} />}
        title="Appearance"
        description="Choose how Sahavaas looks. Your choice is saved to your account."
      >
        <Card padding="lg">
          <div className="flex flex-wrap gap-3">
            {themeOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setTheme(option.value)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border transition-colors ${
                  theme === option.value
                    ? 'border-[var(--accent)] bg-[var(--accent-light)] text-[var(--accent)]'
                    : 'border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                }`}
              >
                {option.icon}
                {option.label}
              </button>
            ))}
          </div>
        </Card>
      </Section>

      {/* Privacy */}
      <Section
        icon={<Shield size={20} />}
        title="Privacy"
        description="Control who can find you and see your profile."
      >
        <Card padding="lg">
          <SettingRow
            title="Discoverable in search"
            description="Let other people find you in Discover People."
          >
            <input
              type="checkbox"
              className="w-5 h-5 accent-[var(--accent)]"
              checked={privacy.isDiscoverable}
              onChange={(event) => setPrivacy({ ...privacy, isDiscoverable: event.target.checked })}
            />
          </SettingRow>
          <SettingRow
            title="Profile visibility"
            description="Choose who can view the full details on your profile."
          >
            <select
              className={selectClass}
              value={privacy.profileVisibility}
              onChange={(event) =>
                setPrivacy({
                  ...privacy,
                  profileVisibility: event.target.value as UserProfile['profileVisibility'],
                })
              }
            >
              <option value="public">Public — anyone</option>
              <option value="connections">Connections only</option>
              <option value="private">Private — only me</option>
            </select>
          </SettingRow>
          <div className="flex justify-end pt-4">
            <Button onClick={savePrivacy} loading={privacyMutation.isPending}>Save privacy settings</Button>
          </div>
        </Card>
      </Section>

      {/* Notifications */}
      <Section
        icon={<Bell size={20} />}
        title="Notifications"
        description="Decide which updates Sahavaas sends you."
      >
        <Card padding="lg">
          <SettingRow
            title="Push notifications"
            description="Alerts about activities, messages and connection requests."
          >
            <input
              type="checkbox"
              className="w-5 h-5 accent-[var(--accent)]"
              checked={notifications.pushNotifications}
              onChange={(event) =>
                setNotifications({ ...notifications, pushNotifications: event.target.checked })
              }
            />
          </SettingRow>
          <SettingRow
            title="Email digests"
            description="A weekly summary of what is happening in your neighbourhood."
          >
            <input
              type="checkbox"
              className="w-5 h-5 accent-[var(--accent)]"
              checked={notifications.emailDigests}
              onChange={(event) =>
                setNotifications({ ...notifications, emailDigests: event.target.checked })
              }
            />
          </SettingRow>
          <div className="flex justify-end pt-4">
            <Button onClick={savePreferences} loading={preferencesMutation.isPending}>
              Save notification settings
            </Button>
          </div>
        </Card>
      </Section>

      {/* Local activity area */}
      <Section
        icon={<MapPin size={20} />}
        title="Local activity area"
        description="Used to rank nearby activities and people. This is shared with your profile location."
      >
        <Card padding="lg">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Input
              label="City"
              value={location.city}
              onChange={(event) => setLocation({ ...location, city: event.target.value })}
              placeholder="Hyderabad"
            />
            <Input
              label="Locality"
              value={location.locality}
              onChange={(event) => setLocation({ ...location, locality: event.target.value })}
              placeholder="Banjara Hills"
            />
            <Input
              label="Longitude"
              value={location.longitude}
              onChange={(event) => setLocation({ ...location, longitude: event.target.value })}
              hint="-180 to 180"
            />
            <Input
              label="Latitude"
              value={location.latitude}
              onChange={(event) => setLocation({ ...location, latitude: event.target.value })}
              hint="-90 to 90"
            />
          </div>
          <div className="flex justify-end pt-5">
            <Button onClick={saveLocation} loading={locationMutation.isPending}>Save location</Button>
          </div>
        </Card>
      </Section>

      {/* Security */}
      <Section
        icon={<Lock size={20} />}
        title="Security"
        description="Keep your account protected."
      >
        <Card padding="lg">
          <div className="flex items-center gap-2 text-[var(--text)] font-medium mb-4">
            <KeyRound size={18} />
            Change password
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              label="Current password"
              type="password"
              value={passwords.currentPassword}
              onChange={(event) => setPasswords({ ...passwords, currentPassword: event.target.value })}
            />
            <Input
              label="New password"
              type="password"
              value={passwords.newPassword}
              onChange={(event) => setPasswords({ ...passwords, newPassword: event.target.value })}
              hint="At least 8 characters"
            />
            <Input
              label="Confirm new password"
              type="password"
              value={passwords.confirmPassword}
              onChange={(event) => setPasswords({ ...passwords, confirmPassword: event.target.value })}
            />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-5">
            <p className="text-xs text-[var(--text-secondary)]">
              Changing your password signs out your other sessions.
            </p>
            <Button onClick={changePassword} loading={passwordMutation.isPending}>
              Update password
            </Button>
          </div>
        </Card>
      </Section>

      {/* Mobile app */}
      <Section
        icon={<Smartphone size={20} />}
        title="Mobile app"
        description="Use Sahavaas on your Android phone."
      >
        <Card padding="lg">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="font-medium text-[var(--text)]">Android app (APK)</p>
              <p className="text-sm text-[var(--text-secondary)]">
                Same account, activities and chats as the website. Install it directly —
                no app store needed.
              </p>
            </div>
            <Link to="/download" className="shrink-0">
              <Button variant="secondary" leftIcon={<Download size={16} />}>
                Download the app
              </Button>
            </Link>
          </div>
        </Card>
      </Section>

      {/* Danger zone */}
      <Section
        icon={<Trash2 size={20} />}
        title="Danger zone"
        description="Actions here cannot be undone."
      >
        <Card padding="lg" className="border-red-200 dark:border-red-900">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-medium text-[var(--text)]">Delete account</h3>
              <p className="text-sm text-[var(--text-secondary)]">
                Deactivates your account and removes your access to Sahavaas.
              </p>
            </div>
            <Button variant="danger" leftIcon={<Trash2 size={16} />} onClick={() => setConfirmDelete(true)}>
              Delete account
            </Button>
          </div>
        </Card>
      </Section>

      <Modal
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete your account?"
        size="sm"
      >
        <div className="space-y-5">
          <p className="text-[var(--text-secondary)]">
            This deactivates your account and signs you out. You will not be able to access your profile,
            activities or messages afterwards.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>Cancel</Button>
            <Button variant="danger" loading={deleteMutation.isPending} onClick={deleteAccount}>
              Yes, delete my account
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
