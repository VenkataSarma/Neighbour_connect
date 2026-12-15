import { useEffect, useState, type FormEvent } from 'react';
import { MailWarning, MapPin, RefreshCw, Sparkles } from 'lucide-react';
import { useAuth } from '../../store/authStore';
import api from '../../lib/api';
import {
  getErrorMessage,
  useCompleteOnboarding,
  useMyProfile,
  useUpdateLocation,
  useUpdateProfile,
} from '../../hooks/useProfile';
import type { UserProfile } from '../../types';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { LocationPicker, type LocationValue } from '../ui/LocationPicker';

interface OnboardingForm {
  fullName: string;
  username: string;
  bio: string;
  occupation: string;
  dateOfBirth: string;
  location: LocationValue;
  interests: string;
  hobbies: string;
  skills: string;
  languages: string;
}

const DEFAULT_COORDINATES: [number, number] = [78.4867, 17.385];

const splitList = (value: string): string[] =>
  value.split(',').map((item) => item.trim()).filter(Boolean);

const toDateInput = (value?: string): string =>
  value ? new Date(value).toISOString().slice(0, 10) : '';

const buildForm = (profile: UserProfile, fullName: string, username: string): OnboardingForm => ({
  fullName: fullName || '',
  username: username || '',
  bio: profile.bio ?? '',
  occupation: profile.occupation ?? '',
  dateOfBirth: toDateInput(profile.dateOfBirth),
  location: {
    coordinates: profile.location?.coordinates ?? DEFAULT_COORDINATES,
    city: profile.city ?? '',
    locality: profile.locality ?? '',
  },
  interests: (profile.interests ?? []).join(', '),
  hobbies: (profile.hobbies ?? []).join(', '),
  skills: (profile.skills ?? []).join(', '),
  languages: (profile.languages ?? []).join(', '),
});

/**
 * One-time "complete your profile" popup shown right after signing in while
 * the profile is still missing the details used to match people and nearby
 * activities. Saving marks the profile as onboarded on the server, so it never
 * appears again. "Later" hides it for the current browser session only.
 */
