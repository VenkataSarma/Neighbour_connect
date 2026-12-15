import { useState } from 'react';
import { AlertCircle, CheckCircle2, MailCheck, RefreshCw, ShieldCheck } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useAuth } from '../../store/authStore';
import api from '../../lib/api';

interface EmailVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Status = { type: 'success' | 'error'; text: string } | null;

/**
 * Prompt shown to accounts signed in with email and password that have not
 * confirmed their address yet. Google sign-in accounts arrive verified, so they
 * never see this. Joining activities, connecting and messaging are enforced on
 * the server; this popup explains the restriction and offers resend/retry.
 */
export const EmailVerificationModal = ({ isOpen, onClose }: EmailVerificationModalProps) => {
  const { user, updateUser } = useAuth();
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  if (!user) return null;

  const handleResend = async () => {
    setSending(true);
    setStatus(null);

    try {
      await api.post('/auth/resend-verification');
      setStatus({
        type: 'success',
        text: `Verification email sent to ${user.email}. Check your inbox and spam folder.`,
      });
    } catch (error: any) {
      setStatus({
        type: 'error',
        text:
          error.response?.data?.message ||
          'Could not send the verification email. Please try again shortly.',
      });
    } finally {
      setSending(false);
    }
  };

  const handleCheck = async () => {
    setChecking(true);
    setStatus(null);

    try {
      const { data } = await api.get('/auth/me');
      const fresh = data?.data?.user;

      if (fresh?.isEmailVerified) {
        updateUser({
          ...fresh,
          profile: data.data.profile ?? user.profile,
        });
        setStatus({ type: 'success', text: 'Email verified. Welcome aboard!' });
      } else {
        setStatus({
          type: 'error',
          text: "We haven't seen the verification yet. Open the link in your email, then try again.",
        });
      }
    } catch (error: any) {
      setStatus({
        type: 'error',
        text: error.response?.data?.message || 'Could not check your verification status.',
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Verify your email" size="sm">
      <div className="space-y-5">
        <div className="flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent-light)]">
            <MailCheck size={28} className="text-[var(--accent)]" />
          </div>
        </div>

        <div className="text-center">
          <p className="text-[var(--text)]">
            We sent a verification link to{' '}
            <span className="font-medium break-all">{user.email}</span>.
          </p>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            You can browse Sahavaas now, but you need to verify your email before joining
            activities, connecting with people or sending messages.
          </p>
        </div>

        {status && (
          <div
            className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
              status.type === 'success'
                ? 'border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-900/20 dark:text-green-400'
                : 'border-red-200 bg-red-50 text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400'
            }`}
          >
            {status.type === 'success' ? (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            ) : (
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
            )}
            <span>{status.text}</span>
          </div>
        )}

        <div className="space-y-2">
          <Button
            fullWidth
            loading={checking}
            onClick={handleCheck}
            leftIcon={<ShieldCheck size={18} />}
          >
            I've verified my email
          </Button>
          <Button
            fullWidth
            variant="secondary"
            loading={sending}
            onClick={handleResend}
            leftIcon={<RefreshCw size={18} />}
          >
            Resend verification email
          </Button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="block w-full text-center text-sm text-[var(--text-secondary)] hover:text-[var(--accent)]"
        >
          I'll verify later
        </button>
      </div>
    </Modal>
  );
};
