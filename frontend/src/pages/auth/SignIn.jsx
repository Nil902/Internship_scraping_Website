import { useState, useContext } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { api } from '../../api/client';

export default function SignIn() {
  const [showPass, setShowPass] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  
  // Show message if redirected from signup
  const successMessage = location.state?.message;

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const data = await api.login(email, password);

      // Check if user is an admin
      if (data.user?.role === 'admin') {
        await api.post('/auth/logout');
        throw new Error('This sign-in page is for student accounts only.');
      }

      login(data.user);
      
      // Redirect student to dashboard
      navigate('/dashboard');

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-68px)] flex">
      {/* Left: branding panel */}
      <div className="hidden lg:flex lg:w-[45%] xl:w-[40%] bg-primary flex-col justify-between p-12 xl:p-16 relative overflow-hidden flex-shrink-0">
        {/* Decorative circles */}
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/5" />
        <div className="absolute bottom-0 -left-16 w-60 h-60 rounded-full bg-accent/10" />

        <Link to="/" className="font-display font-bold text-[22px] text-white tracking-tight relative z-10">
          InternKH
        </Link>

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-full mb-6">
            <span className="material-symbols-rounded text-accent text-[16px]">auto_awesome</span>
            <span className="text-white/80 text-[12px] font-medium">Find your fit</span>
          </div>
          <h2 className="font-display font-bold text-[32px] xl:text-[38px] text-white leading-tight mb-4">
            Your career journey<br />starts here.
          </h2>
          <p className="text-white/60 text-[15px] leading-relaxed max-w-sm">
            Find internships, save opportunities, and keep your application progress in one place.
          </p>

        </div>

        <p className="text-white/30 text-[12px] relative z-10">© {new Date().getFullYear()} InternKH</p>
      </div>

      {/* Right: form panel */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 sm:px-10 md:px-16 py-12 bg-surface-2">
        {/* Mobile brand */}
        <Link to="/" className="lg:hidden font-display font-bold text-[20px] text-primary tracking-tight mb-10">
          InternKH
        </Link>

        <div className="w-full max-w-[420px]">
          <h1 className="font-display font-bold text-[28px] text-text-hi mb-1">Welcome back</h1>
          <p className="text-text-md text-[15px] mb-8">Sign in to your InternKH account.</p>

          <form className="space-y-4" onSubmit={handleLogin}>
            {successMessage && (
              <div className="bg-success-bg text-success px-4 py-3 rounded-xl text-[13px] font-medium">
                {successMessage}
              </div>
            )}
            {error && (
              <div className="bg-error-bg text-error px-4 py-3 rounded-xl text-[13px] font-medium">
                {error}
              </div>
            )}



            {/* Email */}
            <div>
              <label className="block text-[13px] font-semibold text-text-hi mb-1.5" htmlFor="email">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={email} onChange={(e) => setEmail(e.target.value)} required
                placeholder="sok.dara@student.edu.kh"
                className="w-full px-4 py-3 bg-white rounded-xl text-[14px] text-text-hi placeholder-text-lo border border-surface-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
            </div>

            {/* Password */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-[13px] font-semibold text-text-hi" htmlFor="password">Password</label>

              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPass ? 'text' : 'password'}
                  value={password} onChange={(e) => setPassword(e.target.value)} required
                  placeholder="••••••••"
                  className="w-full px-4 py-3 pr-12 bg-white rounded-xl text-[14px] text-text-hi placeholder-text-lo border border-surface-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-text-lo hover:text-text-md transition-colors"
                >
                  <span className="material-symbols-rounded text-[20px]">{showPass ? 'visibility' : 'visibility_off'}</span>
                </button>
              </div>
            </div>

            <button
              disabled={loading}
              type="submit"
              className="w-full bg-primary text-white py-3 rounded-xl font-semibold text-[15px] hover:bg-primary-light shadow-md hover:shadow-lg transition-all mt-2 disabled:opacity-70"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="text-center text-[14px] text-text-md mt-8">
            Don't have an account?{' '}
            <Link to="/signup" className="text-primary font-semibold hover:text-primary-light transition-colors">
              Create one free
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
