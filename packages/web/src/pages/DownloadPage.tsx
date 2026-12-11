import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CalendarDays,
  Camera,
  CheckCircle2,
  Download,
  Loader2,
  Lock,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Users,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { useMobileAppBuild } from '../hooks/useMobileAppBuild';
import {
  MOBILE_RELEASES_URL,
  MOBILE_WORKFLOW_URL,
  formatBuildDate,
  formatBytes,
} from '../lib/mobileApp';
import { useAuth } from '../store/authStore';

const features = [
  {
    icon: CalendarDays,
    title: 'Activities',
    text: 'Browse, join, host and manage neighbourhood activities from your phone.',
  },
  {
    icon: MessageCircle,
    title: 'Real-time chats',
    text: 'Activity conversations and direct messages arrive instantly.',
  },
  {
    icon: Users,
    title: 'People & connections',
    text: 'Send requests, accept, decline or withdraw — same rules as the web.',
  },
  {
    icon: Bell,
    title: 'Notifications',
    text: 'Connection requests, approvals and messages in the header bell.',
  },
  {
    icon: Camera,
    title: 'Photos',
    text: 'Take or pick a photo for your profile and your activities.',
  },
  {
    icon: Lock,
    title: 'Your own account',
    text: 'Sign in with the same account and see the same data as on the web.',
  },
];

const InstallStep = ({
  number,
  title,
  children,
}: {
  number: number;
  title: string;
  children: React.ReactNode;
}) => (
  <li className="flex gap-4">
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-light)] text-sm font-bold text-[var(--accent)]">
      {number}
    </span>
    <div>
      <p className="font-semibold text-[var(--text)]">{title}</p>
      <p className="text-sm text-[var(--text-secondary)]">{children}</p>
    </div>
  </li>
);

