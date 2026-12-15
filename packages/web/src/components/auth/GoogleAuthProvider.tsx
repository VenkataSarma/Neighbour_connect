import { ReactNode } from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';

/**
 * Loads Google Identity Services only when a Web Client ID is configured.
 * Without one the app behaves exactly as before (the Google button is hidden
 * and no Google script is requested).
 */
export const GoogleAuthProvider = ({ children }: { children: ReactNode }) => {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  if (!clientId) {
    return <>{children}</>;
  }

  return <GoogleOAuthProvider clientId={clientId}>{children}</GoogleOAuthProvider>;
};
