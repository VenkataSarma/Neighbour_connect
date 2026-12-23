import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Seo } from '../Seo';

interface InfoPageProps {
  title: string;
  description: string;
  path: string;
  eyebrow?: string;
  children: ReactNode;
}

/** Shared shell for Sahavaas public information pages. */
export const InfoPage = ({
  title,
  description,
  path,
  eyebrow = 'Sahavaas',
  children,
}: InfoPageProps) => (
  <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
    <Seo title={title} description={description} path={path} />

    <Link
      to="/"
      className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]"
    >
      <ArrowLeft size={16} />
      Back to home
    </Link>

    <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
      {eyebrow}
    </p>
    <h1 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
    <p className="mb-10 text-base text-[var(--text-secondary)]">{description}</p>

    <div className="space-y-6 text-[var(--text-secondary)]">{children}</div>
  </div>
);

interface InfoSectionProps {
  title: string;
  children: ReactNode;
}

export const InfoSection = ({ title, children }: InfoSectionProps) => (
  <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm sm:p-8">
    <h2 className="mb-3 text-xl font-semibold text-[var(--text)]">{title}</h2>
    <div className="space-y-3 leading-relaxed">{children}</div>
  </section>
);