export const DownloadPage = () => {
  const { isAuthenticated } = useAuth();
  const { data: build, isLoading, isError, isFetching, refetch } = useMobileAppBuild();

  const backTarget = isAuthenticated ? '/dashboard' : '/';
  const backLabel = isAuthenticated ? 'Back to the app' : 'Back to home';

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--card)]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600">
              <span className="text-lg font-bold text-white">S</span>
            </div>
            <span className="hidden text-lg font-semibold text-[var(--text)] sm:block">
              Sahavaas
            </span>
          </Link>
          <Link
            to={backTarget}
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text)]"
          >
            <ArrowLeft size={16} />
            {backLabel}
          </Link>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden px-4 pb-16 pt-14 sm:px-6 lg:px-8">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-transparent to-teal-500/10" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
            <div>
              <Badge variant="success" className="mb-4">
                <Smartphone size={14} className="mr-1.5" /> Mobile app
              </Badge>
              <h1 className="mb-4 text-4xl font-bold leading-tight text-[var(--text)] sm:text-5xl">
                Sahavaas,
                <span className="text-[var(--accent)]"> in your pocket</span>
              </h1>
              <p className="mb-6 max-w-xl text-lg text-[var(--text-secondary)]">
                Download the Android app and keep up with your activities, chats and
                connections on the go. It talks to the same backend as the website, so
                everything you see is live — no demo data.
              </p>
              <ul className="space-y-2.5">
                {[
                  'Same account, same activities, same conversations',
                  'Real-time messages and notifications',
                  'Photos and profile details stored on our own server',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2 text-[var(--text-secondary)]">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Card padding="lg" className="shadow-xl shadow-black/5">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600">
                  <Smartphone size={24} />
                </div>
                <div>
                  <p className="text-lg font-semibold text-[var(--text)]">Android app</p>
                  <p className="text-sm text-[var(--text-secondary)]">
                    APK · Android 8.0 or newer
                  </p>
                </div>
              </div>

              {isLoading ? (
                <div className="space-y-3" aria-live="polite">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-12 w-full rounded-lg" />
                  <p className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                    <Loader2 size={14} className="animate-spin" /> Checking the latest build…
                  </p>
                </div>
              ) : isError ? (
                <div className="space-y-4">
                  <div className="flex gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-900/20">
                    <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-600" />
                    <div>
                      <p className="font-semibold text-[var(--text)]">
                        Couldn't check the download server
                      </p>
                      <p className="text-sm text-[var(--text-secondary)]">
                        Your connection to GitHub may be blocked. You can still open the
                        release page directly.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button
                      variant="secondary"
                      onClick={() => refetch()}
                      loading={isFetching}
                      leftIcon={<RefreshCw size={16} />}
                    >
                      Try again
                    </Button>
                    <a href={MOBILE_RELEASES_URL} target="_blank" rel="noreferrer">
                      <Button variant="outline" fullWidth>
                        Open release page
                      </Button>
                    </a>
                  </div>
                </div>
              ) : build ? (
                <div className="space-y-5">
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-[var(--text-secondary)]">Version</dt>
                      <dd className="font-semibold text-[var(--text)]">
                        {build.version ?? 'Latest'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--text-secondary)]">Size</dt>
                      <dd className="font-semibold text-[var(--text)]">
                        {formatBytes(build.sizeBytes) ?? '—'}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[var(--text-secondary)]">Updated</dt>
                      <dd className="font-semibold text-[var(--text)]">
                        {formatBuildDate(build.publishedAt) ?? '—'}
                      </dd>
                    </div>
                    {build.sha256 ? (
                      <div className="col-span-2">
                        <dt className="text-[var(--text-secondary)]">SHA-256 checksum</dt>
                        <dd className="break-all font-mono text-xs text-[var(--text)]">
                          {build.sha256}
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                  <a
                    href={build.downloadUrl}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-3 text-lg font-semibold text-white transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2"
                  >
                    <Download size={20} />
                    Download APK
                  </a>
                  <p className="text-center text-xs text-[var(--text-secondary)]">
                    Direct download from the official GitHub release. Compare the SHA-256
                    checksum after downloading if you want to verify the file.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-900/20">
                    <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-600" />
                    <div>
                      <p className="font-semibold text-[var(--text)]">
                        The Android build isn't published yet
                      </p>
                      <p className="text-sm text-[var(--text-secondary)]">
                        It's being prepared. Until then, the website has every feature —
                        same account, same data.
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    onClick={() => refetch()}
                    loading={isFetching}
                    leftIcon={<RefreshCw size={16} />}
                  >
                    Check again
                  </Button>
                  <details className="text-xs text-[var(--text-secondary)]">
                    <summary className="cursor-pointer select-none">
                      Building the app (maintainers)
                    </summary>
                    <p className="mt-2">
                      Run the <b>Android APK</b> workflow on GitHub Actions once with your
                      backend URL. It publishes the APK to the{' '}
                      <code className="rounded bg-[var(--bg)] px-1">mobile-latest</code>{' '}
                      release and this button starts working.
                    </p>
                    <a
                      href={MOBILE_WORKFLOW_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block font-medium text-[var(--accent)] hover:underline"
                    >
                      Open the workflow →
                    </a>
                  </details>
                </div>
              )}
            </Card>
          </div>
        </section>

        <section className="border-y border-[var(--border)] bg-[var(--card)] px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="mb-10 max-w-2xl">
              <Badge variant="info" className="mb-3">
                Install in a minute
              </Badge>
              <h2 className="mb-3 text-3xl font-bold text-[var(--text)]">
                How to install the APK
              </h2>
              <p className="text-[var(--text-secondary)]">
                Android asks for one extra confirmation the first time you install an app
                that isn't from the Play Store. That's normal and only takes a few taps.
              </p>
            </div>
            <ol className="grid gap-6 md:grid-cols-2">
              <InstallStep number={1} title="Download it on your phone">
                Tap <b>Download APK</b> on the Android phone you want to use. (On a
                computer, transfer the file to the phone afterwards.)
              </InstallStep>
              <InstallStep number={2} title="Allow installs from this source">
                Open the downloaded file. When Android warns you, choose <b>Settings</b>{' '}
                and allow your browser or Files app to install unknown apps, then go back.
              </InstallStep>
              <InstallStep number={3} title="Install and open">
                Tap <b>Install</b>, wait for it to finish, then tap <b>Open</b>.
              </InstallStep>
              <InstallStep number={4} title="Sign in with your existing account">
                Use the same email and password as the website. Your activities,
                connections, chats and notifications are already there.
              </InstallStep>
            </ol>
          </div>
        </section>

        <section className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="mb-10 text-center">
              <h2 className="mb-3 text-3xl font-bold text-[var(--text)]">
                Everything from the website, on your phone
              </h2>
              <p className="mx-auto max-w-2xl text-[var(--text-secondary)]">
                The Android app is built from this project's mobile codebase and uses the
                same real API — not a mock-up.
              </p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon: Icon, title, text }) => (
                <Card key={title} padding="lg">
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-light)] text-[var(--accent)]">
                    <Icon size={22} />
                  </div>
                  <h3 className="mb-1.5 font-semibold text-[var(--text)]">{title}</h3>
                  <p className="text-sm text-[var(--text-secondary)]">{text}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 pb-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <Card padding="lg">
              <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
                <div className="max-w-2xl">
                  <h2 className="mb-3 flex items-center gap-2 text-xl font-semibold text-[var(--text)]">
                    <ShieldCheck size={20} className="text-emerald-500" /> Good to know
                  </h2>
                  <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
                    <li>
                      <b className="text-[var(--text)]">Android only for now.</b> On an
                      iPhone, the website works in Safari with the same account.
                    </li>
                    <li>
                      <b className="text-[var(--text)]">
                        Installed directly, not via Google Play.
                      </b>{' '}
                      The APK is signed and safe to sideload; Android simply asks you to
                      confirm the source.
                    </li>
                    <li>
                      <b className="text-[var(--text)]">Managed work phones may block it.</b>{' '}
                      If your organisation blocks unknown apps, use the website instead.
                    </li>
                  </ul>
                </div>
                <div className="shrink-0">
                  <a href={MOBILE_RELEASES_URL} target="_blank" rel="noreferrer">
                    <Button variant="secondary" leftIcon={<Smartphone size={16} />}>
                      All builds
                    </Button>
                  </a>
                </div>
              </div>
            </Card>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--card)] px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-sm text-[var(--text-secondary)] sm:flex-row">
          <p>© 2026 Sahavaas. All rights reserved.</p>
          <Link to="/" className="font-medium text-[var(--accent)] hover:underline">
            Back to the website
          </Link>
        </div>
      </footer>
    </div>
  );
};
