import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { MailWarning, MapPin, RefreshCw, Sparkles, X } from 'lucide-react-native';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { LocationSearch } from '../ui/LocationSearch';
import api from '../../lib/api';
import { getErrorMessage } from '../../lib/errors';
import { splitList, toDateInput } from '../../lib/format';
import { getCurrentLocation } from '../../lib/location';
import {
  useCompleteOnboarding,
  useMyProfile,
  useUpdateLocation,
  useUpdateProfile,
} from '../../hooks/useProfile';
import { useAuth } from '../../store/authStore';
import type { Profile, UserProfile } from '../../types';

const DEFAULT_COORDINATES: [number, number] = [78.4867, 17.385];

/** Users who chose "later" during this app session should not be asked again. */
const skippedForSession = new Set<string>();

interface OnboardingForm {
  fullName: string;
  username: string;
  bio: string;
  occupation: string;
  dateOfBirth: string;
  city: string;
  locality: string;
  interests: string;
  hobbies: string;
  skills: string;
  languages: string;
}

const buildForm = (profile: Profile, fullName?: string, username?: string): OnboardingForm => ({
  fullName: fullName || profile.user?.fullName || '',
  username: username || profile.user?.username || '',
  bio: profile.bio ?? '',
  occupation: profile.occupation ?? '',
  dateOfBirth: toDateInput(profile.dateOfBirth),
  city: profile.city ?? '',
  locality: profile.locality ?? '',
  interests: (profile.interests ?? []).join(', '),
  hobbies: (profile.hobbies ?? []).join(', '),
  skills: (profile.skills ?? []).join(', '),
  languages: (profile.languages ?? []).join(', '),
});

/**
 * One-time "complete your profile" popup shown after signing in while the
 * profile is still missing the details used to match people and nearby
 * activities. Saving marks the profile as onboarded on the server.
 */
