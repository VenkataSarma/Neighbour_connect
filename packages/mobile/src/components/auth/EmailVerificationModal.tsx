import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { AlertCircle, CheckCircle2, MailCheck, RefreshCw, ShieldCheck } from 'lucide-react-native';
import { Button } from '../ui/Button';
import api from '../../lib/api';
import { getErrorMessage } from '../../lib/errors';
import { useAuth } from '../../store/authStore';

type Status = { type: 'success' | 'error'; text: string } | null;

/**
 * Prompt shown to accounts signed in with email and password that have not
 * confirmed their address yet. The server enforces the restriction; this
 * popup explains it and offers resend / re-check actions.
 */
export const EmailVerificationModal = ({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) => {
  const { user, updateUser } = useAuth();
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  if (!user) return null;

  const handleResend = async () => {
    setSending(true);
    setStatus(null);

    try {
      await api.post('/auth/resend-verification');
      setStatus({
        type: 'success',
        text: `Verification email sent to ${user.email}. Check your inbox and spam folder.`,
      });
    } catch (error) {
      setStatus({
        type: 'error',
        text: getErrorMessage(
          error,
          'Could not send the verification email. Please try again shortly.'
        ),
      });
    } finally {
      setSending(false);
    }
  };

  const handleCheck = async () => {
    setChecking(true);
    setStatus(null);

    try {
      const { data } = await api.get('/auth/me');
      const account = data?.data as
        | { user?: { isEmailVerified?: boolean }; profile?: unknown }
        | undefined;
      const fresh = account?.user;

      if (fresh?.isEmailVerified) {
        updateUser({
          ...user,
          ...(fresh as Partial<typeof user>),
          profile: (account?.profile as typeof user.profile) ?? user.profile,
        });
        setStatus({ type: 'success', text: 'Email verified. Welcome aboard!' });
      } else {
        setStatus({
          type: 'error',
          text: "We haven't seen the verification yet. Open the link in your email, then try again.",
        });
      }
    } catch (error) {
      setStatus({
        type: 'error',
        text: getErrorMessage(error, 'Could not check your verification status.'),
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/40 items-center justify-center px-5">
        <View className="w-full max-w-md bg-white rounded-2xl p-5">
          <ScrollView showsVerticalScrollIndicator={false}>
            <View className="items-center mb-3">
              <View className="h-14 w-14 rounded-full bg-sky-50 items-center justify-center">
                <MailCheck size={28} color="#0284c7" />
              </View>
            </View>

            <Text className="text-lg font-bold text-slate-900 text-center">
              Verify your email
            </Text>

            <Text className="text-sm text-slate-700 text-center mt-3">
              We sent a verification link to{' '}
              <Text className="font-semibold">{user.email}</Text>.
            </Text>
            <Text className="text-sm text-slate-500 text-center mt-2">
              You can browse Sahavaas now, but you need to verify your email before joining
              activities, connecting with people or sending messages.
            </Text>

            {status ? (
              <View
                className={`flex-row items-start rounded-xl border p-3 mt-4 ${
                  status.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-red-50 border-red-200'
                }`}
              >
                {status.type === 'success' ? (
                  <CheckCircle2 size={18} color="#047857" style={{ marginTop: 1 }} />
                ) : (
                  <AlertCircle size={18} color="#dc2626" style={{ marginTop: 1 }} />
                )}
                <Text
                  className={`text-sm ml-2 flex-1 ${
                    status.type === 'success' ? 'text-emerald-700' : 'text-red-600'
                  }`}
                >
                  {status.text}
                </Text>
              </View>
            ) : null}

            <View className="mt-5">
              <Button
                title="I've verified my email"
                onPress={handleCheck}
                loading={checking}
                disabled={sending}
                fullWidth
                icon={<ShieldCheck size={18} color="#ffffff" />}
              />
            </View>
            <View className="mt-2">
              <Button
                title="Resend verification email"
                variant="secondary"
                onPress={handleResend}
                loading={sending}
                disabled={checking}
                fullWidth
                icon={<RefreshCw size={18} color="#0f172a" />}
              />
            </View>

            <Pressable onPress={onClose} hitSlop={6} className="self-center mt-4 py-1">
              <Text className="text-sm text-slate-500">I&apos;ll verify later</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
