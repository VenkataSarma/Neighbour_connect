import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import type { StackScreenProps } from '@react-navigation/stack';
import { AuthLayout } from '../../components/AuthLayout';
import { GoogleSignInButton } from '../../components/auth/GoogleSignInButton';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { SocialLinksRow } from '../../components/ui/SocialLinks';
import api from '../../lib/api';
import { getErrorMessage } from '../../lib/errors';
import { useAuth } from '../../store/authStore';
import type { RootStackParamList } from '../../navigation/types';
import type { User } from '../../types';

type Props = StackScreenProps<RootStackParamList, 'Login'>;

interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export const LoginPage = ({ navigation }: Props) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleLogin = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/login', {
        email: trimmedEmail,
        password,
      });
      const payload = data?.data as LoginResponse | undefined;
      if (!payload?.accessToken || !payload.user) {
        throw new Error('Unexpected response from the server.');
      }
      await login(payload.user, payload.accessToken, payload.refreshToken);
    } catch (loginError) {
      setError(getErrorMessage(loginError, 'Could not sign in. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleCredential = async (credential: string) => {
    setGoogleLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/google', { idToken: credential });
      const payload = data?.data as LoginResponse | undefined;
      if (!payload?.accessToken || !payload.user) {
        throw new Error('Unexpected response from the server.');
      }
      await login(payload.user, payload.accessToken, payload.refreshToken);
    } catch (googleError) {
      setError(getErrorMessage(googleError, 'Google sign-in failed. Please try again.'));
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to connect with your neighbourhood"
      footer={
        <View>
          <View className="flex-row justify-center mb-4">
            <Text className="text-slate-500">New here? </Text>
            <Pressable onPress={() => navigation.navigate('Register')} hitSlop={6}>
              <Text className="text-sky-600 font-bold">Create an account</Text>
            </Pressable>
          </View>
          <Card className="p-4">
            <Text className="text-xs font-semibold text-slate-500 mb-2">
              INFORMATION &amp; SUPPORT
            </Text>
            <View className="flex-row flex-wrap gap-x-4 gap-y-2 mb-4">
              <Pressable onPress={() => navigation.navigate('CommunityGuidelines')}>
                <Text className="text-xs font-semibold text-sky-600">Community Guidelines</Text>
              </Pressable>
              <Pressable onPress={() => navigation.navigate('HelpCenter')}>
                <Text className="text-xs font-semibold text-sky-600">Help Center</Text>
              </Pressable>
              <Pressable onPress={() => navigation.navigate('Careers')}>
                <Text className="text-xs font-semibold text-sky-600">Careers</Text>
              </Pressable>
              <Pressable onPress={() => navigation.navigate('Contact')}>
                <Text className="text-xs font-semibold text-sky-600">Contact</Text>
              </Pressable>
              <Pressable onPress={() => navigation.navigate('Blog')}>
                <Text className="text-xs font-semibold text-sky-600">Blog</Text>
              </Pressable>
            </View>
            <SocialLinksRow />
          </Card>
        </View>
      }
    >
      <GoogleSignInButton
        onCredential={handleGoogleCredential}
        onError={setError}
        loading={googleLoading}
        label="Sign in with Google"
      />
      <Input
        label="Email"
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
      />
      <Input
        label="Password"
        placeholder="Your password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="password"
      />

      <Pressable
        onPress={() => navigation.navigate('ForgotPassword')}
        hitSlop={6}
        className="self-end mb-4"
      >
        <Text className="text-sky-600 text-sm font-semibold">Forgot password?</Text>
      </Pressable>

      {error ? (
        <Text className="text-red-500 text-sm mb-3" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      <Button title="Sign in" onPress={handleLogin} loading={loading} fullWidth />

      <Pressable
        onPress={() =>
          Alert.alert(
            'Email verification',
            'If you just registered, open the verification link from your email to confirm your address.'
          )
        }
        hitSlop={6}
        className="self-center mt-4"
      >
        <Text className="text-slate-400 text-xs">Didn&apos;t get a verification email?</Text>
      </Pressable>
    </AuthLayout>
  );
};
