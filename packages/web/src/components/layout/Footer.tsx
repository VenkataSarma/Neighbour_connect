import { Link } from 'react-router-dom';

/**
 * Site-wide footer. Rendered once by App.tsx so every route (landing, auth,
 * app pages and the download page) ends with the same links.
 */
export const Footer = () => (
  <footer className="border-t border-[var(--border)] bg-[var(--card)] px-4 py-16">
    <div className="mx-auto max-w-7xl">
      <div className="mb-12 grid gap-8 md:grid-cols-5">
        <div className="md:col-span-2">
          <Link to="/" className="mb-6 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600">
              <span className="text-lg font-bold text-white">S</span>
            </div>
            <span className="text-xl font-semibold">Sahavaas</span>
          </Link>
          <p className="mb-6 max-w-sm text-[var(--text-secondary)]">
            Building real connections in a digital world. Find your tribe, share your
            passions, experience more together.
          </p>
          <div className="flex gap-4">
            <a href="#" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]" aria-label="Twitter">
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24"><path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2c9 5 20 0 20-11.5a4.5 4.5 0 00-.08-.83A7.72 7.72 0 0023 3z" /></svg>
            </a>
            <a href="#" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]" aria-label="Instagram">
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" /><line x1="17.5" y1="6.5" x2="17.51" y2="6.5" /></svg>
            </a>
            <a href="#" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]" aria-label="LinkedIn">
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24"><path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6z" /><rect x="2" y="9" width="4" height="12" /><circle cx="4" cy="4" r="2" /></svg>
            </a>
          </div>
        </div>

        <div>
          <h4 className="mb-4 font-semibold text-[var(--text)]">Explore</h4>
          <ul className="space-y-2">
            <li><Link to="/activities" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]">Browse Activities</Link></li>
            <li><Link to="/people" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]">Discover People</Link></li>
            <li><Link to="/categories" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]">Categories</Link></li>
            <li><Link to="/activities/create" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]">Create Activity</Link></li>
            <li><Link to="/download" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]">Get the Android app</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 font-semibold text-[var(--text)]">Community</h4>
          <ul className="space-y-2">
            <li><Link to="/guidelines" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]">Community Guidelines</Link></li>
            <li><Link to="/safety" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]">Safety Center</Link></li>
            <li><Link to="/help" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]">Help Center</Link></li>
            <li><Link to="/blog" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]">Blog</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 font-semibold text-[var(--text)]">Company</h4>
          <ul className="space-y-2">
            <li><Link to="/about" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]">About Us</Link></li>
            <li><Link to="/careers" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]">Careers</Link></li>
            <li><Link to="/press" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]">Press</Link></li>
            <li><Link to="/contact" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]">Contact</Link></li>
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
