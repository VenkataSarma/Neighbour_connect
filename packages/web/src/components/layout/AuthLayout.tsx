import { Link, Outlet } from 'react-router-dom';

export const AuthLayout = () => {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link
            to="/"
            aria-label="Sahavaas home"
            className="inline-flex items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <img src="/logo-transparent.png" alt="Sahavaas" className="h-12 w-auto object-contain" />
          </Link>
          <p className="text-[var(--text-secondary)] mt-3">Find people. Share interests. Experience more.</p>
        </div>
        <Outlet />
      </div>
    </div>
  );
};
