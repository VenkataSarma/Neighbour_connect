import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../../store/authStore';
import { useTheme } from '../../store/themeStore';
import { Bell, MessageCircle, Menu, Moon, Sun, User, LogOut, Settings, Calendar, Users, Home, Smartphone } from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { useState, useEffect } from 'react';
import { resolveAssetUrl, EMAIL_VERIFICATION_REQUIRED_EVENT } from '../../lib/api';
import { useUnreadNotificationCount } from '../../hooks/useNotifications';
import { LocationMenu } from './LocationMenu';
import { ProfileOnboardingModal } from '../onboarding/ProfileOnboardingModal';
import { EmailVerificationModal } from '../auth/EmailVerificationModal';

export const AppLayout = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { data: unreadCount = 0 } = useUnreadNotificationCount();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showVerification, setShowVerification] = useState(false);

  // Email/password accounts start unverified; Google sign-in accounts are
  // already verified. "Later" only hides the prompt for this browser session,
  // the server still blocks gated actions until the address is confirmed.
  useEffect(() => {
    if (!user) {
      setShowVerification(false);
      return;
    }

    const skipped =
      sessionStorage.getItem(`email-verification-skipped:${user._id}`) === '1';
    setShowVerification(user.isEmailVerified === false && !skipped);
  }, [user?._id, user?.isEmailVerified]);

  // Reopen the prompt whenever an action is rejected for an unverified email.
  useEffect(() => {
    const handleVerificationRequired = () => {
      if (!user) return;
      sessionStorage.removeItem(`email-verification-skipped:${user._id}`);
      setShowVerification(true);
    };

    window.addEventListener(EMAIL_VERIFICATION_REQUIRED_EVENT, handleVerificationRequired);
    return () =>
      window.removeEventListener(EMAIL_VERIFICATION_REQUIRED_EVENT, handleVerificationRequired);
  }, [user]);

  const dismissVerification = () => {
    if (user) {
      sessionStorage.setItem(`email-verification-skipped:${user._id}`, '1');
    }
    setShowVerification(false);
  };

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-[var(--card)] border-b border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link
              to="/dashboard"
              aria-label="Sahavaas home"
              className="flex items-center shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <img src="/logo-transparent.png" alt="Sahavaas" className="h-12 w-auto object-contain shrink-0" />
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-6">
              <Link to="/dashboard" className="text-[var(--text)] hover:text-[var(--accent)] transition-colors flex items-center gap-2">
                <Home size={20} />
                <span>Home</span>
              </Link>
              <Link to="/activities" className="text-[var(--text)] hover:text-[var(--accent)] transition-colors flex items-center gap-2">
                <Calendar size={20} />
                <span>Activities</span>
              </Link>
              <Link to="/people" className="text-[var(--text)] hover:text-[var(--accent)] transition-colors flex items-center gap-2">
                <Users size={20} />
                <span>People</span>
              </Link>
              <Link to="/messages" className="text-[var(--text)] hover:text-[var(--accent)] transition-colors relative flex items-center gap-2">
                <MessageCircle size={20} />
                <span>Messages</span>
              </Link>
            </div>

            {/* Right side */}
            <div className="flex items-center gap-3">
              <LocationMenu />

              <button
                onClick={toggleTheme}
                className="p-2 rounded-lg hover:bg-[var(--accent-light)] text-[var(--text)] transition-colors"
              >
                {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
              </button>

              <Link to="/notifications" className="p-2 rounded-lg hover:bg-[var(--accent-light)] text-[var(--text)] transition-colors relative">
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-semibold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>

              {/* User menu */}
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2"
                >
                  <Avatar src={resolveAssetUrl(user?.profile?.profilePhoto)} fallback={user?.fullName} size="sm" />
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-[var(--card)] border border-[var(--border)] rounded-lg shadow-lg py-1">
                    <Link
                      to={`/profile/${user?._id}`}
                      className="flex items-center gap-2 px-4 py-2 hover:bg-[var(--accent-light)] text-[var(--text)]"
                      onClick={() => setShowUserMenu(false)}
                    >
                      <User size={16} />
                      <span>Profile</span>
                    </Link>
                    <Link
                      to="/settings"
                      className="flex items-center gap-2 px-4 py-2 hover:bg-[var(--accent-light)] text-[var(--text)]"
                      onClick={() => setShowUserMenu(false)}
                    >
                      <Settings size={16} />
                      <span>Settings</span>
                    </Link>
                    <Link
                      to="/download"
                      className="flex items-center gap-2 px-4 py-2 hover:bg-[var(--accent-light)] text-[var(--text)]"
                      onClick={() => setShowUserMenu(false)}
                    >
                      <Smartphone size={16} />
                      <span>Get mobile app</span>
                    </Link>
                    <button
                      onClick={() => {
                        logout();
                        setShowUserMenu(false);
                      }}
                      className="flex items-center gap-2 px-4 py-2 hover:bg-[var(--accent-light)] text-[var(--text)] w-full"
                    >
                      <LogOut size={16} />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Mobile menu button */}
              <button
                onClick={() => setShowMobileMenu(!showMobileMenu)}
                className="md:hidden p-2 rounded-lg hover:bg-[var(--accent-light)] text-[var(--text)]"
              >
                <Menu size={20} />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {showMobileMenu && (
          <div className="md:hidden border-t border-[var(--border)] py-2">
            <Link to="/dashboard" className="block px-4 py-2 hover:bg-[var(--accent-light)] text-[var(--text)]">
              Home
            </Link>
            <Link to="/activities" className="block px-4 py-2 hover:bg-[var(--accent-light)] text-[var(--text)]">
              Activities
            </Link>
            <Link to="/people" className="block px-4 py-2 hover:bg-[var(--accent-light)] text-[var(--text)]">
              People
            </Link>
            <Link to="/messages" className="block px-4 py-2 hover:bg-[var(--accent-light)] text-[var(--text)]">
              Messages
            </Link>
            <Link
              to="/download"
              className="flex items-center gap-2 px-4 py-2 hover:bg-[var(--accent-light)] text-[var(--text)]"
              onClick={() => setShowMobileMenu(false)}
            >
              <Smartphone size={18} />
              <span>Download the mobile app</span>
            </Link>
          </div>
        )}
      </nav>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>

      {/* Email verification comes first so the profile setup is not shown over it. */}
      <EmailVerificationModal isOpen={showVerification} onClose={dismissVerification} />

      {/* First-login profile setup. Uses the same details as the profile page. */}
      <ProfileOnboardingModal paused={showVerification} />
    </div>
  );
};
