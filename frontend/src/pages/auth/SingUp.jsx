import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api/client';

export default function SignUp() {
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
      await api.post('/auth/register', { email, password, name, university });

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
            Internships for you.<br />A clearer way forward.
          </h2>
          <p className="text-white/60 text-[15px] leading-relaxed max-w-sm">
            Explore student focused opportunities and always confirm the details on the original posting.
          </p>

          {/* Feature list */}
          <div className="mt-10 space-y-3">
            {[
              { icon: 'auto_awesome', text: 'Matches based on your profile and skills' },
              { icon: 'shield_locked', text: 'Your profile stays in your account' },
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

            <div>
                <label className="block text-[13px] font-semibold text-text-hi mb-1.5" htmlFor="university">University</label>
                <input
                  id="university" type="text" placeholder="Royal University of Phnom Penh"
                  value={university} onChange={(e) => setUniversity(e.target.value)}
                  className="w-full px-4 py-3 bg-white rounded-xl text-[14px] text-text-hi placeholder-text-lo border border-surface-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-text-hi mb-1.5" htmlFor="signup-pass">Password</label>
              <div className="relative">
                <input
                  id="signup-pass" type={showPass ? 'text' : 'password'} placeholder="Min. 10 characters"
                  value={password} onChange={(e) => setPassword(e.target.value)} required
                  className="w-full px-4 py-3 pr-12 bg-white rounded-xl text-[14px] text-text-hi placeholder-text-lo border border-surface-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-4 top-1/2 -translate-y-1/2 text-text-lo hover:text-text-md transition-colors">
                  <span className="material-symbols-rounded text-[20px]">{showPass ? 'visibility' : 'visibility_off'}</span>
                </button>
              </div>
            </div>

            <div className="flex items-start gap-3 pt-1">
              <input id="terms" required type="checkbox" className="w-4 h-4 mt-0.5 text-primary border-surface-3 rounded focus:ring-primary/20 flex-shrink-0" />
              <label htmlFor="terms" className="text-[13px] text-text-md leading-snug">
                I agree to the{' '}
                <Link to="/terms" className="text-primary font-medium hover:underline">Terms of Service</Link>
                {' '}and{' '}
                <Link to="/privacy" className="text-primary font-medium hover:underline">Privacy Policy</Link>
              </label>
            </div>

            <button disabled={loading} type="submit" className="w-full bg-primary text-white py-3 rounded-xl font-semibold text-[15px] hover:bg-primary-light shadow-md hover:shadow-lg transition-all mt-2 disabled:opacity-70">
              {loading ? 'Creating...' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-[14px] text-text-md mt-8">
            Already have an account?{' '}
            <Link to="/signin" className="text-primary font-semibold hover:text-primary-light transition-colors">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
