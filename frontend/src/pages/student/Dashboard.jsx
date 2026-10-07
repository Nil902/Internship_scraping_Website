import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';

export default function Dashboard() {
  const [data, setData] = useState({
    user_name: 'Student',
    stats: { applications: 0, ai_matches: 0, saved: 0, interviews: 0 },
    recent_applications: [],
    ai_matches: [],
    profile_strength: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/student/dashboard');
        if (isMounted && res) {
          setData(res);
        }
      } catch (err) {
        if (isMounted) setError(err.message || 'Could not load your dashboard.');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchDashboard();
    return () => { isMounted = false; };
  }, []);

  const statCards = [
    { icon: "work_outline", value: data.stats.applications, label: "Applications", iconBg: "bg-primary" },
    { icon: "auto_awesome", value: data.stats.ai_matches, label: "Profile Matches", iconBg: "bg-accent" },
    { icon: "bookmark_border", value: data.stats.saved, label: "Saved", iconBg: "bg-info" },
    { icon: "event", value: data.stats.interviews, label: "Interview", iconBg: "bg-warning" },
  ];

  const getStatusBadgeClass = (status) => {
    switch (status?.toLowerCase()) {
      case 'interview':
      case 'shortlisted':
        return 'bg-success-bg text-success';
      case 'under review':
      case 'pending':
        return 'bg-info-bg text-info';
      default:
        return 'bg-surface-3 text-text-md';
    }
  };

  const getInitials = (name) => {
    return (name || 'IK').slice(0, 2).toUpperCase();
  };

  return (
    <div className="w-full px-6 md:px-10 xl:px-16 py-10 max-w-container-max mx-auto">
      {error && <p role="alert" className="mb-6 rounded-xl bg-error-bg text-error px-4 py-3 text-sm">{error}</p>}
      <h1 className="font-display font-bold text-[26px] text-primary">
        Welcome back, {data.user_name} 👋
      </h1>
      <p className="text-text-md text-[15px] mt-1 mb-10">
        Here's your live internship overview and opportunities.
      </p>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {statCards.map((s) => (
          <div key={s.label} className="bg-white rounded-2xl p-5 shadow-card">
            <div className={`w-10 h-10 rounded-xl ${s.iconBg} flex items-center justify-center`}>
              <span className="material-symbols-rounded text-white text-[20px]">{s.icon}</span>
            </div>
            <p className="font-display font-bold text-[28px] text-text-hi mt-3 leading-none">
              {loading ? '-' : s.value}
            </p>
            <p className="text-text-lo text-[13px] mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-8">
          {/* Applications */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-[18px] text-text-hi">Recent Applications</h2>
              <Link to="/dashboard/applications" className="text-primary text-[13px] font-semibold hover:underline">
                View All
              </Link>
            </div>

            {data.recent_applications.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center shadow-card">
                <p className="text-sm text-text-lo mb-3">No applications submitted yet.</p>
                <Link to="/internships" className="text-xs font-semibold text-primary hover:underline">
                  Browse open internships →
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {data.recent_applications.map((app) => (
                  <div key={app.id} className="bg-white rounded-xl px-5 py-4 shadow-card flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-primary-pale text-primary font-bold text-[13px] flex items-center justify-center">
                        {getInitials(app.company)}
                      </div>
                      <div>
                        <p className="font-semibold text-[14px] text-text-hi">{app.title}</p>
                        <p className="text-text-lo text-[13px]">{app.company} · {app.applied_at}</p>
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide ${getStatusBadgeClass(app.status)}`}>
                      {app.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* AI Matches */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-[18px] text-text-hi">Matched Internships</h2>
              <Link to="/internships" className="text-primary text-[13px] font-semibold hover:underline">
                Explore All
              </Link>
            </div>

            <div className="space-y-3">
              {data.ai_matches.map((m) => (
                <div key={m.id} className="bg-white rounded-xl p-5 shadow-card flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-accent-light text-accent font-bold text-[14px] flex items-center justify-center">
                      {getInitials(m.company)}
                    </div>
                    <div>
                      <p className="font-semibold text-[15px] text-text-hi">{m.title}</p>
                      <p className="text-text-lo text-[13px]">{m.company} · {m.location} ({m.stipend})</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="bg-accent-light text-accent font-bold text-[12px] px-2.5 py-1 rounded-full">
                      {m.match_score}
                    </span>
                    <Link
                      to={`/internships/${m.id}`}
                      className="text-xs font-semibold bg-primary text-white px-3.5 py-2 rounded-lg hover:bg-primary-light transition-colors"
                    >
                      View
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Profile Strength */}
          <div className="bg-white rounded-2xl p-6 shadow-card">
            <h3 className="font-display font-bold text-[16px] text-text-hi mb-1">Profile Strength</h3>
            <p className="text-text-lo text-[13px] mb-4">Complete your profile for better matches.</p>

            <div className="w-full bg-surface-2 rounded-full h-2.5 overflow-hidden mb-2">
              <div className="bg-accent h-full rounded-full transition-all duration-500" style={{ width: `${data.profile_strength}%` }} />
            </div>
            <p className="text-accent font-bold text-[14px] mb-4">{data.profile_strength}% Complete</p>

            <Link
              to="/dashboard/profile"
              className="block w-full bg-primary text-white text-center py-2.5 rounded-xl font-semibold text-[13px] hover:bg-primary-light transition-colors shadow-sm"
            >
              Update Profile
            </Link>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-2xl p-6 shadow-card">
            <h3 className="font-display font-bold text-[16px] text-text-hi mb-4">Quick Actions</h3>
            <div className="space-y-2">
              {[
                { icon: "search", label: "Browse Internships", desc: "Find new opportunities", to: "/internships" },
                { icon: "auto_awesome", label: "Match Explorer", desc: "View personalized recommendations", to: "/ai-match" },
                { icon: "description", label: "CV Feedback", desc: "Review your CV structure", to: "/cv-feedback" },
                { icon: "bookmark", label: "Application Tracker", desc: "Track interview statuses", to: "/dashboard/applications" },
              ].map((act) => (
                <Link
                  key={act.label}
                  to={act.to}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-surface-2 transition-colors group"
                >
                  <div className="w-9 h-9 rounded-lg bg-surface-2 text-primary flex items-center justify-center group-hover:bg-primary-pale transition-colors">
                    <span className="material-symbols-rounded text-[18px]">{act.icon}</span>
                  </div>
                  <div>
                    <p className="font-semibold text-[13px] text-text-hi">{act.label}</p>
                    <p className="text-text-lo text-[11px]">{act.desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
