import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { StackScreenProps } from '@react-navigation/stack';
import { MailCheck } from 'lucide-react-native';
import { AuthLayout } from '../../components/AuthLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import api from '../../lib/api';
import { getErrorMessage } from '../../lib/errors';
import type { RootStackParamList } from '../../navigation/types';

type Props = StackScreenProps<RootStackParamList, 'ForgotPassword'>;

export const ForgotPasswordPage = ({ navigation }: Props) => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(trimmed)) {
      setError('Enter a valid email address.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      // The API returns the same response whether or not the address exists,
      // so the screen never reveals which emails are registered.
      await api.post('/auth/forgot-password', { email: trimmed });
      setSent(true);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not send the reset email.'));
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthLayout
        title="Check your inbox"
        subtitle="If that email is registered, we sent a password reset link."
        onBack={() => navigation.navigate('Login')}
      >
        <View className="items-center py-4">
          <View className="w-16 h-16 rounded-full bg-emerald-50 items-center justify-center mb-4">
            <MailCheck size={30} color="#059669" />
          </View>
          <Text className="text-slate-600 text-sm text-center">
            The link expires in one hour. In development, the reset link is printed in the backend
            console when SMTP is not configured.
          </Text>
          <View className="mt-5 w-full">
            <Button
              title="Enter reset token"
              onPress={() => navigation.navigate('ResetPassword')}
              fullWidth
            />
          </View>
        </View>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter the email on your account and we'll send a reset link."
      onBack={() => navigation.goBack()}
    >
      <Input
        label="Email"
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      {error ? <Text className="text-red-500 text-sm mb-3">{error}</Text> : null}
      <Button title="Send reset link" onPress={handleSubmit} loading={loading} fullWidth />
      <Pressable
        onPress={() => navigation.navigate('ResetPassword')}
        hitSlop={6}
        className="self-center mt-4"
      >
        <Text className="text-sky-600 text-sm font-semibold">I already have a token</Text>
      </Pressable>
    </AuthLayout>
  );
};
