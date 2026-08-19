import { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';

export default function AdminSignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { login, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const formData = new URLSearchParams();
      formData.append('username', email);
      formData.append('password', password);

      const response = await fetch('http://localhost:8000/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Incorrect admin email or password');
      }

      // Check role
      if (data.user?.role !== 'admin') {
        logout();
        throw new Error('Access Denied: This account is registered as a Student and does not have admin permissions.');
      }

      // Save token and user info
      login(data.access_token, data.user);
      navigate('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-surface-2 p-6">
      <div className="max-w-[420px] w-full bg-white rounded-3xl p-8 md:p-10 shadow-2xl border border-surface-3">
        {/* Brand */}
        <div className="text-center mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-primary font-display font-bold text-[24px] tracking-tight leading-none select-none"
          >
            <span className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center text-sm font-bold">
              IK
            </span>
            InternKH <span className="text-accent text-[12px] uppercase font-bold tracking-widest bg-accent-light px-2 py-0.5 rounded-md">Admin</span>
          </Link>
          <p className="text-text-md text-[14px] mt-3">
            Sign in with administrator credentials to manage platform data.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-error-bg text-error rounded-xl text-xs font-medium leading-relaxed flex items-start gap-2">
            <span className="material-symbols-rounded text-base shrink-0 mt-0.5">error</span>
            <span>{error}</span>
          </div>
        )}

        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-email" className="text-[13px] font-semibold text-text-hi">
              Admin Email
            </label>
            <div className="relative">
              <span className="material-symbols-rounded absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-text-lo pointer-events-none">
                admin_panel_settings
              </span>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@internkh.com"
                className="w-full bg-surface-2 border border-transparent rounded-xl pl-10 pr-4 py-3 text-[14px] text-text-hi placeholder:text-text-lo focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all outline-none"
                required
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-password" className="text-[13px] font-semibold text-text-hi">
              Password
            </label>
            <div className="relative">
              <span className="material-symbols-rounded absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-text-lo pointer-events-none">
                lock
              </span>
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-surface-2 border border-transparent rounded-xl pl-10 pr-12 py-3 text-[14px] text-text-hi placeholder:text-text-lo focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all outline-none"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-lo hover:text-text-hi transition-colors"
              >
                <span className="material-symbols-rounded text-[18px]">
                  {showPassword ? 'visibility' : 'visibility_off'}
                </span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full bg-primary text-white py-3.5 rounded-xl font-bold text-[15px] hover:bg-primary-light shadow-md hover:shadow-lg transition-all text-center disabled:opacity-70 active:scale-95 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Verifying Permissions...
              </>
            ) : (
              'Sign In as Admin'
            )}
          </button>
        </form>
        
        <div className="mt-8 pt-6 border-t border-surface-2 flex flex-col items-center gap-3 text-center">
          <Link
            to="/signin"
            className="text-[13px] font-semibold text-primary hover:underline"
          >
            Are you a student? Sign in here →
          </Link>
          <Link
            to="/"
            className="text-[12px] font-medium text-text-lo hover:text-text-hi transition-colors flex items-center gap-1"
          >
            <span className="material-symbols-rounded text-[14px]">arrow_back</span>
            Return to Public Site
          </Link>
        </div>
      </div>
    </div>
  );
}
