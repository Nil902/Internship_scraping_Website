import { useState, useContext } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';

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
      // FastAPI OAuth2 expects form-urlencoded data, not JSON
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
        throw new Error(data.detail || 'Failed to login');
      }

      // Check if user is an admin
      if (data.user?.role === 'admin') {
        throw new Error('This sign-in page is for student accounts only.');
      }

      // Save token and user object to context and local storage
      login(data.access_token, data.user);
      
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
            <span className="text-white/80 text-[12px] font-medium">AI-Powered Matching</span>
          </div>
          <h2 className="font-display font-bold text-[32px] xl:text-[38px] text-white leading-tight mb-4">
            Your career journey<br />starts here.
          </h2>
          <p className="text-white/60 text-[15px] leading-relaxed max-w-sm">
            Join thousands of Cambodian students who found their dream internships through InternKH's intelligent matching.
          </p>

          {/* Testimonial */}
          <div className="mt-10 bg-white/10 backdrop-blur rounded-2xl p-5">
            <p className="text-white/80 text-[14px] leading-relaxed italic mb-4">
              "InternKH helped me land a software engineering internship at my top choice company. The AI matching was spot on!"
            </p>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-white font-bold text-[12px]">S</div>
              <div>
                <p className="text-white font-semibold text-[13px]">Sok Dara</p>
                <p className="text-white/50 text-[12px]">CS Student, RUPP</p>
              </div>
            </div>
          </div>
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
                <a href="#" className="text-[12px] text-primary font-medium hover:text-primary-light transition-colors">Forgot password?</a>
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

          {/* Divider */}
          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-surface-3" />
            <span className="text-text-lo text-[12px] font-medium">or continue with</span>
            <div className="flex-1 h-px bg-surface-3" />
          </div>

          {/* Social */}
          <button className="w-full flex items-center justify-center gap-3 bg-white border border-surface-3 rounded-xl py-3 text-[14px] font-semibold text-text-md hover:bg-surface-2 transition-all">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Continue with Google
          </button>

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