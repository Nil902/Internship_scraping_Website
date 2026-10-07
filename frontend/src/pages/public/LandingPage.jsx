import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';

export default function LandingPage() {
  const [stats, setStats] = useState({
    active_internships: 0,
    partner_companies: 0,
    registered_students: 0
  });
  const [topMatch, setTopMatch] = useState(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      try {
        const [statsRes, listingsRes] = await Promise.all([
          api.get('/internships/stats/summary').catch(() => null),
          api.get('/internships', { limit: 1 }).catch(() => null)
        ]);

        if (isMounted) {
          setUnavailable(!statsRes || !listingsRes);
          if (statsRes) {
            setStats({
              active_internships: statsRes.active_internships,
              partner_companies: statsRes.partner_companies,
              registered_students: statsRes.registered_students
            });
          }
          if (listingsRes && listingsRes.items && listingsRes.items.length > 0) {
            setTopMatch(listingsRes.items[0]);
          }
        }
      } catch (err) {
        console.error('Error loading landing page data:', err);
      }
    };

    loadData();
    return () => { isMounted = false; };
  }, []);

  return (
    <main className="w-full overflow-x-hidden">
      {unavailable && <p role="alert" className="bg-warning-bg text-text-hi text-sm text-center px-6 py-3">Live opportunities are temporarily unavailable. Please try again shortly.</p>}
      {/* ── 1. Hero Section ── */}
      <section className="w-full hero-surface px-6 md:px-10 xl:px-16 py-20 md:py-28">
        <div className="max-w-container-max mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-12 lg:gap-16">
          {/* Left Column — Content */}
          <div className="w-full lg:w-[58%]">
            <span className="inline-flex items-center gap-2 bg-accent-light text-accent rounded-full px-3.5 py-1.5 text-xs font-semibold mb-6 border border-accent/20">
              <span className="w-2 h-2 rounded-full bg-accent inline-block animate-pulse" />
              Built for Cambodia's next generation
            </span>

            <h1 className="font-display text-[38px] sm:text-[46px] md:text-[52px] font-extrabold text-primary leading-[1.12] tracking-tight mb-6">
              Find Your Perfect Internship in Cambodia
            </h1>

            <p className="text-text-md text-[16px] md:text-[17px] leading-relaxed max-w-xl mb-10">
              Explore internship opportunities in one place. Build your profile to see which roles share your skills, interests, and preferred location.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/internships"
                className="bg-primary text-white px-7 py-3.5 rounded-xl font-semibold text-[15px] hover:bg-primary-light shadow-md hover:shadow-lg transition-all active:scale-95 flex items-center gap-2"
              >
                Browse Internships
                <span className="material-symbols-rounded text-[18px]">search</span>
              </Link>
              <Link
                to="/ai-match"
                className="border border-border-light bg-surface-2 text-text-hi px-7 py-3.5 rounded-xl font-semibold text-[15px] hover:bg-surface-3 transition-all active:scale-95"
              >
                Explore Matches
              </Link>
            </div>
          </div>

          {/* Right Column — Live Top Match Card */}
          <div className="w-full lg:w-[42%] flex justify-center lg:justify-end">
            <div className="w-full max-w-sm bg-white shadow-xl rounded-3xl p-6 border border-surface-3 select-none">
              <div className="flex items-center justify-between mb-5">
                <p className="text-[11px] font-bold text-text-lo uppercase tracking-widest">
                  {topMatch ? 'Latest opportunity' : 'Your next step'}
                </p>
                <span className="inline-flex items-center gap-1 bg-accent-light text-accent text-xs font-bold px-2.5 py-1 rounded-full">
                  <span className="material-symbols-rounded text-[14px]">stars</span>
                  {topMatch ? 'Recently added' : 'Explore roles'}
                </span>
              </div>

              <div className="flex items-center gap-4 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-primary-pale text-primary font-display font-bold text-[18px] flex items-center justify-center shrink-0">
                  {topMatch ? topMatch.company.slice(0, 2).toUpperCase() : 'AT'}
                </div>
                <div>
                  <h3 className="font-display font-bold text-[16px] text-text-hi leading-tight">
                    {topMatch ? topMatch.company : 'Find your direction'}
                  </h3>
                  <p className="text-text-md text-[13px]">
                    {topMatch ? topMatch.location || 'Location not specified' : 'Internships across Cambodia'}
                  </p>
                </div>
              </div>

              <div className="bg-surface-2 rounded-xl px-4 py-3 mb-5">
                <p className="text-[12px] text-text-lo mb-0.5">Role</p>
                <p className="font-display font-semibold text-[15px] text-text-hi">
                  {topMatch ? topMatch.title : 'Discover open internships'}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 mb-6">
                {(topMatch ? [topMatch.field, topMatch.duration, topMatch.paid ? 'Paid' : null].filter(Boolean) : ['Browse', 'Save', 'Track']).map((tag) => (
                  <span key={tag} className="text-[12px] font-medium bg-surface-2 text-text-md px-2.5 py-1 rounded-lg">
                    {tag}
                  </span>
                ))}
              </div>

              <Link
                to={topMatch ? `/internships/${topMatch.id}` : '/internships'}
                className="block w-full bg-primary text-white text-center rounded-xl py-3 font-semibold text-[14px] hover:bg-primary-light transition-all shadow-sm"
              >
                {topMatch ? 'View opportunity' : 'Browse internships'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. Live Stats Band ── */}
      <section className="w-full bg-surface-2 py-12 px-6 md:px-10 xl:px-16 border-y border-surface-3">
        <div className="max-w-container-max mx-auto grid grid-cols-1 sm:grid-cols-3 gap-8">
          {[
            { value: stats.active_internships, label: 'Active Internships' },
            { value: stats.partner_companies, label: 'Companies with listings' },
            { value: stats.registered_students, label: 'Student accounts' },
          ].map(({ value, label }) => (
            <div key={label} className="flex flex-col">
              <span className="font-display font-extrabold text-[32px] md:text-[38px] text-primary leading-none mb-1">
                {value}
              </span>
              <span className="text-text-md text-sm font-medium">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── 3. Features Section ── */}
      <section className="w-full bg-white py-20 px-6 md:px-10 xl:px-16">
        <div className="max-w-container-max mx-auto">
          <p className="text-accent text-xs font-bold tracking-widest uppercase mb-3">
            WHY INTERNKH
          </p>
          <h2 className="font-display font-bold text-[32px] md:text-[36px] text-primary mb-4 max-w-xl leading-snug">
            Everything you need to land your internship
          </h2>
          <p className="text-text-md text-[16px] mb-12 max-w-2xl leading-relaxed">
            Built from the ground up for Cambodian university students — with intelligent tools, real opportunities, and transparent applications.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: 'auto_awesome',
                title: 'Profile based matches',
                desc: 'Compare your skills, interests, major, and location with the details in each listing.',
              },
              {
                icon: 'verified',
                title: 'Internship focused',
                desc: 'Browse roles collected for students and check the original posting before you apply.',
              },
              {
                icon: 'school',
                title: 'Built for Students',
                desc: 'Designed around university semester timelines, flexible duration filters, and clear stipend details so you can balance study and career.',
              },
            ].map(({ icon, title, desc }) => (
              <div key={title} className="bg-surface-2 rounded-2xl p-8 hover:bg-surface-3 transition-colors">
                <div className="w-12 h-12 bg-primary-pale text-primary rounded-xl flex items-center justify-center mb-5">
                  <span className="material-symbols-rounded text-[24px]">{icon}</span>
                </div>
                <h3 className="font-display font-bold text-[18px] text-text-hi mb-2">
                  {title}
                </h3>
                <p className="text-text-md text-[15px] leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 4. CTA Banner ── */}
      <section className="w-full bg-primary py-20 px-6 md:px-10 xl:px-16 text-center text-white">
        <div className="max-w-3xl mx-auto">
          <h2 className="font-display font-bold text-[32px] md:text-[40px] mb-4 leading-tight">
            Your next internship is one click away
          </h2>
          <p className="text-white/70 text-[16px] mb-10 max-w-lg mx-auto leading-relaxed">
            Create a free profile, save opportunities, and keep track of your progress.
          </p>
          <Link
            to="/signup"
            className="inline-block bg-accent text-white px-8 py-4 rounded-xl font-bold text-[15px] hover:opacity-90 shadow-lg transition-opacity"
          >
            Get Started for Free
          </Link>
        </div>
      </section>
    </main>
  );
}
