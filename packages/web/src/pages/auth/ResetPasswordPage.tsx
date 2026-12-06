import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import api from '../../lib/api';

export const ResetPasswordPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [expired, setExpired] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setIsLoading(true);
      setError('');
      await api.post('/auth/reset-password', { token, password });
      navigate('/login', {
        replace: true,
        state: { message: 'Password reset successful. Please sign in with your new password.' },
      });
    } catch (err: any) {
      const message =
        err.response?.data?.message || 'Could not reset your password. Please try again.';
      setError(message);
      if (err.response?.status === 400) {
        setExpired(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (!token) {
    return (
      <Card padding="lg">
        <h2 className="text-2xl font-bold text-[var(--text)] mb-3">Invalid reset link</h2>
        <p className="text-[var(--text-secondary)] mb-6">
          This password reset link is missing its token. Request a new link to continue.
        </p>
        <Button fullWidth onClick={() => navigate('/forgot-password')}>
          Request a new link
        </Button>
      </Card>
    );
  }

  return (
    <Card padding="lg">
      <h2 className="text-2xl font-bold text-[var(--text)] mb-2">Set a new password</h2>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        Choose a strong password of at least 8 characters.
      </p>

      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400 text-sm">
          {error}
          {expired && (
            <>
              {' '}
              <Link to="/forgot-password" className="underline font-medium">
                Request a new link
              </Link>
              .
            </>
          )}
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          label="New password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="••••••••"
          leftIcon={<Lock size={18} />}
          rightIcon={
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="focus:outline-none"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          }
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          hint="At least 8 characters"
        />

        <Input
          label="Confirm new password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="••••••••"
          leftIcon={<Lock size={18} />}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
        />

        <Button type="submit" fullWidth loading={isLoading}>
          Reset password
        </Button>
      </form>

      <div className="mt-6 text-center text-sm text-[var(--text-secondary)]">
        Remembered it?{' '}
        <Link to="/login" className="text-[var(--accent)] hover:underline font-medium">
          Back to login
        </Link>
      </div>
    </Card>
  );
};
