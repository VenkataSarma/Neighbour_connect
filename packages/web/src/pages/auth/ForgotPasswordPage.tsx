import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import api from '../../lib/api';

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const trimmed = email.trim();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError('Enter a valid email address.');
      return;
    }

    try {
      setIsLoading(true);
      setError('');
      // The API intentionally returns the same response whether or not the
      // address exists, so we never reveal which emails are registered.
      await api.post('/auth/forgot-password', { email: trimmed });
      setSent(true);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not send the reset email. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (sent) {
    return (
      <Card padding="lg">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-full bg-[var(--accent-light)] flex items-center justify-center">
            <Mail size={20} className="text-[var(--accent)]" />
          </div>
          <h2 className="text-2xl font-bold text-[var(--text)]">Check your email</h2>
        </div>
        <p className="text-[var(--text-secondary)] mb-6">
          If an account exists for <span className="font-medium text-[var(--text)]">{email.trim()}</span>,
          we&apos;ve sent a link to reset your password. The link expires in one hour.
        </p>
        <p className="text-sm text-[var(--text-secondary)] mb-6">
          Didn&apos;t get it? Check your spam folder, or{' '}
          <button
            type="button"
            onClick={() => setSent(false)}
            className="text-[var(--accent)] hover:underline font-medium"
          >
            try another email
          </button>
          .
        </p>
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--accent)] hover:underline font-medium"
        >
          <ArrowLeft size={16} /> Back to login
        </Link>
      </Card>
    );
  }

  return (
    <Card padding="lg">
      <h2 className="text-2xl font-bold text-[var(--text)] mb-2">Forgot password?</h2>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        Enter the email associated with your account and we&apos;ll send you a link to reset it.
      </p>

      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="your@email.com"
          leftIcon={<Mail size={18} />}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />

        <Button type="submit" fullWidth loading={isLoading}>
          Send reset link
        </Button>
      </form>

      <div className="mt-6 text-center text-sm">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-[var(--accent)] hover:underline font-medium"
        >
          <ArrowLeft size={16} /> Back to login
        </Link>
      </div>
    </Card>
  );
};
