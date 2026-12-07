import React, { useState } from 'react';
import { Alert, Text } from 'react-native';
import type { StackScreenProps } from '@react-navigation/stack';
import { AuthLayout } from '../../components/AuthLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import api from '../../lib/api';
import { getErrorMessage } from '../../lib/errors';
import type { RootStackParamList } from '../../navigation/types';

type Props = StackScreenProps<RootStackParamList, 'ResetPassword'>;

export const ResetPasswordPage = ({ navigation, route }: Props) => {
  const [token, setToken] = useState(route.params?.token ?? '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!token.trim()) {
      setError('Paste the reset token from your email.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await api.post('/auth/reset-password', { token: token.trim(), password });
      Alert.alert('Password reset', 'You can now sign in with your new password.');
      navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
    } catch (resetError) {
      setError(
        getErrorMessage(
          resetError,
          'This reset link is invalid or has expired. Request a new one.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Paste the token from the reset email, then set a new password."
      onBack={() => navigation.goBack()}
    >
      {!route.params?.token ? (
        <Input
          label="Reset token"
          placeholder="Token from your email"
          value={token}
          onChangeText={setToken}
          autoCapitalize="none"
          autoCorrect={false}
        />
      ) : null}
      <Input
        label="New password"
        placeholder="At least 8 characters"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
      />
      <Input
        label="Confirm new password"
        placeholder="Repeat the password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        secureTextEntry
        autoCapitalize="none"
      />
      {error ? <Text className="text-red-500 text-sm mb-3">{error}</Text> : null}
      <Button title="Reset password" onPress={handleSubmit} loading={loading} fullWidth />
    </AuthLayout>
  );
};
