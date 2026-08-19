import { useState, useContext } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';

const NAV_LINKS = [
  { label: 'Browse Internships', to: '/internships' },
  { label: 'AI Match', to: '/ai-match' },
  { label: 'CV Feedback', to: '/cv-feedback' },
  { label: 'How It Works', to: '/how-it-works' },
];

export default function TopNavBar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, isAdmin, user, logout } = useContext(AuthContext);

  const navLinkClass = ({ isActive }) =>

    `relative text-[14px] transition-colors duration-150 py-1 font-medium ${
      isActive
        ? 'text-primary font-semibold border-b-2 border-primary'
        : 'text-text-md hover:text-primary'
    }`;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 w-full h-[68px] bg-white/90 backdrop-blur-md border-b border-surface-3 shadow-sm">
      <div className="h-full w-full px-6 md:px-10 xl:px-16 flex items-center justify-between gap-6 max-w-container-max mx-auto">
        {/* Brand */}
        <Link
          to="/"
          className="flex items-center gap-2 text-primary font-display font-extrabold text-[22px] tracking-tight select-none"
        >
          <span className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center font-bold text-[14px]">
            IK
          </span>
          InternKH
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-7 lg:gap-9">
          {NAV_LINKS.map(({ label, to }) => (
            <NavLink key={to} to={to} className={navLinkClass}>
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Auth Buttons */}
        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              {isAdmin ? (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent bg-accent-light px-3.5 py-2 rounded-xl hover:bg-accent/20 transition-colors"
                >
                  <span className="material-symbols-rounded text-[16px]">admin_panel_settings</span>
                  Admin Portal
                </Link>
              ) : (
                <Link
                  to="/dashboard"
                  className="text-[14px] font-semibold text-primary px-4 py-2 rounded-xl hover:bg-surface-2 transition-colors"
                >
                  Dashboard
                </Link>
              )}
              <button
                onClick={() => logout('/')}
                className="text-[13px] font-semibold text-error bg-error-bg hover:bg-error/20 px-4 py-2 rounded-xl transition-colors"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/signin"
                className="text-[14px] font-medium text-text-md hover:text-primary px-4 py-2 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/signup"
                className="text-[13px] font-semibold text-white bg-primary hover:bg-primary-light px-5 py-2.5 rounded-xl shadow-sm hover:shadow-md transition-all active:scale-95"
              >
                Get Started
              </Link>
            </>
          )}
        </div>


        {/* Mobile Hamburger Button */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden flex items-center justify-center text-text-md hover:text-primary p-2 transition-colors ml-auto"
          aria-label="Toggle menu"
        >
          <span className="material-symbols-rounded text-[26px]">
            {mobileOpen ? 'close' : 'menu'}
          </span>
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden absolute top-[68px] left-0 right-0 bg-white border-b border-surface-3 shadow-lg px-6 py-5 flex flex-col gap-3">
          <nav className="flex flex-col gap-2">
            {NAV_LINKS.map(({ label, to }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `text-[15px] py-2.5 font-medium border-b border-surface-2 last:border-0 ${
                    isActive ? 'text-primary font-bold' : 'text-text-md'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex flex-col gap-2 pt-3 border-t border-surface-3">
            {isAuthenticated ? (
              <>
                {isAdmin ? (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center py-2.5 rounded-xl bg-accent-light text-accent font-semibold text-sm flex items-center justify-center gap-1.5"
                  >
                    <span className="material-symbols-rounded text-base">admin_panel_settings</span>
                    Admin Portal
                  </Link>
                ) : (
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center py-2.5 rounded-xl bg-surface-2 text-primary font-semibold text-sm"
                  >
                    Dashboard
                  </Link>
                )}
                <button
                  onClick={() => {
                    logout('/');
                    setMobileOpen(false);
                  }}
                  className="w-full text-center py-2.5 rounded-xl bg-error-bg text-error font-semibold text-sm"
                >
                  Logout
                </button>
              </>
            ) : (

              <>
                <Link
                  to="/signin"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center py-2.5 text-text-md hover:text-primary font-medium text-sm"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center py-2.5 rounded-xl bg-primary text-white font-semibold text-sm shadow-sm"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}