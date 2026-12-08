import { Link, useLocation } from 'react-router-dom';
import { Smartphone } from 'lucide-react';

/**
 * Floating shortcut to the Android download page. Rendered once at the app root
 * so it stays visible on the landing page, auth screens and the signed-in app.
 */
export const MobileAppDownloadButton = () => {
  const { pathname } = useLocation();

  // No point advertising the download page while the visitor is on it.
  if (pathname === '/download') return null;

  return (
    <Link
      to="/download"
      aria-label="Download the Neighbourhood Connect mobile app"
      className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-black/25 transition hover:-translate-y-0.5 hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 focus:ring-offset-[var(--bg)]"
    >
      <Smartphone size={18} />
      <span className="hidden sm:inline">Get the mobile app</span>
      <span className="hidden rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide sm:inline">
        Android
      </span>
    </Link>
  );
};
