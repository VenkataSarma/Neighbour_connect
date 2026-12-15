import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, MailCheck } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../../store/authStore';
import api from '../../lib/api';

type VerifyState = 'loading' | 'success' | 'error';

export const VerifyEmailPage = () => {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [state, setState] = useState<VerifyState>('loading');
  const [message, setMessage] = useState('');
  const [loggedIn] = useState(() => !!localStorage.getItem('accessToken'));
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    if (!token) {
      setState('error');
      setMessage('This verification link is missing its token.');
      return;
    }

    const verify = async () => {
      try {
        await api.post('/auth/verify-email', { token });
        setState('success');

        // If this browser is signed in, refresh the stored user so the
        // verification popup disappears without a manual reload.
        if (loggedIn) {
          try {
            const { data } = await api.get('/auth/me');
            const fresh = data?.data?.user;
            if (fresh) {
              updateUser({
                ...fresh,
                profile: data.data.profile ?? user?.profile,
              });
            }
          } catch {
            // Verification succeeded; a failed profile refresh must not hide that.
          }
        }
      } catch (err: any) {
        setState('error');
        setMessage(
          err.response?.data?.message ||
            'This verification link is invalid or has expired. Sign in and request a new one.'
        );
      }
    };

    void verify();
  }, [token]);

  return (
    <Card padding="lg">
      {state === 'loading' && (
        <div className="text-center py-6">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-[var(--accent)]" />
          <h2 className="text-2xl font-bold text-[var(--text)] mb-2">Verifying your email</h2>
          <p className="text-[var(--text-secondary)]">This will only take a moment.</p>
        </div>
      )}

      {state === 'success' && (
        <div className="text-center py-2">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
            <CheckCircle2 size={26} className="text-green-600 dark:text-green-400" />
          </div>
          <h2 className="text-2xl font-bold text-[var(--text)] mb-2">Email verified</h2>
          <p className="text-[var(--text-secondary)] mb-6">
            {loggedIn
              ? 'Your email address is confirmed. You can now join activities, connect and message people.'
              : 'Your email address is confirmed. You can now sign in with confidence.'}
          </p>
          <Button fullWidth onClick={() => navigate(loggedIn ? '/dashboard' : '/login')}>
            {loggedIn ? 'Go to dashboard' : 'Go to login'}
          </Button>
        </div>
      )}

      {state === 'error' && (
        <div className="text-center py-2">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
            <AlertCircle size={26} className="text-red-600 dark:text-red-400" />
          </div>
          <h2 className="text-2xl font-bold text-[var(--text)] mb-2">Verification failed</h2>
          <p className="text-[var(--text-secondary)] mb-6">{message}</p>
          <div className="flex items-center justify-center gap-2 text-sm text-[var(--text-secondary)] mb-4">
            <MailCheck size={16} />
            You can request a fresh link from your account settings after signing in.
          </div>
          <Button fullWidth onClick={() => navigate('/login')}>
            Back to login
          </Button>
        </div>
      )}
    </Card>
  );
};
