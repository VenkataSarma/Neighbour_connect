import { Link } from 'react-router-dom';
import { SOCIAL_LINKS } from '../../lib/links';

const footerLinkClass =
  'text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]';
const socialLinkClass =
  'inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]';

/**
 * Site-wide footer. Rendered once by App.tsx so every route (landing, auth,
 * app pages and the download page) ends with the same links.
 */
export const Footer = () => (
  <footer className="border-t border-[var(--border)] bg-[var(--card)] px-4 py-16">
    <div className="mx-auto max-w-7xl">
      <div className="mb-12 grid gap-8 md:grid-cols-5">
        <div className="md:col-span-2">
          <Link
            to="/"
            aria-label="Sahavaas home"
            className="mb-6 inline-flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <img src="/logo-transparent.png" alt="Sahavaas" className="h-10 w-auto object-contain" />
          </Link>
          <p className="mb-6 max-w-sm text-[var(--text-secondary)]">
            Building real connections in a digital world. Find your tribe, share your
            passions, experience more together.
          </p>
          <div className="flex gap-3">
            <a
              href={SOCIAL_LINKS.x}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Sahavaas on X"
              className={socialLinkClass}
            >
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
            <a
              href={SOCIAL_LINKS.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Sahavaas on LinkedIn"
              className={socialLinkClass}
            >
              <svg className="h-[18px] w-[18px]" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 11-4.124 0 2.062 2.062 0 014.124 0zm-3.55 13.019V9h3.414v11.452H1.787zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
              </svg>
            </a>
            <a
              href={SOCIAL_LINKS.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Sahavaas on Instagram"
              className={socialLinkClass}
            >
              <svg
                className="h-[18px] w-[18px]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
              </svg>
            </a>
          </div>
        </div>

        <div>
          <h4 className="mb-4 font-semibold text-[var(--text)]">Explore</h4>
          <ul className="space-y-2">
            <li><Link to="/activities" className={footerLinkClass}>Browse Activities</Link></li>
            <li><Link to="/people" className={footerLinkClass}>Discover People</Link></li>
            <li><Link to="/activities/create" className={footerLinkClass}>Create Activity</Link></li>
            <li><Link to="/download" className={footerLinkClass}>Get the Android app</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 font-semibold text-[var(--text)]">Community</h4>
          <ul className="space-y-2">
            <li><Link to="/community-guidelines" className={footerLinkClass}>Community Guidelines</Link></li>
            <li><Link to="/help" className={footerLinkClass}>Help Center</Link></li>
            <li><Link to="/blog" className={footerLinkClass}>Blog</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 font-semibold text-[var(--text)]">Company</h4>
          <ul className="space-y-2">
            <li><Link to="/about" className={footerLinkClass}>About Us</Link></li>
            <li><Link to="/careers" className={footerLinkClass}>Careers</Link></li>
            <li><Link to="/contact" className={footerLinkClass}>Contact</Link></li>
          </ul>
        </div>
      </div>

      <div className="flex flex-col items-center justify-between border-t border-[var(--border)] pt-8 md:flex-row">
        <p className="text-sm text-[var(--text-secondary)]">© 2026 Sahavaas. All rights reserved.</p>
        <div className="mt-4 flex gap-6 md:mt-0">
          <Link to="/privacy" className="text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]">Privacy Policy</Link>
          <Link to="/terms" className="text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]">Terms of Service</Link>
          <Link to="/cookies" className="text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]">Cookie Policy</Link>
        </div>
      </div>
    </div>
  </footer>
);
