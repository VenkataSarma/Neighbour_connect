import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import type { StackScreenProps } from '@react-navigation/stack';
import { AuthLayout } from '../../components/AuthLayout';
import { GoogleSignInButton } from '../../components/auth/GoogleSignInButton';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import api from '../../lib/api';
import { getErrorMessage } from '../../lib/errors';
import { useAuth } from '../../store/authStore';
import type { RootStackParamList } from '../../navigation/types';
import type { User } from '../../types';

type Props = StackScreenProps<RootStackParamList, 'Register'>;

interface RegisterResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export const RegisterPage = ({ navigation }: Props) => {
  const { login } = useAuth();
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Hyderabad');
  const [locality, setLocality] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleRegister = async () => {
    const trimmedName = fullName.trim();
    const trimmedUsername = username.trim().toLowerCase();
    const trimmedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setError('Enter your full name.');
      return;
    }
    if (!/^[a-z0-9_]{3,30}$/.test(trimmedUsername)) {
      setError('Username must be 3–30 characters: lowercase letters, numbers and underscores.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setError('Enter a valid email address.');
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
      const { data } = await api.post('/auth/register', {
        fullName: trimmedName,
        username: trimmedUsername,
        email: trimmedEmail,
        phone: phone.trim() || undefined,
        city: city.trim() || 'Hyderabad',
        locality: locality.trim() || undefined,
        password,
      });
      const payload = data?.data as RegisterResponse | undefined;
      if (!payload?.accessToken || !payload.user) {
        throw new Error('Unexpected response from the server.');
      }
      await login(payload.user, payload.accessToken, payload.refreshToken);
      Alert.alert(
        'Account created',
        'Welcome to Sahavaas. Check your inbox to verify your email address.'
      );
    } catch (registerError) {
      setError(getErrorMessage(registerError, 'Could not create your account.'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleCredential = async (credential: string) => {
    setGoogleLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/google', { idToken: credential });
      const payload = data?.data as RegisterResponse | undefined;
      if (!payload?.accessToken || !payload.user) {
        throw new Error('Unexpected response from the server.');
      }
      await login(payload.user, payload.accessToken, payload.refreshToken);
    } catch (googleError) {
      setError(getErrorMessage(googleError, 'Google sign-up failed. Please try again.'));
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Join the neighbourhood"
      subtitle="Create an account to discover people and activities nearby"
      onBack={() => navigation.goBack()}
      footer={
        <View className="flex-row justify-center">
          <Text className="text-slate-500">Already have an account? </Text>
          <Pressable onPress={() => navigation.navigate('Login')} hitSlop={6}>
            <Text className="text-sky-600 font-bold">Sign in</Text>
          </Pressable>
        </View>
      }
    >
      <GoogleSignInButton
        onCredential={handleGoogleCredential}
        onError={setError}
        loading={googleLoading}
        label="Sign up with Google"
      />
      <Input label="Full name" placeholder="Your name" value={fullName} onChangeText={setFullName} />
      <Input
        label="Username"
        placeholder="lowercase_username"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoCorrect={false}
        hint="3–30 characters: lowercase letters, numbers and underscores"
      />
      <Input
        label="Email"
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <Input
        label="Phone (optional)"
        placeholder="+91 98765 43210"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
      />
      <View className="flex-row">
        <View className="flex-1 mr-2">
          <Input label="City" placeholder="Hyderabad" value={city} onChangeText={setCity} />
        </View>
        <View className="flex-1 ml-2">
          <Input
            label="Locality"
            placeholder="Jubilee Hills"
            value={locality}
            onChangeText={setLocality}
          />
        </View>
      </View>
      <Input
        label="Password"
        placeholder="At least 8 characters"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
      />
      <Input
        label="Confirm password"
        placeholder="Repeat your password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        secureTextEntry
        autoCapitalize="none"
      />

      {error ? (
        <Text className="text-red-500 text-sm mb-3" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      <Button title="Create account" onPress={handleRegister} loading={loading} fullWidth />
    </AuthLayout>
  );
};