export const ProfileOnboardingModal = ({ paused = false }: { paused?: boolean }) => {
  const { user, updateUser } = useAuth();
  const { data: profile } = useMyProfile(!!user);

  const updateMutation = useUpdateProfile();
  const locationMutation = useUpdateLocation();
  const completeMutation = useCompleteOnboarding();

  const [form, setForm] = useState<OnboardingForm | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [finished, setFinished] = useState(false);
  const [resendingVerification, setResendingVerification] = useState(false);
  const [verificationNotice, setVerificationNotice] = useState('');

  const skipKey = user ? `profile-onboarding-skipped:${user._id}` : '';

  useEffect(() => {
    if (!profile || !user) return;
    setForm((current) => current ?? buildForm(profile, user.fullName, user.username));
  }, [profile, user]);

  const skippedThisSession = skipKey ? sessionStorage.getItem(skipKey) === '1' : false;
  const isOpen =
    !!user &&
    !!profile &&
    !!form &&
    !profile.onboardingCompleted &&
    !dismissed &&
    !finished &&
    !paused &&
    !skippedThisSession;

  const busy =
    updateMutation.isPending || locationMutation.isPending || completeMutation.isPending;

  const setField = <K extends keyof OnboardingForm>(key: K, value: OnboardingForm[K]) =>
    setForm((current) => (current ? { ...current, [key]: value } : current));

  const setLocation = (location: LocationValue) =>
    setForm((current) => (current ? { ...current, location } : current));

  const handleDismiss = () => {
    if (skipKey) sessionStorage.setItem(skipKey, '1');
    setDismissed(true);
  };

  const handleResendVerification = async () => {
    setResendingVerification(true);
    setVerificationNotice('');

    try {
      await api.post('/auth/resend-verification');
      setVerificationNotice('Verification email sent. Check your inbox.');
    } catch (error) {
      setVerificationNotice(
        getErrorMessage(error, 'Could not send the verification email. Please try again.')
      );
    } finally {
      setResendingVerification(false);
    }
  };

  /** The picker's own "Save location" button stores the place right away. */
  const handleSaveLocation = async (value: LocationValue) => {
    setError(null);
    try {
      await locationMutation.mutateAsync(value);
      setLocation(value);
    } catch (saveError) {
      setError(getErrorMessage(saveError, 'Could not save your location.'));
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form || !user) return;

    setError(null);

    const fullName = form.fullName.trim();
    const username = form.username.trim().toLowerCase();
    const city = form.location.city.trim();
    const locality = form.location.locality.trim();

    if (fullName.length < 2) {
      setError('Please enter your full name.');
      return;
    }

    if (!/^[a-z0-9_]{3,30}$/.test(username)) {
      setError('Username must be 3-30 characters: lowercase letters, numbers and underscores only.');
      return;
    }

    if (!city || !locality) {
      setError('Add your city and area (or pick a place on the map) so nearby people can find you.');
      return;
    }

    try {
      const updated = await updateMutation.mutateAsync({
        fullName,
        username,
        bio: form.bio,
        occupation: form.occupation,
        dateOfBirth: form.dateOfBirth || null,
        interests: splitList(form.interests),
        hobbies: splitList(form.hobbies),
        skills: splitList(form.skills),
        languages: splitList(form.languages),
      });

      const updatedProfile = await locationMutation.mutateAsync({
        coordinates: form.location.coordinates,
        city,
        locality,
      });

      await completeMutation.mutateAsync();

      updateUser({
        ...user,
        fullName: updated.user?.fullName ?? fullName,
        username: updated.user?.username ?? username,
        profile: {
          ...(user.profile ?? ({} as UserProfile)),
          ...(updatedProfile as unknown as UserProfile),
          user: user._id,
        } as UserProfile,
      });

      setFinished(true);
    } catch (saveError) {
      setError(getErrorMessage(saveError, 'Could not save your profile. Please try again.'));
    }
  };

  if (!form) return null;

  return (
    <Modal isOpen={isOpen} onClose={handleDismiss} title="Complete your profile" size="lg">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex items-start gap-3 rounded-lg border border-[var(--border)] bg-[var(--accent-light)] p-4">
          <Sparkles className="mt-0.5 shrink-0 text-[var(--accent)]" size={20} />
          <p className="text-sm text-[var(--text)]">
            Welcome to Sahavaas! Add a few details so people nearby can find you and we can
            suggest activities you will enjoy.
          </p>
        </div>

        {user?.isEmailVerified === false && (
          <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-900/20">
            <MailWarning
              className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
              size={20}
            />
            <div className="space-y-2">
              <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                Verify your email address
              </p>
              <p className="text-sm text-amber-700 dark:text-amber-400">
                We sent a link to <span className="font-medium break-all">{user.email}</span>.
                You can save your profile now, but you cannot join activities, connect or
                message anyone until your email is verified.
              </p>
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resendingVerification}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-800 underline-offset-2 hover:underline disabled:opacity-60 dark:text-amber-300"
              >
                <RefreshCw
                  size={14}
                  className={resendingVerification ? 'animate-spin' : undefined}
                />
                {resendingVerification ? 'Sending…' : 'Resend verification email'}
              </button>
              {verificationNotice && (
                <p className="text-xs text-amber-700 dark:text-amber-400">{verificationNotice}</p>
              )}
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
            {error}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <Input
            label="Full name"
            value={form.fullName}
            onChange={(event) => setField('fullName', event.target.value)}
            placeholder="Your full name"
            required
          />
          <Input
            label="Username"
            value={form.username}
            onChange={(event) => setField('username', event.target.value)}
            placeholder="lowercase_username"
            required
          />
          <Input
            label="Occupation (optional)"
            value={form.occupation}
            onChange={(event) => setField('occupation', event.target.value)}
            placeholder="Software engineer, student…"
          />
          <Input
            label="Date of birth (optional)"
            type="date"
            value={form.dateOfBirth}
            onChange={(event) => setField('dateOfBirth', event.target.value)}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
            About you (optional)
          </label>
          <textarea
            rows={3}
            maxLength={300}
            value={form.bio}
            onChange={(event) => setField('bio', event.target.value)}
            placeholder="Tell people what you enjoy doing…"
            className="w-full resize-none rounded-lg border border-[var(--border)] bg-[var(--card)] px-4 py-2.5 text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
          <p className="mt-1 text-xs text-[var(--text-secondary)]">{form.bio.length}/300</p>
        </div>

        <div>
          <div className="mb-3 flex items-center gap-2">
            <MapPin className="text-[var(--accent)]" size={18} />
            <h3 className="font-medium text-[var(--text)]">Your location</h3>
          </div>
          <div className="mb-3 grid gap-4 md:grid-cols-2">
            <Input
              label="City"
              value={form.location.city}
              onChange={(event) =>
                setLocation({ ...form.location, city: event.target.value })
              }
              placeholder="Hyderabad"
              required
            />
            <Input
              label="Area / locality"
              value={form.location.locality}
              onChange={(event) =>
                setLocation({ ...form.location, locality: event.target.value })
              }
              placeholder="Banjara Hills"
              required
            />
          </div>
          <LocationPicker
            value={form.location}
            saving={locationMutation.isPending}
            onChange={setLocation}
            onSave={handleSaveLocation}
          />
        </div>

        <div>
          <h3 className="mb-3 font-medium text-[var(--text)]">Interests & skills</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <Input
              label="Interests (comma separated)"
              value={form.interests}
              onChange={(event) => setField('interests', event.target.value)}
              placeholder="Cricket, Music, Travel"
            />
            <Input
              label="Hobbies (comma separated)"
              value={form.hobbies}
              onChange={(event) => setField('hobbies', event.target.value)}
              placeholder="Reading, Cooking"
            />
            <Input
              label="Skills (comma separated)"
              value={form.skills}
              onChange={(event) => setField('skills', event.target.value)}
              placeholder="Photography, Coding"
            />
            <Input
              label="Languages (comma separated)"
              value={form.languages}
              onChange={(event) => setField('languages', event.target.value)}
              placeholder="English, Telugu, Hindi"
            />
          </div>
        </div>

        <div className="flex flex-col-reverse justify-end gap-3 pt-2 sm:flex-row">
          <Button type="button" variant="ghost" onClick={handleDismiss} disabled={busy}>
            I'll do this later
          </Button>
          <Button type="submit" loading={busy}>
            Save profile
          </Button>
        </div>
      </form>
    </Modal>
  );
};
