import React, { useEffect, useState } from 'react';
import { EmailVerificationModal } from './EmailVerificationModal';
import { ProfileOnboardingModal } from '../onboarding/ProfileOnboardingModal';
import { subscribeToAuthEvents } from '../../lib/api';
import { useAuth } from '../../store/authStore';

/** Accounts that chose "later" during this app session. */
const skippedForSession = new Set<string>();

/**
 * Account-level prompts shown above every screen: the email verification
 * notice (first, so the profile setup is never shown over it) and the one-time
 * profile completion popup.
 */
export const AccountGates = () => {
  const { user } = useAuth();
  const [showVerification, setShowVerification] = useState(false);

  const userId = user?._id;
  const isVerified = user?.isEmailVerified;

  useEffect(() => {
    if (!userId || isVerified) {
      setShowVerification(false);
      return;
    }

    if (!skippedForSession.has(userId)) setShowVerification(true);
  }, [userId, isVerified]);

  // Reopen the prompt whenever an action is rejected for an unverified email.
  useEffect(() => {
    const unsubscribe = subscribeToAuthEvents((event) => {
      if (event.type !== 'email-verification-required') return;
      if (!userId || isVerified) return;
      skippedForSession.delete(userId);
      setShowVerification(true);
    });
    return unsubscribe;
  }, [userId, isVerified]);

  const dismissVerification = () => {
    if (userId) skippedForSession.add(userId);
    setShowVerification(false);
  };

  if (!user) return null;

  return (
    <>
      <EmailVerificationModal visible={showVerification} onClose={dismissVerification} />
      <ProfileOnboardingModal paused={showVerification} />
    </>
  );
};
