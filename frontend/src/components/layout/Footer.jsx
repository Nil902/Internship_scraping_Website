import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="w-full bg-primary text-white mt-auto">
      <div className="w-full px-6 md:px-10 xl:px-16 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
          {/* Brand Col */}
          <div className="lg:col-span-2 space-y-4">
            <Link
              to="/"
              className="font-display font-bold text-[22px] tracking-tight text-white inline-block"
            >
              InternKH
            </Link>
            <p className="text-white/60 text-[14px] leading-relaxed max-w-sm">
              Helping Cambodian students discover internships, compare opportunities, and organise their search.
            </p>
            <div className="flex items-center gap-2 pt-2">
              <span className="inline-flex items-center gap-1.5 bg-white/10 text-white/90 text-xs px-3 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-accent inline-block" />
                Focused on student opportunities
              </span>
            </div>
          </div>

          {/* Navigation Col */}
          <div>
            <h4 className="font-display font-semibold text-[13px] uppercase tracking-wider text-white/90 mb-4">
              Platform
            </h4>
            <ul className="space-y-2.5">
              <li>
                <Link to="/internships" className="text-white/60 hover:text-white text-[14px] transition-colors">
                  Browse Internships
                </Link>
              </li>
              <li>
                <Link to="/ai-match" className="text-white/60 hover:text-white text-[14px] transition-colors">
                  Matches
                </Link>
              </li>
              <li>
                <Link to="/cv-feedback" className="text-white/60 hover:text-white text-[14px] transition-colors">
                  CV Feedback
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="text-white/60 hover:text-white text-[14px] transition-colors">
                  How It Works
                </Link>
              </li>
            </ul>
          </div>

          {/* Quick Info & Admin Col */}
          <div>
            <h4 className="font-display font-semibold text-[13px] uppercase tracking-wider text-white/90 mb-4">
              Account & Portal
            </h4>
            <ul className="space-y-2.5">
              <li>
                <Link to="/signin" className="text-white/60 hover:text-white text-[14px] transition-colors">
                  Student Sign In
                </Link>
              </li>
              <li>
                <Link to="/signup" className="text-white/60 hover:text-white text-[14px] transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/admin/signin" className="text-white/60 hover:text-white text-[14px] transition-colors">
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Sub-footer */}
        <div className="mt-14 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-white/40">
          <p>© {new Date().getFullYear()} InternKH. Built for Cambodian students.</p>
          <div className="flex items-center gap-6">
            <Link to="/privacy" className="hover:text-white">Privacy</Link>
            <Link to="/terms" className="hover:text-white">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
