import { Alert, Platform } from 'react-native';

/**
 * A confirm dialog that also works on web, where React Native's Alert is a
 * no-op. Resolves true when the user confirms the action.
 */
export const confirmAction = (
  title: string,
  message?: string,
  confirmLabel = 'Confirm',
  destructive = false
): Promise<boolean> => {
  if (Platform.OS === 'web') {
    if (typeof globalThis.confirm !== 'function') return Promise.resolve(true);
    return Promise.resolve(globalThis.confirm(`${title}${message ? `\n\n${message}` : ''}`));
  }

  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      {
        text: confirmLabel,
        style: destructive ? 'destructive' : 'default',
        onPress: () => resolve(true),
      },
    ]);
  });
};

/** A single-button notice that also works on web. */
export const notify = (title: string, message?: string): void => {
  if (Platform.OS === 'web') {
    if (typeof globalThis.alert === 'function') {
      globalThis.alert(`${title}${message ? `\n\n${message}` : ''}`);
    }
    return;
  }
  Alert.alert(title, message);
};
