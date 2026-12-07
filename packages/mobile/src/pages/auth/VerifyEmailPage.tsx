import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { StackScreenProps } from '@react-navigation/stack';
import { AlertCircle, CheckCircle2, MailCheck } from 'lucide-react-native';
import { AuthLayout } from '../../components/AuthLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import api from '../../lib/api';
import { getErrorMessage } from '../../lib/errors';
import { useAuth } from '../../store/authStore';
import type { RootStackParamList } from '../../navigation/types';

type Props = StackScreenProps<RootStackParamList, 'VerifyEmail'>;
type VerifyState = 'idle' | 'loading' | 'success' | 'error';

export const VerifyEmailPage = ({ navigation, route }: Props) => {
  const { isAuthenticated } = useAuth();
  const [token, setToken] = useState(route.params?.token ?? '');
  const [state, setState] = useState<VerifyState>('idle');
  const [message, setMessage] = useState('');
  const started = useRef(false);

  const verify = async (value: string) => {
    if (!value.trim()) {
      setState('error');
      setMessage('Paste the verification token from your email.');
      return;
    }
    setState('loading');
    setMessage('');
    try {
      await api.post('/auth/verify-email', { token: value.trim() });
      setState('success');
      setMessage('Your email address is now verified.');
    } catch (error) {
      setState('error');
      setMessage(
        getErrorMessage(error, 'This verification link is invalid or has expired.')
      );
    }
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (route.params?.token) {
      void verify(route.params.token);
    }
  }, [route.params?.token]);

  const goNext = () => {
    navigation.reset({ index: 0, routes: [{ name: isAuthenticated ? 'MainTabs' : 'Login' }] });
  };

  return (
    <AuthLayout
      title="Verify your email"
      subtitle="Confirm your email address to unlock the full experience."
      onBack={() => navigation.goBack()}
    >
      {state === 'loading' ? (
        <View className="items-center py-6">
          <Text className="text-slate-600 text-sm">Verifying your email…</Text>
        </View>
      ) : state === 'success' ? (
        <View className="items-center py-4">
          <View className="w-16 h-16 rounded-full bg-emerald-50 items-center justify-center mb-4">
            <CheckCircle2 size={30} color="#059669" />
          </View>
          <Text className="text-slate-600 text-sm text-center mb-5">{message}</Text>
          <Button title="Continue" onPress={goNext} fullWidth />
        </View>
      ) : state === 'error' ? (
        <View className="items-center py-4">
          <View className="w-16 h-16 rounded-full bg-red-50 items-center justify-center mb-4">
            <AlertCircle size={30} color="#ef4444" />
          </View>
          <Text className="text-slate-600 text-sm text-center mb-5">{message}</Text>
          {!route.params?.token ? (
            <>
              <Input
                label="Verification token"
                placeholder="Token from your email"
                value={token}
                onChangeText={setToken}
                autoCapitalize="none"
              />
              <Button title="Verify email" onPress={() => void verify(token)} fullWidth />
            </>
          ) : (
            <Button title="Back to sign in" variant="outline" onPress={goNext} fullWidth />
          )}
        </View>
      ) : (
        <View>
          <View className="items-center mb-4">
            <View className="w-16 h-16 rounded-full bg-sky-50 items-center justify-center">
              <MailCheck size={30} color="#0284c7" />
            </View>
          </View>
          <Text className="text-slate-600 text-sm text-center mb-4">
            Open the verification link in your email, or paste the token below.
          </Text>
          <Input
            label="Verification token"
            placeholder="Token from your email"
            value={token}
            onChangeText={setToken}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Button title="Verify email" onPress={() => void verify(token)} fullWidth />
          <Pressable onPress={goNext} hitSlop={6} className="self-center mt-4">
            <Text className="text-slate-500 text-sm">Skip for now</Text>
          </Pressable>
        </View>
      )}
    </AuthLayout>
  );
};
