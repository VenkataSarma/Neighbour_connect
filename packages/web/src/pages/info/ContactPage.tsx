import { useState, type FormEvent } from 'react';
import { CheckCircle2, Mail, Send } from 'lucide-react';
import { InfoPage, InfoSection } from '../../components/layout/InfoPage';
import { CONTACT_EMAIL } from '../../lib/links';
import api from '../../lib/api';

interface ContactForm {
  name: string;
  email: string;
  description: string;
}

const emptyForm: ContactForm = { name: '', email: '', description: '' };

export const ContactPage = () => {
  const [form, setForm] = useState<ContactForm>(emptyForm);
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setIsSending(true);

    try {
      await api.post('/contact', {
        name: form.name.trim(),
        email: form.email.trim(),
        description: form.description.trim(),
      });
      setSent(true);
      setForm(emptyForm);
    } catch (err: any) {
      const serverMessage = err?.response?.data?.message;
      const firstFieldError = err?.response?.data?.errors?.[0]?.message;
      setError(serverMessage || firstFieldError || 'Unable to send your message. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <InfoPage
      title="Contact Us"
      description="Questions, feedback, or an idea for Sahavaas? Send us a message and our team will review it."
      path="/contact"
      eyebrow="Get in touch"
    >
      <InfoSection title="Send us a message">
        {sent ? (
          <div className="flex items-start gap-4 rounded-xl border border-[var(--border)] bg-[var(--accent-light)] p-5">
            <CheckCircle2 size={24} className="mt-0.5 shrink-0 text-[var(--accent)]" />
            <div className="space-y-2">
              <p className="font-semibold text-[var(--text)]">Message sent!</p>
              <p>
                Thank you for reaching out. Your details have been received for review and
                emailed to our team. We will get back to you soon.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="text-sm font-semibold text-[var(--accent)] underline"
              >
                Send another message
              </button>
            </div>
          </div>
        ) : (
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label
                htmlFor="contact-name"
                className="mb-1.5 block text-sm font-semibold text-[var(--text)]"
              >
                Name <span className="text-[var(--error)]">*</span>
              </label>
              <input
                id="contact-name"
                name="name"
                type="text"
                required
                minLength={2}
                maxLength={100}
                autoComplete="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your full name"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-[var(--text)] outline-none transition-colors focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="mb-1.5 block text-sm font-semibold text-[var(--text)]"
              >
                Email <span className="text-[var(--error)]">*</span>
              </label>
              <input
                id="contact-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-[var(--text)] outline-none transition-colors focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label
                htmlFor="contact-description"
                className="mb-1.5 block text-sm font-semibold text-[var(--text)]"
              >
                Why do you want to contact us? <span className="text-[var(--error)]">*</span>
              </label>
              <textarea
                id="contact-description"
                name="description"
                required
                minLength={10}
                maxLength={2000}
                rows={6}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Tell us what is on your mind..."
                className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-[var(--text)] outline-none transition-colors focus:border-[var(--accent)]"
              />
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Please write at least 10 characters so we can understand how to help.
              </p>
            </div>

            {error ? (
              <p
                role="alert"
                className="rounded-xl border border-[var(--error)]/30 bg-[var(--error)]/10 px-4 py-3 text-sm text-[var(--error)]"
              >
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={isSending}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send size={16} />
              {isSending ? 'Sending…' : 'Send'}
            </button>
          </form>
        )}
      </InfoSection>

      <InfoSection title="Or email us directly">
        <p className="flex items-center gap-2">
          <Mail size={16} className="shrink-0 text-[var(--accent)]" />
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium underline">
            {CONTACT_EMAIL}
          </a>
        </p>
      </InfoSection>
    </InfoPage>
  );
};
