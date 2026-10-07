import { useContext, useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { api } from '../../api/client';

const navItems = [
  { label: 'Dashboard', icon: 'dashboard', to: '/admin', end: true },
  { label: 'Manage Internships', icon: 'work', to: '/admin/internships' },
  { label: 'User Management', icon: 'people', to: '/admin/users' },
  { label: 'Verification Queue', icon: 'pending_actions', to: '/admin/verification' },
];

export default function AdminSidebar() {
  const { user, logout } = useContext(AuthContext);
  const location = useLocation();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    let active = true;
    api.get('/admin/stats').then(stats => {
      if (active) setPendingCount(stats.pending_verifications || 0);
    }).catch(() => {});
    return () => { active = false; };
  }, [location.pathname]);

  const handleLogout = () => {
    logout('/admin/signin');
  };

  return (
    <aside className="w-64 bg-white flex-shrink-0 flex flex-col border-r border-surface-3 h-screen sticky top-0 z-40">
      {/* Brand Header */}
      <div className="p-6 flex items-center gap-3 border-b border-surface-3">
        <div className="w-9 h-9 bg-primary text-white rounded-xl flex items-center justify-center font-display font-bold text-[18px]">
          IK
        </div>
        <div>
          <h1 className="font-display font-bold text-[16px] text-primary tracking-tight leading-tight">
            InternKH
          </h1>
          <span className="text-[10px] uppercase font-bold tracking-widest text-accent bg-accent-light px-2 py-0.5 rounded">
            Admin Portal
          </span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        <div className="text-[10px] font-bold uppercase tracking-widest text-text-lo px-3 py-2">
          Management
        </div>

        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all text-[14px] ${
                isActive
                  ? 'bg-primary text-white font-semibold shadow-sm'
                  : 'text-text-md hover:bg-surface-2 hover:text-text-hi font-medium'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`material-symbols-rounded text-[20px] ${
                    isActive ? 'text-white' : 'text-text-lo'
                  }`}
                >
                  {item.icon}
                </span>
                <span className="flex-1">{item.label}</span>
                {item.to === '/admin/verification' && pendingCount > 0 && (
                  <span className="w-5 h-5 bg-warning text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {pendingCount > 9 ? '9+' : pendingCount}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom Admin Profile & Logout */}
      <div className="p-4 border-t border-surface-3 bg-surface-2/40 flex flex-col gap-2">
        <div className="flex items-center gap-3 px-2 py-1.5">
          <div className="w-9 h-9 rounded-full bg-primary-pale text-primary font-bold text-[13px] flex items-center justify-center shrink-0">
            {user?.name ? user.name[0].toUpperCase() : 'A'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-text-hi truncate">
              {user?.name || 'Administrator'}
            </p>
            <p className="text-[11px] text-text-lo truncate">
              {user?.email || 'Administrator'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 mt-1">
          <Link
            to="/"
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-text-md hover:text-primary hover:bg-surface-2 text-[12px] font-medium transition-colors"
          >
            <span className="material-symbols-rounded text-[16px]">arrow_back</span>
            <span>Site</span>
          </Link>
          <button
            onClick={handleLogout}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-error hover:bg-error-bg text-[12px] font-semibold transition-colors"
          >
            <span className="material-symbols-rounded text-[16px]">logout</span>
            <span>Log Out</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
