import React from 'react';
import { ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import Svg, { Path } from 'react-native-svg';

WebBrowser.maybeCompleteAuthSession();

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
const androidClientId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;

const clientIdForPlatform =
  Platform.OS === 'ios' ? iosClientId : Platform.OS === 'android' ? androidClientId : webClientId;

const GoogleIcon = ({ size = 20 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
    />
    <Path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24Z"
    />
    <Path
      fill="#FBBC05"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09Z"
    />
    <Path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
    />
  </Svg>
);

/**
 * Native Google sign-in. The button only appears when a Google OAuth client ID
 * for the current platform is configured, matching the web app's behaviour.
 *
 * Variables:
 * - EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID (web + Expo web)
 * - EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID (installed iOS app)
 * - EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID (installed Android app)
 */
export const GoogleSignInButton = ({
  onCredential,
  onError,
  loading = false,
  label = 'Continue with Google',
}: {
  onCredential: (credential: string) => void;
  onError?: (message: string) => void;
  loading?: boolean;
  label?: string;
}) => {
  if (!clientIdForPlatform) return null;

  return (
    <ConfiguredGoogleButton
      onCredential={onCredential}
      onError={onError}
      loading={loading}
      label={label}
    />
  );
};

const ConfiguredGoogleButton = ({
  onCredential,
  onError,
  loading,
  label,
}: {
  onCredential: (credential: string) => void;
  onError?: (message: string) => void;
  loading: boolean;
  label: string;
}) => {
  const [, , promptAsync] = Google.useIdTokenAuthRequest({
    webClientId: webClientId || undefined,
    iosClientId: iosClientId || undefined,
    androidClientId: androidClientId || undefined,
  });

  const handlePress = async () => {
    try {
      const result = await promptAsync();
      if (result.type === 'success') {
        const idToken = result.params?.id_token ?? result.authentication?.idToken;
        if (idToken) {
          onCredential(idToken);
        } else {
          onError?.('Google did not return a sign-in credential. Please try again.');
        }
      } else if (result.type === 'error') {
        onError?.(result.error?.message ?? 'Google sign-in failed. Please try again.');
      }
    } catch {
      onError?.('Google sign-in was cancelled or failed. Please try again.');
    }
  };

  return (
    <View className="mt-5">
      <Pressable
        onPress={handlePress}
        disabled={loading}
        accessibilityRole="button"
        accessibilityLabel={label}
        className={`w-full flex-row items-center justify-center rounded-xl border border-slate-300 bg-white py-3.5 ${
          loading ? 'opacity-70' : ''
        }`}
      >
        {loading ? (
          <ActivityIndicator color="#4285F4" />
        ) : (
          <>
            <GoogleIcon />
            <Text className="text-slate-800 font-semibold ml-3">{label}</Text>
          </>
        )}
      </Pressable>

      <View className="flex-row items-center my-4">
        <View className="h-px flex-1 bg-slate-200" />
        <Text className="text-xs font-semibold uppercase tracking-wide text-slate-400 mx-3">
          or
        </Text>
        <View className="h-px flex-1 bg-slate-200" />
      </View>
    </View>
  );
};