export const ProfileOnboardingModal = ({ paused = false }: { paused?: boolean }) => {
  const { user, updateUser } = useAuth();
  const profileQuery = useMyProfile(!!user);

  const updateMutation = useUpdateProfile();
  const locationMutation = useUpdateLocation();
  const completeMutation = useCompleteOnboarding();

  const profile = profileQuery.data;

  const [form, setForm] = useState<OnboardingForm | null>(null);
  const [coordinates, setCoordinates] = useState<[number, number]>(DEFAULT_COORDINATES);
  const [error, setError] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [finished, setFinished] = useState(false);
  const [locating, setLocating] = useState(false);
  const [resendingVerification, setResendingVerification] = useState(false);
  const [verificationNotice, setVerificationNotice] = useState('');
  const formUserId = React.useRef<string | null>(null);

  useEffect(() => {
    if (!user) {
      formUserId.current = null;
      return;
    }
    if (!profile) return;

    if (formUserId.current !== user._id) {
      // A different account signed in: start from a clean form.
      formUserId.current = user._id;
      setDismissed(false);
      setFinished(false);
      setVerificationNotice('');
      setCoordinates(profile.location?.coordinates ?? DEFAULT_COORDINATES);
      setForm(buildForm(profile, user.fullName, user.username));
      return;
    }

    setCoordinates(profile.location?.coordinates ?? DEFAULT_COORDINATES);
    setForm((current) => current ?? buildForm(profile, user.fullName, user.username));
  }, [profile, user]);

  const isOpen =
    !!user &&
    !!profile &&
    !!form &&
    !profile.onboardingCompleted &&
    !dismissed &&
    !finished &&
    !paused &&
    !skippedForSession.has(user._id);

  const busy =
    updateMutation.isPending || locationMutation.isPending || completeMutation.isPending;

  const setField = <K extends keyof OnboardingForm>(key: K, value: OnboardingForm[K]) =>
    setForm((current) => (current ? { ...current, [key]: value } : current));

  const handleDismiss = () => {
    if (user) skippedForSession.add(user._id);
    setDismissed(true);
  };

  const handleUseCurrentLocation = async () => {
    setLocating(true);
    setError(null);
    try {
      const location = await getCurrentLocation();
      if (!location) {
        setError('Location permission was denied. Enter your city and area manually.');
        return;
      }
      setCoordinates([location.longitude, location.latitude]);
    } catch (locationError) {
      setError(getErrorMessage(locationError, 'Could not read your location.'));
    } finally {
      setLocating(false);
    }
  };

  const handleResendVerification = async () => {
    setResendingVerification(true);
    setVerificationNotice('');

    try {
      await api.post('/auth/resend-verification');
      setVerificationNotice('Verification email sent. Check your inbox.');
    } catch (resendError) {
      setVerificationNotice(
        getErrorMessage(resendError, 'Could not send the verification email. Please try again.')
      );
    } finally {
      setResendingVerification(false);
    }
  };

  const handleSubmit = async () => {
    if (!form || !user) return;

    setError(null);

    const fullName = form.fullName.trim();
    const username = form.username.trim().toLowerCase();
    const city = form.city.trim();
    const locality = form.locality.trim();

    if (fullName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[a-z0-9_]{3,30}$/.test(username)) {
      setError(
        'Username must be 3-30 characters: lowercase letters, numbers and underscores only.'
      );
      return;
    }
    if (form.dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(form.dateOfBirth)) {
      setError('Date of birth must use the format YYYY-MM-DD.');
      return;
    }
    if (!city || !locality) {
      setError('Add your city and area so nearby people can find you.');
      return;
    }

    try {
      const updated = await updateMutation.mutateAsync({
        fullName,
        username,
        bio: form.bio.trim(),
        occupation: form.occupation.trim(),
        dateOfBirth: form.dateOfBirth || null,
        interests: splitList(form.interests),
        hobbies: splitList(form.hobbies),
        skills: splitList(form.skills),
        languages: splitList(form.languages),
      });

      const updatedProfile = await locationMutation.mutateAsync({
        coordinates,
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
          ...(updated as unknown as UserProfile),
          user: user._id,
        } as UserProfile,
      });

      setFinished(true);
    } catch (saveError) {
      setError(getErrorMessage(saveError, 'Could not save your profile. Please try again.'));
    }
  };

  if (!form || !user) return null;

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={handleDismiss}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 bg-black/40"
      >
        <View className="flex-1 items-center justify-center px-4 py-8">
          <View className="w-full max-w-lg bg-white rounded-2xl" style={{ maxHeight: '92%' }}>
            <View className="flex-row items-center justify-between px-5 pt-4 pb-2">
              <Text className="text-lg font-bold text-slate-900">Complete your profile</Text>
              <Pressable
                onPress={handleDismiss}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Close profile setup"
                className="w-8 h-8 rounded-full bg-slate-100 items-center justify-center"
              >
                <X size={18} color="#475569" />
              </Pressable>
            </View>

            <ScrollView
              className="px-5"
              contentContainerStyle={{ paddingBottom: 20 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View className="flex-row items-start rounded-xl border border-slate-200 bg-sky-50 p-4 mb-4">
                <Sparkles size={20} color="#0284c7" style={{ marginTop: 1 }} />
                <Text className="text-sm text-slate-700 ml-3 flex-1">
                  Welcome to Sahavaas! Add a few details so people nearby can find you and we can
                  suggest activities you will enjoy.
                </Text>
              </View>

              {user.isEmailVerified === false ? (
                <View className="rounded-xl border border-amber-200 bg-amber-50 p-4 mb-4">
                  <View className="flex-row items-start">
                    <MailWarning size={20} color="#d97706" style={{ marginTop: 1 }} />
                    <View className="ml-3 flex-1">
                      <Text className="text-sm font-semibold text-amber-800">
                        Verify your email address
                      </Text>
                      <Text className="text-sm text-amber-700 mt-1">
                        We sent a link to{' '}
                        <Text className="font-semibold">{user.email}</Text>. You can save your
                        profile now, but you cannot join activities, connect or message anyone
                        until your email is verified.
                      </Text>
                      <Pressable
                        onPress={handleResendVerification}
                        disabled={resendingVerification}
                        hitSlop={6}
                        className="flex-row items-center mt-2"
                      >
                        <RefreshCw
                          size={14}
                          color="#b45309"
                          style={resendingVerification ? { opacity: 0.6 } : undefined}
                        />
                        <Text className="text-sm font-semibold text-amber-800 ml-1.5">
                          {resendingVerification ? 'Sending…' : 'Resend verification email'}
                        </Text>
                      </Pressable>
                      {verificationNotice ? (
                        <Text className="text-xs text-amber-700 mt-1.5">
                          {verificationNotice}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                </View>
              ) : null}

              {error ? (
                <View className="rounded-xl border border-red-200 bg-red-50 p-3 mb-4">
                  <Text className="text-sm text-red-600">{error}</Text>
                </View>
              ) : null}

              <Input
                label="Full name"
                value={form.fullName}
                onChangeText={(value) => setField('fullName', value)}
                placeholder="Your full name"
              />
              <Input
                label="Username"
                value={form.username}
                onChangeText={(value) => setField('username', value)}
                placeholder="lowercase_username"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Input
                label="Occupation (optional)"
                value={form.occupation}
                onChangeText={(value) => setField('occupation', value)}
                placeholder="Software engineer, student…"
              />
              <Input
                label="Date of birth (optional)"
                value={form.dateOfBirth}
                onChangeText={(value) => setField('dateOfBirth', value)}
                placeholder="YYYY-MM-DD"
              />
              <Input
                label="About you (optional)"
                value={form.bio}
                onChangeText={(value) => setField('bio', value)}
                placeholder="Tell people what you enjoy doing…"
                multiline
                maxLength={300}
                hint={`${form.bio.length}/300`}
              />

              <View className="flex-row items-center mb-3 mt-1">
                <MapPin size={18} color="#0284c7" />
                <Text className="font-semibold text-slate-900 ml-2">Your location</Text>
              </View>
              <LocationSearch
                onSelect={(place) => {
                  setField('city', place.city);
                  setField('locality', place.locality);
                  setCoordinates(place.coordinates);
                }}
              />
              <Input
                label="City"
                value={form.city}
                onChangeText={(value) => setField('city', value)}
                placeholder="Hyderabad"
              />
              <Input
                label="Area / locality"
                value={form.locality}
                onChangeText={(value) => setField('locality', value)}
                placeholder="Banjara Hills"
              />
              <Button
                title={locating ? 'Reading location…' : 'Use my current location'}
                variant="outline"
                size="sm"
                onPress={handleUseCurrentLocation}
                disabled={locating || busy}
                icon={<MapPin size={16} color="#0f172a" />}
                className="self-start mb-5"
              />

              <Text className="font-semibold text-slate-900 mb-3">Interests &amp; skills</Text>
              <Input
                label="Interests (comma separated)"
                value={form.interests}
                onChangeText={(value) => setField('interests', value)}
                placeholder="Cricket, Music, Travel"
              />
              <Input
                label="Hobbies (comma separated)"
                value={form.hobbies}
                onChangeText={(value) => setField('hobbies', value)}
                placeholder="Reading, Cooking"
              />
              <Input
                label="Skills (comma separated)"
                value={form.skills}
                onChangeText={(value) => setField('skills', value)}
                placeholder="Photography, Coding"
              />
              <Input
                label="Languages (comma separated)"
                value={form.languages}
                onChangeText={(value) => setField('languages', value)}
                placeholder="English, Telugu, Hindi"
              />

              <Button
                title="Save profile"
                onPress={handleSubmit}
                loading={busy}
                fullWidth
                className="mt-1"
              />
              <Pressable
                onPress={handleDismiss}
                disabled={busy}
                hitSlop={6}
                className="self-center mt-4 py-1"
              >
                <Text className="text-sm text-slate-500">I&apos;ll do this later</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
