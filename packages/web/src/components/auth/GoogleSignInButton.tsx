import { useEffect, useRef, useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';

interface GoogleSignInButtonProps {
  onCredential: (credential: string) => void;
  onError?: (message: string) => void;
  text?: 'signin_with' | 'signup_with' | 'continue_with';
}

/**
 * Official Google button, sized to the form. Google caps the widget at 400px,
 * so we measure the container and pass the largest width that fits.
 */
export const GoogleSignInButton = ({
  onCredential,
  onError,
  text = 'continue_with',
}: GoogleSignInButtonProps) => {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(384);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const updateWidth = () => {
      const available = element.clientWidth;
      if (available > 0) {
        setWidth(Math.min(400, Math.max(200, Math.floor(available))));
      }
    };

    updateWidth();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateWidth);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  if (!clientId) return null;

  return (
    <div className="mt-6">
      <div ref={containerRef} className="flex w-full justify-center">
        <GoogleLogin
          onSuccess={(response) => {
            if (response.credential) {
              onCredential(response.credential);
            } else {
              onError?.('Google did not return a sign-in credential. Please try again.');
            }
          }}
          onError={() => onError?.('Google sign-in was cancelled or failed. Please try again.')}
          theme="outline"
          size="large"
          shape="rectangular"
          text={text}
          width={String(width)}
          logo_alignment="left"
        />
      </div>
      <div className="my-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-[var(--border)]" />
        <span className="text-xs font-medium uppercase tracking-wide text-[var(--text-secondary)]">
          or
        </span>
        <span className="h-px flex-1 bg-[var(--border)]" />
      </div>
    </div>
  );
};
