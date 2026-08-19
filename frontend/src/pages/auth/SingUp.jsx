import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function SignUp() {
  const [activeTab, setActiveTab] = useState('student');
  const [showPass, setShowPass] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [university, setUniversity] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch('http://localhost:8000/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name, university })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to register');
      }

      // Success! Redirect to login
      navigate('/signin', { state: { message: 'Registration successful! Please sign in.' } });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-68px)] flex">
      {/* Left: branding */}
      <div className="hidden lg:flex lg:w-[45%] xl:w-[40%] bg-primary flex-col justify-between p-12 xl:p-16 relative overflow-hidden flex-shrink-0">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/5" />
        <div className="absolute bottom-0 -left-16 w-60 h-60 rounded-full bg-accent/10" />

        <Link to="/" className="font-display font-bold text-[22px] text-white tracking-tight relative z-10">InternKH</Link>

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-full mb-6">
            <span className="material-symbols-rounded text-accent text-[16px]">verified</span>
            <span className="text-white/80 text-[12px] font-medium">Free for Students</span>
          </div>
          <h2 className="font-display font-bold text-[32px] xl:text-[38px] text-white leading-tight mb-4">
            Internships only.<br />AI-matched for you.
          </h2>
          <p className="text-white/60 text-[15px] leading-relaxed max-w-sm">
            We verify every listing to be a genuine internship opportunity — no fake jobs, no full-time disguised roles.
          </p>

          {/* Feature list */}
          <div className="mt-10 space-y-3">
            {[
              { icon: 'auto_awesome', text: 'AI matching based on your CV and skills' },
              { icon: 'shield_locked', text: 'Your data is encrypted and never sold' },
              { icon: 'school', text: 'Built for Cambodian university students' },
            ].map((f) => (
              <div key={f.icon} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                  <span className="material-symbols-rounded text-accent text-[16px]">{f.icon}</span>
                </div>
                <span className="text-white/70 text-[14px]">{f.text}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-white/30 text-[12px] relative z-10">© {new Date().getFullYear()} InternKH</p>
      </div>

      {/* Right: form */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 sm:px-10 md:px-16 py-12 bg-surface-2">
        <Link to="/" className="lg:hidden font-display font-bold text-[20px] text-primary tracking-tight mb-10">InternKH</Link>

        <div className="w-full max-w-[440px]">
          <h1 className="font-display font-bold text-[28px] text-text-hi mb-1">Create your account</h1>
          <p className="text-text-md text-[15px] mb-8">Start finding your perfect internship today.</p>

          {/* Tab toggle */}
          <div className="flex bg-surface-3 rounded-xl p-1 mb-6 gap-1">
            {['student', 'partner'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2 rounded-lg font-semibold text-[13px] capitalize transition-all ${
                  activeTab === tab
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-text-md hover:text-text-hi'
                }`}
              >
                {tab === 'student' ? 'Student' : 'Partner / Employer'}
              </button>
            ))}
          </div>

          <form className="space-y-4" onSubmit={handleRegister}>
            {error && (
              <div className="bg-error/10 text-error px-4 py-3 rounded-xl text-[13px] font-medium">
                {error}
              </div>
            )}
            
            <div>
              <label className="block text-[13px] font-semibold text-text-hi mb-1.5" htmlFor="name">Full Name</label>
              <input
                id="name" type="text" placeholder="Sok Dara"
                value={name} onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 bg-white rounded-xl text-[14px] text-text-hi placeholder-text-lo border border-surface-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-text-hi mb-1.5" htmlFor="signup-email">Email Address</label>
              <input
                id="signup-email" type="email" placeholder="sok.dara@student.edu.kh"
                value={email} onChange={(e) => setEmail(e.target.value)} required
                className="w-full px-4 py-3 bg-white rounded-xl text-[14px] text-text-hi placeholder-text-lo border border-surface-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
            </div>

            {activeTab === 'student' && (
              <div>
                <label className="block text-[13px] font-semibold text-text-hi mb-1.5" htmlFor="university">University</label>
                <input
                  id="university" type="text" placeholder="Royal University of Phnom Penh"
                  value={university} onChange={(e) => setUniversity(e.target.value)}
                  className="w-full px-4 py-3 bg-white rounded-xl text-[14px] text-text-hi placeholder-text-lo border border-surface-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
              </div>
            )}

            <div>
              <label className="block text-[13px] font-semibold text-text-hi mb-1.5" htmlFor="signup-pass">Password</label>
              <div className="relative">
                <input
                  id="signup-pass" type={showPass ? 'text' : 'password'} placeholder="Min. 8 characters"
                  value={password} onChange={(e) => setPassword(e.target.value)} required
                  className="w-full px-4 py-3 pr-12 bg-white rounded-xl text-[14px] text-text-hi placeholder-text-lo border border-surface-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-4 top-1/2 -translate-y-1/2 text-text-lo hover:text-text-md transition-colors">
                  <span className="material-symbols-rounded text-[20px]">{showPass ? 'visibility' : 'visibility_off'}</span>
                </button>
              </div>
            </div>

            <div className="flex items-start gap-3 pt-1">
              <input id="terms" type="checkbox" className="w-4 h-4 mt-0.5 text-primary border-surface-3 rounded focus:ring-primary/20 flex-shrink-0" />
              <label htmlFor="terms" className="text-[13px] text-text-md leading-snug">
                I agree to the{' '}
                <a href="#" className="text-primary font-medium hover:underline">Terms of Service</a>
                {' '}and{' '}
                <a href="#" className="text-primary font-medium hover:underline">Privacy Policy</a>
              </label>
            </div>

            <button disabled={loading} type="submit" className="w-full bg-primary text-white py-3 rounded-xl font-semibold text-[15px] hover:bg-primary-light shadow-md hover:shadow-lg transition-all mt-2 disabled:opacity-70">
              {loading ? 'Creating...' : 'Create Account'}
            </button>
          </form>

          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-surface-3" />
            <span className="text-text-lo text-[12px] font-medium">or</span>
            <div className="flex-1 h-px bg-surface-3" />
          </div>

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
            Already have an account?{' '}
            <Link to="/signin" className="text-primary font-semibold hover:text-primary-light transition-colors">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}